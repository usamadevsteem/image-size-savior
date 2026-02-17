import React, { useState, useCallback } from 'react';
import DropZone from '@/components/DropZone';
import CompressionSettings from '@/components/CompressionSettings';
import ImageItem from '@/components/ImageItem';
import StatsBar from '@/components/StatsBar';
import { processQueue, type ImageFile, type CompressionOptions } from '@/lib/compression';
import { downloadAllAsZip } from '@/lib/download';
import { Zap, Download, Trash2 } from 'lucide-react';

const Index = () => {
  const [images, setImages] = useState<ImageFile[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [quality, setQuality] = useState(0.8);
  const [maxWidth, setMaxWidth] = useState(1200);
  const [targetSize, setTargetSize] = useState(100);
  const [convertToWebP, setConvertToWebP] = useState(true);

  const handleImagesAdded = useCallback((newImages: ImageFile[]) => {
    setImages(prev => [...prev, ...newImages]);
  }, []);

  const handleUpdate = useCallback((id: string, updates: Partial<ImageFile>) => {
    setImages(prev => prev.map(img => img.id === id ? { ...img, ...updates } : img));
  }, []);

  const startCompression = useCallback(async () => {
    setIsProcessing(true);
    const options: CompressionOptions = {
      quality,
      maxWidth,
      targetSize,
      convertToWebP,
      removeMetadata: true,
    };

    // Reset pending items
    setImages(prev => prev.map(img =>
      img.status === 'error' ? { ...img, status: 'pending' as const, progress: 0 } : img
    ));

    await processQueue(images, options, handleUpdate);
    setIsProcessing(false);
  }, [images, quality, maxWidth, targetSize, convertToWebP, handleUpdate]);

  const clearAll = useCallback(() => {
    images.forEach(img => {
      if (img.preview) URL.revokeObjectURL(img.preview);
    });
    setImages([]);
  }, [images]);

  const completedImages = images.filter(img => img.compressedBlob);
  const hasImages = images.length > 0;
  const hasPending = images.some(img => img.status === 'pending' || img.status === 'error');

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border">
        <div className="container max-w-5xl mx-auto px-4 py-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl gradient-primary flex items-center justify-center">
              <Zap className="w-5 h-5 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-foreground tracking-tight">ImageSizePro</h1>
              <p className="text-xs text-muted-foreground">Bulk WebP Optimizer</p>
            </div>
          </div>
          {hasImages && (
            <button
              onClick={clearAll}
              className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
              Clear All
            </button>
          )}
        </div>
      </header>

      <main className="container max-w-5xl mx-auto px-4 py-8 space-y-6">
        {/* Hero when empty */}
        {!hasImages && (
          <div className="text-center py-6">
            <h2 className="text-3xl md:text-4xl font-extrabold text-foreground tracking-tight">
              Compress images <span className="text-gradient">in bulk</span>
            </h2>
            <p className="mt-3 text-muted-foreground max-w-lg mx-auto">
              Reduce file size below 100KB while maintaining quality. 
              Client-side processing — your images never leave your browser.
            </p>
          </div>
        )}

        {/* Drop Zone */}
        <DropZone onImagesAdded={handleImagesAdded} />

        {hasImages && (
          <>
            {/* Stats */}
            <StatsBar images={images} />

            <div className="grid md:grid-cols-[300px_1fr] gap-6">
              {/* Settings */}
              <div className="space-y-4">
                <CompressionSettings
                  quality={quality}
                  maxWidth={maxWidth}
                  targetSize={targetSize}
                  convertToWebP={convertToWebP}
                  onQualityChange={setQuality}
                  onMaxWidthChange={setMaxWidth}
                  onTargetSizeChange={setTargetSize}
                  onConvertToWebPChange={setConvertToWebP}
                />

                {/* Action Buttons */}
                <button
                  onClick={startCompression}
                  disabled={isProcessing || !hasPending}
                  className="w-full py-3 rounded-xl gradient-primary text-primary-foreground font-semibold text-sm
                    hover:opacity-90 transition-all disabled:opacity-40 disabled:cursor-not-allowed glow-primary"
                >
                  {isProcessing ? 'Compressing...' : `Compress ${images.filter(i => i.status === 'pending').length} Images`}
                </button>

                {completedImages.length > 0 && (
                  <button
                    onClick={() => downloadAllAsZip(images)}
                    className="w-full py-3 rounded-xl bg-secondary text-secondary-foreground font-semibold text-sm
                      hover:bg-secondary/80 transition-all flex items-center justify-center gap-2"
                  >
                    <Download className="w-4 h-4" />
                    Download All as ZIP
                  </button>
                )}
              </div>

              {/* Image List */}
              <div className="space-y-2 max-h-[600px] overflow-y-auto pr-1">
                {images.map(image => (
                  <ImageItem key={image.id} image={image} />
                ))}
              </div>
            </div>
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-border mt-16">
        <div className="container max-w-5xl mx-auto px-4 py-6 text-center text-xs text-muted-foreground">
          100% client-side • No uploads • No data stored • Free forever
        </div>
      </footer>
    </div>
  );
};

export default Index;
