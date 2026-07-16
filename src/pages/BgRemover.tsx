import React, { useState, useCallback, useRef } from 'react';
import { Helmet } from 'react-helmet-async';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Upload, Download, Trash2, Loader2, ImageOff, Sparkles, Shield, Zap, HelpCircle, ArrowRight } from 'lucide-react';
import { saveAs } from 'file-saver';

interface BgFile {
  id: string;
  file: File;
  name: string;
  preview: string;
  resultUrl: string | null;
  status: 'idle' | 'processing' | 'done' | 'error';
  error?: string;
}

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

let idC = 0;

const BgRemover = () => {
  const [files, setFiles] = useState<BgFile[]>([]);
  const [isDragging, setIsDragging] = useState(false);

  const addFiles = useCallback((fileList: FileList | File[]) => {
    const valid = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
    const newFiles: BgFile[] = Array.from(fileList)
      .filter(f => valid.includes(f.type))
      .map(f => ({
        id: `bg-${Date.now()}-${idC++}`,
        file: f,
        name: f.name,
        preview: URL.createObjectURL(f),
        resultUrl: null,
        status: 'idle' as const,
      }));
    if (newFiles.length > 0) setFiles(prev => [...prev, ...newFiles]);
  }, []);

  const processFile = useCallback(async (file: BgFile) => {
    setFiles(prev => prev.map(f => f.id === file.id ? { ...f, status: 'processing' } : f));

    try {
      const formData = new FormData();
      formData.append('image', file.file);

      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const anonKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

      if (!supabaseUrl || !anonKey) {
        throw new Error('Supabase configuration missing');
      }

      const response = await fetch(
        `${supabaseUrl}/functions/v1/remove-bg`,
        {
          method: 'POST',
          headers: {
            'apikey': anonKey,
            'Authorization': `Bearer ${anonKey}`,
          },
          body: formData,
        }
      );

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`API error ${response.status}: ${errText}`);
      }

      const blob = await response.blob();
      if (blob.size === 0) throw new Error('Empty result received');
      
      const resultUrl = URL.createObjectURL(blob);
      setFiles(prev => prev.map(f => f.id === file.id ? { ...f, status: 'done', resultUrl } : f));
    } catch (e: any) {
      setFiles(prev => prev.map(f => f.id === file.id ? { ...f, status: 'error', error: e.message } : f));
    }
  }, []);

  const processAll = useCallback(async () => {
    const idle = files.filter(f => f.status === 'idle' || f.status === 'error');
    for (const file of idle) {
      await processFile(file);
    }
  }, [files, processFile]);

  const downloadResult = (file: BgFile) => {
    if (file.resultUrl) {
      const baseName = file.name.replace(/\.[^.]+$/, '');
      saveAs(file.resultUrl, `${baseName}-no-bg.png`);
    }
  };

  const clearAll = useCallback(() => {
    files.forEach(f => {
      URL.revokeObjectURL(f.preview);
      if (f.resultUrl) URL.revokeObjectURL(f.resultUrl);
    });
    setFiles([]);
  }, [files]);

  const hasFiles = files.length > 0;
  const hasPending = files.some(f => f.status === 'idle' || f.status === 'error');
  const isProcessing = files.some(f => f.status === 'processing');
  const completedCount = files.filter(f => f.status === 'done').length;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Helmet>
        <title>AI Background Remover – Free Online | Image Size Savior</title>
        <meta name="description" content="Remove image backgrounds instantly with AI. Get clean transparent PNG cutouts in seconds — free, online, no signup or watermark." />
        <link rel="canonical" href="https://image-size-pro.lovable.app/background-remover" />
        <meta property="og:title" content="AI Background Remover – Free Online | Image Size Savior" />
        <meta property="og:description" content="Remove image backgrounds instantly with AI. Get clean transparent PNG cutouts in seconds — free, online, no signup or watermark." />
        <meta property="og:url" content="https://image-size-pro.lovable.app/background-remover" />
        <meta property="og:type" content="website" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="AI Background Remover – Free Online | Image Size Savior" />
        <meta name="twitter:description" content="Remove image backgrounds instantly with AI. Get clean transparent PNG cutouts in seconds — free, online, no signup or watermark." />
      </Helmet>
      <Header />
      <main className="flex-1">
        {/* Hero */}
        <section className="container max-w-5xl mx-auto px-4 pt-16 pb-10 text-center">
          <div className="inline-block px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold mb-6 border border-primary/20">
            <Sparkles className="inline w-3 h-3 mr-1 -mt-0.5" /> AI-Powered • Fast • High Quality
          </div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold text-foreground tracking-tight leading-tight">
            Remove <span className="text-gradient">Background</span> <br className="hidden sm:block" />
            from any image
          </h1>
          <p className="mt-5 text-lg text-muted-foreground max-w-xl mx-auto leading-relaxed">
            AI-powered background removal in seconds. Upload your image and get a clean, transparent PNG instantly.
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
            onClick={() => document.getElementById('bg-file-input')?.click()}
          >
            <input id="bg-file-input" type="file" multiple accept=".png,.jpg,.jpeg,.webp" className="hidden" onChange={e => e.target.files && addFiles(e.target.files)} />
            <div className="flex flex-col items-center gap-4">
              <div className="w-16 h-16 rounded-2xl gradient-primary flex items-center justify-center">
                <ImageOff className="w-8 h-8 text-primary-foreground" />
              </div>
              <div>
                <p className="text-lg font-semibold text-foreground">Drop images here or click to upload</p>
                <p className="text-sm text-muted-foreground mt-1">Supports PNG, JPG, WebP</p>
              </div>
            </div>
          </div>

          {hasFiles && (
            <div className="space-y-4">
              <button
                onClick={processAll}
                disabled={isProcessing || !hasPending}
                className="w-full py-3 rounded-xl gradient-primary text-primary-foreground font-semibold text-sm hover:opacity-90 transition-all disabled:opacity-40 disabled:cursor-not-allowed glow-primary"
              >
                {isProcessing ? 'Processing...' : `Remove Background from ${files.filter(f => f.status === 'idle').length} Images`}
              </button>

              {/* Results Grid */}
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {files.map(file => (
                  <div key={file.id} className="rounded-xl bg-card border border-border overflow-hidden">
                    <div className="relative aspect-square bg-muted">
                      {file.status === 'done' && file.resultUrl ? (
                        <div className="w-full h-full" style={{ backgroundImage: 'repeating-conic-gradient(hsl(var(--muted)) 0% 25%, transparent 0% 50%)', backgroundSize: '16px 16px' }}>
                          <img src={file.resultUrl} alt="Result" className="w-full h-full object-contain" />
                        </div>
                      ) : (
                        <img src={file.preview} alt={file.name} className="w-full h-full object-cover" />
                      )}
                      {file.status === 'processing' && (
                        <div className="absolute inset-0 bg-background/70 flex items-center justify-center">
                          <Loader2 className="w-8 h-8 text-primary animate-spin" />
                        </div>
                      )}
                      {file.status === 'error' && (
                        <div className="absolute inset-0 bg-background/70 flex items-center justify-center">
                          <p className="text-sm text-destructive font-medium px-4 text-center">{file.error || 'Error'}</p>
                        </div>
                      )}
                    </div>
                    <div className="p-3 flex items-center justify-between">
                      <p className="text-sm text-foreground truncate flex-1">{file.name}</p>
                      {file.status === 'done' && (
                        <button onClick={() => downloadResult(file)} className="p-1.5 rounded-lg hover:bg-secondary transition-colors">
                          <Download className="w-4 h-4 text-muted-foreground" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Features */}
        <section className="container max-w-5xl mx-auto px-4 py-16">
          <h2 className="text-2xl md:text-3xl font-bold text-foreground text-center mb-10">Why Use Our Background Remover?</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              { icon: Zap, title: 'AI-Powered', desc: 'Uses advanced AI to detect and remove backgrounds with pixel-perfect precision.' },
              { icon: Shield, title: 'Secure Processing', desc: 'Your images are processed securely and never stored on our servers.' },
              { icon: Sparkles, title: 'High Quality', desc: 'Get clean, transparent PNGs ready for any use — e-commerce, design, social media.' },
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
              { q: 'How does background removal work?', a: 'We use Remove.bg\'s AI technology which analyzes your image, detects the subject, and removes the background with high precision.' },
              { q: 'What image formats are supported?', a: 'You can upload PNG, JPG/JPEG, and WebP images. The result is always a transparent PNG file.' },
              { q: 'Is it free to use?', a: 'Yes! You can remove backgrounds for free. For very high-resolution output, premium processing may apply.' },
              { q: 'Are my images stored anywhere?', a: 'No. Your images are sent securely for processing and the result is returned immediately. Nothing is stored.' },
              { q: 'Can I process multiple images?', a: 'Yes! Upload multiple images and process them all. Each image is processed sequentially for best results.' },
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

export default BgRemover;
