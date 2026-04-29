// Image Speed Analyzer - fetches a URL, extracts images, analyzes via Cloudinary
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const CLOUD_NAME = Deno.env.get('CLOUDINARY_CLOUD_NAME');
const API_KEY = Deno.env.get('CLOUDINARY_API_KEY');
const API_SECRET = Deno.env.get('CLOUDINARY_API_SECRET');

interface ImageInfo {
  url: string;
  originalSize: number;
  format: string;
  width?: number;
  height?: number;
  isLcp?: boolean;
  variants?: { format: string; size: number; savings: number }[];
  optimizedSize?: number;
  score?: string;
  scoreNum?: number;
  error?: string;
}

function gradeFromSavings(savingsPct: number): { grade: string; num: number } {
  if (savingsPct < 10) return { grade: 'A', num: 95 };
  if (savingsPct < 25) return { grade: 'B', num: 80 };
  if (savingsPct < 50) return { grade: 'C', num: 60 };
  if (savingsPct < 75) return { grade: 'D', num: 40 };
  return { grade: 'F', num: 20 };
}

function resolveUrl(src: string, base: string): string | null {
  try {
    if (src.startsWith('data:')) return null;
    return new URL(src, base).toString();
  } catch {
    return null;
  }
}

function extractImages(html: string, baseUrl: string): { url: string; isLcp: boolean }[] {
  const urls = new Set<string>();
  const ordered: string[] = [];

  // <img src="...">
  const imgRe = /<img[^>]+>/gi;
  let m: RegExpExecArray | null;
  while ((m = imgRe.exec(html)) !== null) {
    const tag = m[0];
    const srcMatch = tag.match(/\bsrc\s*=\s*["']([^"']+)["']/i);
    const srcsetMatch = tag.match(/\bsrcset\s*=\s*["']([^"']+)["']/i);
    if (srcMatch) {
      const u = resolveUrl(srcMatch[1], baseUrl);
      if (u && !urls.has(u)) { urls.add(u); ordered.push(u); }
    }
    if (srcsetMatch) {
      const parts = srcsetMatch[1].split(',').map(s => s.trim().split(/\s+/)[0]);
      for (const p of parts) {
        const u = resolveUrl(p, baseUrl);
        if (u && !urls.has(u)) { urls.add(u); ordered.push(u); }
      }
    }
  }

  // <source srcset="...">
  const srcRe = /<source[^>]+srcset\s*=\s*["']([^"']+)["']/gi;
  while ((m = srcRe.exec(html)) !== null) {
    const parts = m[1].split(',').map(s => s.trim().split(/\s+/)[0]);
    for (const p of parts) {
      const u = resolveUrl(p, baseUrl);
      if (u && !urls.has(u)) { urls.add(u); ordered.push(u); }
    }
  }

  // og:image
  const ogRe = /<meta[^>]+property\s*=\s*["']og:image["'][^>]+content\s*=\s*["']([^"']+)["']/gi;
  while ((m = ogRe.exec(html)) !== null) {
    const u = resolveUrl(m[1], baseUrl);
    if (u && !urls.has(u)) { urls.add(u); ordered.push(u); }
  }

  // First image is heuristic LCP candidate
  return ordered.map((url, i) => ({ url, isLcp: i === 0 }));
}

async function fetchImageMeta(url: string): Promise<{ size: number; format: string; contentType: string } | null> {
  try {
    // Try HEAD first
    let res = await fetch(url, { method: 'HEAD', redirect: 'follow' });
    let size = 0;
    let contentType = res.headers.get('content-type') || '';
    const cl = res.headers.get('content-length');
    if (cl) size = parseInt(cl, 10);
    if (!size || !contentType.startsWith('image/')) {
      // Fallback to GET
      res = await fetch(url, { redirect: 'follow' });
      const buf = new Uint8Array(await res.arrayBuffer());
      size = buf.byteLength;
      contentType = res.headers.get('content-type') || contentType;
    }
    const format = contentType.split('/')[1]?.split(';')[0]?.toLowerCase() || url.split('.').pop()?.toLowerCase() || 'unknown';
    return { size, format, contentType };
  } catch {
    return null;
  }
}

async function analyzeWithCloudinary(imageUrl: string, originalSize: number): Promise<{ variants: { format: string; size: number; savings: number }[]; optimizedSize: number } | null> {
  if (!CLOUD_NAME || !API_KEY || !API_SECRET) return null;
  try {
    // Use Cloudinary fetch URLs to deliver optimized variants without uploading
    const formats = ['auto', 'webp', 'avif', 'jpg'];
    const variants: { format: string; size: number; savings: number }[] = [];
    let bestSize = originalSize;

    for (const fmt of formats) {
      const transform = `f_${fmt},q_auto`;
      const cldUrl = `https://res.cloudinary.com/${CLOUD_NAME}/image/fetch/${transform}/${encodeURIComponent(imageUrl)}`;
      try {
        const r = await fetch(cldUrl, { method: 'GET', redirect: 'follow' });
        if (!r.ok) continue;
        const buf = await r.arrayBuffer();
        const size = buf.byteLength;
        const savings = originalSize > 0 ? Math.max(0, ((originalSize - size) / originalSize) * 100) : 0;
        variants.push({ format: fmt, size, savings });
        if (size < bestSize) bestSize = size;
      } catch { /* skip */ }
    }

    return { variants, optimizedSize: bestSize };
  } catch {
    return null;
  }
}

async function processImages(images: { url: string; isLcp: boolean }[], maxImages: number): Promise<ImageInfo[]> {
  const limited = images.slice(0, maxImages);
  const results: ImageInfo[] = [];
  const concurrency = 4;
  let idx = 0;

  async function worker() {
    while (idx < limited.length) {
      const i = idx++;
      const img = limited[i];
      const meta = await fetchImageMeta(img.url);
      if (!meta) {
        results[i] = { url: img.url, originalSize: 0, format: 'unknown', isLcp: img.isLcp, error: 'fetch_failed' };
        continue;
      }
      const cld = await analyzeWithCloudinary(img.url, meta.size);
      const optimized = cld?.optimizedSize ?? meta.size;
      const savings = meta.size > 0 ? ((meta.size - optimized) / meta.size) * 100 : 0;
      const g = gradeFromSavings(savings);
      results[i] = {
        url: img.url,
        originalSize: meta.size,
        format: meta.format,
        isLcp: img.isLcp,
        variants: cld?.variants,
        optimizedSize: optimized,
        score: g.grade,
        scoreNum: g.num,
      };
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => worker()));
  return results;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  try {
    const { url, maxImages = 15 } = await req.json();
    if (!url || typeof url !== 'string') {
      return new Response(JSON.stringify({ error: 'URL is required' }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    let target: URL;
    try {
      target = new URL(url.startsWith('http') ? url : `https://${url}`);
    } catch {
      return new Response(JSON.stringify({ error: 'Invalid URL' }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    // Fetch HTML
    const pageRes = await fetch(target.toString(), {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; ImageSpeedAnalyzer/1.0)' },
      redirect: 'follow',
    });
    if (!pageRes.ok) {
      return new Response(JSON.stringify({ error: `Failed to fetch page (HTTP ${pageRes.status})` }), { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }
    const html = await pageRes.text();

    const images = extractImages(html, target.toString());
    if (images.length === 0) {
      return new Response(JSON.stringify({
        error: 'No images found. The site may block bots or load images via JavaScript (e.g., Facebook, Instagram, Twitter). Try a public site like wikipedia.org, bbc.com, or your own site.',
        url: target.toString(),
        images: [],
        cloudinaryEnabled: !!(CLOUD_NAME && API_KEY && API_SECRET),
      }), { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const analyzed = await processImages(images, Math.min(Math.max(1, maxImages), 25));

    const valid = analyzed.filter(i => i.originalSize > 0);
    const totalOriginal = valid.reduce((s, i) => s + i.originalSize, 0);
    const totalOptimized = valid.reduce((s, i) => s + (i.optimizedSize ?? i.originalSize), 0);
    const totalSavingsPct = totalOriginal > 0 ? ((totalOriginal - totalOptimized) / totalOriginal) * 100 : 0;
    const pageGrade = gradeFromSavings(totalSavingsPct);

    // Pick LCP as the largest image
    let lcpIdx = -1;
    let lcpSize = 0;
    valid.forEach((img, i) => { if (img.originalSize > lcpSize) { lcpSize = img.originalSize; lcpIdx = i; } });
    analyzed.forEach(i => i.isLcp = false);
    if (lcpIdx >= 0) analyzed[lcpIdx].isLcp = true;

    return new Response(JSON.stringify({
      url: target.toString(),
      pageScore: pageGrade.grade,
      pageScoreNum: pageGrade.num,
      totalImages: analyzed.length,
      totalOriginalSize: totalOriginal,
      totalOptimizedSize: totalOptimized,
      potentialSavingsPct: totalSavingsPct,
      cloudinaryEnabled: !!(CLOUD_NAME && API_KEY && API_SECRET),
      images: analyzed,
    }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'Unknown error';
    return new Response(JSON.stringify({ error: msg }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  }
});
