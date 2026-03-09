import React, { useState, useCallback } from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { fontStyles, toBulletList, toNumberedList, toChecklist } from '@/lib/unicode-fonts';
import { Copy, Check, User, ThumbsUp, MessageSquare, Repeat2, Send, List, ListOrdered, CheckSquare, Type, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';

const LINKEDIN_CHAR_LIMIT = 3000;

const LinkedInFormatter = () => {
  const [text, setText] = useState('');
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const { toast } = useToast();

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

  const listFormats = [
    { name: 'Bullet List', icon: List, convert: toBulletList },
    { name: 'Numbered List', icon: ListOrdered, convert: toNumberedList },
    { name: 'Checklist', icon: CheckSquare, convert: toChecklist },
  ];

  const charCount = text.length;
  const isOverLimit = charCount > LINKEDIN_CHAR_LIMIT;
  const previewText = text.length > 200 ? text.slice(0, 200) + '...' : text;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      <main className="flex-1">
        {/* Hero */}
        <section className="container max-w-5xl mx-auto px-4 pt-16 pb-8 text-center">
          <div className="inline-block px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold mb-6 border border-primary/20">
            <Sparkles className="inline w-3 h-3 mr-1 -mt-0.5" /> Free LinkedIn Formatter
          </div>
          <h1 className="text-4xl md:text-5xl font-extrabold text-foreground tracking-tight leading-tight">
            LinkedIn Text <span className="text-gradient">Formatter</span>
          </h1>
          <p className="mt-4 text-lg text-muted-foreground max-w-2xl mx-auto">
            Format LinkedIn posts with bold, italic & stylish fonts. Generate Unicode text that works on LinkedIn — 100% free, no sign-up.
          </p>
        </section>

        {/* Main Tool */}
        <section className="container max-w-6xl mx-auto px-4 pb-12">
          <div className="grid lg:grid-cols-2 gap-8">
            {/* Input + Preview Column */}
            <div className="space-y-6">
              {/* Text Input */}
              <div className="rounded-2xl bg-card border border-border p-6">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                    <Type className="w-5 h-5 text-primary" /> Your Text
                  </h2>
                  <span className={`text-xs font-mono font-semibold ${isOverLimit ? 'text-destructive' : 'text-muted-foreground'}`}>
                    {charCount} / {LINKEDIN_CHAR_LIMIT}
                  </span>
                </div>
                <Textarea
                  value={text}
                  onChange={e => setText(e.target.value)}
                  placeholder="Write or paste your LinkedIn post here..."
                  className="min-h-[180px] resize-y text-base bg-background border-border"
                />
                {text && (
                  <Button variant="ghost" size="sm" className="mt-2 text-muted-foreground" onClick={() => setText('')}>
                    Clear All
                  </Button>
                )}
              </div>

              {/* LinkedIn Preview */}
              <div className="rounded-2xl bg-card border border-border p-6">
                <h2 className="text-lg font-bold text-foreground mb-4">LinkedIn Preview</h2>
                <div className="rounded-xl bg-background border border-border p-4">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
                      <User className="w-5 h-5 text-muted-foreground" />
                    </div>
                    <div>
                      <div className="font-semibold text-foreground text-sm">Your Name</div>
                      <div className="text-xs text-muted-foreground">LinkedIn Post • 12h</div>
                    </div>
                  </div>
                  <div className="text-sm text-foreground whitespace-pre-wrap leading-relaxed min-h-[60px]">
                    {previewText || <span className="text-muted-foreground italic">Your formatted text will appear here...</span>}
                    {text.length > 200 && (
                      <span className="text-primary font-semibold cursor-pointer ml-1">...see more</span>
                    )}
                  </div>
                  <div className="border-t border-border mt-4 pt-3 flex items-center justify-between text-muted-foreground">
                    <button className="flex items-center gap-1.5 text-xs hover:text-primary transition-colors"><ThumbsUp className="w-4 h-4" /> Like</button>
                    <button className="flex items-center gap-1.5 text-xs hover:text-primary transition-colors"><MessageSquare className="w-4 h-4" /> Comment</button>
                    <button className="flex items-center gap-1.5 text-xs hover:text-primary transition-colors"><Repeat2 className="w-4 h-4" /> Repost</button>
                    <button className="flex items-center gap-1.5 text-xs hover:text-primary transition-colors"><Send className="w-4 h-4" /> Send</button>
                  </div>
                </div>
              </div>

              {/* List Generators */}
              {text && text.includes('\n') && (
                <div className="rounded-2xl bg-card border border-border p-6">
                  <h2 className="text-lg font-bold text-foreground mb-4">List Generators</h2>
                  <div className="space-y-4">
                    {listFormats.map((fmt, idx) => {
                      const result = fmt.convert(text);
                      const copyIdx = 1000 + idx;
                      return (
                        <div key={fmt.name} className="rounded-xl bg-background border border-border p-4">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-sm font-semibold text-foreground flex items-center gap-2">
                              <fmt.icon className="w-4 h-4 text-primary" /> {fmt.name}
                            </span>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleCopy(result, copyIdx)}
                              className="gap-1.5"
                            >
                              {copiedIndex === copyIdx ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                              {copiedIndex === copyIdx ? 'Copied!' : 'Copy'}
                            </Button>
                          </div>
                          <pre className="text-sm text-foreground whitespace-pre-wrap font-sans">{result}</pre>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Formatted Styles Column */}
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-foreground">Formatted Styles</h2>
              {text ? (
                fontStyles.map((style, idx) => {
                  const result = style.convert(text);
                  return (
                    <div key={style.name} className="rounded-xl bg-card border border-border p-4 hover:border-primary/30 transition-colors">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-primary">{style.name}</span>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleCopy(result, idx)}
                          className="gap-1.5"
                        >
                          {copiedIndex === idx ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                          {copiedIndex === idx ? 'Copied!' : 'Copy'}
                        </Button>
                      </div>
                      <p className="text-sm text-foreground whitespace-pre-wrap break-all leading-relaxed">{result}</p>
                    </div>
                  );
                })
              ) : (
                <div className="rounded-xl bg-card border border-border border-dashed p-12 text-center">
                  <Type className="w-10 h-10 text-muted-foreground mx-auto mb-3 opacity-40" />
                  <p className="text-muted-foreground text-sm">Type or paste text to see formatted styles</p>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* SEO Content */}
        <section className="container max-w-4xl mx-auto px-4 pb-20">
          <div className="rounded-2xl bg-card border border-border p-8 md:p-12">
            <h2 className="text-3xl font-extrabold text-foreground mb-8">How to Use the LinkedIn Text Formatter</h2>

            <div className="space-y-6 text-foreground">
              <div>
                <h3 className="text-xl font-bold mb-2">Step 1: Enter Your LinkedIn Text</h3>
                <p className="text-muted-foreground leading-relaxed">Paste or type the content of your LinkedIn post into the input box above. The tool accepts up to 3,000 characters — the maximum allowed by LinkedIn.</p>
              </div>
              <div>
                <h3 className="text-xl font-bold mb-2">Step 2: Choose a Formatting Style</h3>
                <p className="text-muted-foreground leading-relaxed">The tool automatically generates multiple formatted styles including bold, italic, script, double-struck, and more. Each style uses special Unicode characters that LinkedIn renders natively.</p>
              </div>
              <div>
                <h3 className="text-xl font-bold mb-2">Step 3: Copy the Styled Text</h3>
                <p className="text-muted-foreground leading-relaxed">Click the "Copy" button next to the formatting style you want. You'll see a confirmation that the text was copied to your clipboard.</p>
              </div>
              <div>
                <h3 className="text-xl font-bold mb-2">Step 4: Paste into LinkedIn</h3>
                <p className="text-muted-foreground leading-relaxed">Paste the copied text directly into your LinkedIn post editor. The formatted characters will display exactly as shown in the preview.</p>
              </div>
              <div>
                <h3 className="text-xl font-bold mb-2">Step 5: Publish Your Post</h3>
                <p className="text-muted-foreground leading-relaxed">Your LinkedIn post will now display formatted text that stands out in the feed, attracting more attention and engagement.</p>
              </div>
            </div>

            <div className="mt-10 pt-8 border-t border-border">
              <h2 className="text-2xl font-extrabold text-foreground mb-4">Why Use Formatted Text on LinkedIn?</h2>
              <p className="text-muted-foreground leading-relaxed">
                LinkedIn's native editor doesn't support rich text formatting like bold or italic in regular posts. By using Unicode characters, you can make your posts visually stand out, increase readability, and boost engagement. Studies show that formatted posts receive up to 40% more impressions compared to plain text posts. Bold headlines, bullet points, and styled fonts help readers scan your content faster and stop scrolling — giving your message the attention it deserves.
              </p>
            </div>
          </div>
        </section>

        {/* JSON-LD Schema */}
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
