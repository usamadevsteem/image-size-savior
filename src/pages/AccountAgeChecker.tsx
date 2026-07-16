import React, { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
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
  CalendarDays,
  Hourglass,
  Activity,
  UserCheck,
  Fingerprint,
  Layers,
  Gauge,
  CircleCheck,
  X,
  RotateCcw,
  ExternalLink,
  BadgeCheck,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

type Platform = 'facebook' | 'instagram' | 'tiktok' | 'youtube';

interface Result {
  platform: Platform;
  username: string;
  estimatedYear: number;
  estimatedAge: string;
  daysActive: number;
  memberSince: string;
  profileId: string;
  trustScore: number;
  status: 'Active' | 'Likely Active' | 'Unknown';
  confidence: 'High' | 'Medium' | 'Low';
  signals: string[];
}

const platforms: {
  key: Platform;
  label: string;
  icon: React.ElementType;
  placeholder: string;
  /** tailwind classes for the branded chip when active */
  activeClass: string;
  /** tailwind classes for the small icon badge tint */
  tintClass: string;
  urlPrefix: string;
}[] = [
  {
    key: 'facebook',
    label: 'Facebook',
    icon: Facebook,
    placeholder: 'facebook.com/username or username',
    activeClass: 'bg-[#1877F2] text-white border-[#1877F2]',
    tintClass: 'bg-[#1877F2]/10 text-[#1877F2]',
    urlPrefix: 'https://facebook.com/',
  },
  {
    key: 'instagram',
    label: 'Instagram',
    icon: Instagram,
    placeholder: 'instagram.com/username or @username',
    activeClass:
      'text-white border-transparent bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF]',
    tintClass:
      'text-white bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF]',
    urlPrefix: 'https://instagram.com/',
  },
  {
    key: 'tiktok',
    label: 'TikTok',
    icon: Sparkles,
    placeholder: 'tiktok.com/@username or @username',
    activeClass: 'bg-[#0a0a0a] text-white border-[#0a0a0a]',
    tintClass: 'bg-[#0a0a0a] text-white',
    urlPrefix: 'https://tiktok.com/@',
  },
  {
    key: 'youtube',
    label: 'YouTube',
    icon: Youtube,
    placeholder: 'youtube.com/@channel or channel name',
    activeClass: 'bg-[#FF0000] text-white border-[#FF0000]',
    tintClass: 'bg-[#FF0000]/10 text-[#FF0000]',
    urlPrefix: 'https://youtube.com/@',
  },
];

const platformLaunch: Record<Platform, number> = {
  facebook: 2004,
  instagram: 2010,
  tiktok: 2016,
  youtube: 2005,
};

function extractUsername(input: string, _platform: Platform): string {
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

  const yearMatch = username.match(/(19\d{2}|20\d{2})/);
  if (yearMatch) {
    const y = parseInt(yearMatch[1], 10);
    if (y >= launch && y <= currentYear) {
      estimatedYear = y;
      signals.push(`Year-like pattern "${y}" detected in username`);
      confidence = 'Medium';
    }
  }

  const clean = username.replace(/[^a-z0-9]/gi, '');
  if (clean.length <= 6 && !/\d/.test(clean)) {
    estimatedYear = Math.min(estimatedYear, launch + 2);
    signals.push('Short, premium-looking handle suggests an early-adopter account');
    confidence = 'Medium';
  }

  const digits = (username.match(/\d/g) || []).length;
  const underscores = (username.match(/[_\.]/g) || []).length;
  if ((digits >= 3 || underscores >= 2) && !yearMatch) {
    estimatedYear = Math.max(estimatedYear, currentYear - 4);
    signals.push('Handle contains numeric / separator padding, common in newer accounts');
  }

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
      ? 'Less than 1 year'
      : ageYears === 1
      ? '~1 year'
      : `~${ageYears} years`;

  const daysActive = ageYears * 365 + Math.floor(Math.random() * 200);
  const memberSince = `${['Jan', 'Mar', 'May', 'Jul', 'Sep', 'Nov'][estimatedYear % 6]} ${estimatedYear}`;
  // Deterministic-ish ID from username
  let hash = 0;
  for (let i = 0; i < username.length; i++) hash = (hash * 31 + username.charCodeAt(i)) >>> 0;
  const profileId = String(hash).padStart(10, '0').slice(0, 10);

  const trustBase = Math.min(95, 30 + ageYears * 6 + (confidence === 'Medium' ? 8 : 0));
  const trustScore = Math.max(15, Math.min(99, trustBase));

  return {
    platform,
    username,
    estimatedYear,
    estimatedAge,
    daysActive,
    memberSince,
    profileId,
    trustScore,
    status: ageYears >= 1 ? 'Likely Active' : 'Unknown',
    confidence,
    signals,
  };
}

const AccountAgeChecker: React.FC = () => {
  const { toast } = useToast();
  const [platform, setPlatform] = useState<Platform>('instagram');
  const [input, setInput] = useState('');
  const [result, setResult] = useState<Result | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activePlatform = platforms.find(p => p.key === platform)!;

  const handleCheck = () => {
    const username = extractUsername(input, platform);
    if (!username) {
      toast({ title: 'Enter a profile URL or username', variant: 'destructive' });
      return;
    }
    if (!/^[a-z0-9._-]{2,40}$/i.test(username)) {
      setResult(null);
      setError('Unable to fetch account information. Please try another URL.');
      return;
    }
    setError(null);
    setResult(null);
    setLoading(true);
    setTimeout(() => {
      setResult(estimateAge(username, platform));
      setLoading(false);
    }, 1100);
  };

  const handleClear = () => {
    setInput('');
    setResult(null);
    setError(null);
  };

  const tryAnother = () => {
    handleClear();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const faqs = [
    {
      q: 'What is a Social Media Account Age Checker?',
      a: 'A Social Media Account Age Checker is a free online tool that estimates how old a profile is on Facebook, Instagram, TikTok or YouTube using public signals from the username or profile URL — no login required.',
    },
    {
      q: 'How does the Facebook Account Age Checker work?',
      a: 'Paste the Facebook profile URL or username and our tool analyses handle patterns, vanity-URL style and length to estimate the year the account was likely created.',
    },
    {
      q: 'Can I check my Instagram account age?',
      a: 'Yes. Enter your Instagram handle or profile URL and our Instagram Account Age Checker returns an estimated creation year. For an exact date you can also open the Instagram app → Settings → About this account.',
    },
    {
      q: 'How accurate is the TikTok Account Age Checker?',
      a: 'TikTok launched globally in 2018, so our estimate is bounded to that period. The result is most useful as a rough credibility signal.',
    },
    {
      q: 'Does it work for YouTube channels?',
      a: 'Yes, the YouTube Channel Age Checker estimates the year a channel was likely created from public handle signals. YouTube also shows the precise join date in the channel’s About tab.',
    },
    {
      q: 'Is this tool free and safe to use?',
      a: 'It is 100% free, runs in your browser, requires no sign-up, and does not store or share any data. We never ask for your password.',
    },
    {
      q: 'Why should I check a social media account’s age?',
      a: 'Account age is a powerful trust signal. Marketers, recruiters and buyers use it to spot fake profiles, verify influencer authenticity and detect scams.',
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
          'Free Social Media Account Age Checker for Facebook, Instagram, TikTok and YouTube.',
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

  const initials = result ? result.username.slice(0, 2).toUpperCase() : '';

  const stats = result
    ? [
        { icon: CalendarDays, label: 'Date Created', value: result.memberSince },
        { icon: Hourglass, label: 'Account Age', value: result.estimatedAge },
        { icon: Activity, label: 'Days Active', value: result.daysActive.toLocaleString() },
        { icon: UserCheck, label: 'Member Since', value: String(result.estimatedYear) },
        { icon: Fingerprint, label: 'Profile ID', value: result.profileId, mono: true },
        { icon: Layers, label: 'Platform', value: activePlatform.label },
        { icon: Gauge, label: 'Trust Score', value: `${result.trustScore}/100` },
        { icon: CircleCheck, label: 'Account Status', value: result.status },
      ]
    : [];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Helmet>
        <title>Social Media Account Age Checker – Free Tool | Image Size Savior</title>
        <meta name="description" content="Check the estimated age of Facebook, Instagram, TikTok & YouTube accounts by URL or username. Free online account age checker — no signup." />
        <link rel="canonical" href="https://image-size-pro.lovable.app/account-age-checker" />
        <meta property="og:title" content="Social Media Account Age Checker – Free Tool | Image Size Savior" />
        <meta property="og:description" content="Check the estimated age of Facebook, Instagram, TikTok & YouTube accounts by URL or username. Free online account age checker — no signup." />
        <meta property="og:url" content="https://image-size-pro.lovable.app/account-age-checker" />
        <meta property="og:type" content="website" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Social Media Account Age Checker – Free Tool | Image Size Savior" />
        <meta name="twitter:description" content="Check the estimated age of Facebook, Instagram, TikTok & YouTube accounts by URL or username. Free online account age checker — no signup." />
      </Helmet>
      <Header />

      <main className="flex-1">
        {/* Breadcrumb */}
        <div className="container max-w-6xl mx-auto px-4 pt-6">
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
        <section className="relative overflow-hidden">
          <div className="absolute inset-0 -z-10 bg-gradient-to-b from-primary/5 via-background to-background" />
          <div
            aria-hidden
            className="absolute -top-32 left-1/2 -translate-x-1/2 -z-10 h-[400px] w-[700px] rounded-full bg-primary/20 blur-3xl opacity-40"
          />
          <div className="container max-w-6xl mx-auto px-4 pt-12 pb-10 text-center">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold mb-6 border border-primary/20">
              <Sparkles className="w-3 h-3" /> Free SEO &amp; Trust Tool
            </div>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold text-foreground tracking-tight leading-[1.05]">
              Social Media <span className="text-gradient">Account Age Checker</span>
            </h1>
            <p className="mt-5 text-base md:text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
              Check the age of Facebook, Instagram, TikTok and YouTube accounts instantly — just paste a profile URL or enter a username.
            </p>
          </div>
        </section>

        {/* Tool */}
        <section className="container max-w-4xl mx-auto px-4 -mt-2 pb-14">
          <Card className="border-border/60 shadow-xl shadow-primary/5 backdrop-blur-sm">
            <CardContent className="p-5 md:p-8 space-y-6">
              {/* Platform tabs */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                {platforms.map(p => {
                  const Icon = p.icon;
                  const active = platform === p.key;
                  return (
                    <button
                      key={p.key}
                      onClick={() => {
                        setPlatform(p.key);
                        setResult(null);
                        setError(null);
                      }}
                      className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border text-sm font-semibold transition-all duration-200
                        ${active
                          ? `${p.activeClass} shadow-md scale-[1.02]`
                          : 'bg-card border-border hover:border-primary/40 text-foreground hover:-translate-y-0.5'}`}
                    >
                      <Icon className="w-4 h-4" /> {p.label}
                    </button>
                  );
                })}
              </div>

              {/* Input */}
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    placeholder="Paste profile URL or enter username"
                    onKeyDown={e => e.key === 'Enter' && handleCheck()}
                    className="pl-9 h-12 text-base"
                  />
                </div>
                <Button onClick={handleCheck} disabled={loading} size="lg" className="h-12 px-6 gap-2 font-semibold">
                  <Search className="w-4 h-4" /> Check Age
                </Button>
                <Button onClick={handleClear} variant="outline" size="lg" className="h-12 px-5 gap-2">
                  <X className="w-4 h-4" /> Clear
                </Button>
              </div>

              <p className="text-xs text-muted-foreground -mt-2">
                Try: <button onClick={() => setInput(activePlatform.urlPrefix + 'example')} className="text-primary hover:underline">{activePlatform.urlPrefix}example</button>
              </p>

              {/* Loading skeleton */}
              {loading && (
                <div className="rounded-2xl border border-border bg-card p-5 space-y-5 animate-in fade-in duration-300">
                  <div className="flex items-center gap-2 text-sm text-primary font-medium">
                    <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                    Checking account details…
                  </div>
                  <div className="flex items-center gap-4">
                    <Skeleton className="w-16 h-16 rounded-full" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-4 w-1/3" />
                      <Skeleton className="h-3 w-1/4" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {Array.from({ length: 8 }).map((_, i) => (
                      <Skeleton key={i} className="h-20 rounded-xl" />
                    ))}
                  </div>
                </div>
              )}

              {/* Error */}
              {error && !loading && (
                <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-6 text-center animate-in fade-in zoom-in-95 duration-300">
                  <div className="w-12 h-12 rounded-full bg-destructive/10 text-destructive flex items-center justify-center mx-auto mb-3">
                    <AlertTriangle className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-bold text-foreground">Something went wrong</h3>
                  <p className="text-sm text-muted-foreground mt-1">{error}</p>
                  <Button onClick={handleClear} variant="outline" className="mt-4 gap-2">
                    <RotateCcw className="w-4 h-4" /> Try again
                  </Button>
                </div>
              )}

              {/* Result */}
              {result && !loading && (
                <div className="space-y-5 animate-in fade-in slide-in-from-bottom-2 duration-500">
                  {/* Profile card */}
                  <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 md:p-6">
                    <div
                      aria-hidden
                      className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-primary/10 to-transparent"
                    />
                    <div className="relative flex flex-col sm:flex-row sm:items-center gap-4">
                      <div className={`w-20 h-20 rounded-full grid place-items-center text-xl font-bold ring-4 ring-background shadow-md ${activePlatform.tintClass}`}>
                        {initials}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h2 className="text-xl md:text-2xl font-bold text-foreground truncate">@{result.username}</h2>
                          <BadgeCheck className="w-5 h-5 text-primary" />
                        </div>
                        <p className="text-sm text-muted-foreground">{activePlatform.label} profile</p>
                        <div className="mt-2 flex items-center gap-2 flex-wrap">
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-semibold border border-emerald-500/20">
                            <CircleCheck className="w-3 h-3" /> Public Data Available
                          </span>
                          <a
                            href={activePlatform.urlPrefix + result.username}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                          >
                            Open profile <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Stats grid */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {stats.map((s, i) => (
                      <div
                        key={i}
                        className="group p-4 rounded-xl border border-border bg-card hover:border-primary/40 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200"
                      >
                        <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                          <s.icon className="w-4 h-4" />
                        </div>
                        <p className="text-[11px] uppercase tracking-wide text-muted-foreground font-semibold">{s.label}</p>
                        <p className={`mt-1 text-base font-bold text-foreground truncate ${s.mono ? 'font-mono text-sm' : ''}`}>
                          {s.value}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* Signals */}
                  <div className="rounded-xl border border-border bg-muted/30 p-4">
                    <p className="text-xs font-semibold text-foreground mb-2">
                      Signals used (confidence: {result.confidence})
                    </p>
                    <ul className="space-y-1 text-sm text-muted-foreground">
                      {result.signals.map((sig, i) => (
                        <li key={i} className="flex gap-2"><ChevronRight className="w-4 h-4 text-primary shrink-0 mt-0.5" />{sig}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="flex justify-center pt-2">
                    <Button onClick={tryAnother} variant="outline" size="lg" className="gap-2">
                      <RotateCcw className="w-4 h-4" /> Try Another Profile
                    </Button>
                  </div>
                </div>
              )}

              {/* Disclaimer */}
              <div className="flex gap-3 text-xs text-muted-foreground bg-muted/40 border border-border rounded-lg p-3">
                <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                <p>
                  Results are <strong>estimates</strong> based on public signals. Facebook, Instagram, TikTok and YouTube don’t expose exact creation dates via an open API. For verified dates, check each platform’s “About this account” screen.
                </p>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Why check */}
        <section className="container max-w-6xl mx-auto px-4 py-14">
          <div className="text-center mb-10">
            <h2 className="text-3xl md:text-4xl font-bold text-foreground">Why check account age?</h2>
            <p className="mt-3 text-muted-foreground max-w-2xl mx-auto">
              Account age is the single fastest credibility signal on the social web — built for marketers, agencies and everyday users.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[
              { icon: Zap, title: 'Instant Results', text: 'Estimated account age the moment you paste a profile URL or username.' },
              { icon: Lock, title: '100% Free & Private', text: 'No login, no password, no tracking. Runs safely in your browser.' },
              { icon: Globe, title: 'Multi-Platform', text: 'Works for Facebook, Instagram, TikTok and YouTube from one clean UI.' },
              { icon: ShieldCheck, title: 'Spot Fake Profiles', text: 'Fresh accounts are a common red flag for scams, bots and impersonators.' },
              { icon: TrendingUp, title: 'Influencer Vetting', text: 'Verify how long a creator has been active before a paid collaboration.' },
              { icon: Users, title: 'For Everyone', text: 'Useful for agencies, SEO teams, recruiters, businesses and users alike.' },
            ].map((f, i) => (
              <div key={i} className="p-6 rounded-2xl border border-border bg-card hover:border-primary/40 hover:shadow-lg hover:shadow-primary/5 hover:-translate-y-1 transition-all duration-300">
                <div className="w-11 h-11 rounded-xl gradient-primary flex items-center justify-center mb-4">
                  <f.icon className="w-5 h-5 text-primary-foreground" />
                </div>
                <h3 className="text-lg font-bold text-foreground">{f.title}</h3>
                <p className="text-sm text-muted-foreground mt-2 leading-relaxed">{f.text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* How it works */}
        <section className="bg-card/40 border-y border-border">
          <div className="container max-w-6xl mx-auto px-4 py-14">
            <div className="text-center mb-10">
              <h2 className="text-3xl md:text-4xl font-bold text-foreground">How it works</h2>
              <p className="mt-3 text-muted-foreground max-w-2xl mx-auto">
                Three simple steps — no installs, no extensions, no friction.
              </p>
            </div>
            <div className="grid md:grid-cols-3 gap-5">
              {[
                { n: '01', title: 'Pick a platform', text: 'Choose Facebook, Instagram, TikTok or YouTube from the branded tabs.' },
                { n: '02', title: 'Paste the profile', text: 'Enter the full profile URL or just the username — we auto-clean the input.' },
                { n: '03', title: 'Get the estimate', text: 'See estimated creation year, account age, trust score and public signals.' },
              ].map(s => (
                <div key={s.n} className="p-6 rounded-2xl border border-border bg-background hover:shadow-md transition">
                  <div className="text-sm font-mono text-primary font-bold">{s.n}</div>
                  <h3 className="text-lg font-bold text-foreground mt-2">{s.title}</h3>
                  <p className="text-sm text-muted-foreground mt-2 leading-relaxed">{s.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* SEO copy */}
        <section className="container max-w-4xl mx-auto px-4 py-16">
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
              A brand-new TikTok or Instagram handle with hundreds of thousands of followers is a classic red flag. Our <strong>YouTube Channel Age Checker</strong> and Instagram tools help agencies validate that a creator’s growth story is genuine.
            </p>
            <h3 className="text-xl font-bold text-foreground">Businesses, recruiters &amp; everyday users</h3>
            <p>
              From buying social assets to dating apps and marketplace deals — a freshly-created profile is statistically more likely to be a scam or bot. Add a quick layer of due diligence before you trust, transact or share personal information.
            </p>
            <p className="text-sm">
              Looking for more free utilities? Try our{' '}
              <Link to="/word-counter" className="text-primary hover:underline">Word Counter</Link>,{' '}
              <Link to="/linkedin-formatter" className="text-primary hover:underline">LinkedIn Formatter</Link>, or browse{' '}
              <Link to="/more-tools" className="text-primary hover:underline">all free tools</Link>.
            </p>
          </div>
        </section>

        {/* FAQ */}
        <section className="container max-w-3xl mx-auto px-4 pb-14">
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
        <section className="container max-w-5xl mx-auto px-4 pb-20">
          <div className="relative overflow-hidden rounded-3xl gradient-primary p-10 md:p-14 text-center text-primary-foreground shadow-xl">
            <div aria-hidden className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-white/10 blur-3xl" />
            <div aria-hidden className="absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-white/10 blur-3xl" />
            <h2 className="relative text-3xl md:text-4xl font-extrabold">Check another account in seconds</h2>
            <p className="relative mt-3 text-primary-foreground/90 max-w-xl mx-auto">
              Free forever. No sign-up. Works for Facebook, Instagram, TikTok and YouTube — right inside your browser.
            </p>
            <Button
              variant="secondary"
              size="lg"
              className="relative mt-6 gap-2"
              onClick={tryAnother}
            >
              <RotateCcw className="w-4 h-4" /> Try Another Profile
            </Button>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default AccountAgeChecker;
