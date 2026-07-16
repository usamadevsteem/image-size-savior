import React from 'react';
import { Helmet } from 'react-helmet-async';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Users, Target, Shield, Zap } from 'lucide-react';

const About = () => {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Helmet>
        <title>About Us – Free Bulk Image Tools | Image Size Savior</title>
        <meta name="description" content="Learn about Image Size Savior — a free, privacy-first suite of image, PDF and video tools that run entirely in your browser. No uploads, ever." />
        <link rel="canonical" href="https://image-size-pro.lovable.app/about" />
        <meta property="og:title" content="About Us – Free Bulk Image Tools | Image Size Savior" />
        <meta property="og:description" content="Learn about Image Size Savior — a free, privacy-first suite of image, PDF and video tools that run entirely in your browser. No uploads, ever." />
        <meta property="og:url" content="https://image-size-pro.lovable.app/about" />
        <meta property="og:type" content="website" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="About Us – Free Bulk Image Tools | Image Size Savior" />
        <meta name="twitter:description" content="Learn about Image Size Savior — a free, privacy-first suite of image, PDF and video tools that run entirely in your browser. No uploads, ever." />
      </Helmet>
      <Header />
      <main className="flex-1">
        {/* Hero */}
        <section className="container max-w-4xl mx-auto px-4 py-16 text-center">
          <h1 className="text-4xl md:text-5xl font-extrabold text-foreground tracking-tight">
            About <span className="text-gradient">ImageSizePro</span>
          </h1>
          <p className="mt-4 text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            We built ImageSizePro to solve a simple problem — compressing hundreds of images shouldn't require expensive software or uploading files to unknown servers.
          </p>
        </section>

        {/* Mission */}
        <section className="container max-w-4xl mx-auto px-4 pb-16">
          <div className="grid md:grid-cols-2 gap-6">
            {[
              {
                icon: Target,
                title: 'Our Mission',
                desc: 'Make image optimization accessible to everyone. Whether you run a WordPress blog or manage an e-commerce store, fast-loading images are critical for user experience and SEO.',
              },
              {
                icon: Shield,
                title: 'Privacy First',
                desc: 'All compression happens right in your browser. We never upload, store, or even see your images. Your files stay on your device — always.',
              },
              {
                icon: Zap,
                title: 'Built for Speed',
                desc: 'Process up to 300 images in bulk with our async compression queue. No waiting, no page refreshes, no server roundtrips.',
              },
              {
                icon: Users,
                title: 'Who It\'s For',
                desc: 'Web developers, WordPress site owners, content creators, e-commerce managers — anyone who needs fast, bulk image compression without the hassle.',
              },
            ].map(item => (
              <div key={item.title} className="p-6 rounded-xl bg-card border border-border space-y-3">
                <div className="w-10 h-10 rounded-lg gradient-primary flex items-center justify-center">
                  <item.icon className="w-5 h-5 text-primary-foreground" />
                </div>
                <h3 className="text-lg font-semibold text-foreground">{item.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* How it works */}
        <section className="container max-w-4xl mx-auto px-4 pb-16">
          <h2 className="text-2xl font-bold text-foreground text-center mb-8">How It Works</h2>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              { step: '01', title: 'Upload', desc: 'Drag & drop images or paste URLs. Supports WebP, JPG, and PNG formats.' },
              { step: '02', title: 'Configure', desc: 'Set quality, target size, and max width. Toggle WebP conversion if needed.' },
              { step: '03', title: 'Download', desc: 'Get compressed images individually or as a ZIP. See exactly how much space you saved.' },
            ].map(item => (
              <div key={item.step} className="text-center space-y-3 p-6">
                <span className="text-4xl font-extrabold text-gradient font-mono">{item.step}</span>
                <h3 className="text-lg font-semibold text-foreground">{item.title}</h3>
                <p className="text-sm text-muted-foreground">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default About;
