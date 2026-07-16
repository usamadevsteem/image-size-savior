import React, { useState, useCallback } from 'react';
import { Helmet } from 'react-helmet-async';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import {
  Upload, Download, Trash2, FileText, Zap, Shield, CheckCircle2,
  ArrowRight, Plus, FileDown, Gauge
} from 'lucide-react';
import {
  type PdfFile, type CompressionLevel,
  generatePdfId, formatSize, getReduction, compressPdf
} from '@/lib/pdf-compress';
import { toast } from '@/hooks/use-toast';

const compressionLevels: { value: CompressionLevel; label: string; desc: string; icon: React.ElementType }[] = [
  { value: 'extreme', label: 'Extreme Compression', desc: 'Less quality, high compression', icon: Zap },
  { value: 'recommended', label: 'Recommended', desc: 'Good quality, good compression', icon: Gauge },
  { value: 'less', label: 'Less Compression', desc: 'High quality, less compression', icon: Shield },
];

const PdfCompress: React.FC = () => {
  const [files, setFiles] = useState<PdfFile[]>([]);
  const [level, setLevel] = useState<CompressionLevel>('recommended');
  const [isProcessing, setIsProcessing] = useState(false);
  const [step, setStep] = useState<'upload' | 'settings' | 'done'>('upload');

  const handleFiles = useCallback((fileList: FileList | File[]) => {
    const pdfs: PdfFile[] = Array.from(fileList)
      .filter(f => f.type === 'application/pdf')
      .map(f => ({
        id: generatePdfId(),
        file: f,
        name: f.name,
        originalSize: f.size,
        compressedSize: null,
        compressedBlob: null,
        status: 'pending',
        progress: 0,
      }));
    if (pdfs.length === 0) {
      toast({ title: 'Invalid file', description: 'Please select PDF files only.', variant: 'destructive' });
      return;
    }
    setFiles(prev => [...prev, ...pdfs]);
    setStep('settings');
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    handleFiles(e.dataTransfer.files);
  }, [handleFiles]);

  const removeFile = (id: string) => {
    setFiles(prev => {
      const next = prev.filter(f => f.id !== id);
      if (next.length === 0) setStep('upload');
      return next;
    });
  };

  const startCompression = async () => {
    setIsProcessing(true);
    for (const pdfFile of files) {
      if (pdfFile.status === 'done') continue;
      setFiles(prev => prev.map(f => f.id === pdfFile.id ? { ...f, status: 'processing', progress: 0 } : f));
      try {
        const result = await compressPdf(pdfFile.file, level, (p) => {
          setFiles(prev => prev.map(f => f.id === pdfFile.id ? { ...f, progress: p } : f));
        });
        setFiles(prev => prev.map(f => f.id === pdfFile.id ? {
          ...f, status: 'done', progress: 100,
          compressedSize: result.size, compressedBlob: result.blob, pages: result.pages
        } : f));
      } catch (err) {
        setFiles(prev => prev.map(f => f.id === pdfFile.id ? {
          ...f, status: 'error', error: err instanceof Error ? err.message : 'Failed'
        } : f));
      }
    }
    setIsProcessing(false);
    setStep('done');
  };

  const downloadFile = (pdf: PdfFile) => {
    if (!pdf.compressedBlob) return;
    const url = URL.createObjectURL(pdf.compressedBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = pdf.name.replace('.pdf', '-compressed.pdf');
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadAll = async () => {
    const done = files.filter(f => f.compressedBlob);
    if (done.length === 1) { downloadFile(done[0]); return; }
    const JSZip = (await import('jszip')).default;
    const zip = new JSZip();
    done.forEach(f => {
      if (f.compressedBlob) zip.file(f.name.replace('.pdf', '-compressed.pdf'), f.compressedBlob);
    });
    const blob = await zip.generateAsync({ type: 'blob' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'compressed-pdfs.zip';
    a.click();
    URL.revokeObjectURL(url);
  };

  const resetAll = () => {
    setFiles([]);
    setStep('upload');
  };

  const totalOriginal = files.reduce((s, f) => s + f.originalSize, 0);
  const totalCompressed = files.reduce((s, f) => s + (f.compressedSize || 0), 0);
  const allDone = files.length > 0 && files.every(f => f.status === 'done' || f.status === 'error');

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Helmet>
        <title>PDF Compressor – Reduce PDF Size Free | Image Size Savior</title>
        <meta name="description" content="Compress PDF files to a smaller size while keeping quality. Free online PDF compressor — 100% browser-based, no uploads, no signup." />
        <link rel="canonical" href="https://image-size-pro.lovable.app/pdf-compress" />
        <meta property="og:title" content="PDF Compressor – Reduce PDF Size Free | Image Size Savior" />
        <meta property="og:description" content="Compress PDF files to a smaller size while keeping quality. Free online PDF compressor — 100% browser-based, no uploads, no signup." />
        <meta property="og:url" content="https://image-size-pro.lovable.app/pdf-compress" />
        <meta property="og:type" content="website" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="PDF Compressor – Reduce PDF Size Free | Image Size Savior" />
        <meta name="twitter:description" content="Compress PDF files to a smaller size while keeping quality. Free online PDF compressor — 100% browser-based, no uploads, no signup." />
      </Helmet>
      <Header />
      <main className="flex-1">
        {/* Hero */}
        <section className="container max-w-4xl mx-auto px-4 pt-16 pb-8 text-center">
          <div className="inline-block px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold mb-6 border border-primary/20">
            <FileText className="inline w-3 h-3 mr-1 -mt-0.5" /> 100% Browser-Based
          </div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold text-foreground tracking-tight leading-tight">
            Compress <span className="text-gradient">PDF</span> files
          </h1>
          <p className="mt-5 text-lg text-muted-foreground max-w-xl mx-auto leading-relaxed">
            Reduce file size while optimizing for maximal PDF quality. Your files never leave your browser.
          </p>
        </section>

        <section className="container max-w-4xl mx-auto px-4 pb-20">
          {/* Upload Step */}
          {step === 'upload' && (
            <div
              className="border-2 border-dashed rounded-2xl p-16 text-center transition-all duration-300 cursor-pointer border-border hover:border-primary/40"
              onDragOver={(e) => e.preventDefault()}
              onDrop={handleDrop}
              onClick={() => document.getElementById('pdf-input')?.click()}
            >
              <input
                id="pdf-input"
                type="file"
                multiple
                accept=".pdf"
                className="hidden"
                onChange={(e) => e.target.files && handleFiles(e.target.files)}
              />
              <div className="flex flex-col items-center gap-4">
                <div className="w-20 h-20 rounded-2xl gradient-primary flex items-center justify-center">
                  <Upload className="w-10 h-10 text-primary-foreground" />
                </div>
                <div>
                  <p className="text-xl font-bold text-foreground">Select PDF files</p>
                  <p className="text-sm text-muted-foreground mt-2">or drop PDFs here</p>
                </div>
              </div>
            </div>
          )}

          {/* Settings Step */}
          {step === 'settings' && !allDone && (
            <div className="space-y-6">
              {/* File list */}
              <div className="space-y-3">
                {files.map(pdf => (
                  <div key={pdf.id} className="flex items-center gap-4 p-4 rounded-xl bg-card border border-border">
                    <FileText className="w-8 h-8 text-primary shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{pdf.name}</p>
                      <p className="text-xs text-muted-foreground">{formatSize(pdf.originalSize)}</p>
                      {pdf.status === 'processing' && (
                        <Progress value={pdf.progress} className="mt-2 h-2" />
                      )}
                    </div>
                    {pdf.status !== 'processing' && (
                      <button onClick={() => removeFile(pdf.id)} className="text-muted-foreground hover:text-destructive transition-colors">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
                <button
                  onClick={() => document.getElementById('pdf-input-more')?.click()}
                  className="flex items-center gap-2 text-sm text-primary font-medium hover:underline"
                >
                  <Plus className="w-4 h-4" /> Add more PDFs
                </button>
                <input
                  id="pdf-input-more"
                  type="file"
                  multiple
                  accept=".pdf"
                  className="hidden"
                  onChange={(e) => e.target.files && handleFiles(e.target.files)}
                />
              </div>

              {/* Compression level */}
              <div className="space-y-3">
                <h3 className="text-base font-semibold text-foreground">Compression Level</h3>
                <div className="grid sm:grid-cols-3 gap-3">
                  {compressionLevels.map(opt => (
                    <button
                      key={opt.value}
                      onClick={() => setLevel(opt.value)}
                      className={`p-4 rounded-xl border-2 text-left transition-all duration-200
                        ${level === opt.value
                          ? 'border-primary bg-primary/5'
                          : 'border-border hover:border-primary/30 bg-card'}`}
                    >
                      <opt.icon className={`w-5 h-5 mb-2 ${level === opt.value ? 'text-primary' : 'text-muted-foreground'}`} />
                      <p className="text-sm font-semibold text-foreground">{opt.label}</p>
                      <p className="text-xs text-muted-foreground mt-1">{opt.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Compress button */}
              <Button
                onClick={startCompression}
                disabled={isProcessing || files.length === 0}
                className="w-full py-6 text-base font-bold rounded-xl gradient-primary text-primary-foreground hover:opacity-90 glow-primary"
                size="lg"
              >
                {isProcessing ? 'Compressing...' : `Compress PDF${files.length > 1 ? 's' : ''}`}
              </Button>
            </div>
          )}

          {/* Done Step */}
          {(step === 'done' || allDone) && files.length > 0 && (
            <div className="space-y-6">
              {/* Stats */}
              {totalCompressed > 0 && (
                <div className="p-6 rounded-2xl bg-card border border-border text-center space-y-2">
                  <CheckCircle2 className="w-12 h-12 text-primary mx-auto" />
                  <p className="text-2xl font-extrabold text-foreground">
                    {getReduction(totalOriginal, totalCompressed)}% smaller
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {formatSize(totalOriginal)} → {formatSize(totalCompressed)}
                  </p>
                </div>
              )}

              {/* File results */}
              <div className="space-y-3">
                {files.map(pdf => (
                  <div key={pdf.id} className="flex items-center gap-4 p-4 rounded-xl bg-card border border-border">
                    <FileText className="w-8 h-8 text-primary shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{pdf.name}</p>
                      {pdf.status === 'done' && pdf.compressedSize != null && (
                        <p className="text-xs text-muted-foreground">
                          {formatSize(pdf.originalSize)} → {formatSize(pdf.compressedSize)}
                          <span className="text-primary font-semibold ml-2">
                            -{getReduction(pdf.originalSize, pdf.compressedSize)}%
                          </span>
                        </p>
                      )}
                      {pdf.status === 'error' && (
                        <p className="text-xs text-destructive">{pdf.error || 'Compression failed'}</p>
                      )}
                    </div>
                    {pdf.status === 'done' && pdf.compressedBlob && (
                      <Button size="sm" variant="outline" onClick={() => downloadFile(pdf)}>
                        <Download className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                ))}
              </div>

              {/* Actions */}
              <div className="flex flex-col sm:flex-row gap-3">
                <Button
                  onClick={downloadAll}
                  className="flex-1 py-5 text-base font-bold rounded-xl gradient-primary text-primary-foreground hover:opacity-90 glow-primary"
                  size="lg"
                >
                  <FileDown className="w-5 h-5 mr-2" />
                  Download {files.filter(f => f.compressedBlob).length > 1 ? 'All' : 'Compressed PDF'}
                </Button>
                <Button
                  onClick={resetAll}
                  variant="outline"
                  size="lg"
                  className="py-5 rounded-xl"
                >
                  Compress More PDFs
                </Button>
              </div>
            </div>
          )}
        </section>

        {/* Features */}
        <section className="container max-w-4xl mx-auto px-4 py-16 border-t border-border">
          <h2 className="text-3xl font-extrabold text-foreground text-center tracking-tight">
            How It Works
          </h2>
          <div className="grid md:grid-cols-3 gap-8 mt-10">
            {[
              { step: '01', title: 'Upload PDF', desc: 'Select or drag & drop your PDF files. Multiple files supported.' },
              { step: '02', title: 'Choose Level', desc: 'Pick from Extreme, Recommended, or Less compression.' },
              { step: '03', title: 'Download', desc: 'Get your compressed PDF instantly. No server upload needed.' },
            ].map(item => (
              <div key={item.step} className="text-center space-y-4 p-6 rounded-xl bg-card/50 border border-border">
                <span className="text-5xl font-extrabold text-gradient font-mono">{item.step}</span>
                <h3 className="text-lg font-semibold text-foreground">{item.title}</h3>
                <p className="text-sm text-muted-foreground">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section className="container max-w-3xl mx-auto px-4 py-16 border-t border-border">
          <h2 className="text-3xl font-extrabold text-foreground text-center tracking-tight mb-10">
            Frequently Asked Questions
          </h2>
          <div className="space-y-4">
            {[
              { q: 'Is this really free?', a: 'Yes, 100% free with no limits, no sign-up, and no watermarks.' },
              { q: 'Are my PDFs uploaded to a server?', a: 'No. All compression happens locally in your browser. Your files never leave your device.' },
              { q: 'What compression levels are available?', a: 'Three levels: Extreme (maximum size reduction), Recommended (balanced), and Less (highest quality preservation).' },
              { q: 'Can I compress multiple PDFs at once?', a: 'Yes! Upload as many PDFs as you need and compress them all in one batch.' },
              { q: 'Will compression affect my PDF quality?', a: 'The tool optimizes internal structures. Text remains crisp. Image-heavy PDFs see more size reduction with minimal quality loss.' },
            ].map((faq, i) => (
              <div key={i} className="p-5 rounded-xl bg-card border border-border">
                <h3 className="text-base font-semibold text-foreground">{faq.q}</h3>
                <p className="text-sm text-muted-foreground mt-2 leading-relaxed">{faq.a}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default PdfCompress;
