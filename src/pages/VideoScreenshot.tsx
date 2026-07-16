import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from '@/components/ui/accordion';
import {
  Upload,
  Camera,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Download,
  Trash2,
  Image as ImageIcon,
  Shield,
  Zap,
  Sparkles,
  Film,
  MousePointerClick,
  Save,
} from 'lucide-react';
import { toast } from 'sonner';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';

interface Shot {
  id: string;
  time: number;
  url: string;
  blob: Blob;
  width: number;
  height: number;
}

const formatTime = (t: number) => {
  if (!isFinite(t)) return '0:00';
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
};

const formatSize = (b: number) => {
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / 1024 / 1024).toFixed(2)} MB`;
};

const VideoScreenshot: React.FC = () => {
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const [shots, setShots] = useState<Shot[]>([]);
  const [format, setFormat] = useState<'png' | 'jpeg'>('png');
  const [isDragging, setIsDragging] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (videoUrl) URL.revokeObjectURL(videoUrl);
      shots.forEach((s) => URL.revokeObjectURL(s.url));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleFile = useCallback((file: File) => {
    if (!file.type.startsWith('video/')) {
      toast.error('Please upload a valid video file');
      return;
    }
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    shots.forEach((s) => URL.revokeObjectURL(s.url));
    setShots([]);
    setVideoFile(file);
    setVideoUrl(URL.createObjectURL(file));
    setCurrent(0);
    setDuration(0);
    setIsPlaying(false);
    toast.success(`Loaded ${file.name}`);
  }, [videoUrl, shots]);

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const f = e.dataTransfer.files?.[0];
    if (f) handleFile(f);
  };

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) { v.play(); setIsPlaying(true); }
    else { v.pause(); setIsPlaying(false); }
  };

  const stepFrame = (dir: 1 | -1) => {
    const v = videoRef.current;
    if (!v) return;
    v.pause();
    setIsPlaying(false);
    // approximate frame step at 1/30s
    v.currentTime = Math.max(0, Math.min(v.duration, v.currentTime + dir * (1 / 30)));
  };

  const seek = (t: number) => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = t;
  };

  const capture = async () => {
    const v = videoRef.current;
    if (!v) return;
    const canvas = document.createElement('canvas');
    canvas.width = v.videoWidth;
    canvas.height = v.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
    const mime = format === 'png' ? 'image/png' : 'image/jpeg';
    const quality = format === 'jpeg' ? 0.95 : undefined;
    canvas.toBlob((blob) => {
      if (!blob) return;
      const shot: Shot = {
        id: Math.random().toString(36).slice(2),
        time: v.currentTime,
        url: URL.createObjectURL(blob),
        blob,
        width: canvas.width,
        height: canvas.height,
      };
      setShots((prev) => [shot, ...prev]);
      toast.success('Screenshot captured');
    }, mime, quality);
  };

  const downloadShot = (s: Shot) => {
    const ext = s.blob.type === 'image/png' ? 'png' : 'jpg';
    const name = `${(videoFile?.name || 'video').replace(/\.[^.]+$/, '')}-${formatTime(s.time).replace(':', '_')}.${ext}`;
    saveAs(s.blob, name);
  };

  const removeShot = (id: string) => {
    setShots((prev) => {
      const r = prev.find((s) => s.id === id);
      if (r) URL.revokeObjectURL(r.url);
      return prev.filter((s) => s.id !== id);
    });
  };

  const downloadAll = async () => {
    if (shots.length === 0) return;
    const zip = new JSZip();
    const base = (videoFile?.name || 'video').replace(/\.[^.]+$/, '');
    shots.forEach((s, i) => {
      const ext = s.blob.type === 'image/png' ? 'png' : 'jpg';
      zip.file(`${base}-${String(i + 1).padStart(3, '0')}-${formatTime(s.time).replace(':', '_')}.${ext}`, s.blob);
    });
    const content = await zip.generateAsync({ type: 'blob' });
    saveAs(content, `${base}-screenshots.zip`);
  };

  const resetAll = () => {
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    shots.forEach((s) => URL.revokeObjectURL(s.url));
    setVideoUrl(null);
    setVideoFile(null);
    setShots([]);
    setIsPlaying(false);
    setCurrent(0);
    setDuration(0);
  };

  const faqs = [
    {
      q: 'Is this video screenshot tool free?',
      a: 'Yes, 100% free with no limits, no watermarks, and no sign-up required.',
    },
    {
      q: 'Are my videos uploaded to a server?',
      a: 'No. Everything runs locally in your browser. Your video never leaves your device — fully private.',
    },
    {
      q: 'Which video formats are supported?',
      a: 'Any format your browser can play: MP4, MOV, WEBM, AVI (with codec support), MKV and more.',
    },
    {
      q: 'What quality are the screenshots?',
      a: 'Screenshots are captured at the video’s native resolution with no quality loss for PNG.',
    },
    {
      q: 'Can I download all screenshots at once?',
      a: 'Yes — use the “Download All (ZIP)” button to grab every captured frame in a single file.',
    },
  ];

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'Video Screenshot Tool',
    applicationCategory: 'MultimediaApplication',
    operatingSystem: 'Any',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    description:
      'Capture perfect screenshots from any video frame online for free. Browser-based, private, no watermark.',
  };
  const faqLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Helmet>
        <title>Video Screenshot Tool – Capture Frames Free | Image Size Savior</title>
        <meta name="description" content="Capture screenshots from any video at native resolution. Free online video frame grabber with PNG/JPG export and bulk ZIP — no signup." />
        <link rel="canonical" href="https://image-size-pro.lovable.app/video-screenshot" />
        <meta property="og:title" content="Video Screenshot Tool – Capture Frames Free | Image Size Savior" />
        <meta property="og:description" content="Capture screenshots from any video at native resolution. Free online video frame grabber with PNG/JPG export and bulk ZIP — no signup." />
        <meta property="og:url" content="https://image-size-pro.lovable.app/video-screenshot" />
        <meta property="og:type" content="website" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Video Screenshot Tool – Capture Frames Free | Image Size Savior" />
        <meta name="twitter:description" content="Capture screenshots from any video at native resolution. Free online video frame grabber with PNG/JPG export and bulk ZIP — no signup." />
      </Helmet>
      <Header />

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-b from-primary/10 via-background to-background pointer-events-none" />
          <div className="container max-w-5xl mx-auto px-4 pt-16 pb-10 text-center relative">
            <div className="inline-flex items-center px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold mb-6 border border-primary/20">
              <Sparkles className="w-3 h-3 mr-1.5" /> Free • No Watermark • 100% Private
            </div>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight">
              Capture Perfect Screenshots <br className="hidden md:block" />
              From <span className="text-gradient">Any Video</span>
            </h1>
            <p className="mt-5 text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
              Upload a video, scrub to the perfect frame, and download high‑quality PNG or JPG images
              instantly. Works for MP4, MOV, WEBM and more — all in your browser.
            </p>
            {!videoUrl && (
              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <Button size="lg" onClick={() => inputRef.current?.click()} className="gap-2">
                  <Upload className="w-4 h-4" /> Upload Video
                </Button>
              </div>
            )}
          </div>
        </section>

        {/* Tool */}
        <section className="container max-w-5xl mx-auto px-4 pb-10">
          <input
            ref={inputRef}
            type="file"
            accept="video/*"
            className="hidden"
            onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
          />

          {!videoUrl ? (
            <div
              onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={onDrop}
              onClick={() => inputRef.current?.click()}
              className={`group relative cursor-pointer rounded-2xl border-2 border-dashed transition-all duration-300 p-12 md:p-16 text-center bg-card/60 backdrop-blur
                ${isDragging ? 'border-primary bg-primary/5 glow-primary' : 'border-border hover:border-primary/50'}`}
            >
              <div className="w-20 h-20 mx-auto rounded-2xl gradient-primary flex items-center justify-center mb-5 group-hover:scale-105 transition-transform">
                <Upload className="w-9 h-9 text-primary-foreground" />
              </div>
              <p className="text-xl font-semibold">Drop your video here or click to upload</p>
              <p className="text-sm text-muted-foreground mt-2">
                Supports MP4, MOV, WEBM, AVI, MKV • Processed locally in your browser
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Player */}
              <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-sm">
                <div className="bg-black flex items-center justify-center">
                  <video
                    ref={videoRef}
                    src={videoUrl}
                    className="w-full max-h-[60vh]"
                    onLoadedMetadata={(e) => setDuration((e.target as HTMLVideoElement).duration)}
                    onTimeUpdate={(e) => setCurrent((e.target as HTMLVideoElement).currentTime)}
                    onPlay={() => setIsPlaying(true)}
                    onPause={() => setIsPlaying(false)}
                    onClick={togglePlay}
                    playsInline
                  />
                </div>

                <div className="p-4 md:p-5 space-y-4">
                  {/* Scrubber */}
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-mono text-muted-foreground w-12 text-right">
                      {formatTime(current)}
                    </span>
                    <Slider
                      value={[current]}
                      min={0}
                      max={duration || 0.0001}
                      step={0.01}
                      onValueChange={(v) => seek(v[0])}
                      className="flex-1"
                    />
                    <span className="text-xs font-mono text-muted-foreground w-12">
                      {formatTime(duration)}
                    </span>
                  </div>

                  {/* Controls */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <Button variant="outline" size="icon" onClick={() => stepFrame(-1)} title="Previous frame">
                        <SkipBack className="w-4 h-4" />
                      </Button>
                      <Button onClick={togglePlay} size="icon" title={isPlaying ? 'Pause' : 'Play'}>
                        {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                      </Button>
                      <Button variant="outline" size="icon" onClick={() => stepFrame(1)} title="Next frame">
                        <SkipForward className="w-4 h-4" />
                      </Button>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="flex rounded-md border border-border overflow-hidden text-xs">
                        <button
                          onClick={() => setFormat('png')}
                          className={`px-3 py-2 font-semibold transition-colors ${format === 'png' ? 'bg-primary text-primary-foreground' : 'bg-card hover:bg-muted'}`}
                        >
                          PNG
                        </button>
                        <button
                          onClick={() => setFormat('jpeg')}
                          className={`px-3 py-2 font-semibold transition-colors ${format === 'jpeg' ? 'bg-primary text-primary-foreground' : 'bg-card hover:bg-muted'}`}
                        >
                          JPG
                        </button>
                      </div>
                      <Button onClick={capture} className="gap-2">
                        <Camera className="w-4 h-4" /> Capture Screenshot
                      </Button>
                    </div>
                  </div>

                  {/* Meta */}
                  {videoFile && (
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground pt-1 border-t border-border">
                      <span className="truncate max-w-xs"><Film className="inline w-3 h-3 mr-1 -mt-0.5" /> {videoFile.name}</span>
                      <span>{formatSize(videoFile.size)}</span>
                      {videoRef.current?.videoWidth ? (
                        <span>{videoRef.current.videoWidth}×{videoRef.current.videoHeight}</span>
                      ) : null}
                      <button onClick={resetAll} className="ml-auto text-destructive hover:underline">
                        Remove video
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Shots gallery */}
              {shots.length > 0 && (
                <div className="rounded-2xl border border-border bg-card p-5">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-lg font-bold flex items-center gap-2">
                      <ImageIcon className="w-5 h-5 text-primary" /> Captured Screenshots ({shots.length})
                    </h2>
                    <div className="flex items-center gap-2">
                      <Button variant="outline" size="sm" onClick={() => { shots.forEach(s => URL.revokeObjectURL(s.url)); setShots([]); }}>
                        <Trash2 className="w-4 h-4 mr-1" /> Clear
                      </Button>
                      <Button size="sm" onClick={downloadAll}>
                        <Download className="w-4 h-4 mr-1" /> Download All (ZIP)
                      </Button>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                    {shots.map((s) => (
                      <div key={s.id} className="group relative rounded-lg overflow-hidden border border-border bg-muted">
                        <img src={s.url} alt={`Screenshot at ${formatTime(s.time)}`} className="w-full aspect-video object-cover" loading="lazy" />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-2 gap-1.5">
                          <div className="flex gap-1.5">
                            <Button size="sm" className="flex-1 h-8 text-xs" onClick={() => downloadShot(s)}>
                              <Save className="w-3 h-3 mr-1" /> Save
                            </Button>
                            <Button size="sm" variant="destructive" className="h-8 px-2" onClick={() => removeShot(s.id)}>
                              <Trash2 className="w-3 h-3" />
                            </Button>
                          </div>
                        </div>
                        <span className="absolute top-1.5 left-1.5 text-[10px] font-mono bg-black/60 text-white px-1.5 py-0.5 rounded">
                          {formatTime(s.time)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Features */}
        <section className="container max-w-5xl mx-auto px-4 py-16">
          <h2 className="text-3xl md:text-4xl font-bold text-center mb-3">Why choose our tool</h2>
          <p className="text-center text-muted-foreground mb-10 max-w-xl mx-auto">
            Premium-quality screenshot capture without the friction.
          </p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[
              { icon: ImageIcon, title: 'High-Quality Output', desc: 'Capture at the video’s native resolution as crisp PNG or JPG.' },
              { icon: Sparkles, title: 'No Watermark', desc: 'Clean screenshots, every time. No branding, no logos.' },
              { icon: Zap, title: 'Lightning Fast', desc: 'Instant frame capture powered by your browser — no waiting.' },
              { icon: Shield, title: 'Private & Secure', desc: 'Videos are processed locally and never leave your device.' },
              { icon: MousePointerClick, title: 'Frame-Perfect', desc: 'Step frame-by-frame and capture the exact moment you need.' },
              { icon: Download, title: 'Bulk Download', desc: 'Save all captures as a single ZIP file with one click.' },
            ].map((f) => (
              <div key={f.title} className="p-6 rounded-2xl bg-card border border-border hover:border-primary/40 hover:shadow-lg hover:shadow-primary/5 transition-all">
                <div className="w-11 h-11 rounded-xl gradient-primary flex items-center justify-center mb-4">
                  <f.icon className="w-5 h-5 text-primary-foreground" />
                </div>
                <h3 className="font-bold mb-1.5">{f.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* How it works */}
        <section className="container max-w-5xl mx-auto px-4 py-16 border-t border-border">
          <h2 className="text-3xl md:text-4xl font-bold text-center mb-3">How it works</h2>
          <p className="text-center text-muted-foreground mb-10">Four simple steps from upload to download.</p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              { n: 1, title: 'Upload Video', desc: 'Drag and drop or pick a file from your device.' },
              { n: 2, title: 'Choose Frame', desc: 'Use the scrubber or step frame-by-frame.' },
              { n: 3, title: 'Capture', desc: 'Click capture to save the current frame.' },
              { n: 4, title: 'Download', desc: 'Get individual PNG/JPG or all as ZIP.' },
            ].map((s) => (
              <div key={s.n} className="p-6 rounded-2xl bg-card border border-border text-center">
                <div className="w-10 h-10 rounded-full gradient-primary text-primary-foreground font-bold flex items-center justify-center mx-auto mb-4">
                  {s.n}
                </div>
                <h3 className="font-bold mb-1.5">{s.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section className="container max-w-3xl mx-auto px-4 py-16 border-t border-border">
          <h2 className="text-3xl md:text-4xl font-bold text-center mb-8">Frequently asked questions</h2>
          <Accordion type="single" collapsible className="w-full">
            {faqs.map((f, i) => (
              <AccordionItem key={i} value={`item-${i}`}>
                <AccordionTrigger className="text-left">{f.q}</AccordionTrigger>
                <AccordionContent className="text-muted-foreground">{f.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default VideoScreenshot;
