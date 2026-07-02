import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import QRCode from 'qrcode';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import {
  QrCode,
  Download,
  Copy,
  Trash2,
  Link as LinkIcon,
  Type,
  Mail,
  Phone,
  MessageSquare,
  Wifi,
  Contact,
  MapPin,
  ScanLine,
  Sparkles,
  Zap,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';

type QrType = 'url' | 'text' | 'email' | 'phone' | 'sms' | 'wifi' | 'vcard' | 'location';

const escapeWifi = (s: string) => s.replace(/([\\;,":])/g, '\\$1');

const buildPayload = (type: QrType, data: Record<string, string>): string => {
  switch (type) {
    case 'url':
      return data.url || '';
    case 'text':
      return data.text || '';
    case 'email':
      return `mailto:${data.email || ''}${data.subject || data.body ? `?${new URLSearchParams({ ...(data.subject && { subject: data.subject }), ...(data.body && { body: data.body }) }).toString()}` : ''}`;
    case 'phone':
      return `tel:${data.phone || ''}`;
    case 'sms':
      return `SMSTO:${data.phone || ''}:${data.message || ''}`;
    case 'wifi':
      return `WIFI:T:${data.encryption || 'WPA'};S:${escapeWifi(data.ssid || '')};P:${escapeWifi(data.password || '')};${data.hidden === 'true' ? 'H:true;' : ''};`;
    case 'vcard':
      return [
        'BEGIN:VCARD',
        'VERSION:3.0',
        `N:${data.lastName || ''};${data.firstName || ''}`,
        `FN:${[data.firstName, data.lastName].filter(Boolean).join(' ')}`,
        data.org && `ORG:${data.org}`,
        data.title && `TITLE:${data.title}`,
        data.phone && `TEL:${data.phone}`,
        data.email && `EMAIL:${data.email}`,
        data.website && `URL:${data.website}`,
        data.address && `ADR:;;${data.address};;;;`,
        'END:VCARD',
      ]
        .filter(Boolean)
        .join('\n');
    case 'location':
      return `geo:${data.lat || '0'},${data.lng || '0'}`;
    default:
      return '';
  }
};

const QrGeneratorPage: React.FC = () => {
  const [type, setType] = useState<QrType>('url');
  const [fields, setFields] = useState<Record<string, string>>({});
  const [fg, setFg] = useState('#111111');
  const [bg, setBg] = useState('#ffffff');
  const [level, setLevel] = useState<'L' | 'M' | 'Q' | 'H'>('M');
  const [size, setSize] = useState(320);
  const [pngUrl, setPngUrl] = useState<string>('');
  const [svgString, setSvgString] = useState<string>('');
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const payload = useMemo(() => buildPayload(type, fields), [type, fields]);

  useEffect(() => {
    setFields({});
  }, [type]);

  useEffect(() => {
    let cancelled = false;
    const render = async () => {
      if (!payload.trim()) {
        setPngUrl('');
        setSvgString('');
        return;
      }
      try {
        const opts = {
          errorCorrectionLevel: level,
          margin: 2,
          color: { dark: fg, light: bg },
          width: size,
        } as const;
        const [png, svg] = await Promise.all([
          QRCode.toDataURL(payload, opts),
          QRCode.toString(payload, { ...opts, type: 'svg' }),
        ]);
        if (!cancelled) {
          setPngUrl(png);
          setSvgString(svg);
          if (canvasRef.current) {
            await QRCode.toCanvas(canvasRef.current, payload, opts);
          }
        }
      } catch {
        if (!cancelled) {
          setPngUrl('');
          setSvgString('');
        }
      }
    };
    render();
    return () => {
      cancelled = true;
    };
  }, [payload, fg, bg, level, size]);

  const setField = (k: string, v: string) => setFields((prev) => ({ ...prev, [k]: v }));

  const download = (href: string, name: string) => {
    const a = document.createElement('a');
    a.href = href;
    a.download = name;
    a.click();
  };

  const downloadPng = () => {
    if (!pngUrl) return toast.error('Fill in the form to generate a QR');
    download(pngUrl, `qr-code-${type}.png`);
  };

  const downloadSvg = () => {
    if (!svgString) return toast.error('Fill in the form to generate a QR');
    const blob = new Blob([svgString], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    download(url, `qr-code-${type}.svg`);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const copyData = async () => {
    if (!payload) return toast.error('Nothing to copy yet');
    await navigator.clipboard.writeText(payload);
    toast.success('Copied QR data to clipboard');
  };

  const clearAll = () => {
    setFields({});
    setPngUrl('');
    setSvgString('');
    toast.success('Cleared');
  };

  const faqs = [
    { q: 'Is this QR code generator free?', a: 'Yes — unlimited generations, no watermark, no sign-up, and no scan limits ever.' },
    { q: 'Are the generated QR codes permanent?', a: 'Yes. QR codes are static and encode the data directly, so they never expire and work forever.' },
    { q: 'Can I print my QR code?', a: 'Absolutely. Download the SVG for print (infinite resolution) or the PNG for digital use.' },
    { q: 'Does the QR generator work offline?', a: 'After the page loads, generation happens entirely in your browser — nothing is sent to a server.' },
    { q: 'Which QR types are supported?', a: 'URL, plain text, email, phone, SMS, WiFi, vCard contacts, and geolocation coordinates.' },
  ];

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebApplication',
        name: 'QR Code Generator Online',
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'Any',
        offers: { '@type': 'Offer', price: '0' },
        description: 'Free online QR code generator for URLs, WiFi, vCard, text, email, phone, SMS, and geo-location.',
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://image-size-pro.lovable.app/' },
          { '@type': 'ListItem', position: 2, name: 'QR Generator', item: 'https://image-size-pro.lovable.app/generate-qr' },
        ],
      },
      {
        '@type': 'FAQPage',
        mainEntity: faqs.map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a },
        })),
      },
    ],
  };

  const inputCls = 'w-full';

  const renderForm = () => {
    switch (type) {
      case 'url':
        return (
          <div className="space-y-2">
            <Label>Website URL</Label>
            <Input className={inputCls} placeholder="https://example.com" value={fields.url || ''} onChange={(e) => setField('url', e.target.value)} />
          </div>
        );
      case 'text':
        return (
          <div className="space-y-2">
            <Label>Text</Label>
            <Textarea rows={5} placeholder="Enter any text..." value={fields.text || ''} onChange={(e) => setField('text', e.target.value)} />
          </div>
        );
      case 'email':
        return (
          <div className="grid gap-3">
            <div className="space-y-2">
              <Label>Email address</Label>
              <Input type="email" placeholder="you@example.com" value={fields.email || ''} onChange={(e) => setField('email', e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Subject (optional)</Label>
              <Input value={fields.subject || ''} onChange={(e) => setField('subject', e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Body (optional)</Label>
              <Textarea rows={3} value={fields.body || ''} onChange={(e) => setField('body', e.target.value)} />
            </div>
          </div>
        );
      case 'phone':
        return (
          <div className="space-y-2">
            <Label>Phone number</Label>
            <Input type="tel" placeholder="+1 555 000 1234" value={fields.phone || ''} onChange={(e) => setField('phone', e.target.value)} />
          </div>
        );
      case 'sms':
        return (
          <div className="grid gap-3">
            <div className="space-y-2">
              <Label>Phone number</Label>
              <Input type="tel" value={fields.phone || ''} onChange={(e) => setField('phone', e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Message</Label>
              <Textarea rows={3} value={fields.message || ''} onChange={(e) => setField('message', e.target.value)} />
            </div>
          </div>
        );
      case 'wifi':
        return (
          <div className="grid gap-3">
            <div className="space-y-2">
              <Label>Network name (SSID)</Label>
              <Input value={fields.ssid || ''} onChange={(e) => setField('ssid', e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Password</Label>
              <Input value={fields.password || ''} onChange={(e) => setField('password', e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Encryption</Label>
              <Select value={fields.encryption || 'WPA'} onValueChange={(v) => setField('encryption', v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="WPA">WPA / WPA2</SelectItem>
                  <SelectItem value="WEP">WEP</SelectItem>
                  <SelectItem value="nopass">None</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        );
      case 'vcard':
        return (
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2"><Label>First name</Label><Input value={fields.firstName || ''} onChange={(e) => setField('firstName', e.target.value)} /></div>
            <div className="space-y-2"><Label>Last name</Label><Input value={fields.lastName || ''} onChange={(e) => setField('lastName', e.target.value)} /></div>
            <div className="space-y-2"><Label>Organization</Label><Input value={fields.org || ''} onChange={(e) => setField('org', e.target.value)} /></div>
            <div className="space-y-2"><Label>Job title</Label><Input value={fields.title || ''} onChange={(e) => setField('title', e.target.value)} /></div>
            <div className="space-y-2"><Label>Phone</Label><Input value={fields.phone || ''} onChange={(e) => setField('phone', e.target.value)} /></div>
            <div className="space-y-2"><Label>Email</Label><Input value={fields.email || ''} onChange={(e) => setField('email', e.target.value)} /></div>
            <div className="space-y-2 sm:col-span-2"><Label>Website</Label><Input value={fields.website || ''} onChange={(e) => setField('website', e.target.value)} /></div>
            <div className="space-y-2 sm:col-span-2"><Label>Address</Label><Input value={fields.address || ''} onChange={(e) => setField('address', e.target.value)} /></div>
          </div>
        );
      case 'location':
        return (
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2"><Label>Latitude</Label><Input value={fields.lat || ''} onChange={(e) => setField('lat', e.target.value)} placeholder="37.7749" /></div>
            <div className="space-y-2"><Label>Longitude</Label><Input value={fields.lng || ''} onChange={(e) => setField('lng', e.target.value)} placeholder="-122.4194" /></div>
          </div>
        );
    }
  };

  const types: { key: QrType; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { key: 'url', label: 'URL', icon: LinkIcon },
    { key: 'text', label: 'Text', icon: Type },
    { key: 'email', label: 'Email', icon: Mail },
    { key: 'phone', label: 'Phone', icon: Phone },
    { key: 'sms', label: 'SMS', icon: MessageSquare },
    { key: 'wifi', label: 'WiFi', icon: Wifi },
    { key: 'vcard', label: 'vCard', icon: Contact },
    { key: 'location', label: 'Location', icon: MapPin },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Helmet>
        <title>Free QR Code Generator Online – Create QR Codes for URL, WiFi, Text & More</title>
        <meta
          name="description"
          content="Generate custom QR codes online for URLs, text, WiFi, contact details, phone numbers, emails and more. Download high-quality QR codes instantly for free."
        />
        <meta name="keywords" content="QR Code Generator, Free QR Generator, WiFi QR Code, vCard QR, URL QR, Create QR Code" />
        <meta name="robots" content="index, follow" />
        <link rel="canonical" href="https://image-size-pro.lovable.app/generate-qr" />
        <meta property="og:title" content="Free QR Code Generator Online" />
        <meta
          property="og:description"
          content="Create high-quality QR codes for URL, text, WiFi, vCard, email, phone, SMS and geo-location. Download PNG and SVG instantly."
        />
        <meta property="og:url" content="https://image-size-pro.lovable.app/generate-qr" />
        <meta property="og:type" content="website" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Free QR Code Generator Online" />
        <meta name="twitter:description" content="Create QR codes for URL, WiFi, vCard, and more. Free, private, and instant." />
        <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
      </Helmet>

      <Header />

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div className="absolute inset-0 -z-10 bg-gradient-to-br from-primary/10 via-background to-background" />
          <div className="absolute -top-24 -left-24 -z-10 h-72 w-72 rounded-full bg-primary/20 blur-3xl" />
          <div className="container mx-auto max-w-5xl px-4 py-16 md:py-24 text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-card/60 px-4 py-1.5 text-xs font-medium text-muted-foreground backdrop-blur">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              Free · Unlimited · No Sign-up
            </div>
            <h1 className="mt-6 text-4xl md:text-6xl font-bold tracking-tight">
              QR Code{' '}
              <span className="bg-gradient-to-r from-primary to-purple-500 bg-clip-text text-transparent">Generator</span>
            </h1>
            <p className="mt-5 text-base md:text-lg text-muted-foreground max-w-2xl mx-auto">
              Create beautiful, high-resolution QR codes for URLs, WiFi networks, contact cards, and more — in seconds.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Button size="lg" onClick={() => document.getElementById('generator')?.scrollIntoView({ behavior: 'smooth' })}>
                <QrCode className="h-4 w-4" />
                Generate Now
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link to="/scan">
                  <ScanLine className="h-4 w-4" />
                  Scan QR
                </Link>
              </Button>
            </div>
          </div>
        </section>

        {/* Generator */}
        <section id="generator" className="container mx-auto max-w-6xl px-4 pb-16">
          <Card className="border-border/60 shadow-xl backdrop-blur">
            <div className="p-4 md:p-8">
              <Tabs value={type} onValueChange={(v) => setType(v as QrType)}>
                <TabsList className="flex flex-wrap h-auto justify-start gap-1 bg-muted/60 p-1">
                  {types.map((t) => (
                    <TabsTrigger key={t.key} value={t.key} className="gap-1.5">
                      <t.icon className="h-3.5 w-3.5" /> {t.label}
                    </TabsTrigger>
                  ))}
                </TabsList>

                <div className="mt-6 grid gap-6 lg:grid-cols-2">
                  {/* Form */}
                  <div className="rounded-2xl border bg-muted/20 p-6">
                    {types.map((t) => (
                      <TabsContent key={t.key} value={t.key} className="m-0">
                        <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                          <t.icon className="h-4 w-4 text-primary" />
                          {t.label} QR Code
                        </h2>
                        {type === t.key && renderForm()}
                      </TabsContent>
                    ))}

                    <div className="mt-6 grid grid-cols-2 gap-3">
                      <div className="space-y-2">
                        <Label className="text-xs">Foreground</Label>
                        <div className="flex items-center gap-2">
                          <input type="color" value={fg} onChange={(e) => setFg(e.target.value)} className="h-9 w-10 cursor-pointer rounded border" aria-label="Foreground color" />
                          <Input value={fg} onChange={(e) => setFg(e.target.value)} />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs">Background</Label>
                        <div className="flex items-center gap-2">
                          <input type="color" value={bg} onChange={(e) => setBg(e.target.value)} className="h-9 w-10 cursor-pointer rounded border" aria-label="Background color" />
                          <Input value={bg} onChange={(e) => setBg(e.target.value)} />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs">Error correction</Label>
                        <Select value={level} onValueChange={(v) => setLevel(v as 'L' | 'M' | 'Q' | 'H')}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="L">Low (7%)</SelectItem>
                            <SelectItem value="M">Medium (15%)</SelectItem>
                            <SelectItem value="Q">Quartile (25%)</SelectItem>
                            <SelectItem value="H">High (30%)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs">Size ({size}px)</Label>
                        <input
                          type="range"
                          min={160}
                          max={800}
                          step={20}
                          value={size}
                          onChange={(e) => setSize(Number(e.target.value))}
                          className="w-full accent-primary"
                          aria-label="QR code size"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Preview */}
                  <div className="flex flex-col rounded-2xl border bg-muted/20 p-6">
                    <div className="flex items-center justify-between">
                      <h2 className="text-lg font-semibold">Live Preview</h2>
                      {payload && (
                        <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary uppercase">
                          {type}
                        </span>
                      )}
                    </div>

                    <div className="mt-4 flex flex-1 items-center justify-center rounded-xl border bg-background p-6 min-h-[280px]">
                      {pngUrl ? (
                        <img
                          src={pngUrl}
                          alt={`Generated ${type} QR code preview`}
                          className="max-h-[320px] w-auto rounded shadow"
                          loading="lazy"
                        />
                      ) : (
                        <div className="text-center text-muted-foreground text-sm">
                          <QrCode className="mx-auto mb-3 h-10 w-10 opacity-40" />
                          Fill the form to preview your QR code
                        </div>
                      )}
                      <canvas ref={canvasRef} className="hidden" />
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-2">
                      <Button onClick={downloadPng} disabled={!pngUrl}>
                        <Download className="h-4 w-4" /> PNG
                      </Button>
                      <Button variant="secondary" onClick={downloadSvg} disabled={!svgString}>
                        <Download className="h-4 w-4" /> SVG
                      </Button>
                      <Button variant="outline" onClick={copyData} disabled={!payload}>
                        <Copy className="h-4 w-4" /> Copy Data
                      </Button>
                      <Button variant="outline" onClick={clearAll}>
                        <Trash2 className="h-4 w-4" /> Clear
                      </Button>
                    </div>
                  </div>
                </div>
              </Tabs>
            </div>
          </Card>

          {/* Features */}
          <div className="mt-14 grid gap-4 md:grid-cols-3">
            {[
              { icon: Zap, title: 'Instant generation', desc: 'QR codes are rendered live in your browser as you type.' },
              { icon: ShieldCheck, title: 'Private by design', desc: 'Nothing is uploaded — your data never leaves your device.' },
              { icon: Smartphone, title: 'Print-ready', desc: 'Download crisp SVG for print or PNG for the web.' },
            ].map((f) => (
              <Card key={f.title} className="p-6 hover:shadow-lg transition">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <f.icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 font-semibold">{f.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{f.desc}</p>
              </Card>
            ))}
          </div>

          {/* SEO Content */}
          <article className="prose prose-neutral dark:prose-invert mt-16 max-w-3xl mx-auto">
            <h2>What is a QR Code?</h2>
            <p>
              A QR code (short for Quick Response code) is a two-dimensional barcode that can store text,
              links, contact information, WiFi credentials, and more. Unlike traditional barcodes, QR codes
              can be scanned in any orientation and hold significantly more data — making them a favourite
              of marketers, restaurants, event organisers, and product designers.
            </p>

            <h2>How QR Codes Work</h2>
            <p>
              QR codes encode information as a grid of black-and-white modules. When you point your phone's
              camera at one, the camera app decodes the pattern back into the original data — a URL, a
              phone number, or a WiFi login, for example. Because they're read optically, no internet
              connection is required to decode a QR code.
            </p>

            <h3>How to Generate a QR Code with This Tool</h3>
            <ol>
              <li>Pick the data type — URL, text, email, phone, SMS, WiFi, vCard, or location.</li>
              <li>Fill in the form. The live preview updates as you type.</li>
              <li>Customize the foreground and background colors to match your brand.</li>
              <li>Pick an error correction level (higher levels survive scratches and logos better).</li>
              <li>Download the QR code as a PNG for digital use or SVG for print.</li>
            </ol>

            <h2>Popular Use Cases</h2>
            <ul>
              <li><strong>Business cards & vCards</strong> — share contact details with a single scan.</li>
              <li><strong>WiFi QR codes</strong> — guests connect to your network without typing passwords.</li>
              <li><strong>Restaurants & menus</strong> — link to digital menus and reduce printing costs.</li>
              <li><strong>Marketing & packaging</strong> — drive traffic from print to landing pages.</li>
              <li><strong>Events & tickets</strong> — verify attendance quickly and securely.</li>
              <li><strong>Payments</strong> — accept payments through supported wallet apps.</li>
            </ul>

            <h2>Security Tips & Best Practices</h2>
            <ul>
              <li>Only scan QR codes from trusted sources — malicious QRs can point to phishing sites.</li>
              <li>Use a high error correction level (Q or H) if you plan to overlay a logo.</li>
              <li>Keep the QR at least 2 cm × 2 cm when printed, and leave a quiet zone around it.</li>
              <li>Test the QR with multiple devices before printing thousands of copies.</li>
              <li>For campaigns, use short URLs so the QR pattern stays simple and scans quickly.</li>
            </ul>

            <h2>Related Free Tools</h2>
            <ul>
              <li><Link to="/scan">QR Code Scanner</Link> — decode QR codes from an image or camera.</li>
              <li><Link to="/website-screenshot">Website Screenshot Generator</Link> — capture full-page screenshots.</li>
              <li><Link to="/image-compressor">Image Compressor</Link> — shrink QR images before printing.</li>
              <li><Link to="/more-tools">Browse all tools</Link> — 25+ free, private utilities.</li>
            </ul>
          </article>

          {/* FAQ */}
          <section className="mt-16">
            <h2 className="text-2xl md:text-3xl font-bold text-center">Frequently Asked Questions</h2>
            <div className="mx-auto mt-8 max-w-3xl">
              <Accordion type="single" collapsible className="w-full">
                {faqs.map((f, i) => (
                  <AccordionItem key={i} value={`item-${i}`}>
                    <AccordionTrigger>{f.q}</AccordionTrigger>
                    <AccordionContent>{f.a}</AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </div>
          </section>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default QrGeneratorPage;
