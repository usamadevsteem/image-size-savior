import React, { useCallback, useRef, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Upload, Download, FileText, Zap, Shield, Image as ImageIcon, ArrowRight, Trash2 } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { pdfToImages, type RenderedImage, formatBytes } from '@/lib/pdf-image-convert';

export interface PdfToImagesPageConfig {
  format: 'jpeg' | 'png';
  title: string;
  metaTitle: string;
  metaDescription: string;
  canonical: string;
  h1: string;
  intro: string;
  faq: { q: string; a: string }[];
  related: { label: string; to: string }[];
}

const PdfToImagesTool: React.FC<{ config: PdfToImagesPageConfig }> = ({ config }) => {
  const [file, setFile] = useState<File | null>(null);
  const [scale, setScale] = useState(2);
  const [quality, setQuality] = useState(0.92);
  const [pageFrom, setPageFrom] = useState<number | ''>('');
  const [pageTo, setPageTo] = useState<number | ''>('');
  const [progress, setProgress] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [results, setResults] = useState<RenderedImage[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  const ext = config.format === 'jpeg' ? 'jpg' : 'png';

  const onFile = useCallback((f: File) => {
    if (f.type !== 'application/pdf') {
      toast({ title: 'Invalid file', description: 'Please select a PDF file.', variant: 'destructive' });
      return;
    }
    results.forEach(r => URL.revokeObjectURL(r.url));
    setResults([]);
    setFile(f);
  }, [results]);

  const reset = () => {
    results.forEach(r => URL.revokeObjectURL(r.url));
    setResults([]);
    setFile(null);
    setProgress(0);
    setPageFrom('');
    setPageTo('');
  };

  const convert = async () => {
    if (!file) return;
    setIsProcessing(true);
    setProgress(0);
    try {
      const range =
        pageFrom !== '' && pageTo !== '' ? { from: Number(pageFrom), to: Number(pageTo) } : null;
      const out = await pdfToImages(
        file,
        { format: config.format, quality, scale, pageRange: range },
        p => setProgress(p)
      );
      setResults(out);
      toast({ title: 'Conversion complete', description: `${out.length} page${out.length > 1 ? 's' : ''} converted.` });
    } catch (e: any) {
      toast({ title: 'Conversion failed', description: e?.message || 'Unknown error', variant: 'destructive' });
    } finally {
      setIsProcessing(false);
    }
  };

  const downloadZip = async () => {
    const zip = new JSZip();
    const baseName = file?.name.replace(/\.pdf$/i, '') || 'pdf';
    results.forEach(r => zip.file(`${baseName}-page-${r.pageNumber}.${ext}`, r.blob));
    const blob = await zip.generateAsync({ type: 'blob' });
    saveAs(blob, `${baseName}-${ext}.zip`);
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
          <h1 className="text-4xl md:text-5xl font-extrabold text-foreground tracking-tight">{config.h1}</h1>
          <p className="mt-4 text-lg text-muted-foreground max-w-2xl mx-auto">{config.intro}</p>
        </section>

        <section className="container max-w-4xl mx-auto px-4 pb-10">
          {!file ? (
            <div
              className="border-2 border-dashed border-border rounded-2xl p-10 text-center bg-card hover:border-primary/50 transition-colors cursor-pointer"
              onClick={() => inputRef.current?.click()}
              onDragOver={e => e.preventDefault()}
              onDrop={e => {
                e.preventDefault();
                if (e.dataTransfer.files[0]) onFile(e.dataTransfer.files[0]);
              }}
            >
              <input
                ref={inputRef}
                type="file"
                accept="application/pdf,.pdf"
                className="hidden"
                onChange={e => e.target.files?.[0] && onFile(e.target.files[0])}
              />
              <div className="w-16 h-16 rounded-2xl gradient-primary mx-auto flex items-center justify-center mb-4">
                <Upload className="w-8 h-8 text-primary-foreground" />
              </div>
              <p className="font-semibold text-foreground">Drop a PDF here or click to upload</p>
              <p className="text-sm text-muted-foreground mt-1">100% in your browser · No upload needed</p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 rounded-xl bg-card border border-border">
                <div className="flex items-center gap-3">
                  <FileText className="w-6 h-6 text-primary" />
                  <div>
                    <p className="font-semibold text-foreground truncate max-w-xs">{file.name}</p>
                    <p className="text-xs text-muted-foreground">{formatBytes(file.size)}</p>
                  </div>
                </div>
                <Button variant="ghost" size="sm" onClick={reset}>
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-xl bg-card border border-border">
                <label className="text-sm">
                  <span className="block text-muted-foreground mb-1">Quality (DPI scale)</span>
                  <select value={scale} onChange={e => setScale(Number(e.target.value))} className="w-full bg-background border border-border rounded-md px-2 py-1.5">
                    <option value={1}>Standard (72 DPI)</option>
                    <option value={2}>High (144 DPI)</option>
                    <option value={3}>Ultra (216 DPI)</option>
                  </select>
                </label>
                {config.format === 'jpeg' && (
                  <label className="text-sm">
                    <span className="block text-muted-foreground mb-1">JPG Quality: {Math.round(quality * 100)}%</span>
                    <input type="range" min={0.3} max={1} step={0.05} value={quality} onChange={e => setQuality(parseFloat(e.target.value))} className="w-full" />
                  </label>
                )}
                <label className="text-sm">
                  <span className="block text-muted-foreground mb-1">From page (optional)</span>
                  <input type="number" min={1} value={pageFrom} onChange={e => setPageFrom(e.target.value ? Number(e.target.value) : '')} className="w-full bg-background border border-border rounded-md px-2 py-1.5" />
                </label>
                <label className="text-sm">
                  <span className="block text-muted-foreground mb-1">To page (optional)</span>
                  <input type="number" min={1} value={pageTo} onChange={e => setPageTo(e.target.value ? Number(e.target.value) : '')} className="w-full bg-background border border-border rounded-md px-2 py-1.5" />
                </label>
              </div>

              {isProcessing && (
                <div>
                  <Progress value={progress} />
                  <p className="text-xs text-muted-foreground mt-1 text-center">Rendering… {progress}%</p>
                </div>
              )}

              <div className="flex flex-wrap gap-3 justify-center">
                <Button onClick={convert} disabled={isProcessing} size="lg">
                  <ImageIcon className="w-4 h-4 mr-1.5" />
                  Convert to {ext.toUpperCase()}
                </Button>
                {results.length > 0 && (
                  <Button onClick={downloadZip} variant="default" size="lg">
                    <Download className="w-4 h-4 mr-1.5" />
                    Download All as ZIP
                  </Button>
                )}
              </div>

              {results.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {results.map(r => {
                    const baseName = file.name.replace(/\.pdf$/i, '');
                    const fileName = `${baseName}-page-${r.pageNumber}.${ext}`;
                    return (
                      <div key={r.pageNumber} className="rounded-lg overflow-hidden border border-border bg-card">
                        <img src={r.url} alt={`Page ${r.pageNumber}`} className="w-full h-40 object-contain bg-muted" loading="lazy" />
                        <div className="p-2 flex items-center justify-between gap-2">
                          <span className="text-xs text-muted-foreground">Page {r.pageNumber}</span>
                          <a href={r.url} download={fileName} className="text-xs font-medium text-primary inline-flex items-center gap-1">
                            <Download className="w-3 h-3" /> {ext.toUpperCase()}
                          </a>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </section>

        <section className="container max-w-4xl mx-auto px-4 py-12 border-t border-border">
          <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-6">How It Works</h2>
          <div className="grid sm:grid-cols-3 gap-5">
            {[
              { icon: Upload, title: 'Upload PDF', text: 'Drag & drop your PDF file or click to browse.' },
              { icon: Zap, title: 'Render Pages', text: `Each page renders to a high-quality ${ext.toUpperCase()} image in your browser.` },
              { icon: Download, title: 'Download', text: 'Save individual images or grab all pages as a ZIP file.' },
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
          <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-6">Why Use Our Converter</h2>
          <div className="grid sm:grid-cols-2 gap-5">
            {[
              { icon: Shield, title: '100% Private', text: 'Files never leave your device — fully client-side rendering.' },
              { icon: Zap, title: 'Lightning Fast', text: 'No upload step. Conversion starts the moment you choose a file.' },
              { icon: ImageIcon, title: 'High Quality', text: `Choose up to 216 DPI for crisp ${ext.toUpperCase()} images.` },
              { icon: FileText, title: 'Page Range', text: 'Convert the whole document or a specific page range.' },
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
      </main>
      <Footer />
    </div>
  );
};

export default PdfToImagesTool;
