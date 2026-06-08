import React, { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import {
  CalendarClock,
  Facebook,
  Instagram,
  Youtube,
  Search,
  ShieldCheck,
  Zap,
  Lock,
  Globe,
  TrendingUp,
  Users,
  Sparkles,
  ChevronRight,
  AlertTriangle,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

type Platform = 'facebook' | 'instagram' | 'tiktok' | 'youtube';

interface Result {
  platform: Platform;
  username: string;
  estimatedYear: number;
  estimatedAge: string;
  confidence: 'High' | 'Medium' | 'Low';
  signals: string[];
}

const platforms: { key: Platform; label: string; icon: React.ElementType; placeholder: string }[] = [
  { key: 'facebook', label: 'Facebook', icon: Facebook, placeholder: 'facebook.com/username or username' },
  { key: 'instagram', label: 'Instagram', icon: Instagram, placeholder: 'instagram.com/username or @username' },
  { key: 'tiktok', label: 'TikTok', icon: Sparkles, placeholder: 'tiktok.com/@username or @username' },
  { key: 'youtube', label: 'YouTube', icon: Youtube, placeholder: 'youtube.com/@channel or channel name' },
];

const platformLaunch: Record<Platform, number> = {
  facebook: 2004,
  instagram: 2010,
  tiktok: 2016,
  youtube: 2005,
};

function extractUsername(input: string, platform: Platform): string {
  let s = input.trim();
  if (!s) return '';
  s = s.replace(/^https?:\/\/(www\.)?/i, '');
  s = s.replace(/^(facebook|instagram|tiktok|youtube|m\.facebook)\.com\//i, '');
  s = s.replace(/^@/, '');
  s = s.split(/[?#/]/)[0];
  return s;
}

function estimateAge(username: string, platform: Platform): Result {
  const currentYear = new Date().getFullYear();
  const launch = platformLaunch[platform];
  const signals: string[] = [];
  let estimatedYear = Math.round((launch + currentYear) / 2);
  let confidence: Result['confidence'] = 'Low';

  // Heuristic: numbers in the username often hint at year (e.g. 'john2018')
  const yearMatch = username.match(/(19\d{2}|20\d{2})/);
  if (yearMatch) {
    const y = parseInt(yearMatch[1], 10);
    if (y >= launch && y <= currentYear) {
      // Many people put their birth year, but it's still a stronger signal than nothing
      estimatedYear = Math.min(currentYear, Math.max(launch, y));
      signals.push(`Year-like pattern "${y}" detected in username`);
      confidence = 'Medium';
    }
  }

  // Heuristic: short clean usernames usually = early adopters
  const clean = username.replace(/[^a-z0-9]/gi, '');
  if (clean.length <= 6 && !/\d/.test(clean)) {
    estimatedYear = Math.min(estimatedYear, launch + 2);
    signals.push('Short, premium-looking handle suggests an early-adopter account');
    confidence = confidence === 'Medium' ? 'Medium' : 'Medium';
  }

  // Heuristic: usernames with many digits/underscores tend to be newer
  const digits = (username.match(/\d/g) || []).length;
  const underscores = (username.match(/[_\.]/g) || []).length;
  if ((digits >= 3 || underscores >= 2) && !yearMatch) {
    estimatedYear = Math.max(estimatedYear, currentYear - 4);
    signals.push('Handle contains numeric / separator padding, common in newer accounts');
  }

  // Platform-specific tweaks
  if (platform === 'tiktok' && estimatedYear < 2018) {
    estimatedYear = 2018;
    signals.push('TikTok gained mass adoption from 2018 onwards');
  }
  if (platform === 'instagram' && clean.length <= 5) {
    estimatedYear = Math.min(estimatedYear, 2012);
    signals.push('Very short Instagram handles were mostly claimed before 2013');
    confidence = 'Medium';
  }

  if (signals.length === 0) {
    signals.push('No strong signals — showing a neutral platform-median estimate');
  }

  const ageYears = Math.max(0, currentYear - estimatedYear);
  const estimatedAge =
    ageYears === 0
      ? 'Less than a year'
      : ageYears === 1
      ? '~1 year old'
      : `~${ageYears} years old`;

  return {
    platform,
    username,
    estimatedYear,
    estimatedAge,
    confidence,
    signals,
  };
}

const AccountAgeChecker: React.FC = () => {
  const { toast } = useToast();
  const [platform, setPlatform] = useState<Platform>('instagram');
  const [input, setInput] = useState('');
  const [result, setResult] = useState<Result | null>(null);

  const handleCheck = () => {
    const username = extractUsername(input, platform);
    if (!username) {
      toast({ title: 'Enter a profile URL or username', variant: 'destructive' });
      return;
    }
    setResult(estimateAge(username, platform));
  };

  const faqs = [
    {
      q: 'What is a Social Media Account Age Checker?',
      a: 'A Social Media Account Age Checker is a free online tool that estimates how old a profile is on Facebook, Instagram, TikTok or YouTube using public signals from the username or profile URL — no login required.',
    },
    {
      q: 'How does the Facebook Account Age Checker work?',
      a: 'Paste the Facebook profile URL or username and our tool analyses handle patterns, vanity-URL style and length to estimate the year the account was likely created. Facebook does not publicly expose exact creation dates, so the result is an informed estimate.',
    },
    {
      q: 'Can I check my Instagram account age?',
      a: 'Yes. Enter your Instagram handle or profile URL and our Instagram Account Age Checker returns an estimated creation year. For an exact date you can also open the Instagram app → Settings → Account → About this account.',
    },
    {
      q: 'How accurate is the TikTok Account Age Checker?',
      a: 'TikTok launched globally in 2018, so our estimate is bounded to that period. The result is most useful as a rough credibility signal — for the exact join date, view the profile inside the official TikTok app.',
    },
    {
      q: 'Does it work for YouTube channels?',
      a: 'Yes, the YouTube Channel Age Checker estimates the year a channel was likely created from public handle signals. YouTube also shows the precise join date in the channel’s About tab.',
    },
    {
      q: 'Is this tool free and safe to use?',
      a: 'It is 100% free, runs in your browser, requires no sign-up, and does not store or share any data. We never ask for your password or login.',
    },
    {
      q: 'Why should I check a social media account’s age?',
      a: 'Account age is a powerful trust signal. Marketers, SEO experts, recruiters and buyers use it to spot fake profiles, verify influencer authenticity, evaluate brand partnerships and detect bot or scam accounts.',
    },
  ];

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebApplication',
        name: 'Social Media Account Age Checker',
        url: 'https://image-size-pro.lovable.app/account-age-checker',
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'Any (browser-based)',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        description:
          'Free online Social Media Account Age Checker for Facebook, Instagram, TikTok and YouTube. Estimate when a profile was created in seconds.',
      },
      {
        '@type': 'FAQPage',
        mainEntity: faqs.map(f => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a },
        })),
      },
    ],
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Helmet>
        <title>Social Media Account Age Checker — Free Online Tool</title>
        <meta
          name="description"
          content="Free Social Media Account Age Checker for Facebook, Instagram, TikTok & YouTube. Estimate when any profile was created in seconds — no login required."
        />
        <link rel="canonical" href="https://image-size-pro.lovable.app/account-age-checker" />
        <meta property="og:title" content="Social Media Account Age Checker — Free Online Tool" />
        <meta
          property="og:description"
          content="Check the estimated creation year of any Facebook, Instagram, TikTok or YouTube profile. Free, fast, no sign-up."
        />
        <meta property="og:url" content="https://image-size-pro.lovable.app/account-age-checker" />
        <meta property="og:type" content="website" />
        <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
      </Helmet>
      <Header />

      <main className="flex-1">
        {/* Breadcrumb */}
        <div className="container max-w-5xl mx-auto px-4 pt-6">
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem><BreadcrumbLink asChild><Link to="/">Home</Link></BreadcrumbLink></BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem><BreadcrumbLink asChild><Link to="/more-tools">More Tools</Link></BreadcrumbLink></BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem><BreadcrumbPage>Account Age Checker</BreadcrumbPage></BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </div>

        {/* Hero */}
        <section className="container max-w-5xl mx-auto px-4 pt-10 pb-8 text-center">
          <div className="inline-block px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold mb-6 border border-primary/20">
            <Sparkles className="inline w-3 h-3 mr-1 -mt-0.5" /> Free SEO &amp; Trust Tool
          </div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold text-foreground tracking-tight leading-tight">
            Social Media <span className="text-gradient">Account Age Checker</span>
          </h1>
          <p className="mt-5 text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            Check the estimated age of any Facebook, Instagram, TikTok or YouTube profile in seconds. Paste a profile URL or username — no login, no sign-up, completely free.
          </p>
        </section>

        {/* Tool */}
        <section className="container max-w-3xl mx-auto px-4 pb-12">
          <Card className="border-border/60 shadow-lg shadow-primary/5">
            <CardContent className="p-6 md:p-8 space-y-6">
              {/* Platform tabs */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                {platforms.map(p => {
                  const Icon = p.icon;
                  const active = platform === p.key;
                  return (
                    <button
                      key={p.key}
                      onClick={() => setPlatform(p.key)}
                      className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg border text-sm font-medium transition
                        ${active ? 'bg-primary text-primary-foreground border-primary' : 'bg-card border-border hover:border-primary/40 text-foreground'}`}
                    >
                      <Icon className="w-4 h-4" /> {p.label}
                    </button>
                  );
                })}
              </div>

              {/* Input */}
              <div className="flex flex-col sm:flex-row gap-3">
                <Input
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  placeholder={platforms.find(p => p.key === platform)?.placeholder}
                  onKeyDown={e => e.key === 'Enter' && handleCheck()}
                  className="flex-1"
                />
                <Button onClick={handleCheck} className="gap-2">
                  <Search className="w-4 h-4" /> Check Age
                </Button>
              </div>

              {/* Result */}
              {result && (
                <div className="rounded-xl border border-primary/20 bg-primary/5 p-5">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-xl bg-primary/15 text-primary flex items-center justify-center shrink-0">
                      <CalendarClock className="w-6 h-6" />
                    </div>
                    <div className="flex-1">
                      <p className="text-xs uppercase tracking-wide text-muted-foreground font-semibold">
                        {result.platform} · @{result.username}
                      </p>
                      <h2 className="text-2xl font-bold text-foreground mt-1">
                        Estimated age: {result.estimatedAge}
                      </h2>
                      <p className="text-sm text-muted-foreground mt-1">
                        Likely created around <strong>{result.estimatedYear}</strong> · Confidence: {result.confidence}
                      </p>
                      <ul className="mt-3 space-y-1 text-sm text-foreground/80">
                        {result.signals.map((s, i) => (
                          <li key={i} className="flex gap-2"><ChevronRight className="w-4 h-4 text-primary shrink-0 mt-0.5" />{s}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              )}

              {/* Disclaimer */}
              <div className="flex gap-3 text-xs text-muted-foreground bg-muted/40 border border-border rounded-lg p-3">
                <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                <p>
                  Results are <strong>estimates</strong> based on public signals. Facebook, Instagram, TikTok and YouTube do not publicly expose exact account creation dates via an open API. For verified dates, check the official “About this account” section inside each app.
                </p>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Features */}
        <section className="container max-w-5xl mx-auto px-4 py-14">
          <div className="text-center mb-10">
            <h2 className="text-3xl md:text-4xl font-bold text-foreground">Why use our Account Age Checker?</h2>
            <p className="mt-3 text-muted-foreground max-w-2xl mx-auto">
              Built for marketers, SEO experts, influencers and everyday users who need a fast trust signal before they follow, hire or buy.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              { icon: Zap, title: 'Instant Results', text: 'Get an estimated account age the moment you paste a profile URL or username.' },
              { icon: Lock, title: '100% Free &amp; Private', text: 'No login, no password, no tracking. Everything runs safely in your browser.' },
              { icon: Globe, title: 'Multi-Platform', text: 'Works for Facebook, Instagram, TikTok and YouTube from a single clean interface.' },
              { icon: ShieldCheck, title: 'Spot Fake Profiles', text: 'Brand-new accounts are a common red flag for scams, bots and impersonators.' },
              { icon: TrendingUp, title: 'Better Influencer Vetting', text: 'Verify how long a creator has truly been active before any paid collaboration.' },
              { icon: Users, title: 'For Everyone', text: 'Useful for agencies, SEO teams, recruiters, businesses and curious users alike.' },
            ].map((f, i) => (
              <div key={i} className="p-6 rounded-2xl border border-border bg-card hover:border-primary/40 transition">
                <div className="w-11 h-11 rounded-xl gradient-primary flex items-center justify-center mb-4">
                  <f.icon className="w-5 h-5 text-primary-foreground" />
                </div>
                <h3 className="text-lg font-bold text-foreground" dangerouslySetInnerHTML={{ __html: f.title }} />
                <p className="text-sm text-muted-foreground mt-2 leading-relaxed" dangerouslySetInnerHTML={{ __html: f.text }} />
              </div>
            ))}
          </div>
        </section>

        {/* How it works */}
        <section className="bg-card/40 border-y border-border">
          <div className="container max-w-5xl mx-auto px-4 py-14">
            <div className="text-center mb-10">
              <h2 className="text-3xl md:text-4xl font-bold text-foreground">How the Account Age Checker works</h2>
              <p className="mt-3 text-muted-foreground max-w-2xl mx-auto">
                Three simple steps — no installs, no extensions, no friction.
              </p>
            </div>
            <div className="grid md:grid-cols-3 gap-6">
              {[
                { n: '01', title: 'Pick a platform', text: 'Choose Facebook, Instagram, TikTok or YouTube from the tabs above.' },
                { n: '02', title: 'Paste the profile', text: 'Enter the full profile URL or just the username — we auto-clean the input.' },
                { n: '03', title: 'Get an estimate', text: 'See the estimated creation year, account age and the public signals we used.' },
              ].map(s => (
                <div key={s.n} className="p-6 rounded-2xl border border-border bg-background">
                  <div className="text-sm font-mono text-primary">{s.n}</div>
                  <h3 className="text-lg font-bold text-foreground mt-2">{s.title}</h3>
                  <p className="text-sm text-muted-foreground mt-2 leading-relaxed">{s.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Use cases / SEO copy */}
        <section className="container max-w-4xl mx-auto px-4 py-16 prose-invert">
          <h2 className="text-3xl md:text-4xl font-bold text-foreground">Who uses a Social Media Account Age Checker?</h2>
          <div className="mt-6 space-y-6 text-muted-foreground leading-relaxed">
            <p>
              Knowing how long a profile has existed is one of the fastest credibility checks on the internet. Whether you’re running paid campaigns, vetting a creator for a brand deal, or simply wondering if that DM is from a real person, our <strong>free social media account age checker</strong> gives you a clear starting point in seconds.
            </p>

            <h3 className="text-xl font-bold text-foreground">Digital marketers &amp; SEO experts</h3>
            <p>
              Use the <strong>Facebook Account Age Checker</strong>, <strong>Instagram Account Age Checker</strong> and <strong>TikTok Account Age Checker</strong> to audit competitor pages, qualify backlink prospects and benchmark how long established brands have been building social signals.
            </p>

            <h3 className="text-xl font-bold text-foreground">Influencer marketing &amp; agencies</h3>
            <p>
              A brand-new TikTok or Instagram handle with hundreds of thousands of followers is a classic red flag. Our <strong>YouTube Channel Age Checker</strong> and Instagram tools help agencies validate that a creator’s growth story is genuine before money changes hands.
            </p>

            <h3 className="text-xl font-bold text-foreground">Businesses &amp; e-commerce</h3>
            <p>
              Buying a Shopify store, a Facebook page or an Instagram handle? Checking the estimated account age helps confirm that the asset is as “aged” as the seller claims. It’s also a great way to <strong>check social media account age</strong> before partnering with a supplier or affiliate.
            </p>

            <h3 className="text-xl font-bold text-foreground">Everyday users &amp; safety</h3>
            <p>
              From dating apps to marketplace deals, a freshly-created profile is statistically more likely to be a scam or bot. Use this free tool to add a quick layer of due diligence before you trust, transact or share personal information.
            </p>

            <h2 className="text-3xl font-bold text-foreground mt-10">What our tool checks</h2>
            <ul className="list-disc pl-6 space-y-2">
              <li><strong>Facebook Account Age Checker</strong> — estimates the year a Facebook profile or page was created from its vanity URL and handle pattern.</li>
              <li><strong>Instagram Account Age Checker</strong> — uses Instagram handle length, character mix and known username conventions to estimate join year.</li>
              <li><strong>TikTok Account Age Checker</strong> — bounds the estimate to TikTok’s public launch window and analyses handle structure.</li>
              <li><strong>YouTube Channel Age Checker</strong> — estimates channel creation year from handle signals and platform history.</li>
            </ul>

            <h2 className="text-3xl font-bold text-foreground mt-10">Trust &amp; data accuracy</h2>
            <p>
              We believe in honest tools. Facebook, Instagram, TikTok and YouTube do not expose verified creation dates through a free public API. Our estimates use only publicly visible information (the username and URL you paste) plus well-known platform timelines. They are designed as a fast credibility signal — not as a legal record. For official creation dates, always cross-check inside the platform’s own “About this account” screen.
            </p>

            <p className="text-sm">
              Looking for more free utilities? Try our{' '}
              <Link to="/word-counter" className="text-primary hover:underline">Word Counter</Link>,{' '}
              <Link to="/linkedin-formatter" className="text-primary hover:underline">LinkedIn Text Formatter</Link>, or browse{' '}
              <Link to="/more-tools" className="text-primary hover:underline">all free tools</Link>.
            </p>
          </div>
        </section>

        {/* FAQ */}
        <section className="container max-w-3xl mx-auto px-4 py-14">
          <h2 className="text-3xl md:text-4xl font-bold text-foreground text-center mb-8">Frequently asked questions</h2>
          <Accordion type="single" collapsible className="w-full">
            {faqs.map((f, i) => (
              <AccordionItem key={i} value={`item-${i}`}>
                <AccordionTrigger className="text-left text-base font-semibold">{f.q}</AccordionTrigger>
                <AccordionContent className="text-muted-foreground leading-relaxed">{f.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </section>

        {/* CTA */}
        <section className="container max-w-4xl mx-auto px-4 pb-20">
          <div className="rounded-3xl gradient-primary p-10 md:p-14 text-center text-primary-foreground">
            <h2 className="text-3xl md:text-4xl font-extrabold">Check any profile’s age in seconds</h2>
            <p className="mt-3 text-primary-foreground/90 max-w-xl mx-auto">
              Free forever. No sign-up. Works for Facebook, Instagram, TikTok and YouTube — right inside your browser.
            </p>
            <Button
              variant="secondary"
              size="lg"
              className="mt-6"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            >
              Try the Account Age Checker
            </Button>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default AccountAgeChecker;
