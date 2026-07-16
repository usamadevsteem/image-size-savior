import React, { useState, useCallback, useRef, useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Upload, Palette, Copy, Check, Plus, Minus, Download, ImageIcon, HelpCircle, ArrowRight, Zap, Shield, Sparkles } from 'lucide-react';
import { toast } from 'sonner';

interface ColorPin {
  x: number; // percentage 0-100
  y: number; // percentage 0-100
  hex: string;
  rgb: [number, number, number];
}

const PaletteExtractor = () => {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [imageName, setImageName] = useState('');
  const [pins, setPins] = useState<ColorPin[]>([]);
  const [selectedPin, setSelectedPin] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const [maxPins, setMaxPins] = useState(5);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Draw image to hidden canvas for pixel sampling
  const drawToCanvas = useCallback((img: HTMLImageElement) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(img, 0, 0);
  }, []);

  const getColorAt = useCallback((xPct: number, yPct: number): { hex: string; rgb: [number, number, number] } | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const ctx = canvas.getContext('2d')!;
    const x = Math.round((xPct / 100) * (canvas.width - 1));
    const y = Math.round((yPct / 100) * (canvas.height - 1));
    const pixel = ctx.getImageData(x, y, 1, 1).data;
    const r = pixel[0], g = pixel[1], b = pixel[2];
    const hex = '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');
    return { hex, rgb: [r, g, b] };
  }, []);

  const handleFile = useCallback((file: File) => {
    const valid = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
    if (!valid.includes(file.type)) {
      toast.error('Unsupported format. Use PNG, JPG, or WebP.');
      return;
    }
    if (imageUrl) URL.revokeObjectURL(imageUrl);
    const url = URL.createObjectURL(file);
    setImageUrl(url);
    setImageName(file.name);
    setPins([]);
    setSelectedPin(null);

    const img = new Image();
    img.onload = () => {
      imgRef.current = img;
      drawToCanvas(img);
      // Auto-place initial pins
      autoPlacePins(img, maxPins);
    };
    img.src = url;
  }, [imageUrl, maxPins, drawToCanvas]);

  const autoPlacePins = useCallback((img: HTMLImageElement, count: number) => {
    // Wait for canvas to be ready
    setTimeout(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d')!;
      const newPins: ColorPin[] = [];
      // Distribute pins in a grid-like pattern
      const cols = Math.ceil(Math.sqrt(count));
      const rows = Math.ceil(count / cols);
      for (let i = 0; i < count; i++) {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const xPct = ((col + 1) / (cols + 1)) * 100;
        const yPct = ((row + 1) / (rows + 1)) * 100;
        const x = Math.round((xPct / 100) * (canvas.width - 1));
        const y = Math.round((yPct / 100) * (canvas.height - 1));
        const pixel = ctx.getImageData(x, y, 1, 1).data;
        const hex = '#' + [pixel[0], pixel[1], pixel[2]].map(v => v.toString(16).padStart(2, '0')).join('');
        newPins.push({ x: xPct, y: yPct, hex, rgb: [pixel[0], pixel[1], pixel[2]] });
      }
      setPins(newPins);
    }, 50);
  }, []);

  const handleImageClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = ((e.clientX - rect.left) / rect.width) * 100;
    const yPct = ((e.clientY - rect.top) / rect.height) * 100;
    const color = getColorAt(xPct, yPct);
    if (!color) return;

    if (pins.length < maxPins) {
      setPins(prev => [...prev, { x: xPct, y: yPct, ...color }]);
      setSelectedPin(pins.length);
    } else {
      // Replace selected or last pin
      const idx = selectedPin !== null ? selectedPin : pins.length - 1;
      setPins(prev => prev.map((p, i) => i === idx ? { x: xPct, y: yPct, ...color } : p));
    }
  }, [pins, maxPins, selectedPin, getColorAt]);

  const handlePinDrag = useCallback((idx: number, e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
    setSelectedPin(idx);
    const container = containerRef.current;
    if (!container) return;

    const onMove = (moveE: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      const xPct = Math.max(0, Math.min(100, ((moveE.clientX - rect.left) / rect.width) * 100));
      const yPct = Math.max(0, Math.min(100, ((moveE.clientY - rect.top) / rect.height) * 100));
      const color = getColorAt(xPct, yPct);
      if (!color) return;
      setPins(prev => prev.map((p, i) => i === idx ? { x: xPct, y: yPct, ...color } : p));
    };

    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  }, [getColorAt]);

  const addPin = () => {
    if (!imageUrl || pins.length >= 10) return;
    setMaxPins(prev => Math.min(prev + 1, 10));
    // Add a pin at center
    const color = getColorAt(50, 50);
    if (color) {
      setPins(prev => [...prev, { x: 50, y: 50, ...color }]);
    }
  };

  const removePin = () => {
    if (pins.length <= 1) return;
    setMaxPins(prev => Math.max(prev - 1, 1));
    setPins(prev => {
      const newPins = [...prev];
      if (selectedPin !== null && selectedPin < newPins.length) {
        newPins.splice(selectedPin, 1);
        setSelectedPin(null);
      } else {
        newPins.pop();
      }
      return newPins;
    });
  };

  const copyColor = (hex: string, idx: number) => {
    navigator.clipboard.writeText(hex.toUpperCase());
    setCopiedIdx(idx);
    toast.success(`Copied ${hex.toUpperCase()}`);
    setTimeout(() => setCopiedIdx(null), 1500);
  };

  const exportPalette = () => {
    const css = pins.map((c, i) => `  --color-${i + 1}: ${c.hex};`).join('\n');
    navigator.clipboard.writeText(`:root {\n${css}\n}`);
    toast.success('Palette copied as CSS variables!');
  };

  const getLuminance = (r: number, g: number, b: number) => {
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Helmet>
        <title>Color Palette Extractor from Image | Image Size Savior</title>
        <meta name="description" content="Extract dominant colors from any image and get instant HEX, RGB & HSL values. Free online color palette generator — no signup required." />
        <link rel="canonical" href="https://image-size-pro.lovable.app/color-palette" />
        <meta property="og:title" content="Color Palette Extractor from Image | Image Size Savior" />
        <meta property="og:description" content="Extract dominant colors from any image and get instant HEX, RGB & HSL values. Free online color palette generator — no signup required." />
        <meta property="og:url" content="https://image-size-pro.lovable.app/color-palette" />
        <meta property="og:type" content="website" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Color Palette Extractor from Image | Image Size Savior" />
        <meta name="twitter:description" content="Extract dominant colors from any image and get instant HEX, RGB & HSL values. Free online color palette generator — no signup required." />
      </Helmet>
      <Header />
      <canvas ref={canvasRef} className="hidden" />
      <main className="flex-1">
        {/* Hero */}
        <section className="container max-w-5xl mx-auto px-4 pt-16 pb-10 text-center">
          <div className="inline-block px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold mb-6 border border-primary/20">
            <Palette className="inline w-3 h-3 mr-1 -mt-0.5" /> Click to Pick • Drag to Move
          </div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold text-foreground tracking-tight leading-tight">
            Pick <span className="text-gradient">Colors</span> <br className="hidden sm:block" />
            from any image
          </h1>
          <p className="mt-5 text-lg text-muted-foreground max-w-xl mx-auto leading-relaxed">
            Click anywhere on your image to pick colors. Drag pins to explore. Export your palette instantly.
          </p>
        </section>

        {/* Tool */}
        <section className="container max-w-6xl mx-auto px-4 pb-12">
          {!imageUrl ? (
            /* Drop Zone */
            <div
              className={`relative border-2 border-dashed rounded-2xl p-16 text-center transition-all duration-300 cursor-pointer max-w-2xl mx-auto
                ${isDragging ? 'border-primary bg-primary/5' : 'border-border hover:border-muted-foreground'}`}
              onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={e => { e.preventDefault(); setIsDragging(false); if (e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]); }}
              onClick={() => document.getElementById('palette-file-input')?.click()}
            >
              <input id="palette-file-input" type="file" accept=".png,.jpg,.jpeg,.webp" className="hidden" onChange={e => e.target.files?.[0] && handleFile(e.target.files[0])} />
              <div className="flex flex-col items-center gap-4">
                <div className="w-16 h-16 rounded-2xl gradient-primary flex items-center justify-center">
                  <ImageIcon className="w-8 h-8 text-primary-foreground" />
                </div>
                <div>
                  <p className="text-lg font-semibold text-foreground">Drop an image here or click to browse</p>
                  <p className="text-sm text-muted-foreground mt-1">Supports PNG, JPG, WebP</p>
                </div>
              </div>
            </div>
          ) : (
            /* Picker UI */
            <div className="grid lg:grid-cols-[340px_1fr] gap-6">
              {/* Left Panel */}
              <div className="space-y-6">
                {/* Picked palettes label + slider */}
                <div>
                  <h3 className="text-sm font-semibold text-foreground mb-3">Picked palettes</h3>
                  <input
                    type="range"
                    min={1}
                    max={10}
                    value={pins.length}
                    onChange={(e) => {
                      const newCount = Number(e.target.value);
                      if (newCount > pins.length) {
                        // Add pins
                        const toAdd = newCount - pins.length;
                        const newPins = [...pins];
                        for (let i = 0; i < toAdd; i++) {
                          const xPct = 20 + Math.random() * 60;
                          const yPct = 20 + Math.random() * 60;
                          const color = getColorAt(xPct, yPct);
                          if (color) newPins.push({ x: xPct, y: yPct, ...color });
                        }
                        setPins(newPins);
                        setMaxPins(newCount);
                      } else {
                        setPins(prev => prev.slice(0, newCount));
                        setMaxPins(newCount);
                      }
                    }}
                    className="w-full accent-primary"
                  />
                </div>

                {/* Palette bar */}
                <div>
                  <h3 className="text-sm font-semibold text-foreground mb-3">Palette</h3>
                  <div className="flex items-center gap-2">
                    <div className="flex flex-1 h-14 rounded-xl overflow-hidden border border-border">
                      {pins.map((pin, i) => (
                        <button
                          key={i}
                          className={`relative flex-1 transition-all ${selectedPin === i ? 'ring-2 ring-foreground ring-inset' : ''}`}
                          style={{ backgroundColor: pin.hex }}
                          onClick={() => { setSelectedPin(i); copyColor(pin.hex, i); }}
                          title={pin.hex.toUpperCase()}
                        >
                          {selectedPin === i && (
                            <div className="absolute inset-0 flex items-center justify-center">
                              <div className={`w-3 h-3 rounded-full border-2 ${getLuminance(...pin.rgb) > 0.5 ? 'border-foreground' : 'border-background'}`} />
                            </div>
                          )}
                        </button>
                      ))}
                    </div>
                    <div className="flex flex-col gap-1">
                      <button
                        onClick={addPin}
                        disabled={pins.length >= 10}
                        className="w-8 h-6 rounded-md border border-border bg-card text-foreground flex items-center justify-center hover:bg-secondary/20 disabled:opacity-30 transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={removePin}
                        disabled={pins.length <= 1}
                        className="w-8 h-6 rounded-md border border-border bg-card text-foreground flex items-center justify-center hover:bg-secondary/20 disabled:opacity-30 transition-colors"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Color details */}
                {selectedPin !== null && pins[selectedPin] && (
                  <div className="p-4 rounded-xl bg-card border border-border space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg border border-border" style={{ backgroundColor: pins[selectedPin].hex }} />
                      <div>
                        <p className="font-mono font-bold text-foreground text-sm">{pins[selectedPin].hex.toUpperCase()}</p>
                        <p className="font-mono text-xs text-muted-foreground">rgb({pins[selectedPin].rgb.join(', ')})</p>
                      </div>
                      <button
                        onClick={() => copyColor(pins[selectedPin].hex, selectedPin)}
                        className="ml-auto p-2 rounded-lg hover:bg-secondary/20 transition-colors"
                      >
                        {copiedIdx === selectedPin ? <Check className="w-4 h-4 text-primary" /> : <Copy className="w-4 h-4 text-muted-foreground" />}
                      </button>
                    </div>
                  </div>
                )}

                {/* Browse + Export */}
                <div className="space-y-3">
                  <button
                    onClick={() => document.getElementById('palette-file-input')?.click()}
                    className="w-full py-3 rounded-xl bg-card border border-border text-foreground font-semibold text-sm hover:bg-secondary/10 transition-colors flex items-center justify-center gap-2"
                  >
                    Browse image <ImageIcon className="w-4 h-4" />
                  </button>
                  <input id="palette-file-input" type="file" accept=".png,.jpg,.jpeg,.webp" className="hidden" onChange={e => e.target.files?.[0] && handleFile(e.target.files[0])} />

                  {pins.length > 0 && (
                    <button
                      onClick={exportPalette}
                      className="w-full py-3 rounded-xl gradient-primary text-primary-foreground font-semibold text-sm hover:opacity-90 transition-all flex items-center justify-center gap-2"
                    >
                      Export palette <Download className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Right Panel - Image with pins */}
              <div
                ref={containerRef}
                className="relative rounded-2xl overflow-hidden border border-border cursor-crosshair bg-muted/20"
                onClick={handleImageClick}
              >
                <img
                  src={imageUrl}
                  alt={imageName}
                  className="w-full h-auto block"
                  draggable={false}
                />
                {/* Color pins */}
                {pins.map((pin, i) => (
                  <div
                    key={i}
                    className={`absolute w-8 h-8 -translate-x-1/2 -translate-y-1/2 cursor-grab active:cursor-grabbing z-10 group`}
                    style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
                    onMouseDown={(e) => handlePinDrag(i, e)}
                    onClick={(e) => { e.stopPropagation(); setSelectedPin(i); }}
                  >
                    <div
                      className={`w-full h-full rounded-full border-[3px] transition-all
                        ${selectedPin === i ? 'scale-125 border-white shadow-lg shadow-black/30' : 'border-white/80 shadow-md shadow-black/20'}
                        ${getLuminance(...pin.rgb) > 0.8 ? 'border-foreground/50' : 'border-white/90'}`}
                      style={{ backgroundColor: pin.hex }}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Features */}
        <section className="container max-w-5xl mx-auto px-4 py-16">
          <h2 className="text-2xl md:text-3xl font-bold text-foreground text-center mb-10">Why Use Our Color Picker?</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              { icon: Zap, title: 'Click to Pick', desc: 'Click anywhere on your image to instantly pick that exact color. Drag pins to explore.' },
              { icon: Shield, title: '100% Private', desc: 'Your images never leave your device. All processing happens locally in the browser.' },
              { icon: Sparkles, title: 'Export Ready', desc: 'Copy individual colors or export the entire palette as CSS variables with one click.' },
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
              { q: 'How do I pick colors?', a: 'Upload an image and click anywhere on it to place a color pin. You can drag pins around to pick different colors.' },
              { q: 'How many colors can I pick?', a: 'You can pick between 1 and 10 colors. Use the slider or +/- buttons to adjust.' },
              { q: 'Can I export the palette?', a: 'Yes! Click "Export palette" to copy all colors as CSS custom properties, or click individual swatches to copy hex values.' },
              { q: 'Is my image uploaded anywhere?', a: 'No. Everything runs 100% in your browser. Your image never leaves your device.' },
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

export default PaletteExtractor;
