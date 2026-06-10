import React, { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Search, Gauge, TrendingUp, Globe, Sparkles, Loader2, AlertCircle, ShieldCheck } from 'lucide-react';

type Result = { domain: string; domain_rating: number };

const FUNCTION_URL = `https://${import.meta.env.VITE_SUPABASE_PROJECT_ID}.functions.supabase.co/ahrefs-dr`;

const authority = (dr: number) => {
  if (dr <= 20) return { label: 'Low Authority', color: 'from-rose-500 to-red-500', text: 'text-rose-500' };
  if (dr <= 50) return { label: 'Medium Authority', color: 'from-amber-500 to-orange-500', text: 'text-amber-500' };
  if (dr <= 70) return { label: 'Strong Authority', color: 'from-sky-500 to-blue-600', text: 'text-sky-500' };
  return { label: 'High Authority', color: 'from-emerald-500 to-green-600', text: 'text-emerald-500' };
};

const faqs = [
  { q: 'What is Domain Rating (DR)?', a: 'Domain Rating is an Ahrefs metric (0–100) that measures the strength of a website\'s backlink profile relative to others in their index. Higher DR generally means stronger off-page authority.' },
  { q: 'Why does DR matter for SEO?', a: 'DR is a quick signal of how authoritative a website looks to search engines based on its backlink graph. While not used by Google directly, it correlates with ranking ability and is widely used for outreach, guest posting, and competitor research.' },
  { q: 'How does Ahrefs calculate DR?', a: 'Ahrefs uses a logarithmic scale based on the quantity and quality of unique referring domains linking to a website, weighted by the DR of the linking sites themselves.' },
  { q: 'Is this DR checker free?', a: 'Yes. This tool calls the official Ahrefs free Domain Rating API and returns the real DR value — no estimates, no fakes.' },
  { q: 'How often is DR updated?', a: 'Ahrefs refreshes its index continuously. The number you see is the latest value Ahrefs has published for the domain via their free API.' },
];

export default function DomainRating() {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);

  const check = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setError(null);
    setResult(null);
    setProgress(0);
    const raw = input.trim();
    if (!raw) { setError('Please enter a valid domain'); return; }
    let domain = raw.toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0].split('?')[0];
    if (!/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(domain)) { setError('Please enter a valid domain'); return; }

    setLoading(true);
    try {
      const res = await fetch(`${FUNCTION_URL}?target=${encodeURIComponent(domain)}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Something went wrong. Please try again.');
      } else {
        setResult(data);
        // animate progress bar
        let n = 0;
        const target = data.domain_rating;
        const id = setInterval(() => {
          n += Math.max(1, Math.round(target / 30));
          if (n >= target) { n = target; clearInterval(id); }
          setProgress(n);
        }, 20);
      }
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const auth = result ? authority(result.domain_rating) : null;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Helmet>
        <title>Free Domain Rating Checker – Real Ahrefs DR Score | ImageSizePro</title>
        <meta name="description" content="Check the real Ahrefs Domain Rating (DR) of any website instantly. Free, accurate DR checker powered by the official Ahrefs API. No sign-up required." />
        <link rel="canonical" href="https://image-size-pro.lovable.app/domain-rating" />
        <meta property="og:title" content="Free Domain Rating Checker – Real Ahrefs DR" />
        <meta property="og:description" content="Instantly check any website's Ahrefs Domain Rating with the official free API." />
        <meta property="og:url" content="https://image-size-pro.lovable.app/domain-rating" />
        <script type="application/ld+json">{JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'WebApplication',
          name: 'Free Domain Rating Checker',
          applicationCategory: 'SEOApplication',
          operatingSystem: 'Any',
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        })}</script>
        <script type="application/ld+json">{JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: faqs.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
        })}</script>
      </Helmet>
      <Header />
      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div className="absolute inset-0 -z-10 bg-gradient-to-br from-primary/10 via-background to-blue-500/10" />
          <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-primary/20 blur-3xl -z-10" />
          <div className="absolute -bottom-32 -right-32 w-96 h-96 rounded-full bg-blue-500/20 blur-3xl -z-10" />

          <div className="container max-w-4xl mx-auto px-4 pt-16 pb-12 text-center">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-semibold mb-6">
              <Sparkles className="w-3 h-3" /> Powered by Official Ahrefs API
            </div>
            <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight text-foreground">
              Free <span className="bg-gradient-to-r from-primary via-blue-500 to-cyan-400 bg-clip-text text-transparent">Domain Rating</span> Checker
            </h1>
            <p className="mt-5 text-lg text-muted-foreground max-w-2xl mx-auto">
              Check any website's Ahrefs Domain Rating (DR) instantly with accurate, real-time data — no sign-up required.
            </p>

            {/* Search Box */}
            <form onSubmit={check} className="mt-10 max-w-2xl mx-auto">
              <div className="backdrop-blur-xl bg-card/60 border border-border rounded-2xl p-2 flex flex-col sm:flex-row gap-2 shadow-2xl shadow-primary/10">
                <div className="flex-1 flex items-center gap-2 px-3">
                  <Globe className="w-5 h-5 text-muted-foreground" />
                  <Input
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Enter domain e.g. google.com"
                    className="border-0 bg-transparent shadow-none focus-visible:ring-0 text-base h-12"
                  />
                </div>
                <Button type="submit" disabled={loading} size="lg" className="h-12 px-6 bg-gradient-to-r from-primary to-blue-600 hover:opacity-90">
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                  {loading ? 'Checking…' : 'Check DR'}
                </Button>
              </div>
              <p className="mt-3 text-xs text-muted-foreground">Try: google.com · github.com · wikipedia.org</p>
            </form>

            {/* Result / Loading / Error */}
            <div className="mt-10 max-w-2xl mx-auto text-left">
              {error && (
                <Card className="p-5 border-destructive/40 bg-destructive/5 flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-destructive">{error}</p>
                    <p className="text-sm text-muted-foreground mt-1">Double-check the domain and try again.</p>
                  </div>
                </Card>
              )}

              {loading && !error && (
                <Card className="p-6 backdrop-blur-xl bg-card/60">
                  <Skeleton className="h-6 w-1/3 mb-4" />
                  <Skeleton className="h-16 w-1/4 mb-4" />
                  <Skeleton className="h-4 w-full mb-2" />
                  <Skeleton className="h-4 w-2/3" />
                </Card>
              )}

              {result && auth && !loading && (
                <Card className="p-6 md:p-8 backdrop-blur-xl bg-card/70 border-primary/20 shadow-xl animate-in fade-in slide-in-from-bottom-2 duration-500">
                  <div className="flex items-center justify-between flex-wrap gap-3 mb-6">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary to-blue-600 flex items-center justify-center">
                        <Globe className="w-6 h-6 text-white" />
                      </div>
                      <div>
                        <p className="text-xs uppercase tracking-wider text-muted-foreground">Domain</p>
                        <p className="text-lg font-bold">{result.domain}</p>
                      </div>
                    </div>
                    <span className={`px-3 py-1.5 rounded-full text-xs font-bold text-white bg-gradient-to-r ${auth.color}`}>
                      {auth.label}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-6">
                    <div className="p-4 rounded-xl bg-muted/30 border border-border">
                      <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1"><Gauge className="w-3.5 h-3.5" /> Domain Rating</div>
                      <div className={`text-4xl font-extrabold ${auth.text}`}>{result.domain_rating}</div>
                    </div>
                    <div className="p-4 rounded-xl bg-muted/30 border border-border">
                      <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1"><TrendingUp className="w-3.5 h-3.5" /> Scale</div>
                      <div className="text-4xl font-extrabold">0–100</div>
                    </div>
                    <div className="p-4 rounded-xl bg-muted/30 border border-border col-span-2 md:col-span-1">
                      <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1"><ShieldCheck className="w-3.5 h-3.5" /> Source</div>
                      <div className="text-lg font-bold mt-1">Ahrefs Official API</div>
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs text-muted-foreground mb-2">
                      <span>DR Progress</span>
                      <span>{progress} / 100</span>
                    </div>
                    <div className="h-3 w-full rounded-full bg-muted overflow-hidden">
                      <div className={`h-full bg-gradient-to-r ${auth.color} transition-all duration-300`} style={{ width: `${progress}%` }} />
                    </div>
                  </div>
                </Card>
              )}
            </div>
          </div>
        </section>

        {/* SEO Content */}
        <section className="container max-w-4xl mx-auto px-4 py-16">
          <div className="grid md:grid-cols-3 gap-6 mb-16">
            {[
              { icon: Gauge, title: 'Real-Time DR', desc: 'Live values straight from the official Ahrefs free API — never estimated or cached fakes.' },
              { icon: ShieldCheck, title: 'Private & Secure', desc: 'We sanitize your input server-side and never store the domains you check.' },
              { icon: TrendingUp, title: 'Built for SEOs', desc: 'Use it for outreach, guest posting research, competitor analysis or link prospecting.' },
            ].map((f) => (
              <div key={f.title} className="p-6 rounded-2xl border border-border bg-card hover:border-primary/40 transition-colors">
                <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center mb-3">
                  <f.icon className="w-5 h-5" />
                </div>
                <h3 className="font-bold mb-1">{f.title}</h3>
                <p className="text-sm text-muted-foreground">{f.desc}</p>
              </div>
            ))}
          </div>

          <h2 className="text-3xl font-bold mb-4">Understanding Domain Rating</h2>
          <div className="prose prose-sm dark:prose-invert max-w-none text-muted-foreground space-y-4">
            <p>
              <strong>Domain Rating (DR)</strong> is Ahrefs' proprietary metric measuring the relative backlink-profile strength of a website on a logarithmic 0–100 scale. It looks at how many unique websites link to your domain and how strong those linking domains are themselves.
            </p>
            <p>
              A higher DR usually signals that a domain has earned trust through quality backlinks — making it a strong candidate for guest posts, partnerships, and SEO benchmarking. While Google doesn't directly use DR, the underlying backlink quality it reflects strongly correlates with ranking power.
            </p>
            <h3 className="text-foreground font-semibold text-lg mt-6">Why DR matters for SEO</h3>
            <p>
              SEOs use DR as a fast heuristic: comparing competitors, qualifying link-building targets, and tracking authority growth. A site jumping from DR 30 to DR 55 typically reflects meaningful backlink acquisition over time.
            </p>
            <h3 className="text-foreground font-semibold text-lg mt-6">How Ahrefs calculates DR</h3>
            <p>
              Ahrefs evaluates the count and DR of unique referring domains pointing to a target site, then applies a logarithmic transformation so that climbing from 70 to 80 is significantly harder than 20 to 30. Nofollow links and link spam are filtered out.
            </p>
          </div>

          <h2 className="text-3xl font-bold mt-16 mb-4">Frequently Asked Questions</h2>
          <Accordion type="single" collapsible className="w-full">
            {faqs.map((f, i) => (
              <AccordionItem value={`q-${i}`} key={i}>
                <AccordionTrigger className="text-left font-semibold">{f.q}</AccordionTrigger>
                <AccordionContent className="text-muted-foreground">{f.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </section>
      </main>
      <Footer />
    </div>
  );
}
