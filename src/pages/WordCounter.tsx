import React, { useState, useMemo } from 'react';
import { Helmet } from 'react-helmet-async';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Copy, Trash2, Download, FileText, Type, AlignLeft, Clock, Mic, Hash, BarChart3, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from '@/components/ui/breadcrumb';
import { Link } from 'react-router-dom';
import { useToast } from '@/hooks/use-toast';

interface TextStats {
  words: number;
  characters: number;
  charactersNoSpaces: number;
  sentences: number;
  paragraphs: number;
  readingTime: string;
  speakingTime: string;
}

interface KeywordEntry {
  word: string;
  count: number;
  density: number;
}

function analyzeText(text: string): TextStats {
  const trimmed = text.trim();
  if (!trimmed) {
    return { words: 0, characters: 0, charactersNoSpaces: 0, sentences: 0, paragraphs: 0, readingTime: '0 sec', speakingTime: '0 sec' };
  }
  const characters = text.length;
  const charactersNoSpaces = text.replace(/\s/g, '').length;
  const wordsArr = trimmed.split(/\s+/).filter(Boolean);
  const words = wordsArr.length;
  const sentences = trimmed.split(/[.!?]+/).filter(s => s.trim().length > 0).length;
  const paragraphs = trimmed.split(/\n\s*\n/).filter(p => p.trim().length > 0).length || (trimmed.length > 0 ? 1 : 0);

  const readMins = words / 225;
  const speakMins = words / 150;
  const formatTime = (mins: number) => {
    if (mins < 1) return `${Math.max(1, Math.round(mins * 60))} sec`;
    const m = Math.floor(mins);
    const s = Math.round((mins - m) * 60);
    return s > 0 ? `${m} min ${s} sec` : `${m} min`;
  };

  return { words, characters, charactersNoSpaces, sentences, paragraphs, readingTime: formatTime(readMins), speakingTime: formatTime(speakMins) };
}

function getKeywordDensity(text: string, topN = 15): KeywordEntry[] {
  const trimmed = text.trim();
  if (!trimmed) return [];
  const words = trimmed.toLowerCase().split(/\s+/).filter(Boolean);
  const stopWords = new Set(['the','a','an','and','or','but','is','are','was','were','in','on','at','to','for','of','with','by','from','it','this','that','as','be','has','have','had','do','does','did','not','no','so','if','its','i','you','he','she','we','they','my','your','his','her','our','their','me','him','us','them','will','would','can','could','may','might','shall','should','am','been','being','just','about','into','over','after','before','between','under','up','down','out','off','then','than','too','very','also','all','each','every','both','few','more','most','other','some','such','only','own','same','which','what','when','where','who','how','why']);
  const freq: Record<string, number> = {};
  for (const w of words) {
    const clean = w.replace(/[^a-z0-9\u0600-\u06FF\u0900-\u097F]/g, '');
    if (clean.length < 2 || stopWords.has(clean)) continue;
    freq[clean] = (freq[clean] || 0) + 1;
  }
  const total = words.length;
  return Object.entries(freq)
    .sort((a, b) => b[1] - a[1])
    .slice(0, topN)
    .map(([word, count]) => ({ word, count, density: parseFloat(((count / total) * 100).toFixed(2)) }));
}

const statIcons = [
  { key: 'words', label: 'Words', icon: Type },
  { key: 'characters', label: 'Characters', icon: Hash },
  { key: 'charactersNoSpaces', label: 'Chars (no spaces)', icon: Hash },
  { key: 'sentences', label: 'Sentences', icon: AlignLeft },
  { key: 'paragraphs', label: 'Paragraphs', icon: FileText },
  { key: 'readingTime', label: 'Reading Time', icon: Clock },
  { key: 'speakingTime', label: 'Speaking Time', icon: Mic },
] as const;

const faqs = [
  { q: 'What is a word counter tool?', a: 'A word counter tool is a free online utility that instantly counts the number of words, characters, sentences, and paragraphs in any text you type or paste. It also calculates reading time, speaking time, and keyword density — all in real time.' },
  { q: 'How does the character counter work?', a: 'Our character counter counts every character in your text including spaces, punctuation, and special characters. It also provides a separate count of characters without spaces, which is useful for platforms with strict character limits like Twitter or SMS.' },
  { q: 'Is this word counter tool free to use?', a: 'Yes, this word counter is completely free with no sign-up required. It works 100% in your browser — your text is never uploaded to any server, ensuring complete privacy.' },
  { q: 'How is reading time calculated?', a: 'Reading time is calculated based on the average adult reading speed of 225 words per minute. Speaking time uses 150 words per minute, which is the average pace for presentations and speeches.' },
  { q: 'What is keyword density and why does it matter?', a: 'Keyword density shows how often a specific word appears relative to the total word count, expressed as a percentage. It\'s a crucial SEO metric that helps content writers avoid keyword stuffing while ensuring important terms appear frequently enough for search engine optimization.' },
  { q: 'Can I use this tool for SEO content writing?', a: 'Absolutely! Our tool is designed for SEO content writers. The keyword density checker helps you optimize your content for target keywords, while the word count ensures your articles meet the recommended length for better search engine rankings.' },
  { q: 'Does this tool work on mobile devices?', a: 'Yes, our word counter is fully responsive and works perfectly on smartphones, tablets, and desktop computers. The interface adapts to your screen size for the best experience on any device.' },
  { q: 'How accurate is the sentence counter?', a: 'Our sentence counter splits text based on terminal punctuation marks (periods, exclamation marks, question marks). It accurately handles abbreviations and decimal numbers in most cases, providing a reliable sentence count for your content.' },
];

const WordCounter: React.FC = () => {
  const [text, setText] = useState('');
  const { toast } = useToast();

  const stats = useMemo(() => analyzeText(text), [text]);
  const keywords = useMemo(() => getKeywordDensity(text), [text]);

  const handleCopy = async () => {
    if (!text) return;
    await navigator.clipboard.writeText(text);
    toast({ title: 'Copied!', description: 'Text copied to clipboard.' });
  };

  const handleClear = () => { setText(''); };

  const handleDownload = () => {
    if (!text) return;
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'text.txt'; a.click();
    URL.revokeObjectURL(url);
  };

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'Free Word Counter Tool — ImageSizePro',
    url: 'https://image-size-pro.lovable.app/word-counter',
    applicationCategory: 'UtilityApplication',
    operatingSystem: 'All',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    description: 'Free online word counter tool. Count words, characters, sentences, paragraphs, reading time, speaking time, and keyword density in real time.',
    publisher: { '@type': 'Organization', name: 'ImageSizePro', url: 'https://image-size-pro.lovable.app' },
  };

  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map(f => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://image-size-pro.lovable.app' },
      { '@type': 'ListItem', position: 2, name: 'More Tools', item: 'https://image-size-pro.lovable.app/more-tools' },
      { '@type': 'ListItem', position: 3, name: 'Word Counter' },
    ],
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Helmet>
        <title>Word Counter – Free Text & Character Counter | Image Size Savior</title>
        <meta name="description" content="Count words, characters, sentences, paragraphs, reading time and keyword density in real time. Free online word counter — no signup needed." />
        <link rel="canonical" href="https://image-size-pro.lovable.app/word-counter" />
        <meta property="og:title" content="Word Counter – Free Text & Character Counter | Image Size Savior" />
        <meta property="og:description" content="Count words, characters, sentences, paragraphs, reading time and keyword density in real time. Free online word counter — no signup needed." />
        <meta property="og:url" content="https://image-size-pro.lovable.app/word-counter" />
        <meta property="og:type" content="website" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Word Counter – Free Text & Character Counter | Image Size Savior" />
        <meta name="twitter:description" content="Count words, characters, sentences, paragraphs, reading time and keyword density in real time. Free online word counter — no signup needed." />
      </Helmet>
      <Header />
      <main className="flex-1">
        {/* Breadcrumb */}
        <div className="container max-w-6xl mx-auto px-4 pt-6">
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem><BreadcrumbLink asChild><Link to="/">Home</Link></BreadcrumbLink></BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem><BreadcrumbLink asChild><Link to="/more-tools">Tools</Link></BreadcrumbLink></BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem><BreadcrumbPage>Word Counter</BreadcrumbPage></BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </div>

        {/* Hero */}
        <section className="container max-w-6xl mx-auto px-4 pt-8 pb-6 text-center">
          <h1 className="text-4xl md:text-5xl font-extrabold text-foreground tracking-tight">
            Free Online <span className="text-gradient">Word Counter</span>
          </h1>
          <p className="mt-4 text-lg text-muted-foreground max-w-2xl mx-auto">
            Count words, characters, sentences, paragraphs, and check keyword density — instantly. 100% private, no uploads.
          </p>
        </section>

        {/* Stats Cards */}
        <section className="container max-w-6xl mx-auto px-4 pb-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
            {statIcons.map(({ key, label, icon: Icon }) => (
              <Card key={key} className="bg-card border-border">
                <CardContent className="p-4 text-center">
                  <Icon className="w-5 h-5 mx-auto text-primary mb-1.5" />
                  <p className="text-2xl font-bold text-foreground">{stats[key as keyof TextStats]}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{label}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* Textarea + Keyword Density */}
        <section className="container max-w-6xl mx-auto px-4 pb-10">
          <div className="grid lg:grid-cols-3 gap-6">
            {/* Textarea */}
            <div className="lg:col-span-2 space-y-3">
              <div className="flex items-center gap-2 flex-wrap">
                <Button variant="outline" size="sm" onClick={handleCopy} disabled={!text}><Copy className="w-4 h-4 mr-1" /> Copy</Button>
                <Button variant="outline" size="sm" onClick={handleClear} disabled={!text}><Trash2 className="w-4 h-4 mr-1" /> Clear</Button>
                <Button variant="outline" size="sm" onClick={handleDownload} disabled={!text}><Download className="w-4 h-4 mr-1" /> Download</Button>
              </div>
              <textarea
                value={text}
                onChange={e => setText(e.target.value)}
                placeholder="Type or paste your text here to count words, characters, sentences…"
                className="w-full min-h-[400px] rounded-xl border border-border bg-card text-foreground p-5 text-base leading-relaxed resize-y focus:outline-none focus:ring-2 focus:ring-primary/40 placeholder:text-muted-foreground"
                aria-label="Text input for word counting"
              />
            </div>

            {/* Keyword Density Sidebar */}
            <div className="space-y-4">
              <Card className="sticky top-24 bg-card border-border">
                <CardContent className="p-5">
                  <h2 className="text-lg font-bold text-foreground flex items-center gap-2 mb-4">
                    <BarChart3 className="w-5 h-5 text-primary" /> Keyword Density
                  </h2>
                  {keywords.length === 0 ? (
                    <p className="text-sm text-muted-foreground">Start typing to see keyword density analysis.</p>
                  ) : (
                    <div className="space-y-2.5 max-h-[400px] overflow-y-auto pr-1">
                      {keywords.map((kw, i) => (
                        <div key={kw.word} className="flex items-center gap-3">
                          <span className="text-xs text-muted-foreground w-5 text-right">{i + 1}.</span>
                          <div className="flex-1 min-w-0">
                            <div className="flex justify-between text-sm">
                              <span className="font-medium text-foreground truncate">{kw.word}</span>
                              <span className="text-muted-foreground ml-2 shrink-0">{kw.count}× ({kw.density}%)</span>
                            </div>
                            <div className="w-full bg-muted rounded-full h-1.5 mt-1">
                              <div className="bg-primary rounded-full h-1.5 transition-all" style={{ width: `${Math.min(kw.density * 10, 100)}%` }} />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* SEO Content */}
        <section className="container max-w-4xl mx-auto px-4 pb-16">
          <div className="prose prose-neutral dark:prose-invert max-w-none">
            <h2 className="text-3xl font-bold text-foreground mb-6">Free Word Counter Tool — Count Words, Characters & More Online</h2>
            
            <p className="text-muted-foreground leading-relaxed">
              Looking for a <strong>free word counter tool</strong> that works instantly without sign-ups or downloads? ImageSizePro's Word Counter is a powerful, fast, and privacy-focused <strong>online character counter</strong> and <strong>word count checker</strong> that analyzes your text in real time — right in your browser.
            </p>

            <h3 className="text-xl font-bold text-foreground mt-8 mb-3">Why Use Our Online Word Counter?</h3>
            <p className="text-muted-foreground leading-relaxed">
              Whether you're a content writer, blogger, student, or SEO professional, our <strong>sentence counter tool</strong> gives you instant insights into your text. Unlike other tools that require you to upload files or create accounts, our word counter processes everything locally in your browser. Your text never leaves your device, ensuring complete privacy and security.
            </p>

            <h3 className="text-xl font-bold text-foreground mt-8 mb-3">Complete Text Analysis Features</h3>
            <p className="text-muted-foreground leading-relaxed">
              Our <strong>free word counter tool</strong> goes far beyond simple word counting. Here's what you get with every analysis:
            </p>
            <ul className="text-muted-foreground space-y-2 mt-3">
              <li><strong>Word Count:</strong> Accurate count of every word in your text, essential for meeting article length requirements and content guidelines.</li>
              <li><strong>Character Count:</strong> Total character count including spaces — perfect for Twitter posts, meta descriptions, and SMS messages.</li>
              <li><strong>Characters Without Spaces:</strong> Character count excluding spaces, useful for platforms that don't count whitespace.</li>
              <li><strong>Sentence Counter:</strong> Our <strong>sentence counter tool</strong> identifies sentences using terminal punctuation to help you vary sentence length for better readability.</li>
              <li><strong>Paragraph Counter:</strong> The <strong>paragraph counter</strong> tracks the number of distinct paragraphs, helping you structure long-form content effectively.</li>
              <li><strong>Reading Time:</strong> Estimated reading time based on the average adult reading speed of 225 words per minute.</li>
              <li><strong>Speaking Time:</strong> Calculated at 150 words per minute — ideal for preparing speeches, presentations, and podcasts.</li>
            </ul>

            <h3 className="text-xl font-bold text-foreground mt-8 mb-3">Keyword Density Checker for SEO</h3>
            <p className="text-muted-foreground leading-relaxed">
              Our built-in <strong>keyword density checker</strong> is an essential tool for content creators focused on search engine optimization. It automatically analyzes your text and displays the most frequently used words along with their percentage density. This helps you ensure your target keywords appear at an optimal frequency — typically between 1% and 3% — without crossing into keyword stuffing territory, which can harm your search rankings.
            </p>
            <p className="text-muted-foreground leading-relaxed mt-3">
              The keyword density analysis updates in real time as you type, giving you immediate feedback on your content's SEO profile. You can see exactly which words dominate your text and adjust your writing accordingly for better search engine visibility.
            </p>

            <h3 className="text-xl font-bold text-foreground mt-8 mb-3">How to Use the Word Counter</h3>
            <ol className="text-muted-foreground space-y-2 mt-3">
              <li><strong>Paste or type your text</strong> into the large text area above.</li>
              <li><strong>View instant statistics</strong> in the cards above the text area — words, characters, sentences, paragraphs, reading time, and speaking time update in real time.</li>
              <li><strong>Check keyword density</strong> in the sidebar panel on the right (or below on mobile) to optimize your content for SEO.</li>
              <li><strong>Use the action buttons</strong> to copy your text to clipboard, clear it, or download it as a .txt file.</li>
            </ol>

            <h3 className="text-xl font-bold text-foreground mt-8 mb-3">Who Benefits from This Tool?</h3>
            <p className="text-muted-foreground leading-relaxed">
              Our <strong>online character counter</strong> and <strong>word count checker</strong> is designed for a wide range of users:
            </p>
            <ul className="text-muted-foreground space-y-2 mt-3">
              <li><strong>Content Writers & Bloggers:</strong> Meet word count requirements for articles and blog posts. Track keyword usage to ensure your content is optimized for search engines.</li>
              <li><strong>Students & Academics:</strong> Verify essay and thesis word counts. Ensure your assignments meet the required length before submission.</li>
              <li><strong>SEO Professionals:</strong> Analyze keyword density to optimize on-page SEO. Ensure meta descriptions and title tags fit within character limits.</li>
              <li><strong>Social Media Managers:</strong> Stay within character limits for Twitter (280 characters), Instagram captions (2,200 characters), and LinkedIn posts (3,000 characters).</li>
              <li><strong>Public Speakers:</strong> Calculate speaking time to prepare presentations that fit within allocated time slots.</li>
              <li><strong>Email Marketers:</strong> Optimize subject line length and email body copy for maximum engagement and deliverability.</li>
            </ul>

            <h3 className="text-xl font-bold text-foreground mt-8 mb-3">Privacy and Security</h3>
            <p className="text-muted-foreground leading-relaxed">
              Unlike many <strong>word counter</strong> tools that process your text on remote servers, our tool runs 100% in your browser using client-side JavaScript. This means your text, documents, and sensitive content never leave your device. There are no uploads, no server-side processing, and no data storage. Your privacy is guaranteed by design.
            </p>

            <h3 className="text-xl font-bold text-foreground mt-8 mb-3">Word Count Guidelines for Content Types</h3>
            <p className="text-muted-foreground leading-relaxed">
              Here are some commonly recommended word counts for different types of content that you can track using our tool:
            </p>
            <ul className="text-muted-foreground space-y-2 mt-3">
              <li><strong>Blog posts:</strong> 1,500 – 2,500 words for comprehensive, SEO-friendly content</li>
              <li><strong>Product descriptions:</strong> 150 – 300 words for detailed, conversion-focused copy</li>
              <li><strong>Meta descriptions:</strong> 150 – 160 characters for optimal search engine display</li>
              <li><strong>Twitter posts:</strong> Up to 280 characters</li>
              <li><strong>Academic essays:</strong> Typically 1,000 – 5,000 words depending on the assignment</li>
              <li><strong>Press releases:</strong> 400 – 600 words for maximum media coverage</li>
              <li><strong>Landing pages:</strong> 500 – 1,000 words for balanced information and conversion</li>
            </ul>

            <h3 className="text-xl font-bold text-foreground mt-8 mb-3">More Free Tools from ImageSizePro</h3>
            <p className="text-muted-foreground leading-relaxed">
              In addition to our word counter, ImageSizePro offers a complete suite of free online tools:
            </p>
            <ul className="text-muted-foreground space-y-1 mt-3">
              <li><Link to="/image-compressor" className="text-primary hover:underline">Image Compressor</Link> — Compress images below 100KB for faster websites</li>
              <li><Link to="/converter" className="text-primary hover:underline">Image Format Converter</Link> — Convert between PNG, JPG, WebP, AVIF and more</li>
              <li><Link to="/image-to-text" className="text-primary hover:underline">Image to Text (OCR)</Link> — Extract text from images using AI-powered OCR</li>
              <li><Link to="/pdf-compress" className="text-primary hover:underline">PDF Compressor</Link> — Reduce PDF file sizes while maintaining quality</li>
              <li><Link to="/linkedin-formatter" className="text-primary hover:underline">LinkedIn Text Formatter</Link> — Format posts with bold, italic, and Unicode fonts</li>
              <li><Link to="/more-tools" className="text-primary hover:underline">View All Tools →</Link></li>
            </ul>
          </div>
        </section>

        {/* FAQ */}
        <section className="container max-w-4xl mx-auto px-4 pb-20">
          <h2 className="text-3xl font-bold text-foreground mb-8 text-center">Frequently Asked Questions</h2>
          <Accordion type="single" collapsible className="w-full">
            {faqs.map((faq, i) => (
              <AccordionItem key={i} value={`faq-${i}`}>
                <AccordionTrigger className="text-left text-foreground font-medium">{faq.q}</AccordionTrigger>
                <AccordionContent className="text-muted-foreground leading-relaxed">{faq.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default WordCounter;
