import React, { useState, useCallback, useRef } from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Upload, Download, Trash2, ArrowRight, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { type ConvertFile, type OutputFormat, genId, detectFormat, getExtension, processConvertQueue } from '@/lib/converter';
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
    const validTypes = ['image/webp', 'image/jpeg', 'image/png', 'image/jpg'];
    const newFiles: ConvertFile[] = Array.from(fileList)
      .filter(f => validTypes.includes(f.type))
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
              accept=".webp,.jpg,.jpeg,.png"
              className="hidden"
              onChange={e => e.target.files && handleFiles(e.target.files)}
            />
            <div className="flex flex-col items-center gap-4">
              <div className="w-16 h-16 rounded-2xl gradient-primary flex items-center justify-center">
                <Upload className="w-8 h-8 text-primary-foreground" />
              </div>
              <div>
                <p className="text-lg font-semibold text-foreground">Drop images here or click to upload</p>
                <p className="text-sm text-muted-foreground mt-1">Supports WebP, JPG, PNG • Up to 300 images</p>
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
      </main>
      <Footer />
    </div>
  );
};

export default Converter;
