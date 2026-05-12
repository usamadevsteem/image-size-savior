import React, { useCallback, useRef, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Upload, Trash2, Download, FileText, Plus, ArrowRight, Shield, Zap, Image as ImageIcon } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import {
  imagesToPdf,
  type ImagesToPdfOptions,
  type Margin,
  type Orientation,
  type PageSize,
  formatBytes,
} from '@/lib/pdf-image-convert';

export interface ImagesToPdfPageConfig {
  format: 'jpg' | 'png';
  title: string;
  metaTitle: string;
  metaDescription: string;
  canonical: string;
  h1: string;
  intro: string;
  faq: { q: string; a: string }[];
  related: { label: string; to: string }[];
}

interface FileItem {
  id: string;
  file: File;
  preview: string;
}

const ACCEPT: Record<'jpg' | 'png', string> = {
  jpg: '.jpg,.jpeg,image/jpeg',
  png: '.png,image/png',
};

const ImagesToPdfTool: React.FC<{ config: ImagesToPdfPageConfig }> = ({ config }) => {
  const [items, setItems] = useState<FileItem[]>([]);
  const [pageSize, setPageSize] = useState<PageSize>('A4');
  const [orientation, setOrientation] = useState<Orientation>('portrait');
  const [margin, setMargin] = useState<Margin>('medium');
  const [quality, setQuality] = useState(0.85);
  const [progress, setProgress] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [resultSize, setResultSize] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const accept = ACCEPT[config.format];
  const validate = useCallback(
    (f: File) => (config.format === 'jpg' ? f.type === 'image/jpeg' : f.type === 'image/png'),
    [config.format]
  );

  const addFiles = useCallback(
    (list: FileList | File[]) => {
      const next: FileItem[] = Array.from(list)
        .filter(validate)
        .map(f => ({
          id: Math.random().toString(36).slice(2),
          file: f,
          preview: URL.createObjectURL(f),
        }));
      if (next.length === 0) {
        toast({ title: 'Invalid files', description: `Please select ${config.format.toUpperCase()} images.`, variant: 'destructive' });
        return;
      }
      setItems(prev => [...prev, ...next]);
      setResultUrl(null);
    },
    [validate, config.format]
  );

  const remove = (id: string) => setItems(prev => prev.filter(i => i.id !== id));

  const reset = () => {
    items.forEach(i => URL.revokeObjectURL(i.preview));
    if (resultUrl) URL.revokeObjectURL(resultUrl);
    setItems([]);
    setResultUrl(null);
    setResultSize(0);
    setProgress(0);
  };

  const convert = async () => {
    if (items.length === 0) return;
    setIsProcessing(true);
    setProgress(0);
    try {
      const opts: ImagesToPdfOptions = { pageSize, orientation, margin, quality };
      const blob = await imagesToPdf(items.map(i => i.file), opts, p => setProgress(p));
      const url = URL.createObjectURL(blob);
      setResultUrl(url);
      setResultSize(blob.size);
      toast({ title: 'Conversion complete', description: `PDF ready (${formatBytes(blob.size)}).` });
    } catch (e: any) {
      toast({ title: 'Conversion failed', description: e?.message || 'Unknown error', variant: 'destructive' });
    } finally {
      setIsProcessing(false);
    }
  };

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: config.faq.map(f => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://image-size-pro.lovable.app/' },
      { '@type': 'ListItem', position: 2, name: 'Tools', item: 'https://image-size-pro.lovable.app/more-tools' },
      { '@type': 'ListItem', position: 3, name: config.title, item: config.canonical },
    ],
  };

  const appSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: config.title,
    url: config.canonical,
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Web',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Helmet>
        <title>{config.metaTitle}</title>
        <meta name="description" content={config.metaDescription} />
        <link rel="canonical" href={config.canonical} />
        <meta property="og:title" content={config.metaTitle} />
        <meta property="og:description" content={config.metaDescription} />
        <meta property="og:url" content={config.canonical} />
        <meta property="og:type" content="website" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={config.metaTitle} />
        <meta name="twitter:description" content={config.metaDescription} />
        <script type="application/ld+json">{JSON.stringify(appSchema)}</script>
        <script type="application/ld+json">{JSON.stringify(breadcrumbSchema)}</script>
        <script type="application/ld+json">{JSON.stringify(faqSchema)}</script>
      </Helmet>
      <Header />
      <main className="flex-1">
        <section className="container max-w-4xl mx-auto px-4 pt-12 pb-8 text-center">
          <h1 className="text-4xl md:text-5xl font-extrabold text-foreground tracking-tight">
            {config.h1}
          </h1>
          <p className="mt-4 text-lg text-muted-foreground max-w-2xl mx-auto">{config.intro}</p>
        </section>

        <section className="container max-w-4xl mx-auto px-4 pb-10">
          <div
            className="border-2 border-dashed border-border rounded-2xl p-10 text-center bg-card hover:border-primary/50 transition-colors cursor-pointer"
            onClick={() => inputRef.current?.click()}
            onDragOver={e => e.preventDefault()}
            onDrop={e => {
              e.preventDefault();
              addFiles(e.dataTransfer.files);
            }}
          >
            <input
              ref={inputRef}
              type="file"
              accept={accept}
              multiple
              className="hidden"
              onChange={e => e.target.files && addFiles(e.target.files)}
            />
            <div className="w-16 h-16 rounded-2xl gradient-primary mx-auto flex items-center justify-center mb-4">
              <Upload className="w-8 h-8 text-primary-foreground" />
            </div>
            <p className="font-semibold text-foreground">Drop {config.format.toUpperCase()} images here or click to upload</p>
            <p className="text-sm text-muted-foreground mt-1">Multiple files supported · 100% in your browser</p>
          </div>

          {items.length > 0 && (
            <div className="mt-6 space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {items.map(i => (
                  <div key={i.id} className="relative group rounded-lg overflow-hidden border border-border bg-card">
                    <img src={i.preview} alt={i.file.name} className="w-full h-32 object-cover" loading="lazy" />
                    <button
                      onClick={() => remove(i.id)}
                      className="absolute top-1 right-1 p-1.5 rounded-md bg-background/80 opacity-0 group-hover:opacity-100 transition-opacity"
                      aria-label="Remove"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <p className="text-xs truncate px-2 py-1 text-muted-foreground">{i.file.name}</p>
                  </div>
                ))}
                <button
                  onClick={() => inputRef.current?.click()}
                  className="h-32 rounded-lg border-2 border-dashed border-border flex items-center justify-center text-muted-foreground hover:border-primary/50"
                >
                  <Plus className="w-6 h-6" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 p-4 rounded-xl bg-card border border-border">
                <label className="text-sm">
                  <span className="block text-muted-foreground mb-1">Page Size</span>
                  <select value={pageSize} onChange={e => setPageSize(e.target.value as PageSize)} className="w-full bg-background border border-border rounded-md px-2 py-1.5">
                    <option value="A4">A4</option>
                    <option value="Letter">Letter</option>
                    <option value="Auto">Auto (Fit Image)</option>
                  </select>
                </label>
                <label className="text-sm">
                  <span className="block text-muted-foreground mb-1">Orientation</span>
                  <select value={orientation} onChange={e => setOrientation(e.target.value as Orientation)} disabled={pageSize === 'Auto'} className="w-full bg-background border border-border rounded-md px-2 py-1.5 disabled:opacity-50">
                    <option value="portrait">Portrait</option>
                    <option value="landscape">Landscape</option>
                  </select>
                </label>
                <label className="text-sm">
                  <span className="block text-muted-foreground mb-1">Margin</span>
                  <select value={margin} onChange={e => setMargin(e.target.value as Margin)} className="w-full bg-background border border-border rounded-md px-2 py-1.5">
                    <option value="none">None</option>
                    <option value="small">Small</option>
                    <option value="medium">Medium</option>
                    <option value="large">Large</option>
                  </select>
                </label>
                <label className="text-sm">
                  <span className="block text-muted-foreground mb-1">Image Quality: {Math.round(quality * 100)}%</span>
                  <input type="range" min={0.3} max={1} step={0.05} value={quality} onChange={e => setQuality(parseFloat(e.target.value))} className="w-full" />
                </label>
              </div>

              {isProcessing && (
                <div>
                  <Progress value={progress} />
                  <p className="text-xs text-muted-foreground mt-1 text-center">Converting… {progress}%</p>
                </div>
              )}

              <div className="flex flex-wrap gap-3 justify-center">
                <Button onClick={convert} disabled={isProcessing} size="lg">
                  <FileText className="w-4 h-4 mr-1.5" />
                  Convert to PDF
                </Button>
                <Button onClick={reset} variant="outline" disabled={isProcessing}>
                  Clear All
                </Button>
                {resultUrl && (
                  <Button asChild size="lg" variant="default">
                    <a href={resultUrl} download="converted.pdf">
                      <Download className="w-4 h-4 mr-1.5" />
                      Download PDF ({formatBytes(resultSize)})
                    </a>
                  </Button>
                )}
              </div>
            </div>
          )}
        </section>

        <SeoBlock config={config} />
      </main>
      <Footer />
    </div>
  );
};

const SeoBlock: React.FC<{ config: ImagesToPdfPageConfig }> = ({ config }) => (
  <>
    <section className="container max-w-4xl mx-auto px-4 py-12 border-t border-border">
      <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-6">How It Works</h2>
      <div className="grid sm:grid-cols-3 gap-5">
        {[
          { icon: Upload, title: 'Upload', text: `Drag & drop your ${config.format.toUpperCase()} files or click to select multiple images.` },
          { icon: Zap, title: 'Convert', text: 'Choose page size, orientation, margins and quality. Convert in your browser.' },
          { icon: Download, title: 'Download', text: 'Save the merged PDF instantly. No watermark, no sign-up needed.' },
        ].map(s => (
          <div key={s.title} className="p-5 rounded-xl bg-card border border-border">
            <div className="w-10 h-10 rounded-lg gradient-primary flex items-center justify-center mb-3">
              <s.icon className="w-5 h-5 text-primary-foreground" />
            </div>
            <h3 className="font-semibold text-foreground mb-1">{s.title}</h3>
            <p className="text-sm text-muted-foreground">{s.text}</p>
          </div>
        ))}
      </div>
    </section>

    <section className="container max-w-4xl mx-auto px-4 py-12 border-t border-border">
      <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-6">Why Choose This Tool</h2>
      <div className="grid sm:grid-cols-2 gap-5">
        {[
          { icon: Shield, title: '100% Private', text: 'Your files never leave your device. Conversion happens in the browser.' },
          { icon: Zap, title: 'Ultra Fast', text: 'Optimized client-side rendering — no upload wait time.' },
          { icon: ImageIcon, title: 'Multiple Files', text: 'Combine many images into a single, well-organized PDF.' },
          { icon: FileText, title: 'Full Control', text: 'A4, Letter or Auto size; portrait or landscape; adjustable quality.' },
        ].map(f => (
          <div key={f.title} className="flex gap-4 p-5 rounded-xl bg-card border border-border">
            <div className="w-10 h-10 rounded-lg gradient-primary flex items-center justify-center shrink-0">
              <f.icon className="w-5 h-5 text-primary-foreground" />
            </div>
            <div>
              <h3 className="font-semibold text-foreground mb-1">{f.title}</h3>
              <p className="text-sm text-muted-foreground">{f.text}</p>
            </div>
          </div>
        ))}
      </div>
    </section>

    <section className="container max-w-4xl mx-auto px-4 py-12 border-t border-border">
      <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-6">Frequently Asked Questions</h2>
      <div className="space-y-4">
        {config.faq.map(f => (
          <details key={f.q} className="p-5 rounded-xl bg-card border border-border group">
            <summary className="font-semibold text-foreground cursor-pointer list-none flex items-center justify-between">
              {f.q}
              <ArrowRight className="w-4 h-4 transition-transform group-open:rotate-90" />
            </summary>
            <p className="mt-3 text-sm text-muted-foreground leading-relaxed">{f.a}</p>
          </details>
        ))}
      </div>
    </section>

    <section className="container max-w-4xl mx-auto px-4 py-12 border-t border-border">
      <h2 className="text-2xl font-bold text-foreground mb-4">Related Tools</h2>
      <div className="flex flex-wrap gap-3">
        {config.related.map(r => (
          <Link key={r.to} to={r.to} className="px-4 py-2 rounded-lg bg-card border border-border hover:border-primary/50 text-sm font-medium">
            {r.label}
          </Link>
        ))}
      </div>
    </section>
  </>
);

export default ImagesToPdfTool;
