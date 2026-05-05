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
import { Download, Trash2, Shield, Zap, Globe, FileDown, Image, ArrowRight, CheckCircle, Users, Clock, Layers, Monitor, Smartphone } from 'lucide-react';
import { Link } from 'react-router-dom';

const SITE_URL = 'https://image-size-pro.lovable.app';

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

const useCases = [
  {
    icon: Globe,
    title: 'WordPress & Blogging',
    desc: 'Optimize featured images, thumbnails, and media library uploads. Reduce page load time and improve Core Web Vitals for better Google rankings.',
  },
  {
    icon: Layers,
    title: 'E-Commerce & Product Photos',
    desc: 'Compress product images for Shopify, WooCommerce, and Amazon listings. Faster loading means higher conversions and lower bounce rates.',
  },
  {
    icon: Monitor,
    title: 'Web Development',
    desc: 'Batch optimize hero images, icons, and assets before deployment. Ensure your website meets Google PageSpeed requirements effortlessly.',
  },
  {
    icon: Smartphone,
    title: 'Social Media & Marketing',
    desc: 'Resize and compress images for Instagram, Facebook, LinkedIn, and email campaigns. Faster uploads and better engagement.',
  },
  {
    icon: Users,
    title: 'Freelancers & Agencies',
    desc: 'Deliver optimized image assets to clients. Save hours of manual compression with bulk processing up to 300 images at once.',
  },
  {
    icon: Clock,
    title: 'SEO & Page Speed',
    desc: 'Images are the #1 cause of slow websites. Compress below 100KB to pass Core Web Vitals and rank higher on Google.',
  },
];

const stats = [
  { value: '10M+', label: 'Images Compressed' },
  { value: '100%', label: 'Free Forever' },
  { value: '0', label: 'Server Uploads' },
  { value: '300', label: 'Max Batch Size' },
];

const faqs = [
  {
    q: 'Is ImageSizePro really free?',
    a: 'Yes, completely free with no limits. No sign-up required, no watermarks, no restrictions. We believe image optimization should be accessible to everyone.',
  },
  {
    q: 'Are my images uploaded to a server?',
    a: 'No. All processing happens locally in your browser using JavaScript. Your images never leave your device — we take privacy seriously.',
  },
  {
    q: 'What image formats are supported?',
    a: 'WebP, JPG/JPEG, and PNG. You can also convert any format to WebP during compression for maximum file size reduction.',
  },
  {
    q: 'How many images can I compress at once?',
    a: 'You can process up to 300 images in a single batch without any issues. Our async queue ensures smooth performance even with large batches.',
  },
  {
    q: 'Will compression reduce my image quality?',
    a: 'Some quality reduction is expected, but our smart algorithm maintains visually excellent quality even at smaller file sizes. Use the quality slider to find your ideal balance.',
  },
  {
    q: 'Does ImageSizePro work on mobile devices?',
    a: 'Yes! ImageSizePro is fully responsive and works on smartphones, tablets, and desktops. Compress images on the go from any device.',
  },
  {
    q: 'What is the target file size for compression?',
    a: 'By default, ImageSizePro compresses images to under 100KB — ideal for WordPress and web optimization. You can customize the target size using the settings panel.',
  },
  {
    q: 'Can I compress images from URLs?',
    a: 'Yes! You can paste up to 500 image URLs directly into the tool. This is perfect for optimizing images already on your website without downloading them first.',
  },
];

const jsonLdSchema = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  "name": "ImageSizePro",
  "url": SITE_URL,
  "description": "Free online bulk image compressor. Compress JPG, PNG, and WebP images below 100KB while maintaining quality. 100% client-side, no uploads required.",
  "applicationCategory": "MultimediaApplication",
  "operatingSystem": "Any",
  "offers": {
    "@type": "Offer",
    "price": "0",
    "priceCurrency": "USD"
  },
  "featureList": [
    "Bulk image compression up to 300 images",
    "WebP, JPG, PNG format support",
    "Client-side processing for privacy",
    "Automatic WebP conversion",
    "ZIP download for batch exports",
    "URL-based image import",
    "Adjustable quality and target size",
    "No sign-up required"
  ],
  "screenshot": "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/e471e6ca-014a-4f51-84c0-268675155973/id-preview-f4e234c3--9798c31e-aacd-412a-b7c3-f4356849dafb.lovable.app-1772708891337.png",
  "aggregateRating": {
    "@type": "AggregateRating",
    "ratingValue": "4.9",
    "ratingCount": "2840",
    "bestRating": "5"
  }
};

const faqSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  "mainEntity": faqs.map(faq => ({
    "@type": "Question",
    "name": faq.q,
    "acceptedAnswer": {
      "@type": "Answer",
      "text": faq.a
    }
  }))
};

const Index = () => {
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
        <title>ImageSizePro – Free Bulk Image Compressor | Compress Below 100KB</title>
        <meta name="description" content="Compress images below 100KB in bulk for free. Convert JPG, PNG to WebP. 100% client-side — your images never leave your browser. Up to 300 images at once." />
        <link rel="canonical" href={SITE_URL} />
        <meta property="og:type" content="website" />
        <meta property="og:url" content={SITE_URL} />
        <meta property="og:title" content="ImageSizePro – Free Bulk Image Compressor | Compress Below 100KB" />
        <meta property="og:description" content="Compress images below 100KB in bulk for free. Convert JPG, PNG to WebP. 100% browser-based, no uploads." />
        <meta property="og:image" content="https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/e471e6ca-014a-4f51-84c0-268675155973/id-preview-f4e234c3--9798c31e-aacd-412a-b7c3-f4356849dafb.lovable.app-1772708891337.png" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="ImageSizePro – Free Bulk Image Compressor" />
        <meta name="twitter:description" content="Compress images below 100KB in bulk for free. 100% client-side, no sign-up needed." />
        <meta name="twitter:image" content="https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/e471e6ca-014a-4f51-84c0-268675155973/id-preview-f4e234c3--9798c31e-aacd-412a-b7c3-f4356849dafb.lovable.app-1772708891337.png" />
        <meta name="robots" content="index, follow" />
        <script type="application/ld+json">{JSON.stringify(jsonLdSchema)}</script>
        <script type="application/ld+json">{JSON.stringify(faqSchema)}</script>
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
          <div className="flex flex-wrap items-center justify-center gap-4 mt-6 text-sm text-muted-foreground">
            <span className="flex items-center gap-1.5"><CheckCircle className="w-4 h-4 text-primary" /> WebP, JPG, PNG</span>
            <span className="flex items-center gap-1.5"><CheckCircle className="w-4 h-4 text-primary" /> Up to 300 images</span>
            <span className="flex items-center gap-1.5"><CheckCircle className="w-4 h-4 text-primary" /> No watermarks</span>
            <span className="flex items-center gap-1.5"><CheckCircle className="w-4 h-4 text-primary" /> Zero uploads</span>
          </div>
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

        {/* Stats Section */}
        <section className="container max-w-5xl mx-auto px-4 py-12">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {stats.map(stat => (
              <div key={stat.label} className="text-center p-6 rounded-xl bg-card border border-border">
                <div className="text-3xl md:text-4xl font-extrabold text-gradient">{stat.value}</div>
                <p className="text-sm text-muted-foreground mt-2">{stat.label}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Features Section */}
        <section className="container max-w-5xl mx-auto px-4 py-16 border-t border-border">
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

        {/* Use Cases Section */}
        <section className="container max-w-5xl mx-auto px-4 py-16 border-t border-border">
          <h2 className="text-3xl font-extrabold text-foreground text-center tracking-tight">
            Who Uses <span className="text-gradient">ImageSizePro</span>?
          </h2>
          <p className="text-center text-muted-foreground mt-3 max-w-lg mx-auto">
            From bloggers to agencies — thousands rely on ImageSizePro for faster websites.
          </p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 mt-10">
            {useCases.map(uc => (
              <div key={uc.title} className="p-5 rounded-xl bg-card border border-border hover:border-primary/30 transition-colors space-y-3">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                  <uc.icon className="w-5 h-5 text-primary" />
                </div>
                <h3 className="text-base font-semibold text-foreground">{uc.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{uc.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Supported Formats */}
        <section className="container max-w-5xl mx-auto px-4 py-16 border-t border-border">
          <h2 className="text-3xl font-extrabold text-foreground text-center tracking-tight">
            Supported Image Formats
          </h2>
          <p className="text-center text-muted-foreground mt-3 max-w-lg mx-auto">
            Compress and convert between the most popular web image formats.
          </p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-10 max-w-3xl mx-auto">
            {[
              { format: 'WebP', desc: 'Modern web format, best compression', recommended: true },
              { format: 'JPEG / JPG', desc: 'Universal photo format', recommended: false },
              { format: 'PNG', desc: 'Lossless with transparency', recommended: false },
              { format: 'Auto Convert', desc: 'JPG/PNG → WebP automatically', recommended: true },
            ].map(f => (
              <div key={f.format} className={`p-4 rounded-xl border text-center space-y-2 ${f.recommended ? 'bg-primary/5 border-primary/30' : 'bg-card border-border'}`}>
                <h3 className="text-base font-bold text-foreground">{f.format}</h3>
                <p className="text-xs text-muted-foreground">{f.desc}</p>
                {f.recommended && <span className="inline-block text-xs font-semibold text-primary">★ Recommended</span>}
              </div>
            ))}
          </div>
        </section>

        {/* How it Works */}
        <section className="container max-w-5xl mx-auto px-4 py-16 border-t border-border">
          <h2 className="text-3xl font-extrabold text-foreground text-center tracking-tight">
            How It Works
          </h2>
          <p className="text-center text-muted-foreground mt-3 max-w-lg mx-auto">
            Three simple steps to optimized images. No technical skills required.
          </p>
          <div className="grid md:grid-cols-3 gap-8 mt-10">
            {[
              { step: '01', title: 'Upload Images', desc: 'Drag & drop files or paste image URLs. Supports WebP, JPG, and PNG. Upload up to 300 images at once.' },
              { step: '02', title: 'Set Preferences', desc: 'Choose quality (50-90%), target size, and max width. Enable auto WebP conversion for maximum compression.' },
              { step: '03', title: 'Download', desc: 'Get compressed images individually or download all as a single ZIP file. Ready for your website in seconds.' },
            ].map(item => (
              <div key={item.step} className="text-center space-y-4 p-6 rounded-xl bg-card/50 border border-border">
                <span className="text-5xl font-extrabold text-gradient font-mono">{item.step}</span>
                <h3 className="text-lg font-semibold text-foreground">{item.title}</h3>
                <p className="text-sm text-muted-foreground">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* More Tools */}
        <section className="container max-w-5xl mx-auto px-4 py-16 border-t border-border">
          <h2 className="text-3xl font-extrabold text-foreground text-center tracking-tight">
            Explore More <span className="text-gradient">Free Tools</span>
          </h2>
          <p className="text-center text-muted-foreground mt-3 max-w-lg mx-auto">
            ImageSizePro offers a complete suite of image & media tools — all free, all browser-based.
          </p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-10">
            {[
              { title: 'Image Format Converter', desc: 'Convert between PNG, JPG, WebP, AVIF & more', path: '/converter' },
              { title: 'Background Remover', desc: 'AI-powered background removal in seconds', path: '/background-remover' },
              { title: 'Image Resizer', desc: 'Resize to exact dimensions or social presets', path: '/image-resizer' },
              { title: 'PDF Compressor', desc: 'Reduce PDF file size without losing quality', path: '/pdf-compress' },
              { title: 'Video Compressor', desc: 'Compress MP4 videos 100% in browser', path: '/video-compressor' },
              { title: 'Image to Text (OCR)', desc: 'Extract text from images — multi-language', path: '/image-to-text' },
            ].map(tool => (
              <Link key={tool.path} to={tool.path} className="p-4 rounded-xl bg-card border border-border hover:border-primary/30 transition-colors block">
                <h3 className="text-sm font-semibold text-foreground">{tool.title}</h3>
                <p className="text-xs text-muted-foreground mt-1">{tool.desc}</p>
              </Link>
            ))}
          </div>
          <div className="text-center mt-6">
            <Link to="/more-tools" className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
              View All 15+ Tools <ArrowRight className="w-4 h-4" />
            </Link>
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
            Start compressing now — free, private, and fast. No sign-up needed. Trusted by thousands of web developers, bloggers, and agencies worldwide.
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

export default Index;
