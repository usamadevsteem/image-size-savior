import React, { useState, useCallback, useRef } from 'react';
import { Helmet } from 'react-helmet-async';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import DropZone from '@/components/DropZone';
import CompressionSettings from '@/components/CompressionSettings';
import ImageItem from '@/components/ImageItem';
import StatsBar from '@/components/StatsBar';
import { processQueue, type ImageFile, type CompressionOptions } from '@/lib/compression';
import { downloadAllAsZip } from '@/lib/download';
import { Download, Trash2, Shield, Zap, Globe, FileDown, Image, ArrowRight } from 'lucide-react';

const features = [
  {
    icon: Zap,
    title: 'Lightning Fast',
    desc: 'Process up to 300 images at once with our async compression queue. No waiting for server responses.',
  },
  {
    icon: Shield,
    title: '100% Private',
    desc: 'All compression happens in your browser. Your images never leave your device — zero uploads.',
  },
  {
    icon: Globe,
    title: 'WebP Optimized',
    desc: 'Built specifically for WordPress WebP images. Convert JPG/PNG to WebP automatically.',
  },
  {
    icon: FileDown,
    title: 'Bulk ZIP Download',
    desc: 'Download all compressed images at once as a ZIP file. Perfect for batch workflows.',
  },
  {
    icon: Image,
    title: 'Smart Compression',
    desc: 'Automatically skips images already under target size. Quality slider from 50% to 90%.',
  },
  {
    icon: ArrowRight,
    title: 'URL Support',
    desc: 'Paste up to 500 image URLs directly. Great for optimizing existing website images.',
  },
];

const faqs = [
  {
    q: 'Is the Image Compressor really free?',
    a: 'Yes, completely free with no limits. No sign-up required, no watermarks, no restrictions.',
  },
  {
    q: 'Are my images uploaded to a server?',
    a: 'No. All processing happens locally in your browser using JavaScript. Your images never leave your device.',
  },
  {
    q: 'What image formats are supported?',
    a: 'WebP, JPG/JPEG, and PNG. You can also convert any format to WebP during compression.',
  },
  {
    q: 'How many images can I compress at once?',
    a: 'You can process up to 300 images in a single batch without any issues.',
  },
  {
    q: 'Will compression reduce my image quality?',
    a: 'Some quality reduction is expected, but our smart algorithm maintains visually excellent quality even at smaller file sizes. Use the quality slider to find your ideal balance.',
  },
];

const ImageCompressor = () => {
  const [images, setImages] = useState<ImageFile[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [quality, setQuality] = useState(0.8);
  const [maxWidth, setMaxWidth] = useState(1200);
  const [targetSize, setTargetSize] = useState(100);
  const [convertToWebP, setConvertToWebP] = useState(true);

  const imagesRef = useRef<ImageFile[]>([]);

  const handleImagesAdded = useCallback((newImages: ImageFile[]) => {
    setImages(prev => {
      const updated = [...prev, ...newImages];
      imagesRef.current = updated;
      return updated;
    });
  }, []);

  const handleUpdate = useCallback((id: string, updates: Partial<ImageFile>) => {
    setImages(prev => {
      const updated = prev.map(img => img.id === id ? { ...img, ...updates } : img);
      imagesRef.current = updated;
      return updated;
    });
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
    setImages(prev => {
      const reset = prev.map(img =>
        img.status === 'error' ? { ...img, status: 'pending' as const, progress: 0 } : img
      );
      imagesRef.current = reset;
      return reset;
    });
    await new Promise<void>(resolve => setTimeout(resolve, 0));
    await processQueue(imagesRef.current, options, handleUpdate);
    setIsProcessing(false);
  }, [quality, maxWidth, targetSize, convertToWebP, handleUpdate]);

  const clearAll = useCallback(() => {
    imagesRef.current.forEach(img => {
      if (img.preview) URL.revokeObjectURL(img.preview);
    });
    imagesRef.current = [];
    setImages([]);
  }, []);

  const completedImages = images.filter(img => img.compressedBlob);
  const hasImages = images.length > 0;
  const hasPending = images.some(img => img.status === 'pending' || img.status === 'error');

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Helmet>
        <title>Image Compressor – Compress Below 100KB | Image Size Savior</title>
        <meta name="description" content="Free online image compressor. Shrink JPG, PNG & WebP below 100KB in bulk. Instant, browser-based, no uploads or signup required." />
        <link rel="canonical" href="https://image-size-pro.lovable.app/image-compressor" />
        <meta property="og:title" content="Image Compressor – Compress Below 100KB | Image Size Savior" />
        <meta property="og:description" content="Free online image compressor. Shrink JPG, PNG & WebP below 100KB in bulk. Instant, browser-based, no uploads or signup required." />
        <meta property="og:url" content="https://image-size-pro.lovable.app/image-compressor" />
        <meta property="og:type" content="website" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Image Compressor – Compress Below 100KB | Image Size Savior" />
        <meta name="twitter:description" content="Free online image compressor. Shrink JPG, PNG & WebP below 100KB in bulk. Instant, browser-based, no uploads or signup required." />
      </Helmet>
      <Header />
      <main className="flex-1">
        {/* Hero Section */}
        <section className="container max-w-5xl mx-auto px-4 pt-16 pb-10 text-center">
          <div className="inline-block px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold mb-6 border border-primary/20">
            ✦ Free • No Sign-up • 100% Client-Side
          </div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold text-foreground tracking-tight leading-tight">
            Compress images <br className="hidden sm:block" />
            <span className="text-gradient">below 100KB</span> in bulk
          </h1>
          <p className="mt-5 text-lg text-muted-foreground max-w-xl mx-auto leading-relaxed">
            Reduce image file size while maintaining quality. Perfect for WordPress, e-commerce, and web optimization. Your images never leave your browser.
          </p>
        </section>

        {/* Tool Section */}
        <section className="container max-w-5xl mx-auto px-4 pb-12 space-y-6">
          {hasImages && (
            <div className="flex justify-end">
              <button
                onClick={clearAll}
                className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                Clear All
              </button>
            </div>
          )}

          <DropZone onImagesAdded={handleImagesAdded} />

          {hasImages && (
            <>
              <StatsBar images={images} />
              <div className="grid md:grid-cols-[300px_1fr] gap-6">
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
                <div className="space-y-2 max-h-[600px] overflow-y-auto pr-1">
                  {images.map(image => (
                    <ImageItem key={image.id} image={image} />
                  ))}
                </div>
              </div>
            </>
          )}
        </section>

        {/* Features Section */}
        <section className="container max-w-5xl mx-auto px-4 py-16">
          <h2 className="text-3xl font-extrabold text-foreground text-center tracking-tight">
            Why <span className="text-gradient">ImageSizePro</span>?
          </h2>
          <p className="text-center text-muted-foreground mt-3 max-w-lg mx-auto">
            Everything you need for fast, private, bulk image compression.
          </p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 mt-10">
            {features.map(f => (
              <div key={f.title} className="p-5 rounded-xl bg-card border border-border hover:border-primary/30 transition-colors space-y-3">
                <div className="w-10 h-10 rounded-lg gradient-primary flex items-center justify-center">
                  <f.icon className="w-5 h-5 text-primary-foreground" />
                </div>
                <h3 className="text-base font-semibold text-foreground">{f.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* How it Works */}
        <section className="container max-w-5xl mx-auto px-4 py-16 border-t border-border">
          <h2 className="text-3xl font-extrabold text-foreground text-center tracking-tight">
            How It Works
          </h2>
          <div className="grid md:grid-cols-3 gap-8 mt-10">
            {[
              { step: '01', title: 'Upload Images', desc: 'Drag & drop files or paste image URLs. Supports WebP, JPG, and PNG.' },
              { step: '02', title: 'Set Preferences', desc: 'Choose quality, target size, and max width. Toggle WebP conversion.' },
              { step: '03', title: 'Download', desc: 'Get compressed images individually or download all as a single ZIP file.' },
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
            {faqs.map((faq, i) => (
              <div key={i} className="p-5 rounded-xl bg-card border border-border">
                <h3 className="text-base font-semibold text-foreground">{faq.q}</h3>
                <p className="text-sm text-muted-foreground mt-2 leading-relaxed">{faq.a}</p>
              </div>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section className="container max-w-5xl mx-auto px-4 py-16 border-t border-border text-center">
          <h2 className="text-3xl font-extrabold text-foreground tracking-tight">
            Ready to optimize your images?
          </h2>
          <p className="text-muted-foreground mt-3 max-w-lg mx-auto">
            Start compressing now — free, private, and fast. No sign-up needed.
          </p>
          <button
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="mt-6 px-8 py-3 rounded-xl gradient-primary text-primary-foreground font-semibold
              hover:opacity-90 transition-all glow-primary"
          >
            Start Compressing ↑
          </button>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default ImageCompressor;
