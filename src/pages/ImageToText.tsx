import React, { useState, useCallback, useRef } from 'react';
import { Helmet } from 'react-helmet-async';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Link } from 'react-router-dom';
import { Upload, Copy, Check, Download, Trash2, FileText, Image as ImageIcon, Loader2, Languages, Sparkles, Shield, Zap, FileImage, Type, ScanText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import Tesseract from 'tesseract.js';

interface OcrFile {
  id: string;
  file: File;
  preview: string;
  text: string;
  progress: number;
  status: 'pending' | 'processing' | 'done' | 'error';
  error?: string;
  confidence?: number;
}

const LANGUAGES = [
  { code: 'eng', label: 'English' },
  { code: 'urd', label: 'Urdu' },
  { code: 'hin', label: 'Hindi' },
  { code: 'ara', label: 'Arabic' },
  { code: 'spa', label: 'Spanish' },
  { code: 'fra', label: 'French' },
  { code: 'deu', label: 'German' },
  { code: 'chi_sim', label: 'Chinese (Simplified)' },
];

const MAX_SIZE = 10 * 1024 * 1024; // 10MB
const ACCEPTED = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/heic', 'image/heif', 'image/bmp'];

const generateId = () => Math.random().toString(36).slice(2, 11);

const ImageToText = () => {
  const [files, setFiles] = useState<OcrFile[]>([]);
  const [language, setLanguage] = useState('eng');
  const [combinedText, setCombinedText] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const addFiles = useCallback((incoming: FileList | File[]) => {
    const arr = Array.from(incoming);
    const valid: OcrFile[] = [];
    for (const f of arr) {
      if (!ACCEPTED.includes(f.type) && !/\.(jpe?g|png|webp|heic|heif|bmp)$/i.test(f.name)) {
        toast({ title: 'Unsupported file', description: `${f.name} is not a supported image.`, variant: 'destructive' });
        continue;
      }
      if (f.size > MAX_SIZE) {
        toast({ title: 'File too large', description: `${f.name} exceeds 10MB.`, variant: 'destructive' });
        continue;
      }
      valid.push({
        id: generateId(),
        file: f,
        preview: URL.createObjectURL(f),
        text: '',
        progress: 0,
        status: 'pending',
      });
    }
    if (valid.length) setFiles(prev => [...prev, ...valid]);
  }, [toast]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    addFiles(e.dataTransfer.files);
  }, [addFiles]);

  const removeFile = (id: string) => {
    setFiles(prev => {
      const f = prev.find(x => x.id === id);
      if (f) URL.revokeObjectURL(f.preview);
      return prev.filter(x => x.id !== id);
    });
  };

  const clearAll = () => {
    files.forEach(f => URL.revokeObjectURL(f.preview));
    setFiles([]);
    setCombinedText('');
  };

  const processAll = async () => {
    if (!files.length) return;
    setIsProcessing(true);
    const updated = [...files];
    for (let i = 0; i < updated.length; i++) {
      const item = updated[i];
      if (item.status === 'done') continue;
      try {
        setFiles(prev => prev.map(p => p.id === item.id ? { ...p, status: 'processing', progress: 0 } : p));
        const result = await Tesseract.recognize(item.file, language, {
          logger: (m) => {
            if (m.status === 'recognizing text') {
              setFiles(prev => prev.map(p => p.id === item.id ? { ...p, progress: Math.round(m.progress * 100) } : p));
            }
          },
        });
        const cleanedText = result.data.text.replace(/\n{3,}/g, '\n\n').trim();
        setFiles(prev => prev.map(p => p.id === item.id ? {
          ...p,
          status: 'done',
          progress: 100,
          text: cleanedText,
          confidence: Math.round(result.data.confidence),
        } : p));
        updated[i] = { ...item, status: 'done', text: cleanedText, confidence: Math.round(result.data.confidence) };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'OCR failed';
        setFiles(prev => prev.map(p => p.id === item.id ? { ...p, status: 'error', error: msg } : p));
      }
    }
    // Combine
    const combined = updated.filter(f => f.text).map((f, i) => 
      updated.length > 1 ? `--- ${f.file.name} ---\n${f.text}` : f.text
    ).join('\n\n');
    setCombinedText(combined);
    setIsProcessing(false);
    toast({ title: 'OCR complete', description: 'Text has been extracted from your images.' });
  };

  const copyText = async () => {
    if (!combinedText) return;
    await navigator.clipboard.writeText(combinedText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast({ title: 'Copied!', description: 'Text copied to clipboard.' });
  };

  const downloadAs = (type: 'txt' | 'doc') => {
    if (!combinedText) return;
    const mime = type === 'txt' ? 'text/plain' : 'application/msword';
    const blob = new Blob([combinedText], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `extracted-text.${type}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const wordCount = combinedText.trim() ? combinedText.trim().split(/\s+/).length : 0;
  const charCount = combinedText.length;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Helmet>
        <title>Image to Text Converter – Free Online OCR Tool (Fast & Accurate)</title>
        <meta name="description" content="Convert images to text instantly with our free OCR tool. Extract text from JPG, PNG, scanned documents with high accuracy. Supports English, Urdu, Hindi & Arabic." />
        <meta name="keywords" content="image to text, OCR online, free OCR, extract text from image, image to text converter, picture to text, JPG to text, PNG to text, Urdu OCR, Arabic OCR" />
        <link rel="canonical" href="https://image-size-pro.lovable.app/image-to-text" />
        <meta property="og:title" content="Image to Text Converter – Free Online OCR Tool" />
        <meta property="og:description" content="Extract editable text from any image instantly. 100% free, private, browser-based OCR." />
        <meta property="og:type" content="website" />
        <script type="application/ld+json">{JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'WebApplication',
          name: 'Image to Text Converter',
          applicationCategory: 'UtilityApplication',
          operatingSystem: 'Any',
          offers: { '@type': 'Offer', price: '0' },
          description: 'Free online OCR tool to convert images to editable text with multi-language support.',
        })}</script>
        <script type="application/ld+json">{JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: [
            { '@type': 'Question', name: 'How to extract text from an image?', acceptedAnswer: { '@type': 'Answer', text: 'Upload your image, choose the language, then click Extract Text. The OCR engine will return editable text within seconds.' } },
            { '@type': 'Question', name: 'Is this OCR tool free?', acceptedAnswer: { '@type': 'Answer', text: 'Yes, our image to text converter is 100% free with no sign-up or limits.' } },
            { '@type': 'Question', name: 'Does it support Urdu and Arabic?', acceptedAnswer: { '@type': 'Answer', text: 'Yes. We support English, Urdu, Hindi, Arabic, Spanish, French, German, and Chinese.' } },
            { '@type': 'Question', name: 'Are my images stored on your server?', acceptedAnswer: { '@type': 'Answer', text: 'No. Processing happens entirely in your browser — your files never leave your device.' } },
            { '@type': 'Question', name: 'What image formats are supported?', acceptedAnswer: { '@type': 'Answer', text: 'JPG, JPEG, PNG, WEBP, BMP, HEIC and HEIF formats up to 10MB per file.' } },
          ],
        })}</script>
      </Helmet>
      <Header />
      <main className="flex-1">
        {/* Hero */}
        <section className="container max-w-5xl mx-auto px-4 pt-16 pb-8 text-center">
          <div className="inline-block px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold mb-6 border border-primary/20">
            <Sparkles className="inline w-3 h-3 mr-1 -mt-0.5" /> Free Online OCR
          </div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold text-foreground tracking-tight leading-tight">
            Image to <span className="text-gradient">Text Converter</span>
          </h1>
          <p className="mt-5 text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            Extract editable text from any image instantly. Supports JPG, PNG, WEBP & more in 8+ languages. 100% private — your files never leave your browser.
          </p>
        </section>

        {/* Tool */}
        <section className="container max-w-5xl mx-auto px-4 pb-12">
          <div className="bg-card border border-border rounded-2xl p-6 md:p-8 space-y-6">
            {/* Language Picker */}
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                <Languages className="w-4 h-4 text-primary" />
                Language:
              </label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="px-3 py-2 rounded-lg bg-muted border border-border text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                disabled={isProcessing}
              >
                {LANGUAGES.map(l => <option key={l.code} value={l.code}>{l.label}</option>)}
              </select>
            </div>

            {/* Drop zone */}
            <div
              className={`relative border-2 border-dashed rounded-xl p-10 text-center transition-all cursor-pointer
                ${isDragging ? 'border-primary bg-primary/5' : 'border-border hover:border-muted-foreground'}`}
              onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
            >
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/*,.heic,.heif"
                className="hidden"
                onChange={(e) => e.target.files && addFiles(e.target.files)}
              />
              <div className="flex flex-col items-center gap-3">
                <div className="w-14 h-14 rounded-2xl gradient-primary flex items-center justify-center">
                  <Upload className="w-7 h-7 text-primary-foreground" />
                </div>
                <p className="text-base font-semibold text-foreground">
                  Drop images here or click to upload
                </p>
                <p className="text-xs text-muted-foreground">
                  JPG, PNG, WEBP, HEIC • Up to 10MB per file • Batch supported
                </p>
              </div>
            </div>

            {/* File list */}
            {files.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-foreground">{files.length} image{files.length > 1 ? 's' : ''}</h3>
                  <button onClick={clearAll} className="text-xs text-muted-foreground hover:text-destructive flex items-center gap-1">
                    <Trash2 className="w-3 h-3" /> Clear all
                  </button>
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  {files.map(f => (
                    <div key={f.id} className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 border border-border">
                      <img src={f.preview} alt={f.file.name} className="w-12 h-12 rounded object-cover flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">{f.file.name}</p>
                        <div className="flex items-center gap-2 mt-1">
                          {f.status === 'processing' && (
                            <>
                              <div className="flex-1 h-1.5 bg-background rounded-full overflow-hidden">
                                <div className="h-full bg-primary transition-all" style={{ width: `${f.progress}%` }} />
                              </div>
                              <span className="text-xs text-muted-foreground">{f.progress}%</span>
                            </>
                          )}
                          {f.status === 'done' && (
                            <span className="text-xs text-green-600 dark:text-green-400 flex items-center gap-1">
                              <Check className="w-3 h-3" /> {f.confidence}% accuracy
                            </span>
                          )}
                          {f.status === 'pending' && <span className="text-xs text-muted-foreground">Ready</span>}
                          {f.status === 'error' && <span className="text-xs text-destructive truncate">{f.error}</span>}
                        </div>
                      </div>
                      <button onClick={() => removeFile(f.id)} className="text-muted-foreground hover:text-destructive p-1">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Action buttons */}
            <div className="flex flex-wrap gap-3">
              <Button onClick={processAll} disabled={!files.length || isProcessing} className="gradient-primary text-primary-foreground">
                {isProcessing ? (
                  <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Extracting...</>
                ) : (
                  <><ScanText className="w-4 h-4 mr-2" /> Extract Text</>
                )}
              </Button>
              <Button variant="outline" onClick={() => fileInputRef.current?.click()} disabled={isProcessing}>
                <Upload className="w-4 h-4 mr-2" /> Add More
              </Button>
            </div>

            {/* Output */}
            {combinedText && (
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                    <FileText className="w-4 h-4 text-primary" /> Extracted Text
                  </h3>
                  <span className="text-xs text-muted-foreground">{wordCount} words • {charCount} chars</span>
                </div>
                <Textarea
                  value={combinedText}
                  onChange={(e) => setCombinedText(e.target.value)}
                  className="min-h-[240px] font-mono text-sm"
                  placeholder="Extracted text will appear here..."
                />
                <div className="flex flex-wrap gap-2">
                  <Button onClick={copyText} variant="outline" size="sm">
                    {copied ? <><Check className="w-4 h-4 mr-1.5" /> Copied</> : <><Copy className="w-4 h-4 mr-1.5" /> Copy</>}
                  </Button>
                  <Button onClick={() => downloadAs('txt')} variant="outline" size="sm">
                    <Download className="w-4 h-4 mr-1.5" /> Download .TXT
                  </Button>
                  <Button onClick={() => downloadAs('doc')} variant="outline" size="sm">
                    <Download className="w-4 h-4 mr-1.5" /> Download .DOC
                  </Button>
                </div>
              </div>
            )}

            <p className="text-xs text-muted-foreground flex items-center gap-1.5 pt-2 border-t border-border">
              <Shield className="w-3.5 h-3.5" /> Your files are never uploaded — all processing happens in your browser.
            </p>
          </div>
        </section>

        {/* Features */}
        <section className="container max-w-5xl mx-auto px-4 py-12">
          <h2 className="text-3xl md:text-4xl font-bold text-center text-foreground mb-10">Features of Our OCR Tool</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[
              { icon: Zap, title: 'Lightning Fast', desc: 'Powered by Tesseract.js running directly in your browser. No upload delay.' },
              { icon: Languages, title: 'Multi-Language', desc: 'Supports English, Urdu, Hindi, Arabic, Spanish, French, German & Chinese.' },
              { icon: Shield, title: '100% Private', desc: 'Images never leave your device. Zero server uploads, zero tracking.' },
              { icon: FileImage, title: 'Batch Processing', desc: 'Upload multiple images at once and extract all text in one go.' },
              { icon: Sparkles, title: 'Accuracy Score', desc: 'Get a confidence score for each extraction so you know what to trust.' },
              { icon: Download, title: 'Export Anywhere', desc: 'Copy to clipboard or download as TXT or DOC files instantly.' },
            ].map(f => (
              <div key={f.title} className="p-5 rounded-xl bg-card border border-border hover:border-primary/40 transition-colors">
                <div className="w-10 h-10 rounded-lg gradient-primary flex items-center justify-center mb-3">
                  <f.icon className="w-5 h-5 text-primary-foreground" />
                </div>
                <h3 className="font-bold text-foreground mb-1.5">{f.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* How To */}
        <section className="container max-w-3xl mx-auto px-4 py-12">
          <h2 className="text-3xl md:text-4xl font-bold text-center text-foreground mb-8">How to Convert Image to Text</h2>
          <ol className="space-y-5">
            {[
              { t: 'Upload Your Image', d: 'Drag and drop or click to browse — JPG, PNG, WEBP and HEIC are all supported. You can upload multiple images at once.' },
              { t: 'Choose a Language', d: 'Select the language of the text in your image. Picking the right language dramatically improves accuracy.' },
              { t: 'Click Extract Text', d: 'Our OCR engine processes the image right in your browser. You\'ll see live progress for each file.' },
              { t: 'Copy or Download', d: 'Edit the text inline, copy it to your clipboard, or download it as a TXT or DOC file.' },
            ].map((s, i) => (
              <li key={s.t} className="flex gap-4">
                <div className="w-9 h-9 rounded-full gradient-primary flex items-center justify-center text-primary-foreground font-bold text-sm flex-shrink-0">{i + 1}</div>
                <div>
                  <h3 className="font-bold text-foreground mb-1">{s.t}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{s.d}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* SEO Content */}
        <section className="container max-w-3xl mx-auto px-4 py-12 prose prose-sm dark:prose-invert">
          <h2 className="text-3xl font-bold text-foreground mb-6">What Is OCR and Why Does It Matter?</h2>
          <div className="space-y-4 text-muted-foreground leading-relaxed">
            <p><strong className="text-foreground">Optical Character Recognition (OCR)</strong> is the technology that turns pictures of text — scanned documents, screenshots, photos of receipts, or pages from a book — into real, editable, searchable text. Instead of retyping a document by hand, an OCR tool reads the pixels and reconstructs the words for you in seconds.</p>
            <p>Our free <strong className="text-foreground">image to text converter</strong> uses a battle-tested OCR engine that runs entirely in your browser. That means there's no waiting for an upload, no quota, no account required, and your files never touch a server. It's the fastest, safest way to extract text from any image online.</p>

            <h3 className="text-xl font-bold text-foreground mt-8 mb-3">Who Uses an Online OCR Tool?</h3>
            <ul className="list-disc pl-5 space-y-2">
              <li><strong className="text-foreground">Students</strong> who need to digitize lecture notes, textbook chapters, or whiteboard photos before exams.</li>
              <li><strong className="text-foreground">SEO experts and content writers</strong> who pull copy out of infographics, screenshots, or competitor visuals to repurpose.</li>
              <li><strong className="text-foreground">Data entry teams</strong> processing invoices, receipts, ID cards, or forms at scale.</li>
              <li><strong className="text-foreground">Freelancers and translators</strong> who receive client material as PDFs or photos and need editable text to work with.</li>
              <li><strong className="text-foreground">Researchers and journalists</strong> extracting quotes from screenshots, archives, or scanned newspapers.</li>
              <li><strong className="text-foreground">Accessibility advocates</strong> converting printed material into formats that screen readers can speak aloud.</li>
            </ul>

            <h3 className="text-xl font-bold text-foreground mt-8 mb-3">Benefits of a Browser-Based OCR Tool</h3>
            <p>Most online OCR services upload your files to a remote server, run them through a model, and store them — sometimes indefinitely. That's a privacy nightmare for anything sensitive. Our tool flips that model: every step happens locally in your browser using WebAssembly, so your images stay on your device.</p>
            <p>Beyond privacy, browser OCR is also remarkably fast. There's no round-trip latency, no queue, and no per-page limit. Drop in 20 screenshots and walk away — by the time you come back, every word is ready to copy.</p>

            <h3 className="text-xl font-bold text-foreground mt-8 mb-3">Tips for Best Accuracy</h3>
            <ul className="list-disc pl-5 space-y-2">
              <li>Use high-resolution images — 300 DPI or higher works best for printed text.</li>
              <li>Make sure the text is well-lit and free from heavy shadows or glare.</li>
              <li>Crop tightly around the text to reduce visual noise.</li>
              <li>Pick the correct language before extracting — mixing languages reduces confidence scores.</li>
              <li>For handwriting, write clearly in dark ink on plain white paper.</li>
            </ul>

            <h3 className="text-xl font-bold text-foreground mt-8 mb-3">Supported Languages</h3>
            <p>We support <strong className="text-foreground">English, Urdu, Hindi, Arabic, Spanish, French, German, and Chinese (Simplified)</strong> out of the box. Right-to-left scripts like Urdu and Arabic are handled correctly, and accents and diacritics are preserved in supported European languages.</p>

            <h3 className="text-xl font-bold text-foreground mt-8 mb-3">Try Our Other Tools</h3>
            <p>Once your text is extracted, you might want to clean up the source images too. Try our <Link to="/" className="text-primary hover:underline">Image Compressor</Link> to shrink file sizes, the <Link to="/converter" className="text-primary hover:underline">Image Converter</Link> to switch formats, the <Link to="/pdf-compress" className="text-primary hover:underline">PDF Compressor</Link> for scanned documents, or the <Link to="/linkedin-formatter" className="text-primary hover:underline">LinkedIn Text Formatter</Link> to style the text you just extracted.</p>
          </div>
        </section>

        {/* FAQ */}
        <section className="container max-w-3xl mx-auto px-4 py-12">
          <h2 className="text-3xl md:text-4xl font-bold text-center text-foreground mb-8">Frequently Asked Questions</h2>
          <div className="space-y-4">
            {[
              { q: 'How do I extract text from an image?', a: 'Just drag your image into the upload zone (or click to browse), pick the language, and hit "Extract Text". Within seconds you\'ll have editable text you can copy or download.' },
              { q: 'Is this OCR tool really free?', a: 'Yes — completely free, no sign-up, no daily limits, and no watermarks on the output.' },
              { q: 'Does it support Urdu, Hindi and Arabic?', a: 'Yes. We have built-in language packs for English, Urdu, Hindi, Arabic, Spanish, French, German, and Chinese.' },
              { q: 'Are my images uploaded anywhere?', a: 'No. The OCR engine runs in your browser using WebAssembly — your images never leave your device.' },
              { q: 'What\'s the maximum file size?', a: '10 MB per image. You can upload as many images as you like in a single batch.' },
              { q: 'Can it read handwritten text?', a: 'Yes, but accuracy varies. Clear, dark, blocky handwriting on white paper works best — cursive is much harder.' },
              { q: 'Which formats are supported?', a: 'JPG, JPEG, PNG, WEBP, BMP, HEIC and HEIF.' },
            ].map((f, i) => (
              <details key={i} className="group p-4 rounded-xl bg-card border border-border hover:border-primary/40 transition-colors">
                <summary className="font-semibold text-foreground cursor-pointer list-none flex justify-between items-center">
                  {f.q}
                  <span className="text-primary group-open:rotate-45 transition-transform text-xl leading-none">+</span>
                </summary>
                <p className="mt-3 text-sm text-muted-foreground leading-relaxed">{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section className="container max-w-3xl mx-auto px-4 py-16 text-center">
          <div className="p-8 md:p-12 rounded-2xl gradient-primary">
            <h2 className="text-3xl md:text-4xl font-extrabold text-primary-foreground mb-3">Start Extracting Text Now</h2>
            <p className="text-primary-foreground/90 mb-6 max-w-xl mx-auto">Free, fast, private. No sign-up, no limits — just drop an image and get the text.</p>
            <Button
              size="lg"
              variant="secondary"
              onClick={() => fileInputRef.current?.click()}
              className="font-semibold"
            >
              <Upload className="w-5 h-5 mr-2" /> Upload Image
            </Button>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default ImageToText;
