import React, { useState, useCallback, useRef } from 'react';
import { Helmet } from 'react-helmet-async';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import FormattingToolbar from '@/components/linkedin/FormattingToolbar';
import LinkedInPreview from '@/components/linkedin/LinkedInPreview';
import { fontStyles, toBulletList, toNumberedList, toChecklist, toggleMap, toggleDiacritics, boldSansMap, italicSansMap } from '@/lib/unicode-fonts';
import { Copy, Check, List, ListOrdered, CheckSquare, Type, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';

const LINKEDIN_CHAR_LIMIT = 3000;

// Build quick maps for inline formatting
const BOLD_MAP: Record<string, string> = {};
const ITALIC_MAP: Record<string, string> = {};
const boldStyle = fontStyles.find(s => s.name === 'Bold Sans')!;
const italicStyle = fontStyles.find(s => s.name === 'Italic Sans')!;

const LinkedInFormatter = () => {
  const [text, setText] = useState('');
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [history, setHistory] = useState<string[]>(['']);
  const [historyIdx, setHistoryIdx] = useState(0);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const { toast } = useToast();

  const pushHistory = useCallback((newText: string) => {
    setHistory(prev => {
      const sliced = prev.slice(0, historyIdx + 1);
      return [...sliced, newText];
    });
    setHistoryIdx(prev => prev + 1);
    setText(newText);
  }, [historyIdx]);

  const handleUndo = useCallback(() => {
    if (historyIdx > 0) {
      const newIdx = historyIdx - 1;
      setHistoryIdx(newIdx);
      setText(history[newIdx]);
    }
  }, [historyIdx, history]);

  const handleRedo = useCallback(() => {
    if (historyIdx < history.length - 1) {
      const newIdx = historyIdx + 1;
      setHistoryIdx(newIdx);
      setText(history[newIdx]);
    }
  }, [historyIdx, history]);

  const handleTextChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    pushHistory(e.target.value);
  }, [pushHistory]);

  const handleFormat = useCallback((type: string) => {
    const ta = textareaRef.current;
    if (!ta) return;

    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const selected = text.slice(start, end);

    let formatted: string;

    if (type === 'bullet') {
      formatted = toBulletList(selected || text);
      if (!selected) {
        pushHistory(formatted);
        return;
      }
    } else if (type === 'numbered') {
      formatted = toNumberedList(selected || text);
      if (!selected) {
        pushHistory(formatted);
        return;
      }
    } else if (type === 'checklist') {
      formatted = toChecklist(selected || text);
      if (!selected) {
        pushHistory(formatted);
        return;
      }
    } else if (!selected) {
      toast({ title: 'Please select text to format' });
      return;
    } else {
      switch (type) {
        case 'bold':
          formatted = toggleMap(selected, boldSansMap);
          break;
        case 'italic':
          formatted = toggleMap(selected, italicSansMap);
          break;
        case 'underline':
          formatted = toggleDiacritics(selected, '\u0332');
          break;
        case 'strikethrough':
          formatted = toggleDiacritics(selected, '\u0336');
          break;
        default:
          return;
      }
    }

    const newText = text.slice(0, start) + formatted + text.slice(end);
    pushHistory(newText);

    // Restore cursor position
    requestAnimationFrame(() => {
      ta.focus();
      ta.setSelectionRange(start, start + formatted.length);
    });
  }, [text, pushHistory, toast]);

  const handleCopy = useCallback(async (value: string, index: number) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedIndex(index);
      toast({ title: 'Copied to clipboard!' });
      setTimeout(() => setCopiedIndex(null), 2000);
    } catch {
      toast({ title: 'Failed to copy', variant: 'destructive' });
    }
  }, [toast]);

  const charCount = text.length;
  const isOverLimit = charCount > LINKEDIN_CHAR_LIMIT;

  const listFormats = [
    { name: 'Bullet List', icon: List, convert: toBulletList },
    { name: 'Numbered List', icon: ListOrdered, convert: toNumberedList },
    { name: 'Checklist', icon: CheckSquare, convert: toChecklist },
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Helmet>
        <title>LinkedIn Text Formatter – Bold & Italic Fonts | Image Size Savior</title>
        <meta name="description" content="Format LinkedIn posts with bold, italic, script and stylish Unicode fonts. Copy-and-paste ready text — free online LinkedIn formatter." />
        <link rel="canonical" href="https://image-size-pro.lovable.app/linkedin-formatter" />
        <meta property="og:title" content="LinkedIn Text Formatter – Bold & Italic Fonts | Image Size Savior" />
        <meta property="og:description" content="Format LinkedIn posts with bold, italic, script and stylish Unicode fonts. Copy-and-paste ready text — free online LinkedIn formatter." />
        <meta property="og:url" content="https://image-size-pro.lovable.app/linkedin-formatter" />
        <meta property="og:type" content="website" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="LinkedIn Text Formatter – Bold & Italic Fonts | Image Size Savior" />
        <meta name="twitter:description" content="Format LinkedIn posts with bold, italic, script and stylish Unicode fonts. Copy-and-paste ready text — free online LinkedIn formatter." />
      </Helmet>
      <Header />
      <main className="flex-1">
        {/* Hero */}
        <section className="container max-w-6xl mx-auto px-4 pt-12 pb-6 text-center">
          <div className="inline-block px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold mb-4 border border-primary/20">
            <Sparkles className="inline w-3 h-3 mr-1 -mt-0.5" /> Free LinkedIn Formatter
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold text-foreground tracking-tight leading-tight">
            LinkedIn Text <span className="text-gradient">Formatter</span>
          </h1>
          <p className="mt-3 text-base text-muted-foreground max-w-2xl mx-auto">
            Select text and apply bold, italic, underline & more. Format LinkedIn posts with Unicode — 100% free.
          </p>
        </section>

        {/* Main Editor + Preview */}
        <section className="container max-w-6xl mx-auto px-4 pb-8">
          <div className="grid lg:grid-cols-2 gap-0 rounded-2xl border border-border bg-card overflow-hidden shadow-sm">
            {/* Editor Side */}
            <div className="flex flex-col border-r border-border">
              <FormattingToolbar
                onFormat={handleFormat}
                onUndo={handleUndo}
                onRedo={handleRedo}
                canUndo={historyIdx > 0}
                canRedo={historyIdx < history.length - 1}
              />
              <div className="relative flex-1">
                <textarea
                  ref={textareaRef}
                  value={text}
                  onChange={handleTextChange}
                  placeholder="Write or paste your LinkedIn post here...

Select text and use the toolbar buttons to format it with bold, italic, underline, or strikethrough."
                  className="w-full h-full min-h-[350px] p-5 text-sm text-foreground bg-transparent border-none outline-none resize-none placeholder:text-muted-foreground/60 leading-relaxed"
                />
              </div>
              {/* Bottom Bar */}
              <div className="flex items-center justify-between px-4 py-3 border-t border-border bg-muted/20">
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-1.5 text-primary border-primary/30 hover:bg-primary/10"
                    onClick={() => handleCopy(text, -1)}
                    disabled={!text}
                  >
                    {copiedIndex === -1 ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedIndex === -1 ? 'Copied!' : 'Copy text'}
                  </Button>
                  {text && (
                    <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={() => pushHistory('')}>
                      Clear
                    </Button>
                  )}
                </div>
                <span className={`text-xs font-mono font-semibold ${isOverLimit ? 'text-destructive' : 'text-muted-foreground'}`}>
                  {charCount} / {LINKEDIN_CHAR_LIMIT}
                </span>
              </div>
            </div>

            {/* Preview Side */}
            <LinkedInPreview text={text} />
          </div>
        </section>

        {/* Formatted Styles Grid */}
        <section className="container max-w-6xl mx-auto px-4 pb-12">
          <h2 className="text-xl font-bold text-foreground mb-4">All Formatted Styles</h2>
          {text ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {fontStyles.map((style, idx) => {
                const result = style.convert(text);
                return (
                  <div key={style.name} className="rounded-xl bg-card border border-border p-4 hover:border-primary/30 transition-colors group">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-primary">{style.name}</span>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleCopy(result, idx)}
                        className="h-7 px-2 opacity-60 group-hover:opacity-100 gap-1"
                      >
                        {copiedIndex === idx ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        <span className="text-xs">{copiedIndex === idx ? 'Copied!' : 'Copy'}</span>
                      </Button>
                    </div>
                    <p className="text-sm text-foreground whitespace-pre-wrap break-all leading-relaxed line-clamp-3">{result}</p>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="rounded-xl bg-card border border-border border-dashed p-12 text-center">
              <Type className="w-10 h-10 text-muted-foreground mx-auto mb-3 opacity-40" />
              <p className="text-muted-foreground text-sm">Type or paste text to see formatted styles</p>
            </div>
          )}
        </section>

        {/* List Generators */}
        {text && text.includes('\n') && (
          <section className="container max-w-6xl mx-auto px-4 pb-12">
            <h2 className="text-xl font-bold text-foreground mb-4">List Generators</h2>
            <div className="grid sm:grid-cols-3 gap-3">
              {listFormats.map((fmt, idx) => {
                const result = fmt.convert(text);
                const copyIdx = 1000 + idx;
                return (
                  <div key={fmt.name} className="rounded-xl bg-card border border-border p-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-semibold text-foreground flex items-center gap-2">
                        <fmt.icon className="w-4 h-4 text-primary" /> {fmt.name}
                      </span>
                      <Button variant="ghost" size="sm" onClick={() => handleCopy(result, copyIdx)} className="h-7 px-2 gap-1">
                        {copiedIndex === copyIdx ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        <span className="text-xs">{copiedIndex === copyIdx ? 'Copied!' : 'Copy'}</span>
                      </Button>
                    </div>
                    <pre className="text-sm text-foreground whitespace-pre-wrap font-sans line-clamp-5">{result}</pre>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* SEO Content */}
        <section className="container max-w-4xl mx-auto px-4 pb-20">
          <div className="rounded-2xl bg-card border border-border p-8 md:p-12">
            <h2 className="text-3xl font-extrabold text-foreground mb-8">How to Use the LinkedIn Text Formatter</h2>
            <div className="space-y-6 text-foreground">
              <div>
                <h3 className="text-xl font-bold mb-2">Step 1: Enter Your LinkedIn Text</h3>
                <p className="text-muted-foreground leading-relaxed">Paste or type the content of your LinkedIn post into the editor. The tool accepts up to 3,000 characters.</p>
              </div>
              <div>
                <h3 className="text-xl font-bold mb-2">Step 2: Select & Format</h3>
                <p className="text-muted-foreground leading-relaxed">Select any text and click the Bold, Italic, Underline, or Strikethrough buttons in the toolbar to apply Unicode formatting inline.</p>
              </div>
              <div>
                <h3 className="text-xl font-bold mb-2">Step 3: Copy the Styled Text</h3>
                <p className="text-muted-foreground leading-relaxed">Click "Copy text" to copy your entire formatted post, or copy individual styles from the grid below.</p>
              </div>
              <div>
                <h3 className="text-xl font-bold mb-2">Step 4: Paste into LinkedIn</h3>
                <p className="text-muted-foreground leading-relaxed">Paste the copied text directly into your LinkedIn post editor. The formatted characters will display exactly as shown.</p>
              </div>
            </div>
            <div className="mt-10 pt-8 border-t border-border">
              <h2 className="text-2xl font-extrabold text-foreground mb-4">Why Use Formatted Text on LinkedIn?</h2>
              <p className="text-muted-foreground leading-relaxed">
                LinkedIn's native editor doesn't support rich text formatting like bold or italic in regular posts. By using Unicode characters, you can make your posts visually stand out, increase readability, and boost engagement. Studies show that formatted posts receive up to 40% more impressions compared to plain text posts.
              </p>
            </div>
          </div>
        </section>

        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "WebApplication",
              "name": "LinkedIn Text Formatter",
              "url": "https://image-size-pro.lovable.app/linkedin-formatter",
              "description": "Free LinkedIn Text Formatter to generate bold, italic, and stylish LinkedIn text using Unicode characters.",
              "applicationCategory": "UtilityApplication",
              "operatingSystem": "All",
              "offers": { "@type": "Offer", "price": "0", "priceCurrency": "USD" },
            }),
          }}
        />
      </main>
      <Footer />
    </div>
  );
};

export default LinkedInFormatter;
