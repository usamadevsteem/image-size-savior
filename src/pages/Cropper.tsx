import React, { useState, useCallback } from 'react';
import { Helmet } from 'react-helmet-async';
import EasyCrop, { Area, Point } from 'react-easy-crop';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { getCroppedImg } from '@/lib/cropper';
import { saveAs } from 'file-saver';
import {
  Upload,
  Download,
  RotateCcw,
  Scissors,
  Lock,
  Unlock,
  ZoomIn,
  RotateCw,
  X,
} from 'lucide-react';

const ASPECT_OPTIONS = [
  { label: 'Free', value: 0 },
  { label: '1:1', value: 1 },
  { label: '4:3', value: 4 / 3 },
  { label: '3:2', value: 3 / 2 },
  { label: '16:9', value: 16 / 9 },
  { label: '9:16', value: 9 / 16 },
  { label: '3:4', value: 3 / 4 },
  { label: '2:3', value: 2 / 3 },
];

const CropperPage: React.FC = () => {
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [fileName, setFileName] = useState('');
  const [crop, setCrop] = useState<Point>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [aspect, setAspect] = useState(0); // 0 = free
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const [croppedUrl, setCroppedUrl] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);

  const onFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      setFileName(file.name);
      const reader = new FileReader();
      reader.addEventListener('load', () => {
        setImageSrc(reader.result as string);
        setCroppedUrl(null);
        setZoom(1);
        setRotation(0);
        setCrop({ x: 0, y: 0 });
      });
      reader.readAsDataURL(file);
    }
  }, []);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (!file || !file.type.startsWith('image/')) return;
    setFileName(file.name);
    const reader = new FileReader();
    reader.addEventListener('load', () => {
      setImageSrc(reader.result as string);
      setCroppedUrl(null);
      setZoom(1);
      setRotation(0);
      setCrop({ x: 0, y: 0 });
    });
    reader.readAsDataURL(file);
  }, []);

  const onCropComplete = useCallback((_: Area, croppedPixels: Area) => {
    setCroppedAreaPixels(croppedPixels);
  }, []);

  const handleCrop = useCallback(async () => {
    if (!imageSrc || !croppedAreaPixels) return;
    setProcessing(true);
    try {
      const blob = await getCroppedImg(imageSrc, croppedAreaPixels);
      const url = URL.createObjectURL(blob);
      setCroppedUrl(url);
    } catch {
      console.error('Crop failed');
    } finally {
      setProcessing(false);
    }
  }, [imageSrc, croppedAreaPixels]);

  const handleDownload = useCallback(() => {
    if (!croppedUrl) return;
    const ext = fileName.split('.').pop() || 'png';
    const baseName = fileName.replace(/\.[^.]+$/, '');
    saveAs(croppedUrl, `${baseName}-cropped.${ext}`);
  }, [croppedUrl, fileName]);

  const resetAll = useCallback(() => {
    setImageSrc(null);
    setCroppedUrl(null);
    setFileName('');
    setZoom(1);
    setRotation(0);
    setCrop({ x: 0, y: 0 });
  }, []);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Helmet>
        <title>Image Cropper Online – Free Photo Crop | Image Size Savior</title>
        <meta name="description" content="Crop photos online with precise pixel controls and popular aspect ratios like 1:1, 16:9 & 4:5. Free, instant, browser-based, no signup." />
        <link rel="canonical" href="https://image-size-pro.lovable.app/image-cropper" />
        <meta property="og:title" content="Image Cropper Online – Free Photo Crop | Image Size Savior" />
        <meta property="og:description" content="Crop photos online with precise pixel controls and popular aspect ratios like 1:1, 16:9 & 4:5. Free, instant, browser-based, no signup." />
        <meta property="og:url" content="https://image-size-pro.lovable.app/image-cropper" />
        <meta property="og:type" content="website" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Image Cropper Online – Free Photo Crop | Image Size Savior" />
        <meta name="twitter:description" content="Crop photos online with precise pixel controls and popular aspect ratios like 1:1, 16:9 & 4:5. Free, instant, browser-based, no signup." />
      </Helmet>
      <Header />
      <main className="flex-1">
        {/* Hero */}
        <section className="container max-w-4xl mx-auto px-4 pt-12 pb-8 text-center">
          <div className="inline-block px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold mb-4 border border-primary/20">
            <Scissors className="inline w-3 h-3 mr-1 -mt-0.5" /> 100% Browser-Based
          </div>
          <h1 className="text-3xl md:text-4xl lg:text-5xl font-extrabold text-foreground tracking-tight">
            Image <span className="text-gradient">Cropper</span>
          </h1>
          <p className="mt-3 text-base text-muted-foreground max-w-lg mx-auto">
            Crop images with precise controls. Choose aspect ratios or freeform crop — no uploads, 100% private.
          </p>
        </section>

        <section className="container max-w-5xl mx-auto px-4 pb-16">
          {!imageSrc ? (
            /* Upload Zone */
            <div
              className="border-2 border-dashed rounded-xl p-16 text-center cursor-pointer border-border hover:border-muted-foreground transition-colors"
              onDragOver={(e) => e.preventDefault()}
              onDrop={onDrop}
              onClick={() => document.getElementById('crop-file-input')?.click()}
            >
              <input
                id="crop-file-input"
                type="file"
                accept="image/*"
                className="hidden"
                onChange={onFileChange}
              />
              <div className="flex flex-col items-center gap-4">
                <div className="w-16 h-16 rounded-2xl gradient-primary flex items-center justify-center">
                  <Upload className="w-8 h-8 text-primary-foreground" />
                </div>
                <p className="text-lg font-semibold text-foreground">
                  Drop an image here or click to upload
                </p>
                <p className="text-sm text-muted-foreground">
                  Supports JPG, PNG, WebP, GIF and more
                </p>
              </div>
            </div>
          ) : croppedUrl ? (
            /* Result */
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-foreground">Cropped Result</h2>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => { setCroppedUrl(null); }}>
                    <RotateCcw className="w-4 h-4 mr-1" /> Re-crop
                  </Button>
                  <Button variant="outline" size="sm" onClick={resetAll}>
                    <X className="w-4 h-4 mr-1" /> New Image
                  </Button>
                </div>
              </div>
              <div className="flex justify-center p-4 rounded-xl bg-muted/50 border border-border"
                style={{ backgroundImage: 'repeating-conic-gradient(hsl(var(--muted)) 0% 25%, transparent 0% 50%)', backgroundSize: '20px 20px' }}
              >
                <img src={croppedUrl} alt="Cropped" className="max-h-[500px] rounded-lg shadow-lg" />
              </div>
              <div className="flex justify-center">
                <Button onClick={handleDownload} className="gradient-primary text-primary-foreground">
                  <Download className="w-4 h-4 mr-1" /> Download Cropped Image
                </Button>
              </div>
            </div>
          ) : (
            /* Cropper */
            <div className="space-y-6">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <h2 className="text-lg font-bold text-foreground truncate max-w-xs">{fileName}</h2>
                <Button variant="outline" size="sm" onClick={resetAll}>
                  <X className="w-4 h-4 mr-1" /> Cancel
                </Button>
              </div>

              {/* Crop Area */}
              <div className="relative w-full rounded-xl overflow-hidden border border-border bg-muted" style={{ height: 420 }}>
                <EasyCrop
                  image={imageSrc}
                  crop={crop}
                  zoom={zoom}
                  rotation={rotation}
                  aspect={aspect || undefined}
                  onCropChange={setCrop}
                  onZoomChange={setZoom}
                  onRotationChange={setRotation}
                  onCropComplete={onCropComplete}
                  showGrid
                />
              </div>

              {/* Controls */}
              <div className="grid sm:grid-cols-2 gap-6 p-5 rounded-xl bg-card border border-border">
                {/* Aspect Ratio */}
                <div>
                  <label className="text-sm font-semibold text-foreground mb-2 flex items-center gap-1.5">
                    {aspect ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                    Aspect Ratio
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {ASPECT_OPTIONS.map((opt) => (
                      <button
                        key={opt.label}
                        onClick={() => setAspect(opt.value)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors
                          ${aspect === opt.value
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-secondary text-secondary-foreground hover:bg-secondary/80'
                          }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Zoom */}
                <div>
                  <label className="text-sm font-semibold text-foreground mb-2 flex items-center gap-1.5">
                    <ZoomIn className="w-3.5 h-3.5" /> Zoom: {zoom.toFixed(1)}x
                  </label>
                  <Slider
                    value={[zoom]}
                    min={1}
                    max={5}
                    step={0.1}
                    onValueChange={([v]) => setZoom(v)}
                  />
                </div>

                {/* Rotation */}
                <div>
                  <label className="text-sm font-semibold text-foreground mb-2 flex items-center gap-1.5">
                    <RotateCw className="w-3.5 h-3.5" /> Rotation: {rotation}°
                  </label>
                  <Slider
                    value={[rotation]}
                    min={0}
                    max={360}
                    step={1}
                    onValueChange={([v]) => setRotation(v)}
                  />
                </div>

                {/* Crop Button */}
                <div className="flex items-end">
                  <Button
                    onClick={handleCrop}
                    disabled={processing}
                    className="w-full gradient-primary text-primary-foreground h-11"
                  >
                    <Scissors className="w-4 h-4 mr-1" />
                    {processing ? 'Cropping...' : 'Crop Image'}
                  </Button>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Features & FAQ */}
        <section className="container max-w-4xl mx-auto px-4 pb-20">
          <div className="grid sm:grid-cols-3 gap-6 mb-16">
            {[
              { title: 'Freeform & Preset', desc: 'Crop freely or lock to common aspect ratios like 1:1, 16:9, 4:3 and more.' },
              { title: 'Zoom & Rotate', desc: 'Fine-tune your crop with zoom and rotation controls for pixel-perfect results.' },
              { title: '100% Private', desc: 'Everything runs in your browser. Your images never leave your device.' },
            ].map((f) => (
              <div key={f.title} className="p-5 rounded-xl bg-card border border-border text-center">
                <h3 className="font-bold text-foreground mb-1">{f.title}</h3>
                <p className="text-sm text-muted-foreground">{f.desc}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default CropperPage;
