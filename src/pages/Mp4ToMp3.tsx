import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Upload, Download, Music, FileVideo, Trash2, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

type ConversionStatus = 'idle' | 'loading-ffmpeg' | 'converting' | 'done' | 'error';

interface ConvertedFile {
  name: string;
  originalSize: number;
  convertedSize: number;
  url: string;
}

const BITRATE_OPTIONS = [
  { value: '128k', label: '128 kbps – Standard' },
  { value: '192k', label: '192 kbps – High' },
  { value: '320k', label: '320 kbps – Best' },
];

const faqData = [
  { q: 'Is MP4 to MP3 conversion free?', a: 'Yes, our MP4 to MP3 converter is 100% free. There are no hidden charges, no sign-ups, and no limits on file conversions.' },
  { q: 'Is it safe to convert files here?', a: 'Absolutely. All processing happens directly in your browser using WebAssembly. Your files are never uploaded to any server, ensuring complete privacy and security.' },
  { q: 'What is the best audio quality for MP3?', a: '320 kbps provides the highest quality MP3 audio, nearly indistinguishable from the original. 192 kbps offers a great balance of quality and file size, while 128 kbps is suitable for speech or podcasts.' },
  { q: 'Can I convert large MP4 files?', a: 'Yes. Since the conversion runs in your browser, you can convert files of any size. However, very large files may take longer depending on your device\'s processing power and available memory.' },
  { q: 'What formats are supported?', a: 'Currently we support MP4 to MP3 conversion. The tool extracts the audio track from any MP4 video file and encodes it as a high-quality MP3.' },
];

const formatBytes = (bytes: number) => {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
};

const Mp4ToMp3 = () => {
  const [file, setFile] = useState<File | null>(null);
  const [bitrate, setBitrate] = useState('192k');
  const [status, setStatus] = useState<ConversionStatus>('idle');
  const [progress, setProgress] = useState(0);
  const [converted, setConverted] = useState<ConvertedFile | null>(null);
  const [error, setError] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const ffmpegRef = useRef<any>(null);

  // Cleanup blob URL on unmount
  useEffect(() => {
    return () => {
      if (converted?.url) URL.revokeObjectURL(converted.url);
    };
  }, [converted]);

  const handleFiles = useCallback((files: FileList | File[]) => {
    const f = Array.from(files).find(f => f.type === 'video/mp4' || f.name.toLowerCase().endsWith('.mp4'));
    if (f) {
      setFile(f);
      setConverted(null);
      setError('');
      setStatus('idle');
      setProgress(0);
    } else {
      setError('Please select a valid MP4 file.');
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    handleFiles(e.dataTransfer.files);
  }, [handleFiles]);

  const handleConvert = async () => {
    if (!file) return;
    setError('');
    setProgress(0);

    try {
      setStatus('loading-ffmpeg');
      
      if (!ffmpegRef.current) {
        const { FFmpeg } = await import('@ffmpeg/ffmpeg');
        const { toBlobURL } = await import('@ffmpeg/util');
        const ffmpeg = new FFmpeg();
        
        ffmpeg.on('progress', ({ progress: p }) => {
          setProgress(Math.round(Math.min(p * 100, 100)));
        });

        // Try multi-threaded first, then fall back to single-threaded
        let loaded = false;
        
        // Attempt 1: Multi-threaded (requires SharedArrayBuffer / COOP+COEP)
        try {
          const mtBaseURL = 'https://unpkg.com/@ffmpeg/core-mt@0.12.6/dist/esm';
          await ffmpeg.load({
            coreURL: await toBlobURL(`${mtBaseURL}/ffmpeg-core.js`, 'text/javascript'),
            wasmURL: await toBlobURL(`${mtBaseURL}/ffmpeg-core.wasm`, 'application/wasm'),
            workerURL: await toBlobURL(`${mtBaseURL}/ffmpeg-core.worker.js`, 'text/javascript'),
          });
          loaded = true;
        } catch (e) {
          console.warn('Multi-threaded FFmpeg failed, trying single-threaded:', e);
        }

        // Attempt 2: Single-threaded ESM fallback
        if (!loaded) {
          const stBaseURL = 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/esm';
          await ffmpeg.load({
            coreURL: await toBlobURL(`${stBaseURL}/ffmpeg-core.js`, 'text/javascript'),
            wasmURL: await toBlobURL(`${stBaseURL}/ffmpeg-core.wasm`, 'application/wasm'),
          });
        }
        
        ffmpegRef.current = ffmpeg;
      }

      setStatus('converting');
      const ffmpeg = ffmpegRef.current;
      const { fetchFile } = await import('@ffmpeg/util');

      const fileData = await fetchFile(file);
      await ffmpeg.writeFile('input.mp4', fileData);
      
      const exitCode = await ffmpeg.exec(['-i', 'input.mp4', '-vn', '-ab', bitrate, '-ar', '44100', '-f', 'mp3', 'output.mp3']);
      
      if (exitCode !== 0) {
        throw new Error('FFmpeg conversion failed with exit code ' + exitCode);
      }

      const data = await ffmpeg.readFile('output.mp3');
      const blob = new Blob([data], { type: 'audio/mpeg' });
      const url = URL.createObjectURL(blob);
      const outputName = file.name.replace(/\.mp4$/i, '') + '.mp3';

      setConverted({ name: outputName, originalSize: file.size, convertedSize: blob.size, url });
      setStatus('done');
      setProgress(100);

      // Cleanup ffmpeg files
      try {
        await ffmpeg.deleteFile('input.mp4');
        await ffmpeg.deleteFile('output.mp3');
      } catch {
        // ignore cleanup errors
      }
    } catch (err: any) {
      console.error('Conversion error:', err);
      // Reset ffmpeg ref so it reloads on next attempt
      ffmpegRef.current = null;
      setError(err.message || 'Conversion failed. Please try again.');
      setStatus('error');
    }
  };

  const handleReset = () => {
    if (converted?.url) URL.revokeObjectURL(converted.url);
    setFile(null);
    setConverted(null);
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
    '@type': 'SoftwareApplication',
    name: 'MP4 to MP3 Converter',
    applicationCategory: 'MultimediaApplication',
    operatingSystem: 'Any (Web Browser)',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    description: 'Convert MP4 to MP3 online for free. Fast, secure, and high-quality audio extraction.',
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Helmet>
        <title>MP4 to MP3 Converter – Free Online | Image Size Savior</title>
        <meta name="description" content="Convert MP4 videos to high-quality MP3 audio online. Fast, secure and 100% browser-based — no signup, no uploads, no size limits." />
        <link rel="canonical" href="https://image-size-pro.lovable.app/mp4-to-mp3" />
        <meta property="og:title" content="MP4 to MP3 Converter – Free Online | Image Size Savior" />
        <meta property="og:description" content="Convert MP4 videos to high-quality MP3 audio online. Fast, secure and 100% browser-based — no signup, no uploads, no size limits." />
        <meta property="og:url" content="https://image-size-pro.lovable.app/mp4-to-mp3" />
        <meta property="og:type" content="website" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="MP4 to MP3 Converter – Free Online | Image Size Savior" />
        <meta name="twitter:description" content="Convert MP4 videos to high-quality MP3 audio online. Fast, secure and 100% browser-based — no signup, no uploads, no size limits." />
      </Helmet>

      <Header />
      <main className="flex-1">
        {/* Hero */}
        <section className="container max-w-4xl mx-auto px-4 pt-16 pb-8 text-center">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold mb-6 border border-primary/20">
            <Music className="w-3 h-3" /> 100% Browser-Based
          </div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold text-foreground tracking-tight leading-tight">
            Free MP4 to MP3 <span className="text-gradient">Converter</span> Online
          </h1>
          <p className="mt-5 text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            Convert your MP4 videos to high-quality MP3 audio instantly. No signup required. Your files never leave your browser.
          </p>
        </section>

        {/* Converter Tool */}
        <section className="container max-w-3xl mx-auto px-4 pb-12">
          <div className="rounded-2xl bg-card border border-border p-6 md:p-8 space-y-6">
            {/* Upload area */}
            {!file && (
              <div
                className={`relative border-2 border-dashed rounded-xl p-12 text-center transition-all duration-300 cursor-pointer
                  ${isDragging ? 'border-primary bg-primary/5' : 'border-border hover:border-muted-foreground'}`}
                onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".mp4,video/mp4"
                  className="hidden"
                  onChange={e => e.target.files && handleFiles(e.target.files)}
                />
                <div className="flex flex-col items-center gap-4">
                  <div className="w-16 h-16 rounded-2xl gradient-primary flex items-center justify-center">
                    <Upload className="w-8 h-8 text-primary-foreground" />
                  </div>
                  <div>
                    <p className="text-lg font-semibold text-foreground">Drop your MP4 file here or click to upload</p>
                    <p className="text-sm text-muted-foreground mt-1">Supports .mp4 files of any size</p>
                  </div>
                </div>
              </div>
            )}

            {/* File info */}
            {file && (
              <div className="space-y-5">
                <div className="flex items-center gap-4 p-4 rounded-xl bg-muted/30 border border-border">
                  <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                    <FileVideo className="w-6 h-6 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-foreground truncate">{file.name}</p>
                    <p className="text-sm text-muted-foreground">{formatBytes(file.size)}</p>
                  </div>
                  <Button variant="ghost" size="icon" onClick={handleReset} title="Remove file">
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>

                {/* Quality selector */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
                  <label className="text-sm font-medium text-foreground whitespace-nowrap">Audio Quality:</label>
                  <Select value={bitrate} onValueChange={setBitrate} disabled={status === 'converting' || status === 'loading-ffmpeg'}>
                    <SelectTrigger className="w-full sm:w-64">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {BITRATE_OPTIONS.map(o => (
                        <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Progress */}
                {(status === 'loading-ffmpeg' || status === 'converting') && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground flex items-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        {status === 'loading-ffmpeg' ? 'Loading converter engine...' : 'Converting...'}
                      </span>
                      <span className="font-medium text-foreground">{progress}%</span>
                    </div>
                    <Progress value={progress} className="h-2" />
                  </div>
                )}

                {/* Error */}
                {error && (
                  <div className="flex items-center gap-2 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
                    <AlertCircle className="w-4 h-4 shrink-0" /> {error}
                  </div>
                )}

                {/* Done */}
                {status === 'done' && converted && (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-sm font-medium text-primary">
                      <CheckCircle className="w-4 h-4" /> Conversion complete!
                    </div>
                    <div className="flex items-center gap-4 p-4 rounded-xl bg-muted/30 border border-border">
                      <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                        <Music className="w-6 h-6 text-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-foreground truncate">{converted.name}</p>
                        <p className="text-sm text-muted-foreground">{formatBytes(converted.convertedSize)}</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Action buttons */}
                <div className="flex flex-wrap gap-3">
                  {status !== 'done' && (
                    <Button
                      onClick={handleConvert}
                      disabled={status === 'converting' || status === 'loading-ffmpeg'}
                      className="gradient-primary text-primary-foreground"
                    >
                      {status === 'loading-ffmpeg' || status === 'converting' ? (
                        <><Loader2 className="w-4 h-4 animate-spin" /> Converting...</>
                      ) : (
                        <><Music className="w-4 h-4" /> Convert to MP3</>
                      )}
                    </Button>
                  )}
                  {status === 'done' && converted && (
                    <Button asChild className="gradient-primary text-primary-foreground">
                      <a href={converted.url} download={converted.name}>
                        <Download className="w-4 h-4" /> Download MP3
                      </a>
                    </Button>
                  )}
                  {status === 'done' && (
                    <Button variant="outline" onClick={handleReset}>Convert Another File</Button>
                  )}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* SEO Content */}
        <section className="container max-w-4xl mx-auto px-4 pb-16 space-y-12">
          {/* How to */}
          <div>
            <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-4">How to Convert MP4 to MP3</h2>
            <div className="grid sm:grid-cols-3 gap-6">
              {[
                { step: '1', title: 'Upload Your MP4', desc: 'Drag and drop your MP4 video file or click to browse. No file size limits.' },
                { step: '2', title: 'Choose Quality', desc: 'Select your preferred audio bitrate: 128kbps, 192kbps, or 320kbps for the best quality.' },
                { step: '3', title: 'Download MP3', desc: 'Click Convert, wait a few seconds, then download your high-quality MP3 audio file.' },
              ].map(s => (
                <div key={s.step} className="p-5 rounded-xl bg-card border border-border text-center">
                  <div className="w-10 h-10 rounded-full gradient-primary text-primary-foreground font-bold flex items-center justify-center mx-auto mb-3">{s.step}</div>
                  <h3 className="font-semibold text-foreground mb-1">{s.title}</h3>
                  <p className="text-sm text-muted-foreground">{s.desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Features */}
          <div>
            <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-4">Features of Our Converter</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              {[
                { title: '100% Private & Secure', desc: 'Your files never leave your device. All conversion happens locally in your browser using WebAssembly technology.' },
                { title: 'No Registration Required', desc: 'Start converting immediately. No sign-ups, no email verification, no accounts needed.' },
                { title: 'Adjustable Audio Quality', desc: 'Choose between 128kbps, 192kbps, or 320kbps to find the perfect balance between file size and audio quality.' },
                { title: 'Works on Any Device', desc: 'Use on desktop, tablet, or mobile. Our converter works on Chrome, Firefox, Safari, and Edge.' },
              ].map(f => (
                <div key={f.title} className="p-4 rounded-xl bg-card border border-border">
                  <h3 className="font-semibold text-foreground mb-1">{f.title}</h3>
                  <p className="text-sm text-muted-foreground">{f.desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Why choose */}
          <div>
            <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-4">Why Choose Our Tool</h2>
            <div className="prose prose-sm max-w-none text-muted-foreground space-y-3">
              <p>
                Converting MP4 to MP3 is one of the most common multimedia tasks. Whether you want to extract audio from a music video, save a podcast episode, record a lecture, or create an audio version of a tutorial — our tool makes it effortless.
              </p>
              <p>
                Unlike other online converters that upload your files to remote servers, our MP4 to MP3 converter processes everything locally in your web browser using FFmpeg compiled to WebAssembly. This means your files are never transmitted over the internet, guaranteeing complete privacy and faster processing times.
              </p>
              <p>
                MP4 (MPEG-4 Part 14) is a digital multimedia container format most commonly used to store video and audio. MP3 (MPEG Audio Layer III) is the most widely supported audio format, compatible with virtually every media player, smartphone, car stereo, and smart speaker. By converting MP4 to MP3, you strip away the video data and keep only the audio, resulting in dramatically smaller file sizes.
              </p>
              <p>
                Our converter supports three quality presets: <strong>128 kbps</strong> is ideal for speech content like podcasts and audiobooks, offering the smallest file sizes. <strong>192 kbps</strong> provides an excellent balance of quality and size for most music. <strong>320 kbps</strong> delivers the highest quality MP3 encoding, virtually indistinguishable from the original audio track for most listeners.
              </p>
              <p>
                Common use cases include extracting soundtracks from music videos on your device, converting recorded lectures or webinars to audio-only formats for on-the-go listening, creating MP3 files from video podcasts, and saving storage space by removing unused video tracks from media files.
              </p>
            </div>
          </div>

          {/* FAQ */}
          <div>
            <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-4">Frequently Asked Questions</h2>
            <div className="space-y-4">
              {faqData.map((faq, i) => (
                <details key={i} className="group p-4 rounded-xl bg-card border border-border">
                  <summary className="font-semibold text-foreground cursor-pointer list-none flex items-center justify-between">
                    {faq.q}
                    <span className="text-muted-foreground group-open:rotate-45 transition-transform text-xl leading-none">+</span>
                  </summary>
                  <p className="mt-3 text-sm text-muted-foreground leading-relaxed">{faq.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default Mp4ToMp3;
