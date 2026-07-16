import React, { useState, useCallback, useRef } from 'react';
import { Helmet } from 'react-helmet-async';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Upload, Download, Trash2, ArrowRight, CheckCircle, AlertCircle, Loader2, Zap, Shield, Globe, Layers, RefreshCw, FileImage, HelpCircle } from 'lucide-react';
import { type ConvertFile, type OutputFormat, genId, detectFormat, getExtension, processConvertQueue, SUPPORTED_INPUT_FORMATS, ACCEPTED_EXTENSIONS } from '@/lib/converter';
import { saveAs } from 'file-saver';
import JSZip from 'jszip';

const formatOptions: { value: OutputFormat; label: string }[] = [
  { value: 'webp', label: 'WebP' },
  { value: 'jpeg', label: 'JPG' },
  { value: 'png', label: 'PNG' },
];

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

const Converter = () => {
  const [files, setFiles] = useState<ConvertFile[]>([]);
  const [outputFormat, setOutputFormat] = useState<OutputFormat>('webp');
  const [quality, setQuality] = useState(0.85);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const filesRef = useRef<ConvertFile[]>([]);

  const handleFiles = useCallback((fileList: FileList | File[]) => {
    const newFiles: ConvertFile[] = Array.from(fileList)
      .filter(f => SUPPORTED_INPUT_FORMATS.includes(f.type) || ACCEPTED_EXTENSIONS.split(',').some(ext => f.name.toLowerCase().endsWith(ext.replace('.', ''))))
      .map(f => ({
        id: genId(),
        file: f,
        name: f.name,
        originalSize: f.size,
        originalFormat: detectFormat(f),
        convertedBlob: null,
        convertedSize: null,
        outputFormat,
        status: 'pending' as const,
        preview: URL.createObjectURL(f),
      }));
    if (newFiles.length > 0) {
      setFiles(prev => {
        const updated = [...prev, ...newFiles];
        filesRef.current = updated;
        return updated;
      });
    }
  }, [outputFormat]);

  const handleUpdate = useCallback((id: string, updates: Partial<ConvertFile>) => {
    setFiles(prev => {
      const updated = prev.map(f => f.id === id ? { ...f, ...updates } : f);
      filesRef.current = updated;
      return updated;
    });
  }, []);

  const startConversion = useCallback(async () => {
    setIsProcessing(true);
    setFiles(prev => {
      const reset = prev.map(f =>
        f.status === 'error' ? { ...f, status: 'pending' as const } : f
      );
      filesRef.current = reset;
      return reset;
    });
    await new Promise<void>(r => setTimeout(r, 0));
    await processConvertQueue(filesRef.current, outputFormat, quality, handleUpdate);
    setIsProcessing(false);
  }, [outputFormat, quality, handleUpdate]);

  const clearAll = useCallback(() => {
    filesRef.current.forEach(f => URL.revokeObjectURL(f.preview));
    filesRef.current = [];
    setFiles([]);
  }, []);

  const downloadSingle = (file: ConvertFile) => {
    if (file.convertedBlob) saveAs(file.convertedBlob, file.name);
  };

  const downloadAll = async () => {
    const done = files.filter(f => f.convertedBlob);
    if (done.length === 0) return;
    const zip = new JSZip();
    done.forEach(f => zip.file(f.name, f.convertedBlob!));
    const blob = await zip.generateAsync({ type: 'blob' });
    saveAs(blob, `converted-images-${getExtension(outputFormat)}.zip`);
  };

  const hasFiles = files.length > 0;
  const hasPending = files.some(f => f.status === 'pending' || f.status === 'error');
  const completedCount = files.filter(f => f.status === 'done').length;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Helmet>
        <title>Image Format Converter – PNG JPG WebP AVIF | Image Size Savior</title>
        <meta name="description" content="Convert images between PNG, JPG, WebP, GIF, AVIF, TIFF & HEIC instantly. Free bulk image converter — 100% browser-based, no uploads." />
        <link rel="canonical" href="https://image-size-pro.lovable.app/converter" />
        <meta property="og:title" content="Image Format Converter – PNG JPG WebP AVIF | Image Size Savior" />
        <meta property="og:description" content="Convert images between PNG, JPG, WebP, GIF, AVIF, TIFF & HEIC instantly. Free bulk image converter — 100% browser-based, no uploads." />
        <meta property="og:url" content="https://image-size-pro.lovable.app/converter" />
        <meta property="og:type" content="website" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Image Format Converter – PNG JPG WebP AVIF | Image Size Savior" />
        <meta name="twitter:description" content="Convert images between PNG, JPG, WebP, GIF, AVIF, TIFF & HEIC instantly. Free bulk image converter — 100% browser-based, no uploads." />
      </Helmet>
      <Header />
      <main className="flex-1">
        {/* Hero */}
        <section className="container max-w-5xl mx-auto px-4 pt-16 pb-10 text-center">
          <div className="inline-block px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold mb-6 border border-primary/20">
            ✦ Free • No Sign-up • 100% Client-Side
          </div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold text-foreground tracking-tight leading-tight">
            Convert images to <br className="hidden sm:block" />
            <span className="text-gradient">any format</span> instantly
          </h1>
          <p className="mt-5 text-lg text-muted-foreground max-w-xl mx-auto leading-relaxed">
            Convert between WebP, JPG, and PNG formats. Fast, free, and 100% in your browser — no uploads needed.
          </p>
        </section>

        {/* Tool */}
        <section className="container max-w-5xl mx-auto px-4 pb-12 space-y-6">
          {hasFiles && (
            <div className="flex justify-end">
              <button
                onClick={clearAll}
                className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
              >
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
            onDrop={e => { e.preventDefault(); setIsDragging(false); handleFiles(e.dataTransfer.files); }}
            onClick={() => document.getElementById('converter-file-input')?.click()}
          >
            <input
              id="converter-file-input"
              type="file"
              multiple
              accept={ACCEPTED_EXTENSIONS}
              className="hidden"
              onChange={e => e.target.files && handleFiles(e.target.files)}
            />
            <div className="flex flex-col items-center gap-4">
              <div className="w-16 h-16 rounded-2xl gradient-primary flex items-center justify-center">
                <Upload className="w-8 h-8 text-primary-foreground" />
              </div>
              <div>
                <p className="text-lg font-semibold text-foreground">Drop images here or click to upload</p>
                <p className="text-sm text-muted-foreground mt-1">Supports PNG, JPG, WebP, SVG, GIF, AVIF, TIFF, HEIC, HEIF</p>
              </div>
            </div>
          </div>

          {hasFiles && (
            <div className="grid md:grid-cols-[300px_1fr] gap-6">
              {/* Settings */}
              <div className="space-y-4">
                <div className="p-5 rounded-xl bg-card border border-border space-y-5">
                  <h3 className="text-sm font-semibold text-foreground">Conversion Settings</h3>

                  <div className="space-y-2">
                    <label className="text-xs font-medium text-muted-foreground">Output Format</label>
                    <div className="flex gap-2">
                      {formatOptions.map(opt => (
                        <button
                          key={opt.value}
                          onClick={() => setOutputFormat(opt.value)}
                          className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors border
                            ${outputFormat === opt.value
                              ? 'border-primary bg-primary/10 text-primary'
                              : 'border-border text-muted-foreground hover:text-foreground hover:bg-secondary'
                            }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {outputFormat !== 'png' && (
                    <div className="space-y-2">
                      <label className="text-xs font-medium text-muted-foreground">
                        Quality: {Math.round(quality * 100)}%
                      </label>
                      <input
                        type="range"
                        min={0.5}
                        max={1}
                        step={0.05}
                        value={quality}
                        onChange={e => setQuality(parseFloat(e.target.value))}
                        className="w-full accent-primary"
                      />
                    </div>
                  )}
                </div>

                <button
                  onClick={startConversion}
                  disabled={isProcessing || !hasPending}
                  className="w-full py-3 rounded-xl gradient-primary text-primary-foreground font-semibold text-sm
                    hover:opacity-90 transition-all disabled:opacity-40 disabled:cursor-not-allowed glow-primary"
                >
                  {isProcessing ? 'Converting...' : `Convert ${files.filter(f => f.status === 'pending').length} Images`}
                </button>

                {completedCount > 0 && (
                  <button
                    onClick={downloadAll}
                    className="w-full py-3 rounded-xl bg-secondary text-secondary-foreground font-semibold text-sm
                      hover:bg-secondary/80 transition-all flex items-center justify-center gap-2"
                  >
                    <Download className="w-4 h-4" /> Download All as ZIP
                  </button>
                )}
              </div>

              {/* File List */}
              <div className="space-y-2 max-h-[600px] overflow-y-auto pr-1">
                {files.map(file => (
                  <div
                    key={file.id}
                    className="flex items-center gap-4 p-3 rounded-xl bg-card border border-border"
                  >
                    <img
                      src={file.preview}
                      alt={file.name}
                      className="w-12 h-12 rounded-lg object-cover bg-muted"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{file.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {file.originalFormat} • {formatSize(file.originalSize)}
                        {file.convertedSize != null && (
                          <span className="ml-2">
                            <ArrowRight className="inline w-3 h-3 mx-1" />
                            {outputFormat.toUpperCase()} • {formatSize(file.convertedSize)}
                          </span>
                        )}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {file.status === 'converting' && <Loader2 className="w-5 h-5 text-primary animate-spin" />}
                      {file.status === 'done' && (
                        <>
                          <CheckCircle className="w-5 h-5 text-primary" />
                          <button
                            onClick={() => downloadSingle(file)}
                            className="p-1.5 rounded-lg hover:bg-secondary transition-colors"
                          >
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
        {/* Supported Formats */}
        <section className="container max-w-5xl mx-auto px-4 py-16">
          <h2 className="text-2xl md:text-3xl font-bold text-foreground text-center mb-3">Supported Formats</h2>
          <p className="text-muted-foreground text-center mb-10 max-w-xl mx-auto">
            Upload images in any of these formats and convert them to WebP, JPG, or PNG.
          </p>
          <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-9 gap-3">
            {['PNG', 'JPG', 'WebP', 'SVG', 'GIF', 'AVIF', 'TIFF', 'HEIC', 'HEIF'].map(fmt => (
              <div key={fmt} className="flex flex-col items-center gap-2 p-4 rounded-xl bg-card border border-border hover:border-primary/40 transition-colors">
                <FileImage className="w-6 h-6 text-primary" />
                <span className="text-sm font-semibold text-foreground">{fmt}</span>
              </div>
            ))}
          </div>
        </section>

        {/* How It Works */}
        <section className="container max-w-5xl mx-auto px-4 py-16">
          <h2 className="text-2xl md:text-3xl font-bold text-foreground text-center mb-10">How It Works</h2>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              { step: '01', icon: Upload, title: 'Upload Images', desc: 'Drag & drop or click to upload your images in any supported format — PNG, JPG, WebP, SVG, GIF, AVIF, TIFF, HEIC, or HEIF.' },
              { step: '02', icon: RefreshCw, title: 'Choose Format & Convert', desc: 'Select your desired output format (WebP, JPG, or PNG), adjust quality, and hit convert. Processing happens instantly in your browser.' },
              { step: '03', icon: Download, title: 'Download Results', desc: 'Download individual files or grab all converted images as a ZIP file. No waiting, no email required.' },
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
          <h2 className="text-2xl md:text-3xl font-bold text-foreground text-center mb-10">Why Use Our Converter?</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { icon: Shield, title: '100% Private', desc: 'All conversion happens in your browser. Your images never leave your device.' },
              { icon: Zap, title: 'Lightning Fast', desc: 'Powered by Canvas API for instant conversions with no server delays.' },
              { icon: Layers, title: 'Bulk Convert', desc: 'Convert hundreds of images at once with parallel processing.' },
              { icon: Globe, title: '9+ Formats', desc: 'Accept PNG, JPG, WebP, SVG, GIF, AVIF, TIFF, HEIC & HEIF as input.' },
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
              { q: 'Is my data safe?', a: 'Absolutely! All image processing happens locally in your browser using the Canvas API. Your images are never uploaded to any server.' },
              { q: 'What input formats are supported?', a: 'We support PNG, JPG/JPEG, WebP, SVG, GIF, AVIF, TIFF, HEIC, and HEIF as input formats. Note: HEIC/HEIF support depends on your browser.' },
              { q: 'What output formats can I convert to?', a: 'You can convert to WebP, JPG, or PNG. These are the formats natively supported by browser Canvas API for high-quality output.' },
              { q: 'Is there a file size or quantity limit?', a: 'There\'s no strict limit! You can convert hundreds of images at once. Processing speed depends on your device\'s capabilities.' },
              { q: 'Why can\'t I convert to GIF or SVG?', a: 'GIF and SVG require specialized encoding that the browser Canvas API doesn\'t support natively. We accept them as input and convert to widely-supported formats.' },
              { q: 'Do I need to create an account?', a: 'No! The converter is completely free with no sign-up, no watermarks, and no limitations.' },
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

export default Converter;
