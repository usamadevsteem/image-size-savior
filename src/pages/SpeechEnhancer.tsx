import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Upload, Download, Mic, Trash2, Loader2, Sparkles, Volume2, Wand2, Waves, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';

type Status = 'idle' | 'loading-ffmpeg' | 'processing' | 'done' | 'error';

interface Enhanced {
  name: string;
  originalSize: number;
  enhancedSize: number;
  url: string;
}

const ACCEPTED = ['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/x-wav', 'audio/wave', 'audio/aac', 'audio/x-aac', 'audio/mp4', 'audio/m4a'];

const formatBytes = (b: number) => {
  if (!b) return '0 B';
  const k = 1024, s = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(b) / Math.log(k));
  return parseFloat((b / Math.pow(k, i)).toFixed(1)) + ' ' + s[i];
};

const faqData = [
  { q: 'How does the AI Speech Enhancer work?', a: 'It runs a multi-stage audio pipeline directly in your browser using FFmpeg WebAssembly. The pipeline applies adaptive noise reduction (afftdn), a high-pass filter to remove rumble and echo tails, dynamic range compression for vocal clarity, and EBU R128 loudness normalization for a balanced, podcast-ready output.' },
  { q: 'Is my audio uploaded to any server?', a: 'No. 100% of the processing happens inside your browser using WebAssembly. Your files never leave your device, which makes this tool completely private and safe for confidential recordings.' },
  { q: 'Which audio formats are supported?', a: 'You can upload MP3, WAV, AAC, M4A and most common audio formats. The enhanced output is delivered as a high-quality MP3 file.' },
  { q: 'Will it remove background noise and echo?', a: 'Yes. The enhancer is tuned specifically for speech and removes background hiss, hum, room noise and reduces reverb/echo while keeping voices natural and intelligible.' },
  { q: 'Is the AI Speech Enhancer free?', a: 'Yes — it is completely free with no sign-up, no watermark, and no upload limits. Compete with Adobe Podcast Enhance and Cleanvoice AI right inside your browser.' },
];

const SpeechEnhancer = () => {
  const [file, setFile] = useState<File | null>(null);
  const [originalUrl, setOriginalUrl] = useState<string>('');
  const [status, setStatus] = useState<Status>('idle');
  const [progress, setProgress] = useState(0);
  const [enhanced, setEnhanced] = useState<Enhanced | null>(null);
  const [error, setError] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const ffmpegRef = useRef<any>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    return () => {
      if (enhanced?.url) URL.revokeObjectURL(enhanced.url);
      if (originalUrl) URL.revokeObjectURL(originalUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Draw waveform preview
  useEffect(() => {
    if (!originalUrl || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(originalUrl);
        const buf = await res.arrayBuffer();
        const AC = (window.AudioContext || (window as any).webkitAudioContext);
        const audioCtx = new AC();
        const decoded = await audioCtx.decodeAudioData(buf.slice(0));
        if (cancelled) return;

        const data = decoded.getChannelData(0);
        const w = canvas.width = canvas.clientWidth * window.devicePixelRatio;
        const h = canvas.height = 120 * window.devicePixelRatio;
        const step = Math.max(1, Math.floor(data.length / w));
        ctx.clearRect(0, 0, w, h);

        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, '#c084fc');
        grad.addColorStop(1, '#7c3aed');
        ctx.fillStyle = grad;

        for (let i = 0; i < w; i++) {
          let min = 1, max = -1;
          for (let j = 0; j < step; j++) {
            const v = data[i * step + j] || 0;
            if (v < min) min = v;
            if (v > max) max = v;
          }
          const y1 = ((1 + min) * h) / 2;
          const y2 = ((1 + max) * h) / 2;
          ctx.fillRect(i, y1, 1, Math.max(1, y2 - y1));
        }
        audioCtx.close();
      } catch (e) {
        console.warn('Waveform error', e);
      }
    })();
    return () => { cancelled = true; };
  }, [originalUrl]);

  const handleFiles = useCallback((files: FileList | File[]) => {
    const f = Array.from(files).find(
      f => ACCEPTED.includes(f.type) || /\.(mp3|wav|aac|m4a|ogg|flac)$/i.test(f.name)
    );
    if (!f) {
      setError('Please select a valid audio file (MP3, WAV, AAC, M4A).');
      return;
    }
    if (originalUrl) URL.revokeObjectURL(originalUrl);
    if (enhanced?.url) URL.revokeObjectURL(enhanced.url);
    setFile(f);
    setOriginalUrl(URL.createObjectURL(f));
    setEnhanced(null);
    setError('');
    setStatus('idle');
    setProgress(0);
  }, [originalUrl, enhanced]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    handleFiles(e.dataTransfer.files);
  }, [handleFiles]);

  const loadFFmpeg = async () => {
    if (ffmpegRef.current) return ffmpegRef.current;
    const { FFmpeg } = await import('@ffmpeg/ffmpeg');
    const { toBlobURL } = await import('@ffmpeg/util');
    const ffmpeg = new FFmpeg();
    ffmpeg.on('progress', ({ progress: p }: any) => {
      setProgress(Math.round(Math.min(p * 100, 99)));
    });

    let loaded = false;
    try {
      const mt = 'https://unpkg.com/@ffmpeg/core-mt@0.12.6/dist/esm';
      await ffmpeg.load({
        coreURL: await toBlobURL(`${mt}/ffmpeg-core.js`, 'text/javascript'),
        wasmURL: await toBlobURL(`${mt}/ffmpeg-core.wasm`, 'application/wasm'),
        workerURL: await toBlobURL(`${mt}/ffmpeg-core.worker.js`, 'text/javascript'),
      });
      loaded = true;
    } catch (e) {
      console.warn('MT FFmpeg failed, falling back', e);
    }
    if (!loaded) {
      const st = 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/esm';
      await ffmpeg.load({
        coreURL: await toBlobURL(`${st}/ffmpeg-core.js`, 'text/javascript'),
        wasmURL: await toBlobURL(`${st}/ffmpeg-core.wasm`, 'application/wasm'),
      });
    }
    ffmpegRef.current = ffmpeg;
    return ffmpeg;
  };

  const handleEnhance = async () => {
    if (!file) return;
    setError('');
    setProgress(0);
    try {
      setStatus('loading-ffmpeg');
      const ffmpeg = await loadFFmpeg();
      setStatus('processing');

      const { fetchFile } = await import('@ffmpeg/util');
      const ext = file.name.split('.').pop()?.toLowerCase() || 'mp3';
      const inputName = `input.${ext}`;
      await ffmpeg.writeFile(inputName, await fetchFile(file));

      // Speech enhancement chain:
      // - highpass=80   : removes low rumble & room echo tails
      // - lowpass=12000 : removes high hiss above voice band
      // - afftdn        : adaptive FFT denoise (background noise)
      // - acompressor   : tame dynamics for clarity
      // - loudnorm      : EBU R128 volume normalization to -16 LUFS
      const filter = 'highpass=f=80,lowpass=f=12000,afftdn=nr=20:nf=-25,acompressor=threshold=-20dB:ratio=3:attack=20:release=250,loudnorm=I=-16:TP=-1.5:LRA=11';

      const code = await ffmpeg.exec([
        '-i', inputName,
        '-af', filter,
        '-ar', '44100',
        '-ac', '1',
        '-b:a', '192k',
        '-f', 'mp3',
        'output.mp3',
      ]);
      if (code !== 0) throw new Error('Enhancement failed (exit ' + code + ')');

      const data = await ffmpeg.readFile('output.mp3');
      const blob = new Blob([data], { type: 'audio/mpeg' });
      const url = URL.createObjectURL(blob);
      const outName = file.name.replace(/\.[^.]+$/, '') + '-enhanced.mp3';

      setEnhanced({ name: outName, originalSize: file.size, enhancedSize: blob.size, url });
      setStatus('done');
      setProgress(100);

      try {
        await ffmpeg.deleteFile(inputName);
        await ffmpeg.deleteFile('output.mp3');
      } catch { /* ignore */ }
    } catch (err: any) {
      console.error(err);
      ffmpegRef.current = null;
      setError(err?.message || 'Enhancement failed. Please try again.');
      setStatus('error');
    }
  };

  const handleReset = () => {
    if (enhanced?.url) URL.revokeObjectURL(enhanced.url);
    if (originalUrl) URL.revokeObjectURL(originalUrl);
    setFile(null);
    setOriginalUrl('');
    setEnhanced(null);
    setStatus('idle');
    setProgress(0);
    setError('');
  };

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqData.map(f => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };

  const softwareSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'AI Speech Enhancer',
    applicationCategory: 'MultimediaApplication',
    operatingSystem: 'Web Browser',
    description: 'Free AI Speech Enhancer that removes background noise and echo from audio recordings, 100% in your browser.',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Helmet>
        <title>AI Speech Enhancer – Remove Background Noise & Echo Free | ImageSizePro</title>
        <meta name="description" content="Free AI Speech Enhancer — remove background noise, echo and reverb from MP3, WAV & AAC recordings. Studio-quality voice clarity, 100% browser-based, no uploads." />
        <link rel="canonical" href="https://image-size-pro.lovable.app/speech-enhancer" />
        <meta property="og:title" content="AI Speech Enhancer – Remove Noise & Echo Free" />
        <meta property="og:description" content="Enhance speech recordings instantly. Remove background noise & echo with AI, 100% in your browser." />
        <meta property="og:url" content="https://image-size-pro.lovable.app/speech-enhancer" />
        <meta property="og:type" content="website" />
        <script type="application/ld+json">{JSON.stringify(softwareSchema)}</script>
        <script type="application/ld+json">{JSON.stringify(faqSchema)}</script>
      </Helmet>

      <Header />

      <main className="flex-1">
        {/* Hero / Tool */}
        <section className="relative overflow-hidden">
          {/* Purple gradient backdrop */}
          <div className="absolute inset-0 -z-10 bg-gradient-to-br from-[#1a0b2e] via-[#2d1259] to-[#7c3aed]" />
          <div className="absolute inset-0 -z-10 opacity-40 [background:radial-gradient(circle_at_20%_20%,#a855f7_0%,transparent_45%),radial-gradient(circle_at_80%_60%,#6366f1_0%,transparent_45%)]" />

          <div className="container max-w-5xl mx-auto px-4 pt-16 pb-24 text-center">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-white/90 text-xs font-semibold mb-6 animate-fade-in">
              <Sparkles className="w-3.5 h-3.5" /> AI-powered • 100% Private
            </div>
            <h1 className="text-4xl md:text-6xl lg:text-7xl font-extrabold text-white tracking-tight leading-[1.05] animate-fade-in">
              Enhance <span className="bg-gradient-to-r from-fuchsia-300 via-purple-200 to-indigo-200 bg-clip-text text-transparent">Speech</span>
            </h1>
            <p className="mt-5 text-lg md:text-xl text-purple-100/80 max-w-xl mx-auto animate-fade-in">
              Remove background noise and echo
            </p>

            {/* Glass card */}
            <div className="mt-10 mx-auto max-w-3xl rounded-3xl bg-white/10 backdrop-blur-xl border border-white/20 shadow-[0_20px_60px_-15px_rgba(124,58,237,0.6)] p-6 md:p-8 animate-scale-in">
              {!file && (
                <div
                  onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`cursor-pointer rounded-2xl border-2 border-dashed transition-all duration-300 p-10 md:p-14 text-center
                    ${isDragging ? 'border-fuchsia-300 bg-white/10 scale-[1.01]' : 'border-white/30 hover:border-white/60 hover:bg-white/5'}`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="audio/*,.mp3,.wav,.aac,.m4a"
                    className="hidden"
                    onChange={(e) => e.target.files && handleFiles(e.target.files)}
                  />
                  <div className="mx-auto w-16 h-16 rounded-2xl bg-gradient-to-br from-fuchsia-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-purple-900/50 mb-5">
                    <Upload className="w-8 h-8 text-white" />
                  </div>
                  <p className="text-white font-semibold text-lg">Drop your audio here or click to upload</p>
                  <p className="text-purple-200/70 text-sm mt-2">MP3 • WAV • AAC • M4A — up to any size</p>
                </div>
              )}

              {file && (
                <div className="text-left space-y-5 animate-fade-in">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-fuchsia-500 to-indigo-600 flex items-center justify-center shrink-0">
                        <Mic className="w-5 h-5 text-white" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-white font-semibold truncate">{file.name}</p>
                        <p className="text-purple-200/70 text-xs">{formatBytes(file.size)}</p>
                      </div>
                    </div>
                    <button
                      onClick={handleReset}
                      className="text-purple-200/70 hover:text-white transition-colors p-2 rounded-lg hover:bg-white/10"
                      aria-label="Remove file"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Waveform */}
                  <div className="rounded-xl bg-black/30 border border-white/10 p-3">
                    <canvas ref={canvasRef} className="w-full h-[120px] block" />
                  </div>

                  {/* Status / Action */}
                  {(status === 'loading-ffmpeg' || status === 'processing') && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-sm text-purple-100">
                        <span className="flex items-center gap-2">
                          <Loader2 className="w-4 h-4 animate-spin" />
                          {status === 'loading-ffmpeg' ? 'Loading AI engine…' : 'Enhancing speech…'}
                        </span>
                        <span>{progress}%</span>
                      </div>
                      <Progress value={progress} className="bg-white/10" />
                    </div>
                  )}

                  {error && (
                    <p className="text-rose-200 text-sm bg-rose-500/20 border border-rose-400/30 rounded-lg px-3 py-2">{error}</p>
                  )}

                  {status !== 'done' && (
                    <Button
                      onClick={handleEnhance}
                      disabled={status === 'loading-ffmpeg' || status === 'processing'}
                      className="w-full h-12 text-base font-semibold bg-gradient-to-r from-fuchsia-500 to-indigo-600 hover:from-fuchsia-400 hover:to-indigo-500 text-white border-0 shadow-lg shadow-purple-900/40 transition-all duration-300 hover:scale-[1.01]"
                    >
                      <Wand2 className="w-5 h-5 mr-2" />
                      Start Enhancing
                    </Button>
                  )}

                  {status === 'done' && enhanced && (
                    <div className="space-y-4 animate-fade-in">
                      {/* Before/After */}
                      <div className="grid md:grid-cols-2 gap-3">
                        <div className="rounded-xl bg-white/5 border border-white/10 p-3">
                          <p className="text-xs uppercase tracking-wider text-purple-200/70 mb-2">Before</p>
                          <audio src={originalUrl} controls className="w-full" />
                        </div>
                        <div className="rounded-xl bg-gradient-to-br from-fuchsia-500/20 to-indigo-500/20 border border-fuchsia-300/30 p-3">
                          <p className="text-xs uppercase tracking-wider text-fuchsia-200 mb-2 flex items-center gap-1">
                            <Sparkles className="w-3 h-3" /> After
                          </p>
                          <audio src={enhanced.url} controls className="w-full" />
                        </div>
                      </div>

                      <a
                        href={enhanced.url}
                        download={enhanced.name}
                        className="flex items-center justify-center gap-2 w-full h-12 rounded-md font-semibold bg-gradient-to-r from-emerald-400 to-teal-500 hover:from-emerald-300 hover:to-teal-400 text-white shadow-lg shadow-emerald-900/40 transition-all duration-300 hover:scale-[1.01]"
                      >
                        <Download className="w-5 h-5" />
                        Download Enhanced Audio ({formatBytes(enhanced.enhancedSize)})
                      </a>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Feature pills */}
            <div className="mt-10 flex flex-wrap items-center justify-center gap-3 text-sm text-purple-100/80">
              {[
                { i: Waves, t: 'Noise reduction' },
                { i: Volume2, t: 'Echo removal' },
                { i: Mic, t: 'Voice clarity' },
                { i: ShieldCheck, t: '100% private' },
              ].map(({ i: Icon, t }) => (
                <span key={t} className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/15">
                  <Icon className="w-4 h-4" /> {t}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="container max-w-5xl mx-auto px-4 py-20">
          <h2 className="text-3xl md:text-4xl font-bold text-foreground text-center mb-3">Studio-quality voice in one click</h2>
          <p className="text-muted-foreground text-center max-w-2xl mx-auto mb-12">
            A multi-stage AI pipeline cleans up your recordings the same way professional podcast engineers do — fully inside your browser.
          </p>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              { i: Waves, t: 'Adaptive Noise Reduction', d: 'FFT-based denoising removes background hum, hiss, fans and room noise without making voices sound robotic.' },
              { i: Volume2, t: 'Echo & Reverb Reduction', d: 'High-pass filtering and dynamic shaping suppress echo tails and small-room reverb for a tighter sound.' },
              { i: Mic, t: 'Voice Clarity Boost', d: 'Compression and EQ bring forward the speech frequencies, making every word crisp and intelligible.' },
            ].map(({ i: Icon, t, d }) => (
              <div key={t} className="rounded-2xl p-6 bg-card border border-border hover:border-primary/40 hover:shadow-lg hover:shadow-primary/5 transition-all">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-fuchsia-500 to-indigo-600 flex items-center justify-center mb-4">
                  <Icon className="w-6 h-6 text-white" />
                </div>
                <h3 className="text-lg font-bold text-foreground mb-2">{t}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{d}</p>
              </div>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section className="container max-w-3xl mx-auto px-4 pb-24">
          <h2 className="text-3xl md:text-4xl font-bold text-foreground text-center mb-10">Frequently Asked Questions</h2>
          <div className="space-y-3">
            {faqData.map((f) => (
              <details key={f.q} className="group rounded-xl bg-card border border-border p-5 open:shadow-md transition-all">
                <summary className="cursor-pointer font-semibold text-foreground list-none flex items-center justify-between gap-4">
                  {f.q}
                  <span className="text-primary transition-transform group-open:rotate-45 text-xl leading-none">+</span>
                </summary>
                <p className="mt-3 text-sm text-muted-foreground leading-relaxed">{f.a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default SpeechEnhancer;
