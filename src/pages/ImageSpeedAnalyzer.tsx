import React, { useState, useMemo } from 'react';
import { Helmet } from 'react-helmet-async';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Gauge, Loader2, Image as ImageIcon, Zap, TrendingDown, FileImage, Sparkles, Globe, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';

interface Variant { format: string; size: number; savings: number; }
interface ImageInfo {
  url: string;
  originalSize: number;
  format: string;
  isLcp?: boolean;
  variants?: Variant[];
  optimizedSize?: number;
  score?: string;
  scoreNum?: number;
  error?: string;
}
interface Report {
  url: string;
  pageScore: string;
  pageScoreNum: number;
  totalImages: number;
  totalOriginalSize: number;
  totalOptimizedSize: number;
  potentialSavingsPct: number;
  cloudinaryEnabled: boolean;
  images: ImageInfo[];
}

const formatBytes = (b?: number) => {
  if (!b || !Number.isFinite(b)) return '0 KB';
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / 1024 / 1024).toFixed(2)} MB`;
};
const safeNum = (n?: number) => (Number.isFinite(n) ? (n as number) : 0);

const gradeColor = (g: string) => {
  switch (g) {
    case 'A': return 'bg-green-500/15 text-green-600 border-green-500/30';
    case 'B': return 'bg-lime-500/15 text-lime-600 border-lime-500/30';
    case 'C': return 'bg-yellow-500/15 text-yellow-600 border-yellow-500/30';
    case 'D': return 'bg-orange-500/15 text-orange-600 border-orange-500/30';
    default: return 'bg-red-500/15 text-red-600 border-red-500/30';
  }
};

const GradeBadge = ({ grade, size = 'md' }: { grade: string; size?: 'sm' | 'md' | 'lg' }) => {
  const sz = size === 'lg' ? 'w-20 h-20 text-4xl' : size === 'sm' ? 'w-10 h-10 text-base' : 'w-14 h-14 text-2xl';
  return (
    <div className={`${sz} rounded-2xl border-2 flex items-center justify-center font-extrabold ${gradeColor(grade)}`}>
      {grade}
    </div>
  );
};

const ImageSpeedAnalyzer = () => {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState<Report | null>(null);

  const analyze = async () => {
    if (!url.trim()) { toast.error('Please enter a website URL'); return; }
    setLoading(true);
    setReport(null);
    try {
      const projectId = import.meta.env.VITE_SUPABASE_PROJECT_ID;
      const res = await fetch(`https://${projectId}.supabase.co/functions/v1/image-speed-analyzer`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json', 
          'apikey': import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`
        },
        body: JSON.stringify({ url: url.trim(), maxImages: 15 }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Analysis failed');
      if (!data.images || data.images.length === 0) {
        toast.error(data.error || 'No images found on this page');
        return;
      }
      setReport(data);
      toast.success(`Analyzed ${data.totalImages} images`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Analysis failed');
    } finally {
      setLoading(false);
    }
  };

  const lcpImage = useMemo(() => report?.images.find(i => i.isLcp), [report]);
  const otherImages = useMemo(() => report?.images.filter(i => !i.isLcp) ?? [], [report]);

  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      { '@type': 'Question', name: 'What is image optimization?', acceptedAnswer: { '@type': 'Answer', text: 'Image optimization is the process of reducing image file size while preserving visual quality, using modern formats like WebP and AVIF and smart compression.' } },
      { '@type': 'Question', name: 'How to reduce image size?', acceptedAnswer: { '@type': 'Answer', text: 'Convert images to WebP or AVIF, apply quality compression, resize to display dimensions, and serve responsive images using srcset.' } },
      { '@type': 'Question', name: 'Why do images slow down websites?', acceptedAnswer: { '@type': 'Answer', text: 'Large unoptimized images delay the Largest Contentful Paint (LCP), waste bandwidth, and increase server response time, hurting page speed and SEO.' } },
    ],
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Helmet>
        <title>Image Speed Analyzer – Optimize Web Images | Image Size Savior</title>
        <meta name="description" content="Analyze website images for size, format & load impact. Get WebP/AVIF savings and LCP fixes in seconds — free online image performance tool." />
        <link rel="canonical" href="https://image-size-pro.lovable.app/image-speed-analyzer" />
        <meta property="og:title" content="Image Speed Analyzer – Optimize Web Images | Image Size Savior" />
        <meta property="og:description" content="Analyze website images for size, format & load impact. Get WebP/AVIF savings and LCP fixes in seconds — free online image performance tool." />
        <meta property="og:url" content="https://image-size-pro.lovable.app/image-speed-analyzer" />
        <meta property="og:type" content="website" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Image Speed Analyzer – Optimize Web Images | Image Size Savior" />
        <meta name="twitter:description" content="Analyze website images for size, format & load impact. Get WebP/AVIF savings and LCP fixes in seconds — free online image performance tool." />
      </Helmet>

      <Header />

      <main className="flex-1">
        <section className="container max-w-5xl mx-auto px-4 pt-16 pb-10 text-center">
          <div className="inline-block px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold mb-6 border border-primary/20">
            <Sparkles className="inline w-3 h-3 mr-1 -mt-0.5" /> Powered by Cloudinary
          </div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold text-foreground tracking-tight leading-tight">
            Image <span className="text-gradient">Speed Analyzer</span>
          </h1>
          <p className="mt-5 text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            Enter any website URL to scan its images, detect the LCP, and get instant compression recommendations with WebP & AVIF format comparisons.
          </p>

          <div className="mt-8 max-w-2xl mx-auto flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                value={url}
                onChange={e => setUrl(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && !loading && analyze()}
                placeholder="https://example.com"
                className="pl-9 h-12 text-base"
                disabled={loading}
              />
            </div>
            <Button size="lg" onClick={analyze} disabled={loading} className="h-12 px-8">
              {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Analyzing...</> : <><Gauge className="w-4 h-4" /> Analyze</>}
            </Button>
          </div>
          {!report && !loading && (
            <p className="mt-4 text-xs text-muted-foreground">Free • No signup • Real-time analysis</p>
          )}
        </section>

        {loading && (
          <section className="container max-w-5xl mx-auto px-4 pb-12">
            <Card>
              <CardContent className="py-16 text-center">
                <Loader2 className="w-10 h-10 animate-spin mx-auto text-primary mb-4" />
                <p className="text-muted-foreground">Fetching page, downloading images, running Cloudinary analysis...</p>
              </CardContent>
            </Card>
          </section>
        )}

        {report && (
          <section className="container max-w-5xl mx-auto px-4 pb-16 space-y-8">
            <Card className="overflow-hidden">
              <CardHeader className="border-b bg-muted/30">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Gauge className="w-5 h-5 text-primary" /> Page Performance Summary
                </CardTitle>
                <p className="text-xs text-muted-foreground truncate">{report.url}</p>
              </CardHeader>
              <CardContent className="p-6">
                <div className="grid md:grid-cols-4 gap-6 items-center">
                  <div className="flex flex-col items-center justify-center text-center">
                    <GradeBadge grade={report.pageScore} size="lg" />
                    <p className="mt-2 text-sm font-semibold">Page Score</p>
                  </div>
                  <div className="text-center md:text-left">
                    <div className="flex items-center gap-2 text-muted-foreground text-xs uppercase tracking-wide mb-1">
                      <ImageIcon className="w-3.5 h-3.5" /> Images
                    </div>
                    <div className="text-3xl font-bold">{report.totalImages}</div>
                    <p className="text-xs text-muted-foreground">analyzed</p>
                  </div>
                  <div className="text-center md:text-left">
                    <div className="flex items-center gap-2 text-muted-foreground text-xs uppercase tracking-wide mb-1">
                      <FileImage className="w-3.5 h-3.5" /> Total Weight
                    </div>
                    <div className="text-3xl font-bold">{formatBytes(report.totalOriginalSize)}</div>
                    <p className="text-xs text-muted-foreground">current size</p>
                  </div>
                  <div className="text-center md:text-left">
                    <div className="flex items-center gap-2 text-muted-foreground text-xs uppercase tracking-wide mb-1">
                      <TrendingDown className="w-3.5 h-3.5" /> Potential Savings
                    </div>
                    <div className="text-3xl font-bold text-green-600">{safeNum(report.potentialSavingsPct).toFixed(1)}%</div>
                    <p className="text-xs text-muted-foreground">≈ {formatBytes(safeNum(report.totalOriginalSize) - safeNum(report.totalOptimizedSize))}</p>
                  </div>
                </div>

                <div className="mt-8 space-y-3">
                  <div>
                    <div className="flex justify-between text-xs font-medium mb-1.5">
                      <span>Current</span><span>{formatBytes(report.totalOriginalSize)}</span>
                    </div>
                    <div className="h-3 rounded-full bg-muted overflow-hidden">
                      <div className="h-full bg-red-500/70" style={{ width: '100%' }} />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-xs font-medium mb-1.5">
                      <span>Optimized</span><span className="text-green-600">{formatBytes(report.totalOptimizedSize)}</span>
                    </div>
                    <div className="h-3 rounded-full bg-muted overflow-hidden">
                      <div className="h-full bg-green-500" style={{ width: `${safeNum(report.totalOriginalSize) > 0 ? Math.max(2, (safeNum(report.totalOptimizedSize) / safeNum(report.totalOriginalSize)) * 100) : 0}%` }} />
                    </div>
                  </div>
                </div>
                {!report.cloudinaryEnabled && (
                  <div className="mt-4 flex items-start gap-2 p-3 rounded-lg bg-yellow-500/10 text-yellow-700 text-xs border border-yellow-500/20">
                    <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                    Cloudinary is not configured — savings shown are estimates only.
                  </div>
                )}
              </CardContent>
            </Card>

            {lcpImage && (
              <Card>
                <CardHeader className="border-b">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <Zap className="w-5 h-5 text-primary" /> LCP Image (Largest Contentful Paint)
                    </CardTitle>
                    <Badge variant="outline">Critical for Page Speed</Badge>
                  </div>
                </CardHeader>
                <CardContent className="p-6">
                  <div className="grid md:grid-cols-[200px_1fr] gap-6">
                    <div className="space-y-3">
                      <div className="aspect-square rounded-lg overflow-hidden bg-muted border">
                        <img src={lcpImage.url} alt="LCP" className="w-full h-full object-cover" loading="lazy" />
                      </div>
                      <div className="flex items-center gap-3 justify-center">
                        <GradeBadge grade={lcpImage.score || 'C'} size="md" />
                        <div className="text-xs">
                          <div className="font-semibold uppercase">{lcpImage.format}</div>
                          <div className="text-muted-foreground">{formatBytes(lcpImage.originalSize)}</div>
                        </div>
                      </div>
                    </div>
                    <div>
                      <h4 className="font-semibold mb-3 text-sm">Format Comparison</h4>
                      <div className="space-y-2.5">
                        {(lcpImage.variants || []).map(v => (
                          <div key={v.format}>
                            <div className="flex justify-between text-xs mb-1">
                              <span className="font-mono uppercase font-semibold">{v.format}</span>
                              <span>
                                {formatBytes(v.size)}
                                {v.savings > 0 && <span className="text-green-600 ml-2">−{v.savings.toFixed(0)}%</span>}
                              </span>
                            </div>
                            <Progress value={Math.max(2, (v.size / lcpImage.originalSize) * 100)} className="h-2" />
                          </div>
                        ))}
                        {(!lcpImage.variants || lcpImage.variants.length === 0) && (
                          <p className="text-xs text-muted-foreground">No format variants available.</p>
                        )}
                      </div>
                      <div className="mt-4 p-3 rounded-lg bg-primary/5 text-xs border border-primary/20">
                        💡 Serve this image as <b>AVIF</b> or <b>WebP</b> with <code>fetchpriority="high"</code> to dramatically reduce LCP time.
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {otherImages.length > 0 && (
              <Card>
                <CardHeader className="border-b">
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <ImageIcon className="w-5 h-5 text-primary" /> Other Images ({otherImages.length})
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <Accordion type="multiple" className="w-full">
                    {otherImages.map((img, i) => {
                      const savings = img.originalSize > 0 && img.optimizedSize
                        ? ((img.originalSize - img.optimizedSize) / img.originalSize) * 100 : 0;
                      return (
                        <AccordionItem key={i} value={`item-${i}`} className="border-b last:border-0">
                          <AccordionTrigger className="px-6 hover:no-underline hover:bg-muted/30">
                            <div className="flex items-center gap-4 flex-1 text-left">
                              <div className="w-12 h-12 rounded-md bg-muted overflow-hidden flex-shrink-0 border">
                                {img.error ? <AlertCircle className="w-full h-full p-3 text-muted-foreground" /> :
                                  <img src={img.url} alt="" className="w-full h-full object-cover" loading="lazy" />}
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="text-xs truncate font-medium">{img.url.split('/').pop()?.split('?')[0] || img.url}</div>
                                <div className="text-xs text-muted-foreground flex gap-3 mt-0.5">
                                  <span className="uppercase font-mono">{img.format}</span>
                                  <span>{formatBytes(img.originalSize)}</span>
                                  {savings > 5 && <span className="text-green-600">−{savings.toFixed(0)}%</span>}
                                </div>
                              </div>
                              <GradeBadge grade={img.score || 'C'} size="sm" />
                            </div>
                          </AccordionTrigger>
                          <AccordionContent className="px-6 pb-4">
                            {img.error ? (
                              <p className="text-xs text-muted-foreground">Could not fetch this image.</p>
                            ) : (
                              <div className="space-y-2">
                                {(img.variants || []).map(v => (
                                  <div key={v.format}>
                                    <div className="flex justify-between text-xs mb-1">
                                      <span className="font-mono uppercase font-semibold">{v.format}</span>
                                      <span>
                                        {formatBytes(v.size)}
                                        {v.savings > 0 && <span className="text-green-600 ml-2">−{v.savings.toFixed(0)}%</span>}
                                      </span>
                                    </div>
                                    <Progress value={Math.max(2, (v.size / img.originalSize) * 100)} className="h-1.5" />
                                  </div>
                                ))}
                                <a href={img.url} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline inline-block mt-2">
                                  Open original →
                                </a>
                              </div>
                            )}
                          </AccordionContent>
                        </AccordionItem>
                      );
                    })}
                  </Accordion>
                </CardContent>
              </Card>
            )}
          </section>
        )}

        <section className="container max-w-3xl mx-auto px-4 pb-16">
          <article className="prose prose-sm dark:prose-invert max-w-none">
            <h2>Why Image Optimization Matters for Website Speed</h2>
            <p>Images typically account for over 50% of a webpage's total weight. Unoptimized images are the #1 cause of slow page loads, poor Core Web Vitals scores, and lost search rankings. Our <strong>Image Speed Analyzer</strong> scans every image on your page, identifies the Largest Contentful Paint (LCP) image, and shows exactly how much weight you can save by switching to modern formats like WebP and AVIF.</p>

            <h2>How the Image Speed Analyzer Works</h2>
            <ol>
              <li>Enter your website URL above</li>
              <li>We fetch the page and extract all <code>&lt;img&gt;</code>, <code>&lt;source&gt;</code>, and Open Graph images</li>
              <li>Each image is analyzed via the Cloudinary API for size, format, and compression potential</li>
              <li>You get a complete dashboard with grades, savings estimates, and format comparisons</li>
            </ol>

            <h2>Frequently Asked Questions</h2>
            <h3>What is image optimization?</h3>
            <p>Image optimization reduces file size while preserving visual quality through modern formats (WebP, AVIF), smart compression, and responsive sizing.</p>
            <h3>How do I reduce image size on my website?</h3>
            <p>Convert to WebP or AVIF, compress with quality 75–85, resize to display dimensions, and use <code>srcset</code> to serve responsive variants.</p>
            <h3>Why do images slow down websites?</h3>
            <p>Large unoptimized images delay the LCP, consume mobile bandwidth, and block rendering — directly hurting page speed scores and SEO rankings.</p>
          </article>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default ImageSpeedAnalyzer;
