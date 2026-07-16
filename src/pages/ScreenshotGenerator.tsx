import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import { Camera, Download, Loader2, Globe, Zap, Shield, Layers, Smartphone, Code, ArrowRight, CheckCircle2, History, Trash2, X } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { toast } from 'sonner';

const FUNCTIONS_URL = `https://${import.meta.env.VITE_SUPABASE_PROJECT_ID}.supabase.co/functions/v1/screenshot`;

interface RecentShot {
  id: string;
  url: string;
  dataUrl: string;
  format: 'jpeg' | 'png' | 'webp';
  device: 'desktop' | 'tablet' | 'mobile';
  fullPage: boolean;
  createdAt: number;
}

const RECENT_KEY = 'screenshot_recent_v1';
const MAX_RECENT = 10;

const ScreenshotGenerator: React.FC = () => {
  const [url, setUrl] = useState('');
  const [fullPage, setFullPage] = useState(true);
  const [format, setFormat] = useState<'jpeg' | 'png' | 'webp'>('jpeg');
  const [device, setDevice] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [loading, setLoading] = useState(false);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [recent, setRecent] = useState<RecentShot[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(RECENT_KEY);
      if (raw) setRecent(JSON.parse(raw));
    } catch {}
  }, []);

  const persistRecent = (items: RecentShot[]) => {
    setRecent(items);
    try {
      localStorage.setItem(RECENT_KEY, JSON.stringify(items));
    } catch (e) {
      // Likely quota exceeded — trim and retry
      try {
        const trimmed = items.slice(0, 5);
        localStorage.setItem(RECENT_KEY, JSON.stringify(trimmed));
        setRecent(trimmed);
      } catch {}
    }
  };

  const blobToDataUrl = (blob: Blob): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });

  const dimensionMap = {
    desktop: { width: 1920, height: 1080 },
    tablet: { width: 1024, height: 768 },
    mobile: { width: 414, height: 896 },
  };

  const handleGenerate = async () => {
    if (!url.trim()) {
      toast.error('Please enter a website URL');
      return;
    }
    setLoading(true);
    setImageUrl(null);

    try {
      const dims = dimensionMap[device];
      const res = await fetch(FUNCTIONS_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({
          url: url.trim(),
          full_page: fullPage,
          format,
          width: dims.width,
          height: dims.height,
          quality: 90,
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Failed to generate screenshot' }));
        throw new Error(err.error || 'Failed to generate screenshot');
      }

      const blob = await res.blob();
      const objUrl = URL.createObjectURL(blob);
      setImageUrl(objUrl);

      // Save to recent gallery (as data URL so it persists)
      try {
        const dataUrl = await blobToDataUrl(blob);
        const shot: RecentShot = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          url: url.trim(),
          dataUrl,
          format,
          device,
          fullPage,
          createdAt: Date.now(),
        };
        persistRecent([shot, ...recent].slice(0, MAX_RECENT));
      } catch {}

      toast.success('Screenshot generated successfully!');
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = () => {
    if (!imageUrl) return;
    const a = document.createElement('a');
    a.href = imageUrl;
    a.download = `screenshot-${Date.now()}.${format}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const downloadRecent = (shot: RecentShot) => {
    const a = document.createElement('a');
    a.href = shot.dataUrl;
    let host = 'screenshot';
    try { host = new URL(shot.url).hostname.replace(/^www\./, ''); } catch {}
    a.download = `${host}-${shot.createdAt}.${shot.format}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const removeRecent = (id: string) => {
    persistRecent(recent.filter((r) => r.id !== id));
  };

  const clearRecent = () => {
    persistRecent([]);
    toast.success('Recent screenshots cleared');
  };

  const formatTimeAgo = (ts: number) => {
    const s = Math.floor((Date.now() - ts) / 1000);
    if (s < 60) return 'just now';
    if (s < 3600) return `${Math.floor(s / 60)}m ago`;
    if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
    return `${Math.floor(s / 86400)}d ago`;
  };

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: 'How do I take a screenshot of a website online?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Paste the website URL, click "Capture Screenshot", and download your image in seconds. No software install needed.',
        },
      },
      {
        '@type': 'Question',
        name: 'Is the website screenshot tool free?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes. You can capture screenshots of any public webpage for free without signing up.',
        },
      },
      {
        '@type': 'Question',
        name: 'Can I capture a full page screenshot?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes. Toggle the "Full Page" option to capture the entire scrollable page from top to bottom.',
        },
      },
      {
        '@type': 'Question',
        name: 'Which formats are supported?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'You can save screenshots as JPEG, PNG, or WebP, depending on your needs.',
        },
      },
      {
        '@type': 'Question',
        name: 'Can I capture mobile or tablet views?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes. Choose between desktop, tablet, and mobile viewports to see exactly how the site looks on different devices.',
        },
      },
    ],
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Helmet>
        <title>Website Screenshot Tool – Full Page Capture | Image Size Savior</title>
        <meta name="description" content="Capture full-page screenshots of any website online. Free, instant JPG/PNG/WebP captures at any resolution — no signup, no browser extension." />
        <link rel="canonical" href="https://image-size-pro.lovable.app/website-screenshot" />
        <meta property="og:title" content="Website Screenshot Tool – Full Page Capture | Image Size Savior" />
        <meta property="og:description" content="Capture full-page screenshots of any website online. Free, instant JPG/PNG/WebP captures at any resolution — no signup, no browser extension." />
        <meta property="og:url" content="https://image-size-pro.lovable.app/website-screenshot" />
        <meta property="og:type" content="website" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Website Screenshot Tool – Full Page Capture | Image Size Savior" />
        <meta name="twitter:description" content="Capture full-page screenshots of any website online. Free, instant JPG/PNG/WebP captures at any resolution — no signup, no browser extension." />
      </Helmet>

      <Header />

      <main className="flex-1">
        {/* Hero + Tool */}
        <section className="container max-w-5xl mx-auto px-4 pt-12 pb-10">
          <div className="text-center mb-8">
            <div className="inline-block px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold mb-4 border border-primary/20">
              <Camera className="inline w-3 h-3 mr-1 -mt-0.5" /> Powered by Apiflash
            </div>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold text-foreground tracking-tight leading-tight">
              Website Screenshot <span className="text-gradient">Online</span>
            </h1>
            <p className="mt-4 text-lg text-muted-foreground max-w-2xl mx-auto">
              Take a screenshot of any website in seconds. Capture full page, mobile or desktop views — free, fast, and pixel-perfect.
            </p>
          </div>

          {/* Tool card */}
          <div className="bg-card border border-border rounded-2xl p-6 md:p-8 shadow-sm">
            <div className="space-y-5">
              <div>
                <Label htmlFor="url" className="text-sm font-semibold mb-2 block">Website URL</Label>
                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="relative flex-1">
                    <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      id="url"
                      type="url"
                      placeholder="https://example.com"
                      value={url}
                      onChange={(e) => setUrl(e.target.value)}
                      className="pl-9 h-12"
                      onKeyDown={(e) => e.key === 'Enter' && !loading && handleGenerate()}
                    />
                  </div>
                  <Button onClick={handleGenerate} disabled={loading} size="lg" className="h-12 px-6">
                    {loading ? (
                      <><Loader2 className="w-4 h-4 animate-spin" /> Capturing...</>
                    ) : (
                      <><Camera className="w-4 h-4" /> Capture Screenshot</>
                    )}
                  </Button>
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-4">
                <div>
                  <Label className="text-sm font-medium mb-2 block">Device</Label>
                  <Select value={device} onValueChange={(v: 'desktop' | 'tablet' | 'mobile') => setDevice(v)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="desktop">Desktop (1920×1080)</SelectItem>
                      <SelectItem value="tablet">Tablet (1024×768)</SelectItem>
                      <SelectItem value="mobile">Mobile (414×896)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-sm font-medium mb-2 block">Format</Label>
                  <Select value={format} onValueChange={(v: 'jpeg' | 'png' | 'webp') => setFormat(v)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="jpeg">JPEG</SelectItem>
                      <SelectItem value="png">PNG</SelectItem>
                      <SelectItem value="webp">WebP</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-end">
                  <div className="flex items-center justify-between w-full h-10 px-3 rounded-md border border-input bg-background">
                    <Label htmlFor="full" className="text-sm font-medium cursor-pointer">Full Page</Label>
                    <Switch id="full" checked={fullPage} onCheckedChange={setFullPage} />
                  </div>
                </div>
              </div>
            </div>

            {/* Result */}
            {(loading || imageUrl) && (
              <div className="mt-8 pt-6 border-t border-border">
                {loading && (
                  <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                    <Loader2 className="w-8 h-8 animate-spin mb-3 text-primary" />
                    <p className="text-sm">Capturing screenshot... this may take a few seconds.</p>
                  </div>
                )}
                {imageUrl && !loading && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="font-semibold text-foreground">Your Screenshot</h3>
                      <Button onClick={handleDownload} variant="default" size="sm">
                        <Download className="w-4 h-4" /> Download
                      </Button>
                    </div>
                    <div className="rounded-lg overflow-hidden border border-border bg-muted/30 max-h-[600px] overflow-y-auto">
                      <img src={imageUrl} alt="Website screenshot preview" className="w-full h-auto" />
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Recent Screenshots Gallery */}
        {recent.length > 0 && (
          <section className="container max-w-5xl mx-auto px-4 pb-4">
            <div className="bg-card border border-border rounded-2xl p-6 md:p-8 shadow-sm">
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-2">
                  <History className="w-5 h-5 text-primary" />
                  <h2 className="text-xl font-bold text-foreground">Recent Screenshots</h2>
                  <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
                    {recent.length}/{MAX_RECENT}
                  </span>
                </div>
                <Button onClick={clearRecent} variant="ghost" size="sm" className="text-muted-foreground hover:text-destructive">
                  <Trash2 className="w-4 h-4" /> Clear all
                </Button>
              </div>
              <p className="text-sm text-muted-foreground mb-4">
                Your last {MAX_RECENT} captures are saved in your browser. Click any thumbnail to re-download instantly — no API call needed.
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                {recent.map((shot) => {
                  let host = shot.url;
                  try { host = new URL(shot.url).hostname.replace(/^www\./, ''); } catch {}
                  return (
                    <div
                      key={shot.id}
                      className="group relative rounded-lg overflow-hidden border border-border bg-muted/30 hover:border-primary/50 transition-colors"
                    >
                      <button
                        onClick={() => removeRecent(shot.id)}
                        className="absolute top-1.5 right-1.5 z-10 w-6 h-6 rounded-full bg-background/80 backdrop-blur-sm border border-border opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center hover:bg-destructive hover:text-destructive-foreground"
                        title="Remove from history"
                        aria-label="Remove screenshot"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => downloadRecent(shot)}
                        className="block w-full text-left"
                        title={`Download ${host}`}
                      >
                        <div className="aspect-video bg-background overflow-hidden">
                          <img
                            src={shot.dataUrl}
                            alt={`Screenshot of ${host}`}
                            loading="lazy"
                            className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-300"
                          />
                        </div>
                        <div className="p-2.5">
                          <p className="text-xs font-medium text-foreground truncate" title={shot.url}>{host}</p>
                          <div className="flex items-center justify-between mt-1">
                            <span className="text-[10px] text-muted-foreground">{formatTimeAgo(shot.createdAt)}</span>
                            <span className="text-[10px] uppercase font-semibold text-primary">{shot.format}</span>
                          </div>
                        </div>
                        <div className="absolute inset-0 bg-primary/0 group-hover:bg-primary/10 transition-colors flex items-center justify-center pointer-events-none">
                          <div className="opacity-0 group-hover:opacity-100 transition-opacity bg-background/95 backdrop-blur-sm rounded-full p-2 shadow-lg">
                            <Download className="w-4 h-4 text-primary" />
                          </div>
                        </div>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* Features */}
        <section className="container max-w-5xl mx-auto px-4 py-12">
          <h2 className="text-3xl md:text-4xl font-bold text-center text-foreground mb-3">Why Use Our Website Screenshot Tool?</h2>
          <p className="text-center text-muted-foreground mb-10 max-w-2xl mx-auto">
            Built for speed, accuracy and zero hassle. Whether you need one screenshot or hundreds, we've got you covered.
          </p>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              { icon: Zap, title: 'Lightning Fast', desc: 'Powered by Apiflash. Most screenshots are ready in under 5 seconds.' },
              { icon: Layers, title: 'Full Page Capture', desc: 'Grab the entire scrollable webpage in one image — header to footer.' },
              { icon: Smartphone, title: 'Multi-Device Views', desc: 'Switch between desktop, tablet, and mobile viewports instantly.' },
              { icon: Shield, title: 'Free & Private', desc: 'No signup, no watermarks. Your URLs are never stored.' },
              { icon: Code, title: 'API Ready', desc: 'Built on a robust webpage screenshot API — perfect for developers.' },
              { icon: Download, title: 'Multiple Formats', desc: 'Download screenshots in JPEG, PNG or WebP at high quality.' },
            ].map((f) => (
              <div key={f.title} className="p-6 rounded-2xl bg-card border border-border hover:border-primary/40 transition-colors">
                <div className="w-12 h-12 rounded-xl gradient-primary flex items-center justify-center mb-4">
                  <f.icon className="w-6 h-6 text-primary-foreground" />
                </div>
                <h3 className="text-lg font-bold text-foreground mb-2">{f.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* How it works */}
        <section className="container max-w-5xl mx-auto px-4 py-12 bg-muted/30 rounded-3xl my-8">
          <h2 className="text-3xl md:text-4xl font-bold text-center text-foreground mb-10">How to Take a Screenshot of a Website</h2>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              { n: '1', title: 'Paste the URL', desc: 'Enter the full website address you want to capture into the input box above.' },
              { n: '2', title: 'Pick your settings', desc: 'Choose device view, image format, and full page or visible area only.' },
              { n: '3', title: 'Capture & download', desc: 'Click "Capture Screenshot" and download your image in seconds.' },
            ].map((s) => (
              <div key={s.n} className="text-center">
                <div className="w-14 h-14 rounded-full gradient-primary text-primary-foreground font-bold text-xl flex items-center justify-center mx-auto mb-4">
                  {s.n}
                </div>
                <h3 className="text-xl font-bold text-foreground mb-2">{s.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Use Cases */}
        <section className="container max-w-5xl mx-auto px-4 py-12">
          <h2 className="text-3xl md:text-4xl font-bold text-center text-foreground mb-10">Who Uses This Screenshot Tool?</h2>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              { title: 'Web Developers', desc: 'Capture client demos, document UI bugs, and share live previews without setup.' },
              { title: 'Marketers', desc: 'Build pitch decks, blog images, and competitor research with quick screen grabs.' },
              { title: 'SEO Experts', desc: 'Track SERP layouts, page changes, and competitor sites for audits and reports.' },
              { title: 'Designers', desc: 'Reference live websites and compare design implementations across devices.' },
              { title: 'Content Creators', desc: 'Add real website visuals to tutorials, YouTube thumbnails, and social posts.' },
              { title: 'Agencies', desc: 'Generate client-ready proof-of-work shots and progress updates in seconds.' },
            ].map((u) => (
              <div key={u.title} className="p-6 rounded-2xl bg-card border border-border">
                <CheckCircle2 className="w-6 h-6 text-primary mb-3" />
                <h3 className="text-lg font-bold text-foreground mb-2">{u.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{u.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* SEO Content */}
        <section className="container max-w-3xl mx-auto px-4 py-12 prose prose-sm md:prose-base dark:prose-invert">
          <h2 className="text-3xl font-bold text-foreground mb-4">The Easiest Way to Capture Full Page Screenshots</h2>
          <p className="text-muted-foreground leading-relaxed mb-4">
            Need a quick screenshot of a website? You're in the right place. Our free <strong>website screenshot online</strong> tool lets you capture any webpage in seconds — no extensions, no software, and no sign-up. Just paste the URL, click capture, and download.
          </p>
          <p className="text-muted-foreground leading-relaxed mb-4">
            Browser screenshots only show what fits on your screen. To <strong>capture full page screenshot</strong> from top to bottom, you usually need a paid tool or a complex script. We solve that. Toggle "Full Page" and we'll grab the entire scrollable page in one clean image.
          </p>
          <h3 className="text-2xl font-bold text-foreground mt-8 mb-3">Built on a Trusted Webpage Screenshot API</h3>
          <p className="text-muted-foreground leading-relaxed mb-4">
            This <strong>website screenshot tool</strong> is powered by Apiflash, one of the most reliable <strong>online webpage screenshot API</strong> services available. That means real Chrome rendering, fast capture times, and accurate output — including modern CSS, fonts, and lazy-loaded images.
          </p>
          <h3 className="text-2xl font-bold text-foreground mt-8 mb-3">Screenshot Website Free, Without Limits</h3>
          <p className="text-muted-foreground leading-relaxed mb-4">
            You can <strong>screenshot website free</strong> right here. There are no watermarks, no email forms, and no hidden fees. Pick your device view (desktop, tablet, mobile), choose JPEG, PNG, or WebP, and download in one click.
          </p>
          <h3 className="text-2xl font-bold text-foreground mt-8 mb-3">Perfect for Modern Workflows</h3>
          <p className="text-muted-foreground leading-relaxed">
            From web developers documenting bugs to marketers building decks, the ability to <strong>take screenshot of website</strong> instantly is a daily essential. Our tool removes ads and cookie banners by default, so your captures stay clean and professional. Need to grab dozens of pages? Use the same simple flow — no learning curve required.
          </p>
        </section>

        {/* FAQ */}
        <section className="container max-w-3xl mx-auto px-4 py-12">
          <h2 className="text-3xl md:text-4xl font-bold text-center text-foreground mb-8">Frequently Asked Questions</h2>
          <Accordion type="single" collapsible className="w-full">
            <AccordionItem value="q1">
              <AccordionTrigger>How do I take a screenshot of a website online?</AccordionTrigger>
              <AccordionContent>
                Paste the website URL into the input above, choose your settings, and click "Capture Screenshot". Your image will be ready to download in seconds.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="q2">
              <AccordionTrigger>Is the website screenshot tool really free?</AccordionTrigger>
              <AccordionContent>
                Yes. You can capture screenshots of any public website for free, with no sign-up and no watermark.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="q3">
              <AccordionTrigger>Can I capture a full page screenshot?</AccordionTrigger>
              <AccordionContent>
                Absolutely. Turn on the "Full Page" toggle to capture the entire scrollable webpage from top to bottom in one image.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="q4">
              <AccordionTrigger>Which file formats can I download?</AccordionTrigger>
              <AccordionContent>
                You can save your screenshot as JPEG, PNG, or WebP — choose what works best for your project.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="q5">
              <AccordionTrigger>Can I capture mobile and tablet views?</AccordionTrigger>
              <AccordionContent>
                Yes. Switch between desktop (1920×1080), tablet (1024×768), and mobile (414×896) viewports to see exactly how a website renders on each device.
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </section>

        {/* CTA */}
        <section className="container max-w-4xl mx-auto px-4 py-16 text-center">
          <div className="rounded-3xl bg-gradient-to-br from-primary/10 via-primary/5 to-transparent border border-primary/20 p-8 md:p-12">
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-3">Ready to Capture Your First Screenshot?</h2>
            <p className="text-muted-foreground mb-6 max-w-xl mx-auto">
              Free forever. No sign-up. No software install. Just paste a URL and go.
            </p>
            <Button size="lg" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className="h-12 px-8">
              <Camera className="w-5 h-5" /> Capture Screenshot Now
            </Button>
            <div className="mt-8 flex flex-wrap justify-center gap-4 text-sm">
              <Link to="/converter" className="text-primary hover:underline inline-flex items-center gap-1">Image Converter <ArrowRight className="w-3 h-3" /></Link>
              <Link to="/background-remover" className="text-primary hover:underline inline-flex items-center gap-1">Background Remover <ArrowRight className="w-3 h-3" /></Link>
              <Link to="/image-to-text" className="text-primary hover:underline inline-flex items-center gap-1">Image to Text <ArrowRight className="w-3 h-3" /></Link>
              <Link to="/more-tools" className="text-primary hover:underline inline-flex items-center gap-1">All Tools <ArrowRight className="w-3 h-3" /></Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default ScreenshotGenerator;
