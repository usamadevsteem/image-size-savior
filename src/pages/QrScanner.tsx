import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import jsQR from 'jsqr';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { toast } from 'sonner';
import {
  QrCode,
  Upload,
  Camera as CameraIcon,
  Copy,
  ExternalLink,
  Download,
  History,
  ScanLine,
  ImageIcon,
  Sparkles,
  ShieldCheck,
  Zap,
  Smartphone,
  Trash2,
} from 'lucide-react';

type QrKind = 'URL' | 'Email' | 'Phone' | 'SMS' | 'WiFi' | 'vCard' | 'Location' | 'Text';

interface ScanResult {
  raw: string;
  kind: QrKind;
  at: number;
}

const detectKind = (data: string): QrKind => {
  const d = data.trim();
  if (/^https?:\/\//i.test(d)) return 'URL';
  if (/^mailto:/i.test(d) || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d)) return 'Email';
  if (/^tel:/i.test(d)) return 'Phone';
  if (/^smsto:|^sms:/i.test(d)) return 'SMS';
  if (/^wifi:/i.test(d)) return 'WiFi';
  if (/^begin:vcard/i.test(d)) return 'vCard';
  if (/^geo:/i.test(d)) return 'Location';
  return 'Text';
};

const decodeImageFile = (file: File): Promise<string | null> =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) return resolve(null);
      ctx.drawImage(img, 0, 0);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const code = jsQR(imageData.data, imageData.width, imageData.height, { inversionAttempts: 'attemptBoth' });
      URL.revokeObjectURL(url);
      resolve(code?.data ?? null);
    };
    img.onerror = (e) => {
      URL.revokeObjectURL(url);
      reject(e);
    };
    img.src = url;
  });

const HISTORY_KEY = 'qr-scan-history';

const QrScannerPage: React.FC = () => {
  const [result, setResult] = useState<ScanResult | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [history, setHistory] = useState<ScanResult[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
    } catch {
      return [];
    }
  });
  const [cameraOn, setCameraOn] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const rafRef = useRef<number | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const persist = (list: ScanResult[]) => {
    setHistory(list);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(list.slice(0, 20)));
  };

  const handleResult = useCallback(
    (raw: string) => {
      const r: ScanResult = { raw, kind: detectKind(raw), at: Date.now() };
      setResult(r);
      const next = [r, ...history.filter((h) => h.raw !== raw)].slice(0, 20);
      persist(next);
      toast.success('QR code decoded');
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [history],
  );

  const scanFile = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      toast.error('Please upload a valid image file');
      return;
    }
    setPreview(URL.createObjectURL(file));
    try {
      const data = await decodeImageFile(file);
      if (data) handleResult(data);
      else toast.error('No QR code detected in image');
    } catch {
      toast.error('Could not read image');
    }
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files?.[0];
    if (f) scanFile(f);
  };

  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const item = Array.from(e.clipboardData?.items || []).find((i) => i.type.startsWith('image/'));
      const file = item?.getAsFile();
      if (file) scanFile(file);
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stopCamera = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraOn(false);
  }, []);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraOn(true);
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      const tick = () => {
        if (!videoRef.current || !ctx) {
          rafRef.current = requestAnimationFrame(tick);
          return;
        }
        const v = videoRef.current;
        if (v.readyState === v.HAVE_ENOUGH_DATA) {
          canvas.width = v.videoWidth;
          canvas.height = v.videoHeight;
          ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
          const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const code = jsQR(imgData.data, imgData.width, imgData.height, { inversionAttempts: 'dontInvert' });
          if (code?.data) {
            handleResult(code.data);
            stopCamera();
            return;
          }
        }
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    } catch {
      toast.error('Could not access camera. Grant permission and try again.');
    }
  };

  useEffect(() => () => stopCamera(), [stopCamera]);

  const copyResult = async () => {
    if (!result) return;
    await navigator.clipboard.writeText(result.raw);
    toast.success('Copied to clipboard');
  };

  const downloadResult = () => {
    if (!result) return;
    const blob = new Blob([result.raw], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `qr-result-${result.at}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const clearHistory = () => persist([]);

  const faqs = [
    {
      q: 'Is this QR code scanner free?',
      a: 'Yes, our QR code scanner is 100% free with no sign-up, no watermark, and no scan limits.',
    },
    {
      q: 'Does the scanner work on mobile?',
      a: 'Absolutely. The scanner is fully responsive and works with your phone or tablet camera on iOS and Android browsers.',
    },
    {
      q: 'What QR code types are supported?',
      a: 'URL, plain text, email, phone, SMS, WiFi, vCard contact, and geolocation QR codes are automatically detected.',
    },
    {
      q: 'Are my scans private?',
      a: 'Yes. QR decoding happens entirely in your browser — nothing is uploaded to a server.',
    },
  ];

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebApplication',
        name: 'QR Code Scanner Online',
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'Any',
        offers: { '@type': 'Offer', price: '0' },
        description:
          'Scan QR codes online for free using your camera or by uploading an image. Fast, secure and mobile-friendly.',
      },
      {
        '@type': 'FAQPage',
        mainEntity: faqs.map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a },
        })),
      },
    ],
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Helmet>
        <title>QR Code Scanner Online – Image or Camera | Image Size Savior</title>
        <meta name="description" content="Scan QR codes online from an uploaded image or your camera. Free, instant, browser-based QR reader — no app or signup required." />
        <link rel="canonical" href="https://image-size-pro.lovable.app/qr-scanner" />
        <meta property="og:title" content="QR Code Scanner Online – Image or Camera | Image Size Savior" />
        <meta property="og:description" content="Scan QR codes online from an uploaded image or your camera. Free, instant, browser-based QR reader — no app or signup required." />
        <meta property="og:url" content="https://image-size-pro.lovable.app/qr-scanner" />
        <meta property="og:type" content="website" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="QR Code Scanner Online – Image or Camera | Image Size Savior" />
        <meta name="twitter:description" content="Scan QR codes online from an uploaded image or your camera. Free, instant, browser-based QR reader — no app or signup required." />
      </Helmet>

      <Header />

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div className="absolute inset-0 -z-10 bg-gradient-to-br from-primary/10 via-background to-background" />
          <div className="absolute -top-24 -right-24 -z-10 h-72 w-72 rounded-full bg-primary/20 blur-3xl" />
          <div className="container mx-auto max-w-5xl px-4 py-16 md:py-24 text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-card/60 px-4 py-1.5 text-xs font-medium text-muted-foreground backdrop-blur">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              100% Free · No Sign-up · Private
            </div>
            <h1 className="mt-6 text-4xl md:text-6xl font-bold tracking-tight">
              QR Code Scanner{' '}
              <span className="bg-gradient-to-r from-primary to-purple-500 bg-clip-text text-transparent">
                Online
              </span>
            </h1>
            <p className="mt-5 text-base md:text-lg text-muted-foreground max-w-2xl mx-auto">
              Scan QR codes instantly using your camera or by uploading an image. No app required.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Button size="lg" onClick={() => document.getElementById('scanner')?.scrollIntoView({ behavior: 'smooth' })}>
                <ScanLine className="h-4 w-4" />
                Scan Now
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link to="/generate-qr">
                  <QrCode className="h-4 w-4" />
                  Generate QR
                </Link>
              </Button>
            </div>
          </div>
        </section>

        {/* Scanner */}
        <section id="scanner" className="container mx-auto max-w-6xl px-4 pb-16">
          <Card className="border-border/60 shadow-xl backdrop-blur">
            <div className="p-4 md:p-8">
              <Tabs defaultValue="image" onValueChange={(v) => v !== 'camera' && stopCamera()}>
                <TabsList className="grid grid-cols-2 w-full max-w-sm">
                  <TabsTrigger value="image" className="gap-2">
                    <ImageIcon className="h-4 w-4" /> Scan Image
                  </TabsTrigger>
                  <TabsTrigger value="camera" className="gap-2">
                    <CameraIcon className="h-4 w-4" /> Camera
                  </TabsTrigger>
                </TabsList>

                <div className="mt-6 grid gap-6 lg:grid-cols-2">
                  {/* Left */}
                  <div>
                    <TabsContent value="image" className="m-0">
                      <div
                        onDragOver={(e) => {
                          e.preventDefault();
                          setDragOver(true);
                        }}
                        onDragLeave={() => setDragOver(false)}
                        onDrop={onDrop}
                        onClick={() => fileInputRef.current?.click()}
                        className={`group relative flex min-h-[320px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center transition-all ${
                          dragOver
                            ? 'border-primary bg-primary/5'
                            : 'border-border hover:border-primary/60 hover:bg-muted/40'
                        }`}
                      >
                        {preview ? (
                          <img
                            src={preview}
                            alt="Uploaded QR preview"
                            loading="lazy"
                            className="max-h-48 rounded-lg object-contain shadow"
                          />
                        ) : (
                          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                            <Upload className="h-8 w-8" />
                          </div>
                        )}
                        <p className="mt-4 font-medium">Drag &amp; drop QR image here</p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          or paste with <kbd className="rounded border px-1">Ctrl</kbd> +{' '}
                          <kbd className="rounded border px-1">V</kbd>
                        </p>
                        <Button
                          type="button"
                          size="sm"
                          className="mt-4"
                          onClick={(e) => {
                            e.stopPropagation();
                            fileInputRef.current?.click();
                          }}
                        >
                          Browse File
                        </Button>
                        <p className="mt-3 text-[11px] text-muted-foreground">
                          PNG · JPG · JPEG · WEBP · GIF · BMP
                        </p>
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/png,image/jpeg,image/jpg,image/webp,image/gif,image/bmp"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) scanFile(f);
                            e.target.value = '';
                          }}
                        />
                      </div>
                    </TabsContent>

                    <TabsContent value="camera" className="m-0">
                      <div className="relative min-h-[320px] overflow-hidden rounded-2xl border bg-black/90">
                        <video
                          ref={videoRef}
                          playsInline
                          muted
                          className="h-full w-full object-cover"
                        />
                        {!cameraOn && (
                          <div className="absolute inset-0 flex flex-col items-center justify-center text-center text-white/90 p-6">
                            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/10 backdrop-blur">
                              <CameraIcon className="h-8 w-8" />
                            </div>
                            <p className="mt-4 font-medium">Use your camera to scan</p>
                            <p className="mt-1 text-xs text-white/60">
                              We&apos;ll ask permission — nothing is uploaded.
                            </p>
                            <Button className="mt-4" onClick={startCamera}>
                              <CameraIcon className="h-4 w-4" />
                              Start Camera
                            </Button>
                          </div>
                        )}
                        {cameraOn && (
                          <>
                            <div className="pointer-events-none absolute inset-8 rounded-2xl border-2 border-primary/80 shadow-[0_0_0_9999px_rgba(0,0,0,0.35)]" />
                            <Button
                              size="sm"
                              variant="secondary"
                              className="absolute bottom-3 right-3"
                              onClick={stopCamera}
                            >
                              Stop
                            </Button>
                          </>
                        )}
                      </div>
                    </TabsContent>
                  </div>

                  {/* Right — Result */}
                  <div className="flex flex-col rounded-2xl border bg-muted/20 p-6">
                    <div className="flex items-center justify-between">
                      <h2 className="text-lg font-semibold">Scanned Result</h2>
                      {result && (
                        <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                          {result.kind}
                        </span>
                      )}
                    </div>

                    <div className="mt-4 min-h-[120px] flex-1 rounded-xl border bg-background p-4 text-sm break-words">
                      {result ? (
                        <span>{result.raw}</span>
                      ) : (
                        <span className="text-muted-foreground">
                          Your decoded QR result will appear here.
                        </span>
                      )}
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                      <Button size="sm" variant="secondary" disabled={!result} onClick={copyResult}>
                        <Copy className="h-4 w-4" /> Copy
                      </Button>
                      {result?.kind === 'URL' && (
                        <Button size="sm" asChild>
                          <a href={result.raw} target="_blank" rel="noopener noreferrer">
                            <ExternalLink className="h-4 w-4" /> Open Link
                          </a>
                        </Button>
                      )}
                      <Button size="sm" variant="outline" disabled={!result} onClick={downloadResult}>
                        <Download className="h-4 w-4" /> Download
                      </Button>
                    </div>

                    <div className="mt-6">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-sm font-medium">
                          <History className="h-4 w-4 text-muted-foreground" /> Scan History
                        </div>
                        {history.length > 0 && (
                          <button
                            onClick={clearHistory}
                            className="text-xs text-muted-foreground hover:text-destructive inline-flex items-center gap-1"
                          >
                            <Trash2 className="h-3 w-3" /> Clear
                          </button>
                        )}
                      </div>
                      <div className="mt-2 max-h-40 space-y-1.5 overflow-auto pr-1">
                        {history.length === 0 && (
                          <p className="text-xs text-muted-foreground">No scans yet.</p>
                        )}
                        {history.map((h) => (
                          <button
                            key={h.at}
                            onClick={() => setResult(h)}
                            className="flex w-full items-center justify-between gap-3 rounded-lg border bg-background/60 px-3 py-2 text-left text-xs hover:bg-muted/60 transition"
                          >
                            <span className="truncate">{h.raw}</span>
                            <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[10px] uppercase text-muted-foreground">
                              {h.kind}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </Tabs>
            </div>
          </Card>

          {/* Features */}
          <div className="mt-14 grid gap-4 md:grid-cols-3">
            {[
              { icon: Zap, title: 'Instant decoding', desc: 'QR codes are decoded in your browser in milliseconds.' },
              { icon: ShieldCheck, title: 'Private by design', desc: 'Images never leave your device — 100% client-side.' },
              { icon: Smartphone, title: 'Works everywhere', desc: 'Desktop, tablet, and mobile with camera support.' },
            ].map((f) => (
              <Card key={f.title} className="p-6 hover:shadow-lg transition">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <f.icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 font-semibold">{f.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{f.desc}</p>
              </Card>
            ))}
          </div>

          {/* FAQ */}
          <section className="mt-16">
            <h2 className="text-2xl md:text-3xl font-bold text-center">Frequently Asked Questions</h2>
            <div className="mx-auto mt-8 max-w-3xl">
              <Accordion type="single" collapsible className="w-full">
                {faqs.map((f, i) => (
                  <AccordionItem key={i} value={`item-${i}`}>
                    <AccordionTrigger>{f.q}</AccordionTrigger>
                    <AccordionContent>{f.a}</AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </div>
          </section>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default QrScannerPage;
