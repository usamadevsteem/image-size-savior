import React, { useState, useCallback, useRef } from 'react';
import { Helmet } from 'react-helmet-async';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Progress } from '@/components/ui/progress';
import { Download, Trash2, X, CheckCircle, XCircle, Loader2, ImageIcon, Package } from 'lucide-react';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import { supabase } from '@/integrations/supabase/client';

interface ImageEntry {
  id: string;
  url: string;
  status: 'pending' | 'downloading' | 'done' | 'error';
  blob?: Blob;
  preview?: string;
  error?: string;
  fileName: string;
}

const VALID_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];

function isValidImageUrl(url: string): boolean {
  try {
    const u = new URL(url);
    const path = u.pathname.toLowerCase();
    return VALID_EXTENSIONS.some(ext => path.endsWith(ext));
  } catch {
    return false;
  }
}

const BulkDownloader: React.FC = () => {
  const [urlText, setUrlText] = useState('');
  const [images, setImages] = useState<ImageEntry[]>([]);
  const [isDownloading, setIsDownloading] = useState(false);
  const abortRef = useRef(false);

  const parseUrls = useCallback(() => {
    const urls = urlText
      .split('\n')
      .map(u => u.trim())
      .filter(u => u.length > 0)
      .slice(0, 1500);

    const entries: ImageEntry[] = [];
    urls.forEach((url, i) => {
      const valid = isValidImageUrl(url);
      const ext = valid ? url.match(/\.(jpg|jpeg|png|webp|gif)/i)?.[0] || '.jpg' : '.jpg';
      entries.push({
        id: `${i}-${Date.now()}`,
        url,
        status: valid ? 'pending' : 'error',
        error: valid ? undefined : 'Invalid image URL',
        fileName: `image-${i + 1}${ext}`,
      });
    });

    setImages(entries);
  }, [urlText]);

  const removeImage = useCallback((id: string) => {
    setImages(prev => prev.filter(img => img.id !== id));
  }, []);

  const clearAll = useCallback(() => {
    setImages([]);
    setUrlText('');
  }, []);

  const completedCount = images.filter(i => i.status === 'done').length;
  const errorCount = images.filter(i => i.status === 'error').length;
  const totalValid = images.filter(i => i.status !== 'error' || i.blob).length;
  const progress = totalValid > 0 ? Math.round((completedCount / totalValid) * 100) : 0;

  const downloadAll = useCallback(async () => {
    setIsDownloading(true);
    abortRef.current = false;

    const updated = [...images];
    const CONCURRENCY = 6;
    let index = 0;

    const worker = async () => {
      while (index < updated.length && !abortRef.current) {
        const i = index++;
        const entry = updated[i];
        if (entry.status === 'error') continue;

        entry.status = 'downloading';
        setImages([...updated]);

        try {
          const response = await fetch(
            `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/proxy-image`,
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'apikey': import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
                'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
              },
              body: JSON.stringify({ url: entry.url }),
            }
          );
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          const blob = await response.blob();
          entry.blob = blob;
          entry.preview = URL.createObjectURL(blob);
          entry.status = 'done';
        } catch (e: any) {
          entry.status = 'error';
          entry.error = e.message || 'Download failed';
        }
        setImages([...updated]);
      }
    };

    await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));
    setIsDownloading(false);
  }, [images]);

  const downloadSingle = useCallback((entry: ImageEntry) => {
    if (entry.blob) saveAs(entry.blob, entry.fileName);
  }, []);

  const downloadAsZip = useCallback(async () => {
    const zip = new JSZip();
    const done = images.filter(i => i.status === 'done' && i.blob);
    if (done.length === 0) return;

    done.forEach(img => {
      zip.file(img.fileName, img.blob!);
    });

    const content = await zip.generateAsync({ type: 'blob' });
    saveAs(content, 'bulk-images.zip');
  }, [images]);

  const hasImages = images.length > 0;
  const hasDone = images.some(i => i.status === 'done');

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Helmet>
        <title>Bulk Image Downloader – Download URLs to ZIP | Image Size Savior</title>
        <meta name="description" content="Download images in bulk from a list of URLs and save them all as a ZIP. Free online bulk image downloader — instant, no signup needed." />
        <link rel="canonical" href="https://image-size-pro.lovable.app/bulk-downloader" />
        <meta property="og:title" content="Bulk Image Downloader – Download URLs to ZIP | Image Size Savior" />
        <meta property="og:description" content="Download images in bulk from a list of URLs and save them all as a ZIP. Free online bulk image downloader — instant, no signup needed." />
        <meta property="og:url" content="https://image-size-pro.lovable.app/bulk-downloader" />
        <meta property="og:type" content="website" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Bulk Image Downloader – Download URLs to ZIP | Image Size Savior" />
        <meta name="twitter:description" content="Download images in bulk from a list of URLs and save them all as a ZIP. Free online bulk image downloader — instant, no signup needed." />
      </Helmet>
      <Header />
      <main className="flex-1 container max-w-4xl mx-auto px-4 py-10">
        <div className="text-center mb-8">
          <div className="inline-block px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold mb-4 border border-primary/20">
            <Package className="inline w-3 h-3 mr-1 -mt-0.5" /> Bulk Downloader
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold text-foreground tracking-tight">
            Bulk Image <span className="text-gradient">Downloader</span>
          </h1>
          <p className="mt-3 text-muted-foreground max-w-lg mx-auto">
            Paste up to 1000+ image URLs, preview them, and download all as a ZIP file instantly.
          </p>
        </div>

        {/* URL Input */}
        <div className="space-y-4 mb-8">
          <Textarea
            value={urlText}
            onChange={(e) => setUrlText(e.target.value)}
            placeholder={"https://example.com/image1.jpg\nhttps://example.com/image2.png\nhttps://example.com/image3.webp\n\nPaste one URL per line..."}
            className="min-h-[180px] font-mono text-sm bg-card"
          />
          <div className="flex flex-wrap gap-3">
            <Button onClick={parseUrls} disabled={!urlText.trim()}>
              <ImageIcon className="w-4 h-4" /> Load URLs
            </Button>
            {hasImages && (
              <>
                <Button onClick={downloadAll} disabled={isDownloading} variant="default">
                  {isDownloading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                  {isDownloading ? 'Downloading...' : 'Download Images'}
                </Button>
                {hasDone && (
                  <Button onClick={downloadAsZip} variant="secondary">
                    <Package className="w-4 h-4" /> Download ZIP
                  </Button>
                )}
                <Button onClick={clearAll} variant="outline">
                  <Trash2 className="w-4 h-4" /> Clear All
                </Button>
              </>
            )}
          </div>
        </div>

        {/* Progress */}
        {hasImages && (
          <div className="mb-6 space-y-2">
            <div className="flex justify-between text-sm text-muted-foreground">
              <span>{completedCount} of {totalValid} downloaded</span>
              {errorCount > 0 && <span className="text-destructive">{errorCount} failed</span>}
            </div>
            <Progress value={progress} className="h-2" />
          </div>
        )}

        {/* Image List */}
        {hasImages && (
          <div className="space-y-2">
            {images.map(img => (
              <div
                key={img.id}
                className="flex items-center gap-3 p-3 rounded-lg bg-card border border-border hover:border-primary/30 transition-colors"
              >
                {/* Thumbnail */}
                <div className="w-10 h-10 rounded-lg bg-muted flex-shrink-0 overflow-hidden flex items-center justify-center">
                  {img.preview ? (
                    <img src={img.preview} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <ImageIcon className="w-4 h-4 text-muted-foreground" />
                  )}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-mono text-muted-foreground truncate">{img.url}</p>
                  <p className="text-xs text-foreground">{img.fileName}</p>
                </div>

                {/* Status */}
                <div className="flex items-center gap-2 flex-shrink-0">
                  {img.status === 'pending' && (
                    <span className="text-xs text-muted-foreground px-2 py-0.5 rounded bg-muted">Pending</span>
                  )}
                  {img.status === 'downloading' && (
                    <Loader2 className="w-4 h-4 text-primary animate-spin" />
                  )}
                  {img.status === 'done' && (
                    <>
                      <CheckCircle className="w-4 h-4 text-primary" />
                      <button onClick={() => downloadSingle(img)} className="p-1 rounded hover:bg-secondary transition-colors">
                        <Download className="w-3.5 h-3.5 text-muted-foreground" />
                      </button>
                    </>
                  )}
                  {img.status === 'error' && (
                    <div className="flex items-center gap-1 text-xs text-destructive" title={img.error}>
                      <XCircle className="w-4 h-4" />
                      <span>Failed</span>
                    </div>
                  )}
                  <button onClick={() => removeImage(img.id)} className="p-1 rounded hover:bg-secondary transition-colors">
                    <X className="w-3.5 h-3.5 text-muted-foreground" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
};

export default BulkDownloader;
