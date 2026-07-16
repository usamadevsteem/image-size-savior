import { useState, useRef, useCallback } from "react";
import { Helmet } from "react-helmet-async";
import { Upload, Copy, Download, Trash2, Loader2, FileText, ScanText, Zap, Shield, Globe, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

const LANGUAGES = [
  { value: "eng", label: "English" },
  { value: "ara", label: "Arabic / Urdu" },
  { value: "hin", label: "Hindi" },
  { value: "spa", label: "Spanish" },
  { value: "fre", label: "French" },
  { value: "ger", label: "German" },
  { value: "chs", label: "Chinese (Simplified)" },
];

const FAQS = [
  { q: "How to convert image to text?", a: "Upload your image (JPG, PNG, WEBP), choose a language, and click Extract Text. Our OCR engine will process it and return editable text in seconds." },
  { q: "Is this OCR tool free?", a: "Yes, the Image to Text Converter is 100% free with no signup required." },
  { q: "Does it support Urdu, Arabic, or Hindi?", a: "Yes — we support English, Arabic, Urdu, Hindi, Spanish, French, German, and Chinese." },
  { q: "Is my image safe?", a: "Your image is processed and never stored. Files are auto-deleted right after extraction." },
  { q: "What is the maximum file size?", a: "You can upload images up to 5MB per file for optimal speed and accuracy." },
];

export default function ImageToText() {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>("");
  const [language, setLanguage] = useState("eng");
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback((f: File) => {
    if (!f.type.startsWith("image/")) {
      toast.error("Please upload a valid image (JPG, PNG, WEBP)");
      return;
    }
    if (f.size > 5 * 1024 * 1024) {
      toast.error("File too large. Max 5MB allowed.");
      return;
    }
    setFile(f);
    setPreviewUrl(URL.createObjectURL(f));
    setText("");
  }, []);

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files?.[0];
    if (f) handleFile(f);
  };

  const extract = async () => {
    if (!file) return toast.error("Upload an image first");
    setLoading(true);
    setText("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("language", language);
      const res = await fetch(
        `https://${import.meta.env.VITE_SUPABASE_PROJECT_ID}.supabase.co/functions/v1/ocr-space`,
        { method: "POST", body: fd }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Extraction failed");
      const extracted = (data.text || "").trim();
      if (!extracted) {
        toast.error("No text detected in this image");
      } else {
        setText(extracted);
        toast.success("Text extracted successfully!");
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to extract text");
    } finally {
      setLoading(false);
    }
  };

  const copyText = async () => {
    if (!text) return;
    await navigator.clipboard.writeText(text);
    toast.success("Copied to clipboard");
  };

  const downloadTxt = () => {
    if (!text) return;
    const blob = new Blob([text], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `extracted-text-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const clearAll = () => {
    setFile(null);
    setPreviewUrl("");
    setText("");
    if (inputRef.current) inputRef.current.value = "";
  };

  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;
  const charCount = text.length;

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQS.map(f => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Helmet>
        <title>Image to Text Converter – Free OCR | Image Size Savior</title>
        <meta name="description" content="Extract text from photos and scans with our free online OCR tool. Supports English, Urdu, Arabic, Hindi & 20+ languages — instant and accurate." />
        <link rel="canonical" href="https://image-size-pro.lovable.app/image-to-text" />
        <meta property="og:title" content="Image to Text Converter – Free OCR | Image Size Savior" />
        <meta property="og:description" content="Extract text from photos and scans with our free online OCR tool. Supports English, Urdu, Arabic, Hindi & 20+ languages — instant and accurate." />
        <meta property="og:url" content="https://image-size-pro.lovable.app/image-to-text" />
        <meta property="og:type" content="website" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Image to Text Converter – Free OCR | Image Size Savior" />
        <meta name="twitter:description" content="Extract text from photos and scans with our free online OCR tool. Supports English, Urdu, Arabic, Hindi & 20+ languages — instant and accurate." />
      </Helmet>

      <Header />

      <main className="flex-1 container mx-auto px-4 py-8 max-w-5xl">
        <header className="text-center mb-8">
          <h1 className="text-4xl md:text-5xl font-bold mb-3 bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
            Image to Text Converter
          </h1>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            Free online OCR tool. Extract editable text from JPG, PNG, and WEBP images in seconds.
          </p>
        </header>

        <Card className="p-6 mb-6">
          <div className="flex flex-col md:flex-row gap-4 mb-4">
            <div className="flex-1">
              <label className="text-sm font-medium mb-2 block">Language</label>
              <Select value={language} onValueChange={setLanguage}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {LANGUAGES.map(l => <SelectItem key={l.value} value={l.value}>{l.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={onDrop}
            onClick={() => inputRef.current?.click()}
            className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
              dragOver ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"
            }`}
          >
            <input
              ref={inputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/jpg"
              className="hidden"
              onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
            />
            {previewUrl ? (
              <div className="space-y-3">
                <img src={previewUrl} alt="preview" className="max-h-64 mx-auto rounded" />
                <p className="text-sm text-muted-foreground">{file?.name}</p>
              </div>
            ) : (
              <>
                <Upload className="w-12 h-12 mx-auto mb-3 text-muted-foreground" />
                <p className="font-medium">Drag & drop an image here, or click to browse</p>
                <p className="text-sm text-muted-foreground mt-1">JPG, PNG, WEBP • Max 5MB</p>
              </>
            )}
          </div>

          <div className="flex flex-wrap gap-2 mt-4">
            <Button onClick={extract} disabled={!file || loading} size="lg" className="flex-1 min-w-[200px]">
              {loading ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Extracting...</> : <><ScanText className="w-4 h-4 mr-2" /> Extract Text</>}
            </Button>
            {file && (
              <Button onClick={clearAll} variant="outline" size="lg">
                <Trash2 className="w-4 h-4 mr-2" /> Clear
              </Button>
            )}
          </div>
        </Card>

        {(text || loading) && (
          <Card className="p-6 mb-6">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xl font-semibold flex items-center gap-2">
                <FileText className="w-5 h-5" /> Extracted Text
              </h2>
              <div className="text-sm text-muted-foreground">
                {wordCount} words • {charCount} chars
              </div>
            </div>
            <Textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={loading ? "Processing your image..." : "Extracted text will appear here"}
              className="min-h-[200px] font-mono text-sm"
            />
            <div className="flex flex-wrap gap-2 mt-4">
              <Button onClick={copyText} disabled={!text} variant="outline">
                <Copy className="w-4 h-4 mr-2" /> Copy
              </Button>
              <Button onClick={downloadTxt} disabled={!text} variant="outline">
                <Download className="w-4 h-4 mr-2" /> Download .txt
              </Button>
              <Button onClick={() => setText("")} disabled={!text} variant="outline">
                <Trash2 className="w-4 h-4 mr-2" /> Clear Text
              </Button>
            </div>
          </Card>
        )}

        <section className="grid md:grid-cols-3 gap-4 mb-12">
          <Card className="p-5">
            <Zap className="w-8 h-8 text-primary mb-2" />
            <h3 className="font-semibold mb-1">Lightning Fast</h3>
            <p className="text-sm text-muted-foreground">Get extracted text in seconds with optimized OCR processing.</p>
          </Card>
          <Card className="p-5">
            <Globe className="w-8 h-8 text-primary mb-2" />
            <h3 className="font-semibold mb-1">Multi-language</h3>
            <p className="text-sm text-muted-foreground">Supports English, Urdu, Arabic, Hindi, Spanish, French and more.</p>
          </Card>
          <Card className="p-5">
            <Shield className="w-8 h-8 text-primary mb-2" />
            <h3 className="font-semibold mb-1">100% Secure</h3>
            <p className="text-sm text-muted-foreground">Files are processed instantly and never stored on our servers.</p>
          </Card>
        </section>

        <article className="prose prose-neutral dark:prose-invert max-w-none mb-12">
          <h2>What is OCR (Optical Character Recognition)?</h2>
          <p>
            OCR, or Optical Character Recognition, is a technology that converts different types of documents — such as scanned paper documents, PDF files, or images captured by a camera — into editable and searchable data. Our <strong>Image to Text Converter</strong> uses the powerful OCR.Space engine to deliver accurate text extraction from any image you upload.
          </p>

          <h2>How to Convert Image to Text</h2>
          <ol>
            <li>Click the upload area or drag and drop your image (JPG, PNG, or WEBP).</li>
            <li>Select the language of the text in the image.</li>
            <li>Click <em>Extract Text</em> and wait a few seconds.</li>
            <li>Copy the extracted text or download it as a .txt file.</li>
          </ol>

          <h2>Features of Our Free OCR Tool</h2>
          <ul>
            <li><strong>Free forever</strong> — no signup, no watermark, no hidden fees.</li>
            <li><strong>Multi-language support</strong> including Urdu, Arabic, Hindi, and English.</li>
            <li><strong>High accuracy</strong> using OCR.Space Engine 2 with auto orientation detection.</li>
            <li><strong>Privacy-first</strong> — images are auto-deleted after processing.</li>
            <li><strong>Mobile-friendly</strong> responsive design that works on any device.</li>
          </ul>

          <h2>Who Can Use This Tool?</h2>
          <p>
            Our OCR tool is perfect for <strong>students</strong> digitizing textbook pages, <strong>SEO experts</strong> extracting text from infographics, <strong>data entry professionals</strong> working with scanned forms, <strong>freelancers</strong> processing client documents, and <strong>researchers</strong> archiving printed material. Whether you need to digitize a handwritten note or extract a quote from a screenshot, our tool delivers fast, accurate results.
          </p>

          <h2>Benefits of Using an Online OCR Tool</h2>
          <p>
            Online OCR tools eliminate the need to install heavy desktop software. With just a browser, you can extract text from any image instantly. Our tool is optimized for speed, accuracy, and accessibility — making it one of the best free alternatives to paid services like Adobe Acrobat OCR or ABBYY FineReader.
          </p>

          <h2>Try Our Other Free Tools</h2>
          <ul>
            <li><a href="/converter" className="text-primary underline">Image Compressor (WebP Optimizer)</a></li>
            <li><a href="/pdf-compress" className="text-primary underline">PDF Compress Tool</a></li>
            <li><a href="/background-remover" className="text-primary underline">Background Remover</a></li>
            <li><a href="/image-resizer" className="text-primary underline">Image Resizer</a></li>
          </ul>
        </article>

        <section className="mb-12">
          <h2 className="text-2xl font-bold mb-4">Frequently Asked Questions</h2>
          <div className="space-y-3">
            {FAQS.map((f, i) => (
              <Card key={i} className="p-5">
                <h3 className="font-semibold mb-2 flex items-start gap-2">
                  <CheckCircle2 className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
                  {f.q}
                </h3>
                <p className="text-muted-foreground text-sm pl-7">{f.a}</p>
              </Card>
            ))}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
