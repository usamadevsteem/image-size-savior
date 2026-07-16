import React, { useState, useCallback } from 'react';
import { Helmet } from 'react-helmet-async';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Upload, Download, Trash2, Loader2, ArrowRight, CheckCircle, AlertCircle, Lock, Unlock, Maximize, Zap, Shield, Sparkles, HelpCircle } from 'lucide-react';
import { type ResizeFile, type ResizeMode, genResizeId, loadImageDimensions, resizeImage, SOCIAL_PRESETS } from '@/lib/resizer';
import { saveAs } from 'file-saver';
import JSZip from 'jszip';

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

const Resizer = () => {
  const [files, setFiles] = useState<ResizeFile[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [mode, setMode] = useState<ResizeMode>('dimensions');
  const [targetWidth, setTargetWidth] = useState(800);
  const [targetHeight, setTargetHeight] = useState(600);
  const [percentage, setPercentage] = useState(50);
  const [lockAspect, setLockAspect] = useState(true);
  const [selectedPreset, setSelectedPreset] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);

  const addFiles = useCallback(async (fileList: FileList | File[]) => {
    const valid = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/svg+xml', 'image/gif'];
    const newFiles: ResizeFile[] = [];
    for (const f of Array.from(fileList)) {
      if (!valid.includes(f.type)) continue;
      const preview = URL.createObjectURL(f);
      const rf: ResizeFile = {
        id: genResizeId(),
        file: f,
        name: f.name,
        originalWidth: 0,
        originalHeight: 0,
        originalSize: f.size,
        preview,
        resizedBlob: null,
        resizedUrl: null,
        resizedSize: null,
        status: 'loading',
      };
      newFiles.push(rf);
    }
    setFiles(prev => [...prev, ...newFiles]);

    // Load dimensions
    for (const rf of newFiles) {
      try {
        const dims = await loadImageDimensions(rf.file);
        setFiles(prev => prev.map(f => f.id === rf.id ? { ...f, originalWidth: dims.width, originalHeight: dims.height, status: 'ready' } : f));
      } catch {
        setFiles(prev => prev.map(f => f.id === rf.id ? { ...f, status: 'error', error: 'Failed to load' } : f));
      }
    }
  }, []);

  const getTargetDims = useCallback((file: ResizeFile) => {
    if (mode === 'percentage') {
      return {
        w: Math.round(file.originalWidth * percentage / 100),
        h: Math.round(file.originalHeight * percentage / 100),
      };
    }
    if (mode === 'preset') {
      const p = SOCIAL_PRESETS[selectedPreset];
      return { w: p.width, h: p.height };
    }
    if (lockAspect && file.originalWidth && file.originalHeight) {
      const ratio = file.originalWidth / file.originalHeight;
      return { w: targetWidth, h: Math.round(targetWidth / ratio) };
    }
    return { w: targetWidth, h: targetHeight };
  }, [mode, targetWidth, targetHeight, percentage, selectedPreset, lockAspect]);

  const startResize = useCallback(async () => {
    setIsProcessing(true);
    const ready = files.filter(f => f.status === 'ready');
    for (const file of ready) {
      setFiles(prev => prev.map(f => f.id === file.id ? { ...f, status: 'resizing' } : f));
      try {
        const { w, h } = getTargetDims(file);
        const blob = await resizeImage(file.file, w, h);
        const resizedUrl = URL.createObjectURL(blob);
        const ext = file.name.split('.').pop() || 'png';
        const baseName = file.name.replace(/\.[^.]+$/, '');
        setFiles(prev => prev.map(f => f.id === file.id ? {
          ...f,
          status: 'done',
          resizedBlob: blob,
          resizedUrl,
          resizedSize: blob.size,
          name: `${baseName}-${w}x${h}.${ext}`,
        } : f));
      } catch (e: any) {
        setFiles(prev => prev.map(f => f.id === file.id ? { ...f, status: 'error', error: e.message } : f));
      }
    }
    setIsProcessing(false);
  }, [files, getTargetDims]);

  const downloadSingle = (file: ResizeFile) => {
    if (file.resizedBlob) saveAs(file.resizedBlob, file.name);
  };

  const downloadAll = async () => {
    const done = files.filter(f => f.resizedBlob);
    if (done.length === 0) return;
    const zip = new JSZip();
    done.forEach(f => zip.file(f.name, f.resizedBlob!));
    const blob = await zip.generateAsync({ type: 'blob' });
    saveAs(blob, 'resized-images.zip');
  };

  const clearAll = useCallback(() => {
    files.forEach(f => {
      URL.revokeObjectURL(f.preview);
      if (f.resizedUrl) URL.revokeObjectURL(f.resizedUrl);
    });
    setFiles([]);
  }, [files]);

  const hasFiles = files.length > 0;
  const readyCount = files.filter(f => f.status === 'ready').length;
  const completedCount = files.filter(f => f.status === 'done').length;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Helmet>
        <title>Image Resizer Online – Free & Instant | Image Size Savior</title>
        <meta name="description" content="Resize images to exact pixel dimensions, percentage scale or social media presets. Free, instant, 100% browser-based — no signup needed." />
        <link rel="canonical" href="https://image-size-pro.lovable.app/image-resizer" />
        <meta property="og:title" content="Image Resizer Online – Free & Instant | Image Size Savior" />
        <meta property="og:description" content="Resize images to exact pixel dimensions, percentage scale or social media presets. Free, instant, 100% browser-based — no signup needed." />
        <meta property="og:url" content="https://image-size-pro.lovable.app/image-resizer" />
        <meta property="og:type" content="website" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Image Resizer Online – Free & Instant | Image Size Savior" />
        <meta name="twitter:description" content="Resize images to exact pixel dimensions, percentage scale or social media presets. Free, instant, 100% browser-based — no signup needed." />
      </Helmet>
      <Header />
      <main className="flex-1">
        {/* Hero */}
        <section className="container max-w-5xl mx-auto px-4 pt-16 pb-10 text-center">
          <div className="inline-block px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold mb-6 border border-primary/20">
            ✦ Free • No Sign-up • 100% Client-Side
          </div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold text-foreground tracking-tight leading-tight">
            Resize images to <br className="hidden sm:block" />
            <span className="text-gradient">any size</span> instantly
          </h1>
          <p className="mt-5 text-lg text-muted-foreground max-w-xl mx-auto leading-relaxed">
            Resize images by exact dimensions, percentage, or social media presets. Fast, free, and 100% in your browser.
          </p>
        </section>

        {/* Tool */}
        <section className="container max-w-5xl mx-auto px-4 pb-12 space-y-6">
          {hasFiles && (
            <div className="flex justify-end">
              <button onClick={clearAll} className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors">
                <Trash2 className="w-4 h-4" /> Clear All
              </button>
            </div>
          )}

          {/* Drop Zone */}
          <div
            className={`relative border-2 border-dashed rounded-lg p-12 text-center transition-all duration-300 cursor-pointer
              ${isDragging ? 'drop-zone-active border-primary glow-primary' : 'border-border hover:border-muted-foreground'}`}
            onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={e => { e.preventDefault(); setIsDragging(false); addFiles(e.dataTransfer.files); }}
            onClick={() => document.getElementById('resizer-file-input')?.click()}
          >
            <input id="resizer-file-input" type="file" multiple accept=".png,.jpg,.jpeg,.webp,.svg,.gif" className="hidden" onChange={e => e.target.files && addFiles(e.target.files)} />
            <div className="flex flex-col items-center gap-4">
              <div className="w-16 h-16 rounded-2xl gradient-primary flex items-center justify-center">
                <Maximize className="w-8 h-8 text-primary-foreground" />
              </div>
              <div>
                <p className="text-lg font-semibold text-foreground">Drop images here or click to upload</p>
                <p className="text-sm text-muted-foreground mt-1">Supports PNG, JPG, WebP, SVG, GIF</p>
              </div>
            </div>
          </div>

          {hasFiles && (
            <div className="grid md:grid-cols-[300px_1fr] gap-6">
              {/* Settings */}
              <div className="space-y-4">
                <div className="p-5 rounded-xl bg-card border border-border space-y-5">
                  <h3 className="text-sm font-semibold text-foreground">Resize Settings</h3>

                  {/* Mode Tabs */}
                  <div className="flex gap-1 bg-muted rounded-lg p-1">
                    {(['dimensions', 'percentage', 'preset'] as ResizeMode[]).map(m => (
                      <button
                        key={m}
                        onClick={() => setMode(m)}
                        className={`flex-1 py-1.5 rounded-md text-xs font-medium transition-colors capitalize
                          ${mode === m ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>

                  {mode === 'dimensions' && (
                    <div className="space-y-3">
                      <div className="flex gap-3 items-end">
                        <div className="flex-1 space-y-1">
                          <label className="text-xs text-muted-foreground">Width (px)</label>
                          <input type="number" value={targetWidth} onChange={e => setTargetWidth(Number(e.target.value) || 1)}
                            className="w-full bg-muted rounded-lg px-3 py-2 text-sm font-mono text-foreground focus:outline-none focus:ring-1 focus:ring-primary" />
                        </div>
                        <button onClick={() => setLockAspect(!lockAspect)} className="p-2 rounded-lg hover:bg-secondary transition-colors mb-0.5" title={lockAspect ? 'Unlock aspect ratio' : 'Lock aspect ratio'}>
                          {lockAspect ? <Lock className="w-4 h-4 text-primary" /> : <Unlock className="w-4 h-4 text-muted-foreground" />}
                        </button>
                        <div className="flex-1 space-y-1">
                          <label className="text-xs text-muted-foreground">Height (px)</label>
                          <input type="number" value={targetHeight} onChange={e => setTargetHeight(Number(e.target.value) || 1)} disabled={lockAspect}
                            className="w-full bg-muted rounded-lg px-3 py-2 text-sm font-mono text-foreground focus:outline-none focus:ring-1 focus:ring-primary disabled:opacity-50" />
                        </div>
                      </div>
                      {lockAspect && <p className="text-xs text-muted-foreground">Height auto-calculated from aspect ratio</p>}
                    </div>
                  )}

                  {mode === 'percentage' && (
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Scale</span>
                        <span className="font-mono text-primary">{percentage}%</span>
                      </div>
                      <input type="range" min={10} max={200} step={5} value={percentage} onChange={e => setPercentage(Number(e.target.value))}
                        className="w-full accent-primary" />
                      <div className="flex justify-between text-xs text-muted-foreground">
                        <span>10%</span><span>200%</span>
                      </div>
                    </div>
                  )}

                  {mode === 'preset' && (
                    <div className="grid grid-cols-2 gap-2">
                      {SOCIAL_PRESETS.map((p, i) => (
                        <button
                          key={p.label}
                          onClick={() => setSelectedPreset(i)}
                          className={`p-2 rounded-lg text-xs font-medium transition-colors border text-left
                            ${selectedPreset === i
                              ? 'border-primary bg-primary/10 text-primary'
                              : 'border-border text-muted-foreground hover:text-foreground hover:bg-secondary'}`}
                        >
                          <span className="block font-semibold">{p.label}</span>
                          <span className="text-[10px] opacity-70">{p.width}×{p.height}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <button
                  onClick={startResize}
                  disabled={isProcessing || readyCount === 0}
                  className="w-full py-3 rounded-xl gradient-primary text-primary-foreground font-semibold text-sm hover:opacity-90 transition-all disabled:opacity-40 disabled:cursor-not-allowed glow-primary"
                >
                  {isProcessing ? 'Resizing...' : `Resize ${readyCount} Images`}
                </button>

                {completedCount > 0 && (
                  <button
                    onClick={downloadAll}
                    className="w-full py-3 rounded-xl bg-secondary text-secondary-foreground font-semibold text-sm hover:bg-secondary/80 transition-all flex items-center justify-center gap-2"
                  >
                    <Download className="w-4 h-4" /> Download All as ZIP
                  </button>
                )}
              </div>

              {/* File List */}
              <div className="space-y-2 max-h-[600px] overflow-y-auto pr-1">
                {files.map(file => (
                  <div key={file.id} className="flex items-center gap-4 p-3 rounded-xl bg-card border border-border">
                    <img src={file.resizedUrl || file.preview} alt={file.name} className="w-12 h-12 rounded-lg object-cover bg-muted" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{file.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {file.originalWidth}×{file.originalHeight} • {formatSize(file.originalSize)}
                        {file.status === 'done' && file.resizedSize != null && (
                          <span className="ml-2">
                            <ArrowRight className="inline w-3 h-3 mx-1" />
                            {(() => { const d = getTargetDims(file); return `${d.w}×${d.h}`; })()} • {formatSize(file.resizedSize)}
                          </span>
                        )}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {(file.status === 'loading' || file.status === 'resizing') && <Loader2 className="w-5 h-5 text-primary animate-spin" />}
                      {file.status === 'done' && (
                        <>
                          <CheckCircle className="w-5 h-5 text-primary" />
                          <button onClick={() => downloadSingle(file)} className="p-1.5 rounded-lg hover:bg-secondary transition-colors">
                            <Download className="w-4 h-4 text-muted-foreground" />
                          </button>
                        </>
                      )}
                      {file.status === 'error' && <AlertCircle className="w-5 h-5 text-destructive" />}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* How It Works */}
        <section className="container max-w-5xl mx-auto px-4 py-16">
          <h2 className="text-2xl md:text-3xl font-bold text-foreground text-center mb-10">How It Works</h2>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              { step: '01', icon: Upload, title: 'Upload Images', desc: 'Drag & drop or click to upload your images in PNG, JPG, WebP, SVG, or GIF format.' },
              { step: '02', icon: Maximize, title: 'Choose Size', desc: 'Set exact dimensions, scale by percentage, or pick a social media preset.' },
              { step: '03', icon: Download, title: 'Download Results', desc: 'Download resized images individually or as a ZIP file.' },
            ].map(item => (
              <div key={item.step} className="relative p-6 rounded-xl bg-card border border-border">
                <span className="text-5xl font-black text-primary/10 absolute top-4 right-4">{item.step}</span>
                <div className="w-12 h-12 rounded-xl gradient-primary flex items-center justify-center mb-4">
                  <item.icon className="w-6 h-6 text-primary-foreground" />
                </div>
                <h3 className="text-lg font-bold text-foreground mb-2">{item.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Features */}
        <section className="container max-w-5xl mx-auto px-4 py-16">
          <h2 className="text-2xl md:text-3xl font-bold text-foreground text-center mb-10">Why Use Our Resizer?</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              { icon: Zap, title: 'Instant Processing', desc: 'Resize images in milliseconds using the Canvas API — no server needed.' },
              { icon: Shield, title: '100% Private', desc: 'All resizing happens in your browser. Images never leave your device.' },
              { icon: Sparkles, title: 'Social Presets', desc: 'One-click presets for Instagram, Facebook, Twitter, YouTube, and more.' },
            ].map(item => (
              <div key={item.title} className="p-5 rounded-xl bg-card border border-border hover:border-primary/30 transition-colors">
                <item.icon className="w-8 h-8 text-primary mb-3" />
                <h3 className="font-bold text-foreground mb-1">{item.title}</h3>
                <p className="text-sm text-muted-foreground">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section className="container max-w-3xl mx-auto px-4 py-16">
          <h2 className="text-2xl md:text-3xl font-bold text-foreground text-center mb-10">
            <HelpCircle className="inline w-7 h-7 text-primary mr-2 -mt-1" />
            Frequently Asked Questions
          </h2>
          <div className="space-y-4">
            {[
              { q: 'Is my data safe?', a: 'Yes! All resizing happens locally in your browser. Your images never leave your device.' },
              { q: 'What formats are supported?', a: 'PNG, JPG/JPEG, WebP, SVG, and GIF. The output keeps the same format as the input.' },
              { q: 'Can I resize to exact dimensions?', a: 'Yes! Use "Dimensions" mode to set exact width and height. Lock the aspect ratio to prevent distortion.' },
              { q: 'What are the social media presets?', a: 'Pre-configured sizes for Instagram, Facebook, Twitter, YouTube, LinkedIn, and standard HD/4K resolutions.' },
              { q: 'Can I upscale images?', a: 'Yes, use percentage mode above 100% to upscale. Note that upscaling may reduce visual quality.' },
              { q: 'Is there a file limit?', a: 'No strict limit! Resize as many images as you want. Speed depends on your device.' },
            ].map((item, i) => (
              <details key={i} className="group p-5 rounded-xl bg-card border border-border hover:border-primary/30 transition-colors cursor-pointer">
                <summary className="font-semibold text-foreground flex items-center justify-between list-none">
                  {item.q}
                  <ArrowRight className="w-4 h-4 text-muted-foreground group-open:rotate-90 transition-transform" />
                </summary>
                <p className="mt-3 text-sm text-muted-foreground leading-relaxed">{item.a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default Resizer;
