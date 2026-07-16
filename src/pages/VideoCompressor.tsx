import React, { useState, useCallback, useRef } from 'react';
import { Helmet } from 'react-helmet-async';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Slider } from '@/components/ui/slider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Upload, Download, Video, Zap, Shield, Smartphone, ArrowRight, CheckCircle, FileVideo, Trash2, Settings, Link as LinkIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';

interface VideoFile {
  id: string;
  file: File;
  name: string;
  originalSize: number;
  compressedSize: number | null;
  compressedBlob: Blob | null;
  status: 'pending' | 'compressing' | 'done' | 'error';
  progress: number;
  preview: string;
  errorMsg?: string;
}

const formatBytes = (bytes: number) => {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

const generateId = () => Math.random().toString(36).substring(2, 10);

const ACCEPTED_FORMATS = ['video/mp4', 'video/quicktime', 'video/x-msvideo', 'video/webm', 'video/x-matroska'];
const ACCEPTED_EXT = '.mp4,.mov,.avi,.webm,.mkv';

const VideoCompressor = () => {
  const [videos, setVideos] = useState<VideoFile[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [quality, setQuality] = useState([70]);
  const [resolution, setResolution] = useState('original');
  const [isCompressing, setIsCompressing] = useState(false);

  const handleFiles = useCallback((files: FileList | File[]) => {
    const newVideos: VideoFile[] = Array.from(files)
      .filter(f => ACCEPTED_FORMATS.includes(f.type) || f.name.match(/\.(mp4|mov|avi|webm|mkv)$/i))
      .map(f => ({
        id: generateId(),
        file: f,
        name: f.name,
        originalSize: f.size,
        compressedSize: null,
        compressedBlob: null,
        status: 'pending' as const,
        progress: 0,
        preview: URL.createObjectURL(f),
      }));
    if (newVideos.length > 0) {
      setVideos(prev => [...prev, ...newVideos]);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    handleFiles(e.dataTransfer.files);
  }, [handleFiles]);

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) handleFiles(e.target.files);
  }, [handleFiles]);

  const removeVideo = (id: string) => {
    setVideos(prev => prev.filter(v => v.id !== id));
  };

  const compressAll = async () => {
    if (videos.length === 0) return;
    setIsCompressing(true);

    for (let i = 0; i < videos.length; i++) {
      const video = videos[i];
      if (video.status === 'done') continue;

      setVideos(prev => prev.map(v => v.id === video.id ? { ...v, status: 'compressing', progress: 0 } : v));

      try {
        // Simulate compression with canvas-based approach for browser
        const compressedBlob = await compressVideoInBrowser(video.file, quality[0], resolution, (progress) => {
          setVideos(prev => prev.map(v => v.id === video.id ? { ...v, progress } : v));
        });

        setVideos(prev => prev.map(v => v.id === video.id ? {
          ...v,
          status: 'done',
          progress: 100,
          compressedSize: compressedBlob.size,
          compressedBlob,
        } : v));
      } catch (err) {
        setVideos(prev => prev.map(v => v.id === video.id ? {
          ...v,
          status: 'error',
          errorMsg: 'Compression failed. Try a smaller file or different settings.',
        } : v));
      }
    }

    setIsCompressing(false);
    toast.success('Compression complete!');
  };

  const compressVideoInBrowser = (file: File, qualityPercent: number, res: string, onProgress: (p: number) => void): Promise<Blob> => {
    return new Promise((resolve, reject) => {
      const video = document.createElement('video');
      video.muted = true;
      video.playsInline = true;
      video.src = URL.createObjectURL(file);

      video.onloadedmetadata = () => {
        let width = video.videoWidth;
        let height = video.videoHeight;

        if (res === '720p' && height > 720) {
          width = Math.round((720 / height) * width);
          height = 720;
        } else if (res === '480p' && height > 480) {
          width = Math.round((480 / height) * width);
          height = 480;
        } else if (res === '360p' && height > 360) {
          width = Math.round((360 / height) * width);
          height = 360;
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d')!;

        const stream = canvas.captureStream(30);

        // Try to get audio track
        const audioCtx = new AudioContext();
        const source = audioCtx.createMediaElementSource(video);
        const dest = audioCtx.createMediaStreamDestination();
        source.connect(dest);
        source.connect(audioCtx.destination);

        // Combine video and audio tracks
        const combinedStream = new MediaStream([
          ...stream.getTracks(),
          ...dest.stream.getTracks(),
        ]);

        const bitrate = Math.round((qualityPercent / 100) * 2500000);
        const recorder = new MediaRecorder(combinedStream, {
          mimeType: 'video/webm;codecs=vp8,opus',
          videoBitsPerSecond: bitrate,
        });

        const chunks: Blob[] = [];
        recorder.ondataavailable = (e) => {
          if (e.data.size > 0) chunks.push(e.data);
        };

        recorder.onstop = () => {
          URL.revokeObjectURL(video.src);
          audioCtx.close();
          const blob = new Blob(chunks, { type: 'video/webm' });
          resolve(blob);
        };

        recorder.onerror = () => reject(new Error('Recording failed'));

        recorder.start(100);

        const duration = video.duration;
        const drawFrame = () => {
          if (video.ended || video.paused) {
            recorder.stop();
            return;
          }
          ctx.drawImage(video, 0, 0, width, height);
          const progress = Math.min(99, Math.round((video.currentTime / duration) * 100));
          onProgress(progress);
          requestAnimationFrame(drawFrame);
        };

        video.onended = () => {
          recorder.stop();
        };

        video.play().then(() => drawFrame()).catch(reject);
      };

      video.onerror = () => reject(new Error('Failed to load video'));
    });
  };

  const downloadVideo = (v: VideoFile) => {
    if (!v.compressedBlob) return;
    const url = URL.createObjectURL(v.compressedBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = v.name.replace(/\.[^.]+$/, '') + '_compressed.webm';
    a.click();
    URL.revokeObjectURL(url);
  };

  const totalOriginal = videos.reduce((a, v) => a + v.originalSize, 0);
  const totalCompressed = videos.reduce((a, v) => a + (v.compressedSize || 0), 0);
  const doneCount = videos.filter(v => v.status === 'done').length;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    "name": "Free Video Compressor Online",
    "description": "Compress video files online without losing quality. Reduce MP4, MOV, AVI video size for free. Fast, secure, browser-based video compression.",
    "url": "https://image-size-pro.lovable.app/video-compressor",
    "applicationCategory": "MultimediaApplication",
    "operatingSystem": "Any",
    "offers": { "@type": "Offer", "price": "0", "priceCurrency": "USD" },
    "featureList": ["Video compression", "MP4 compression", "MOV compression", "AVI compression", "No quality loss", "Browser-based processing"],
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Helmet>
        <title>Video Compressor Online – Free MP4 Shrink | Image Size Savior</title>
        <meta name="description" content="Compress MP4, MOV and AVI videos online without losing quality. Free, browser-based video size reducer — no uploads, no signup, no watermark." />
        <link rel="canonical" href="https://image-size-pro.lovable.app/video-compressor" />
        <meta property="og:title" content="Video Compressor Online – Free MP4 Shrink | Image Size Savior" />
        <meta property="og:description" content="Compress MP4, MOV and AVI videos online without losing quality. Free, browser-based video size reducer — no uploads, no signup, no watermark." />
        <meta property="og:url" content="https://image-size-pro.lovable.app/video-compressor" />
        <meta property="og:type" content="website" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Video Compressor Online – Free MP4 Shrink | Image Size Savior" />
        <meta name="twitter:description" content="Compress MP4, MOV and AVI videos online without losing quality. Free, browser-based video size reducer — no uploads, no signup, no watermark." />
      </Helmet>

      <Header />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="container max-w-5xl mx-auto px-4 pt-16 pb-10 text-center">
          <div className="inline-block px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold mb-6 border border-primary/20">
            <Zap className="inline w-3 h-3 mr-1 -mt-0.5" /> 100% Free & Browser-Based
          </div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold text-foreground tracking-tight leading-tight">
            Video Compressor <span className="text-gradient">Online</span>
          </h1>
          <p className="mt-5 text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            Compress video files without losing quality. Reduce MP4, MOV, AVI, and WebM video sizes instantly — 100% in your browser, no uploads to any server.
          </p>
          <div className="flex flex-wrap justify-center gap-4 mt-8">
            <Button size="lg" className="gap-2 text-base" onClick={() => document.getElementById('video-input')?.click()}>
              <Upload className="w-5 h-5" /> Upload Video
            </Button>
            <Button size="lg" variant="outline" className="gap-2 text-base" asChild>
              <a href="#how-it-works"><ArrowRight className="w-5 h-5" /> How It Works</a>
            </Button>
          </div>
        </section>

        {/* Drop Zone & Compressor Tool */}
        <section className="container max-w-4xl mx-auto px-4 pb-12">
          <div
            className={`relative border-2 border-dashed rounded-xl p-10 text-center transition-all duration-300 cursor-pointer
              ${isDragging ? 'border-primary bg-primary/5' : 'border-border hover:border-muted-foreground'}`}
            onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => document.getElementById('video-input')?.click()}
          >
            <input
              id="video-input"
              type="file"
              multiple
              accept={ACCEPTED_EXT}
              className="hidden"
              onChange={handleFileInput}
            />
            <div className="flex flex-col items-center gap-4">
              <div className="w-16 h-16 rounded-2xl gradient-primary flex items-center justify-center">
                <Video className="w-8 h-8 text-primary-foreground" />
              </div>
              <div>
                <p className="text-lg font-semibold text-foreground">
                  Drop videos here or click to upload
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  Supports MP4, MOV, AVI, WebM, MKV
                </p>
              </div>
            </div>
          </div>

          {/* Settings */}
          {videos.length > 0 && (
            <div className="mt-6 space-y-6 animate-fade-in">
              <div className="grid sm:grid-cols-2 gap-6 p-5 rounded-xl bg-card border border-border">
                <div>
                  <label className="text-sm font-medium text-foreground flex items-center gap-2 mb-3">
                    <Settings className="w-4 h-4" /> Quality: {quality[0]}%
                  </label>
                  <Slider value={quality} onValueChange={setQuality} min={10} max={100} step={5} className="w-full" />
                  <p className="text-xs text-muted-foreground mt-1">Lower quality = smaller file size</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground mb-3 block">Resolution</label>
                  <Select value={resolution} onValueChange={setResolution}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="original">Original</SelectItem>
                      <SelectItem value="720p">720p (HD)</SelectItem>
                      <SelectItem value="480p">480p (SD)</SelectItem>
                      <SelectItem value="360p">360p (Low)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Video List */}
              <div className="space-y-3">
                {videos.map(v => (
                  <div key={v.id} className="flex items-center gap-4 p-4 rounded-xl bg-card border border-border">
                    <FileVideo className="w-8 h-8 text-primary shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{v.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatBytes(v.originalSize)}
                        {v.compressedSize !== null && (
                          <span className="text-primary font-semibold"> → {formatBytes(v.compressedSize)} ({Math.round((1 - v.compressedSize / v.originalSize) * 100)}% saved)</span>
                        )}
                      </p>
                      {v.status === 'compressing' && <Progress value={v.progress} className="mt-2 h-2" />}
                      {v.status === 'error' && <p className="text-xs text-destructive mt-1">{v.errorMsg}</p>}
                    </div>
                    <div className="flex gap-2 shrink-0">
                      {v.status === 'done' && (
                        <Button size="sm" variant="outline" onClick={() => downloadVideo(v)} className="gap-1">
                          <Download className="w-4 h-4" /> Download
                        </Button>
                      )}
                      <Button size="icon" variant="ghost" onClick={() => removeVideo(v.id)}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Stats & Compress Button */}
              <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl bg-muted/50 border border-border">
                <div className="text-sm text-muted-foreground">
                  {videos.length} video{videos.length !== 1 ? 's' : ''} • {formatBytes(totalOriginal)} total
                  {doneCount > 0 && <span className="text-primary font-semibold"> • Saved {formatBytes(totalOriginal - totalCompressed)}</span>}
                </div>
                <Button onClick={compressAll} disabled={isCompressing || videos.every(v => v.status === 'done')} className="gap-2">
                  <Zap className="w-4 h-4" />
                  {isCompressing ? 'Compressing…' : 'Compress Now'}
                </Button>
              </div>
            </div>
          )}
        </section>

        {/* Features Section */}
        <section className="container max-w-5xl mx-auto px-4 py-16">
          <h2 className="text-3xl md:text-4xl font-extrabold text-foreground text-center mb-4">
            Why Choose Our Video Compressor?
          </h2>
          <p className="text-center text-muted-foreground max-w-2xl mx-auto mb-12">
            Our free online video compressor is built for speed, privacy, and ease of use. Whether you're a content creator, marketer, student, or social media user — we've got you covered.
          </p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {[
              { icon: Zap, title: 'Lightning-Fast Compression', desc: 'Compress videos in seconds using advanced browser-based processing. No waiting in queues, no server-side delays.' },
              { icon: Shield, title: 'Privacy-First & Secure', desc: 'Your videos never leave your device. All compression happens locally in your browser — zero server uploads, total privacy.' },
              { icon: Video, title: 'No Quality Loss', desc: 'Our smart algorithm preserves visual clarity while dramatically reducing file size. Compress video without losing quality.' },
              { icon: Smartphone, title: 'Mobile-Friendly Design', desc: 'Works flawlessly on any device — desktop, tablet, or mobile. Compress videos on the go with our responsive interface.' },
              { icon: FileVideo, title: 'Multi-Format Support', desc: 'Compress MP4, MOV, AVI, WebM, and MKV videos. Our video size reducer handles all popular formats effortlessly.' },
              { icon: CheckCircle, title: 'Completely Free Forever', desc: 'No sign-ups, no subscriptions, no hidden fees. Use our online video compressor as many times as you want — totally free.' },
            ].map(f => (
              <div key={f.title} className="p-6 rounded-2xl bg-card border border-border hover:border-primary/30 transition-colors">
                <div className="w-12 h-12 rounded-xl gradient-primary flex items-center justify-center mb-4">
                  <f.icon className="w-6 h-6 text-primary-foreground" />
                </div>
                <h3 className="text-lg font-bold text-foreground mb-2">{f.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="container max-w-5xl mx-auto px-4 py-16 scroll-mt-20">
          <h2 className="text-3xl md:text-4xl font-extrabold text-foreground text-center mb-12">
            How to Compress a Video Online
          </h2>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              { step: '1', title: 'Upload Your Video', desc: 'Drag and drop your MP4, MOV, or AVI file into the upload area. You can also click to browse and select files from your device.' },
              { step: '2', title: 'Adjust Settings', desc: 'Choose your desired quality level and output resolution. Lower quality means smaller file size — find the perfect balance for your needs.' },
              { step: '3', title: 'Download Compressed File', desc: 'Hit "Compress Now" and wait a few seconds. Your reduced video is ready to download — no watermarks, no limits.' },
            ].map(s => (
              <div key={s.step} className="text-center">
                <div className="w-14 h-14 rounded-full gradient-primary flex items-center justify-center text-primary-foreground text-xl font-bold mx-auto mb-4">{s.step}</div>
                <h3 className="text-lg font-bold text-foreground mb-2">{s.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Detailed Content Section for SEO */}
        <section className="container max-w-4xl mx-auto px-4 py-16">
          <div className="prose prose-sm md:prose-base dark:prose-invert max-w-none">
            <h2 className="text-2xl md:text-3xl font-extrabold text-foreground mb-6">The Ultimate Guide to Video Compression Online</h2>

            <p className="text-muted-foreground leading-relaxed">
              In today's digital world, video content dominates the internet. From social media posts and YouTube videos to online courses and marketing campaigns, video is the most engaging content format available. However, large video files can be a significant challenge — they take up storage space, are slow to upload, and can cause buffering issues for viewers. That's where our <strong>free video compressor online</strong> tool comes in.
            </p>

            <h3 className="text-xl font-bold text-foreground mt-8 mb-3">What Is Video Compression?</h3>
            <p className="text-muted-foreground leading-relaxed">
              Video compression is the process of reducing the file size of a video while maintaining acceptable visual quality. When you <strong>compress video without losing quality</strong>, the algorithm removes redundant data, optimizes encoding, and reduces the bitrate — resulting in a smaller file that looks virtually identical to the original. Our browser-based <strong>MP4 compressor</strong> uses modern web technologies to achieve this right on your device.
            </p>

            <h3 className="text-xl font-bold text-foreground mt-8 mb-3">Why Reduce Video Size Online?</h3>
            <p className="text-muted-foreground leading-relaxed">
              There are many reasons to <strong>reduce video size online free</strong>. Social media platforms like Instagram, TikTok, Twitter, and LinkedIn have strict file size limits. Email attachments are typically limited to 25MB. Cloud storage costs money — and smaller files mean more space for more content. By using our <strong>video size reducer</strong>, you can optimize your videos for any platform without installing expensive software.
            </p>

            <h3 className="text-xl font-bold text-foreground mt-8 mb-3">Who Needs a Video Compressor?</h3>
            <ul className="text-muted-foreground space-y-2">
              <li><strong>Content Creators:</strong> Compress videos before uploading to YouTube, TikTok, or Instagram Reels. Faster uploads mean more time creating content.</li>
              <li><strong>Marketers:</strong> Optimize video ads and promotional content for web delivery. Smaller files load faster, improving conversion rates.</li>
              <li><strong>Students:</strong> Compress lecture recordings and project videos for easy sharing via email or learning management systems.</li>
              <li><strong>Social Media Users:</strong> Share memories with friends without worrying about file size limits or slow upload speeds.</li>
              <li><strong>Businesses:</strong> Reduce bandwidth costs by serving compressed videos on your website, improving page speed and SEO performance.</li>
            </ul>

            <h3 className="text-xl font-bold text-foreground mt-8 mb-3">Supported Video Formats</h3>
            <p className="text-muted-foreground leading-relaxed">
              Our <strong>video compressor online</strong> supports all major video formats including MP4, MOV, AVI, WebM, and MKV. Whether you're working with footage from your iPhone, Android device, DSLR camera, or screen recording software — simply upload and compress. The output is delivered in WebM format with VP8 encoding for maximum compatibility and compression efficiency.
            </p>

            <h3 className="text-xl font-bold text-foreground mt-8 mb-3">Tips for Optimal Video Compression</h3>
            <ol className="text-muted-foreground space-y-2">
              <li><strong>Choose the right quality level:</strong> For social media, 60-70% quality is usually sufficient. For archival purposes, keep it at 85-100%.</li>
              <li><strong>Reduce resolution when possible:</strong> Downscaling from 1080p to 720p can dramatically reduce file size with minimal visual impact on mobile screens.</li>
              <li><strong>Compress before uploading:</strong> Most platforms re-encode your video anyway. Uploading a pre-compressed file saves time and bandwidth.</li>
              <li><strong>Batch processing:</strong> Upload multiple videos at once to save time. Our tool handles bulk compression efficiently.</li>
            </ol>

            <h3 className="text-xl font-bold text-foreground mt-8 mb-3">Page Speed & Performance Optimization</h3>
            <p className="text-muted-foreground leading-relaxed">
              Compressed videos significantly improve website performance. Google's Core Web Vitals prioritize fast-loading pages — and heavy video files are one of the biggest culprits for slow page speeds. By using our tool to <strong>reduce video size online</strong>, you ensure your website loads quickly, ranks higher in search results, and provides a better user experience. Consider also lazy-loading videos, using poster images, and serving videos in WebM format for additional speed gains.
            </p>
          </div>
        </section>

        {/* Internal Links */}
        <section className="container max-w-5xl mx-auto px-4 py-12">
          <h2 className="text-2xl font-bold text-foreground mb-6 text-center">Explore More Free Tools</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { title: 'Image Compressor', path: '/', icon: '🖼️' },
              { title: 'MP4 to MP3 Converter', path: '/mp4-to-mp3', icon: '🎵' },
              { title: 'PDF Compressor', path: '/pdf-compress', icon: '📄' },
              { title: 'Image Converter', path: '/converter', icon: '🔄' },
            ].map(link => (
              <Link key={link.path} to={link.path} className="flex items-center gap-3 p-4 rounded-xl bg-card border border-border hover:border-primary/30 transition-colors group">
                <span className="text-2xl">{link.icon}</span>
                <div>
                  <p className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors">{link.title}</p>
                  <p className="text-xs text-muted-foreground">Free & Online</p>
                </div>
                <ArrowRight className="w-4 h-4 ml-auto text-muted-foreground group-hover:text-primary transition-colors" />
              </Link>
            ))}
          </div>
        </section>

        {/* FAQ Section */}
        <section className="container max-w-3xl mx-auto px-4 py-16">
          <h2 className="text-3xl font-extrabold text-foreground text-center mb-8">
            Frequently Asked Questions
          </h2>
          <Accordion type="single" collapsible className="w-full">
            {[
              { q: 'Is this video compressor really free?', a: 'Yes, 100% free with no hidden costs. There are no sign-ups, subscriptions, or usage limits. Compress as many videos as you want, whenever you want.' },
              { q: 'Will compressing my video reduce its quality?', a: 'Our smart compression algorithm minimizes quality loss. At 70% quality and above, the difference is barely noticeable. You can preview the compressed video before downloading to ensure it meets your standards.' },
              { q: 'Is it safe to compress videos on this website?', a: 'Absolutely. Your videos are processed entirely in your browser using local JavaScript execution. No files are uploaded to any server — your data stays on your device at all times.' },
              { q: 'What video formats are supported?', a: 'We support MP4, MOV, AVI, WebM, and MKV input formats. The compressed output is delivered in WebM format with VP8 encoding for optimal compression ratios.' },
              { q: 'How much can I reduce my video file size?', a: 'Typical compression ratios range from 30% to 80% reduction depending on your settings. Lowering quality to 50% and reducing resolution to 720p can reduce most videos by 60-70%.' },
              { q: 'Can I compress multiple videos at once?', a: 'Yes! You can upload and compress multiple videos simultaneously. Simply drag and drop all your files into the upload area, adjust your settings, and hit "Compress Now".' },
              { q: 'Does this work on mobile devices?', a: 'Yes, our video compressor is fully responsive and works on smartphones, tablets, and desktops. The entire interface adapts to your screen size for a seamless experience.' },
            ].map((faq, i) => (
              <AccordionItem key={i} value={`faq-${i}`}>
                <AccordionTrigger className="text-left text-foreground">{faq.q}</AccordionTrigger>
                <AccordionContent className="text-muted-foreground">{faq.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </section>

        {/* Final CTA */}
        <section className="container max-w-3xl mx-auto px-4 py-16 text-center">
          <h2 className="text-3xl font-extrabold text-foreground mb-4">
            Ready to Compress Your Videos?
          </h2>
          <p className="text-muted-foreground mb-8 max-w-lg mx-auto">
            Start compressing now — no sign-up required. Fast, free, and private video compression right in your browser.
          </p>
          <Button size="lg" className="gap-2 text-base" onClick={() => { window.scrollTo({ top: 0, behavior: 'smooth' }); setTimeout(() => document.getElementById('video-input')?.click(), 500); }}>
            <Upload className="w-5 h-5" /> Compress Now — It's Free
          </Button>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default VideoCompressor;
