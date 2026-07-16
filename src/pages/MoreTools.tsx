import React from 'react';
import { Helmet } from 'react-helmet-async';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Link } from 'react-router-dom';
import { RefreshCw, Minimize2, ArrowRight, Sparkles, FileImage, Scissors, Palette, Type, Ratio, ImageOff, FileText, Package, Linkedin, Music, Wand2, Video, ScanText, Camera, Gauge, Hash, FileUp, FileDown, Mic, CalendarClock, TrendingUp, QrCode } from 'lucide-react';

interface ToolCard {
  icon: React.ElementType;
  title: string;
  description: string;
  path: string;
  available: boolean;
  badge?: string;
}

const tools: ToolCard[] = [
  {
    icon: Minimize2,
    title: 'Image Compressor',
    description: 'Compress and optimize images in bulk with adjustable quality, max width, and target size — 100% in your browser.',
    path: '/image-compressor',
    available: true,
  },
  {
    icon: RefreshCw,
    title: 'Image Format Converter',
    description: 'Convert images between PNG, JPG, WebP, SVG, GIF, AVIF, TIFF, HEIC & HEIF formats instantly.',
    path: '/converter',
    available: true,
  },
  {
    icon: ImageOff,
    title: 'Background Remover',
    description: 'AI-powered background removal. Upload any image and get a clean, transparent PNG in seconds.',
    path: '/background-remover',
    available: true,
  },
  {
    icon: Ratio,
    title: 'Image Resizer',
    description: 'Resize images to exact dimensions, scale by percentage, or use social media presets. 100% in your browser.',
    path: '/image-resizer',
    available: true,
  },
  {
    icon: Scissors,
    title: 'Image Cropper',
    description: 'Crop images with precise controls. Choose aspect ratios or freeform crop to get exactly what you need.',
    path: '/image-cropper',
    available: true,
  },
  {
    icon: Palette,
    title: 'Color Palette Extractor',
    description: 'Extract dominant colors from any image. Get hex codes, RGB values, and ready-to-use color palettes.',
    path: '/color-palette',
    available: true,
  },
  {
    icon: FileText,
    title: 'PDF Compressor',
    description: 'Compress PDF files to reduce size while maintaining quality. Multiple compression levels available.',
    path: '/pdf-compress',
    available: true,
  },
  {
    icon: Package,
    title: 'Bulk Image Downloader',
    description: 'Download images in bulk from a list of URLs. Preview, validate, and save all as a ZIP file instantly.',
    path: '/bulk-downloader',
    available: true,
  },
  {
    icon: Linkedin,
    title: 'LinkedIn Text Formatter',
    description: 'Format LinkedIn posts with bold, italic, script & stylish Unicode fonts. Copy and paste ready-to-use text.',
    path: '/linkedin-formatter',
    available: true,
  },
  {
    icon: Music,
    title: 'MP4 to MP3 Converter',
    description: 'Convert MP4 videos to high-quality MP3 audio instantly. Choose bitrate, 100% browser-based, no uploads.',
    path: '/mp4-to-mp3',
    available: true,
  },
  {
    icon: Wand2,
    title: 'Watermark Remover',
    description: 'AI-powered watermark removal from images and videos. Smart background reconstruction with before/after preview.',
    path: '/watermark-remover',
    available: true,
  },
  {
    icon: Video,
    title: 'Video Compressor',
    description: 'Compress MP4, MOV, AVI videos online without losing quality. Adjust resolution and quality — 100% browser-based.',
    path: '/video-compressor',
    available: true,
  },
  {
    icon: ScanText,
    title: 'Image to Text (OCR)',
    description: 'Extract editable text from images instantly. Multi-language OCR for English, Urdu, Hindi, Arabic & more — 100% private.',
    path: '/image-to-text',
    available: true,
  },
  {
    icon: Camera,
    title: 'Website Screenshot Generator',
    description: 'Capture full page screenshots of any website online. Desktop, tablet & mobile views in JPEG, PNG or WebP — free.',
    path: '/website-screenshot',
    available: true,
  },
  {
    icon: Gauge,
    title: 'Image Speed Analyzer',
    description: 'Analyze website images, detect LCP issues, and get WebP & AVIF compression recommendations. Powered by Cloudinary.',
    path: '/image-speed-analyzer',
    available: true,
  },
  {
    icon: Hash,
    title: 'Word Counter',
    description: 'Count words, characters, sentences, paragraphs, reading time, speaking time & keyword density — all in real time.',
    path: '/word-counter',
    available: true,
  },
  {
    icon: FileUp,
    title: 'JPG to PDF Converter',
    description: 'Merge multiple JPG images into a single PDF. Pick page size, orientation and quality — 100% client-side.',
    path: '/jpg-to-pdf',
    available: true,
  },
  {
    icon: FileUp,
    title: 'PNG to PDF Converter',
    description: 'Convert PNG images into one clean PDF document with custom page size, margin and orientation.',
    path: '/png-to-pdf',
    available: true,
  },
  {
    icon: FileDown,
    title: 'PDF to JPG Converter',
    description: 'Render every PDF page to a high-quality JPG image. Choose DPI, page range and download as ZIP.',
    path: '/pdf-to-jpg',
    available: true,
  },
  {
    icon: FileDown,
    title: 'PDF to PNG Converter',
    description: 'Convert PDF pages to crisp PNG images at up to 216 DPI. Page range and ZIP download supported.',
    path: '/pdf-to-png',
    available: true,
  },
  {
    icon: Mic,
    title: 'AI Speech Enhancer',
    description: 'Remove background noise and echo from voice recordings. Studio-quality MP3 output — 100% in your browser.',
    path: '/speech-enhancer',
    available: true,
  },
  {
    icon: Camera,
    title: 'Video Screenshot Tool',
    description: 'Capture perfect screenshots from any video frame. Step frame-by-frame and download PNG/JPG or ZIP — 100% in your browser.',
    path: '/video-screenshot',
    available: true,
  },
  {
    icon: CalendarClock,
    title: 'Social Media Account Age Checker',
    description: 'Estimate the creation year of any Facebook, Instagram, TikTok or YouTube profile from its URL or username — free, no login.',
    path: '/account-age-checker',
    available: true,
  },
  {
    icon: TrendingUp,
    title: 'Free Domain Rating Checker',
    description: 'Check the real Ahrefs Domain Rating (DR) of any website instantly. Powered by the official Ahrefs free API — accurate, no estimates.',
    path: '/domain-rating',
    available: true,
  },
  {
    icon: QrCode,
    title: 'QR Code Scanner',
    description: 'Scan QR codes online from an image or your camera. Decodes URLs, WiFi, vCard, SMS and more — 100% in your browser.',
    path: '/qr-scanner',
    available: true,
  },
  {
    icon: Type,
    title: 'Watermark Tool',
    description: 'Add text or image watermarks to your photos in bulk. Protect your work with custom positioning and opacity.',
    path: '#',
    available: false,
    badge: 'Coming Soon',
  },
];

const MoreTools = () => {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Helmet>
        <title>All Free Online Image & File Tools | Image Size Savior</title>
        <meta name="description" content="Compress, convert, resize, crop, OCR and remove backgrounds — every free online image, PDF and video tool in one place. Browser-based, no signup." />
        <link rel="canonical" href="https://image-size-pro.lovable.app/more-tools" />
        <meta property="og:title" content="All Free Online Image & File Tools | Image Size Savior" />
        <meta property="og:description" content="Compress, convert, resize, crop, OCR and remove backgrounds — every free online image, PDF and video tool in one place. Browser-based, no signup." />
        <meta property="og:url" content="https://image-size-pro.lovable.app/more-tools" />
        <meta property="og:type" content="website" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="All Free Online Image & File Tools | Image Size Savior" />
        <meta name="twitter:description" content="Compress, convert, resize, crop, OCR and remove backgrounds — every free online image, PDF and video tool in one place. Browser-based, no signup." />
      </Helmet>
      <Header />
      <main className="flex-1">
        {/* Hero */}
        <section className="container max-w-5xl mx-auto px-4 pt-16 pb-10 text-center">
          <div className="inline-block px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold mb-6 border border-primary/20">
            <Sparkles className="inline w-3 h-3 mr-1 -mt-0.5" /> All Tools In One Place
          </div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold text-foreground tracking-tight leading-tight">
            All Image <span className="text-gradient">Tools</span>
          </h1>
          <p className="mt-5 text-lg text-muted-foreground max-w-xl mx-auto leading-relaxed">
            Free, fast, and private image tools that run entirely in your browser. No uploads, no sign-ups, no limits.
          </p>
        </section>

        {/* Tools Grid */}
        <section className="container max-w-5xl mx-auto px-4 pb-20">
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {tools.map(tool => (
              <div
                key={tool.title}
                className={`group relative p-6 rounded-2xl bg-card border border-border transition-all duration-300
                  ${tool.available ? 'hover:border-primary/40 hover:shadow-lg hover:shadow-primary/5' : 'opacity-70'}`}
              >
                {tool.badge && (
                  <span className="absolute top-4 right-4 px-2 py-0.5 rounded-full bg-muted text-muted-foreground text-xs font-medium">
                    {tool.badge}
                  </span>
                )}
                <div className="w-12 h-12 rounded-xl gradient-primary flex items-center justify-center mb-4">
                  <tool.icon className="w-6 h-6 text-primary-foreground" />
                </div>
                <h3 className="text-lg font-bold text-foreground mb-2">{tool.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed mb-4">{tool.description}</p>
                {tool.available ? (
                  <Link
                    to={tool.path}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
                  >
                    Open Tool <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </Link>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
                    <FileImage className="w-4 h-4" /> Coming soon
                  </span>
                )}
              </div>
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default MoreTools;
