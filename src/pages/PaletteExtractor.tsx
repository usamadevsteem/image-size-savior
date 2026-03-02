import React, { useState, useCallback } from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Upload, Palette, Copy, Check, Sparkles, Zap, Shield, HelpCircle, ArrowRight, Trash2, ImageIcon } from 'lucide-react';
import { extractColors, type ExtractedColor } from '@/lib/palette';
import { toast } from 'sonner';

const PaletteExtractor = () => {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [imageName, setImageName] = useState('');
  const [colors, setColors] = useState<ExtractedColor[]>([]);
  const [colorCount, setColorCount] = useState(6);
  const [isDragging, setIsDragging] = useState(false);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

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
    setColors([]);

    // Extract colors
    const img = new Image();
    img.onload = () => {
      const result = extractColors(img, colorCount);
      setColors(result);
    };
    img.src = url;
  }, [imageUrl, colorCount]);

  const reExtract = useCallback((count: number) => {
    setColorCount(count);
    if (!imageUrl) return;
    const img = new Image();
    img.onload = () => {
      const result = extractColors(img, count);
      setColors(result);
    };
    img.src = imageUrl;
  }, [imageUrl]);

  const copyColor = (color: ExtractedColor, idx: number, format: 'hex' | 'rgb') => {
    const text = format === 'hex' ? color.hex : `rgb(${color.rgb.join(', ')})`;
    navigator.clipboard.writeText(text);
    setCopiedIdx(idx);
    toast.success(`Copied ${text}`);
    setTimeout(() => setCopiedIdx(null), 1500);
  };

  const clearImage = () => {
    if (imageUrl) URL.revokeObjectURL(imageUrl);
    setImageUrl(null);
    setImageName('');
    setColors([]);
  };

  const copyAllAsCSS = () => {
    const css = colors.map((c, i) => `  --color-${i + 1}: ${c.hex};`).join('\n');
    navigator.clipboard.writeText(`:root {\n${css}\n}`);
    toast.success('Copied CSS variables');
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      <main className="flex-1">
        {/* Hero */}
        <section className="container max-w-5xl mx-auto px-4 pt-16 pb-10 text-center">
          <div className="inline-block px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold mb-6 border border-primary/20">
            <Palette className="inline w-3 h-3 mr-1 -mt-0.5" /> Instant • Accurate • Free
          </div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold text-foreground tracking-tight leading-tight">
            Extract <span className="text-gradient">Color Palette</span> <br className="hidden sm:block" />
            from any image
          </h1>
          <p className="mt-5 text-lg text-muted-foreground max-w-xl mx-auto leading-relaxed">
            Upload an image and instantly extract its dominant colors. Get hex codes, RGB values, and CSS-ready palettes.
          </p>
        </section>

        {/* Tool */}
        <section className="container max-w-5xl mx-auto px-4 pb-12 space-y-6">
          {imageUrl && (
            <div className="flex justify-end">
              <button onClick={clearImage} className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors">
                <Trash2 className="w-4 h-4" /> Clear
              </button>
            </div>
          )}

          {/* Drop Zone */}
          {!imageUrl && (
            <div
              className={`relative border-2 border-dashed rounded-lg p-12 text-center transition-all duration-300 cursor-pointer
                ${isDragging ? 'border-primary glow-primary' : 'border-border hover:border-muted-foreground'}`}
              onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={e => { e.preventDefault(); setIsDragging(false); if (e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]); }}
              onClick={() => document.getElementById('palette-file-input')?.click()}
            >
              <input id="palette-file-input" type="file" accept=".png,.jpg,.jpeg,.webp" className="hidden" onChange={e => e.target.files?.[0] && handleFile(e.target.files[0])} />
              <div className="flex flex-col items-center gap-4">
                <div className="w-16 h-16 rounded-2xl gradient-primary flex items-center justify-center">
                  <Palette className="w-8 h-8 text-primary-foreground" />
                </div>
                <div>
                  <p className="text-lg font-semibold text-foreground">Drop an image here or click to upload</p>
                  <p className="text-sm text-muted-foreground mt-1">Supports PNG, JPG, WebP</p>
                </div>
              </div>
            </div>
          )}

          {/* Results */}
          {imageUrl && (
            <div className="grid md:grid-cols-2 gap-6">
              {/* Image Preview */}
              <div className="rounded-xl bg-card border border-border overflow-hidden">
                <div className="aspect-square bg-muted flex items-center justify-center">
                  <img src={imageUrl} alt={imageName} className="w-full h-full object-contain" />
                </div>
                <div className="p-3 flex items-center gap-2">
                  <ImageIcon className="w-4 h-4 text-muted-foreground" />
                  <p className="text-sm text-foreground truncate">{imageName}</p>
                </div>
              </div>

              {/* Palette */}
              <div className="space-y-4">
                {/* Color count selector */}
                <div className="flex items-center gap-3">
                  <span className="text-sm text-muted-foreground font-medium">Colors:</span>
                  {[4, 6, 8, 10].map(n => (
                    <button
                      key={n}
                      onClick={() => reExtract(n)}
                      className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors
                        ${colorCount === n ? 'gradient-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'}`}
                    >
                      {n}
                    </button>
                  ))}
                </div>

                {/* Color swatches */}
                <div className="grid grid-cols-2 gap-3">
                  {colors.map((color, i) => (
                    <div key={i} className="rounded-xl bg-card border border-border overflow-hidden hover:border-primary/30 transition-colors">
                      <div className="h-20 w-full" style={{ backgroundColor: color.hex }} />
                      <div className="p-3 space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-mono font-bold text-foreground">{color.hex.toUpperCase()}</span>
                          <button onClick={() => copyColor(color, i, 'hex')} className="p-1 rounded hover:bg-secondary transition-colors">
                            {copiedIdx === i ? <Check className="w-3.5 h-3.5 text-primary" /> : <Copy className="w-3.5 h-3.5 text-muted-foreground" />}
                          </button>
                        </div>
                        <button
                          onClick={() => copyColor(color, i + 100, 'rgb')}
                          className="text-xs text-muted-foreground hover:text-foreground font-mono transition-colors"
                        >
                          rgb({color.rgb.join(', ')})
                        </button>
                        <div className="flex items-center gap-2 mt-1">
                          <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                            <div className="h-full rounded-full" style={{ width: `${color.percentage}%`, backgroundColor: color.hex }} />
                          </div>
                          <span className="text-xs text-muted-foreground">{color.percentage}%</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Export */}
                {colors.length > 0 && (
                  <button
                    onClick={copyAllAsCSS}
                    className="w-full py-3 rounded-xl gradient-primary text-primary-foreground font-semibold text-sm hover:opacity-90 transition-all glow-primary"
                  >
                    Copy as CSS Variables
                  </button>
                )}
              </div>
            </div>
          )}
        </section>

        {/* Features */}
        <section className="container max-w-5xl mx-auto px-4 py-16">
          <h2 className="text-2xl md:text-3xl font-bold text-foreground text-center mb-10">Why Use Our Palette Extractor?</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              { icon: Zap, title: 'Instant Extraction', desc: 'Colors are extracted in milliseconds using advanced k-means clustering right in your browser.' },
              { icon: Shield, title: '100% Private', desc: 'Your images never leave your device. All processing happens locally in the browser.' },
              { icon: Sparkles, title: 'Designer-Ready', desc: 'Get hex codes, RGB values, and one-click copy as CSS variables for your projects.' },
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
              { q: 'How does color extraction work?', a: 'We use k-means clustering algorithm to group similar pixel colors together and find the most dominant colors in your image.' },
              { q: 'How many colors can I extract?', a: 'You can extract 4, 6, 8, or 10 dominant colors from any image. Choose the count that works best for your needs.' },
              { q: 'What formats are supported?', a: 'You can upload PNG, JPG/JPEG, and WebP images for color extraction.' },
              { q: 'Is my image uploaded anywhere?', a: 'No. Everything runs 100% in your browser. Your image never leaves your device.' },
              { q: 'Can I use the extracted colors in my project?', a: 'Yes! Copy individual hex/RGB values or export the entire palette as CSS custom properties with one click.' },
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
