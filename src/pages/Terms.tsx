import React from 'react';
import { Helmet } from 'react-helmet-async';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

const Terms = () => {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Helmet>
        <title>Terms & Conditions | Image Size Savior</title>
        <meta name="description" content="Read the terms of use for Image Size Savior — a free suite of browser-based image, PDF and video tools. Fair use, no accounts, no hidden costs." />
        <link rel="canonical" href="https://image-size-pro.lovable.app/terms" />
        <meta property="og:title" content="Terms & Conditions | Image Size Savior" />
        <meta property="og:description" content="Read the terms of use for Image Size Savior — a free suite of browser-based image, PDF and video tools. Fair use, no accounts, no hidden costs." />
        <meta property="og:url" content="https://image-size-pro.lovable.app/terms" />
        <meta property="og:type" content="website" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Terms & Conditions | Image Size Savior" />
        <meta name="twitter:description" content="Read the terms of use for Image Size Savior — a free suite of browser-based image, PDF and video tools. Fair use, no accounts, no hidden costs." />
      </Helmet>
      <Header />
      <main className="flex-1 container max-w-3xl mx-auto px-4 py-16">
        <h1 className="text-4xl font-extrabold text-foreground tracking-tight mb-2">Terms & Conditions</h1>
        <p className="text-sm text-muted-foreground mb-10">Last updated: February 17, 2026</p>

        <div className="space-y-8 text-sm text-muted-foreground leading-relaxed">
          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-foreground">1. Acceptance of Terms</h2>
            <p>
              By accessing and using ImageSizePro (the "Service"), you agree to be bound by these Terms & Conditions. If you do not agree with any part of these terms, you may not use the Service.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-foreground">2. Description of Service</h2>
            <p>
              ImageSizePro is a free, browser-based image compression tool that allows users to reduce the file size of images. All processing occurs on the user's device; no images are transmitted to our servers.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-foreground">3. User Responsibilities</h2>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>You must have the legal right to use and compress the images you process</li>
              <li>You may not use the Service for any illegal or unauthorized purpose</li>
              <li>You are solely responsible for the images you process and download</li>
              <li>You must not attempt to reverse engineer, hack, or disrupt the Service</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-foreground">4. Intellectual Property</h2>
            <p>
              The Service, including its design, code, and branding, is owned by ImageSizePro. You retain full ownership and rights to any images you process using the Service.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-foreground">5. Disclaimer of Warranties</h2>
            <p>
              The Service is provided "as is" and "as available" without warranties of any kind, either express or implied. We do not guarantee that compression results will meet your specific requirements or that the Service will be uninterrupted or error-free.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-foreground">6. Limitation of Liability</h2>
            <p>
              In no event shall ImageSizePro be liable for any indirect, incidental, special, consequential, or punitive damages, including but not limited to loss of data, profits, or business opportunities arising from your use of the Service.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-foreground">7. Image Quality</h2>
            <p>
              Compression inherently involves reducing file size, which may result in some loss of image quality. We recommend reviewing compressed images before using them in production. ImageSizePro is not responsible for any quality loss resulting from compression.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-foreground">8. Modifications to Terms</h2>
            <p>
              We reserve the right to modify these Terms at any time. Changes will be effective immediately upon posting. Your continued use of the Service constitutes acceptance of the modified Terms.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-foreground">9. Governing Law</h2>
            <p>
              These Terms shall be governed by and construed in accordance with applicable laws, without regard to conflict of law principles.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-foreground">10. Contact</h2>
            <p>
              For any questions regarding these Terms, please contact us at <span className="text-primary">support@imagesizepro.com</span>.
            </p>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Terms;
