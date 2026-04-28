// Apiflash proxy edge function for Website Screenshot Generator
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const apiKey = Deno.env.get('APIFLASH_ACCESS_KEY');
    if (!apiKey) {
      return new Response(JSON.stringify({ error: 'APIFLASH_ACCESS_KEY not configured' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const body = await req.json();
    const {
      url,
      full_page = true,
      format = 'jpeg',
      width = 1920,
      height = 1080,
      quality = 85,
      delay = 0,
      no_ads = true,
      no_cookie_banners = true,
    } = body || {};

    if (!url || typeof url !== 'string') {
      return new Response(JSON.stringify({ error: 'A valid url is required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Basic URL validation
    let target: URL;
    try {
      target = new URL(url.startsWith('http') ? url : `https://${url}`);
    } catch {
      return new Response(JSON.stringify({ error: 'Invalid URL' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const params = new URLSearchParams({
      access_key: apiKey,
      url: target.toString(),
      full_page: String(full_page),
      format,
      width: String(width),
      height: String(height),
      quality: String(quality),
      delay: String(delay),
      no_ads: String(no_ads),
      no_cookie_banners: String(no_cookie_banners),
      response_type: 'image',
      fresh: 'false',
    });

    const apiflashUrl = `https://api.apiflash.com/v1/urltoimage?${params.toString()}`;
    const resp = await fetch(apiflashUrl);

    if (!resp.ok) {
      const text = await resp.text();
      console.error('Apiflash error:', resp.status, text);
      return new Response(JSON.stringify({ error: `Apiflash error: ${resp.status}`, details: text }), {
        status: resp.status,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const arrayBuffer = await resp.arrayBuffer();
    const contentType = resp.headers.get('content-type') || (format === 'png' ? 'image/png' : 'image/jpeg');

    return new Response(arrayBuffer, {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': contentType },
    });
  } catch (err) {
    console.error('screenshot function error:', err);
    return new Response(JSON.stringify({ error: (err as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
