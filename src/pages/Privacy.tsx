import React from 'react';
import { Helmet } from 'react-helmet-async';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

const Privacy = () => {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Helmet>
        <title>Privacy Policy | Image Size Savior</title>
        <meta name="description" content="Read our privacy policy. Your files are processed 100% in your browser and never uploaded to our servers. No tracking, no accounts, no data collection." />
        <link rel="canonical" href="https://image-size-pro.lovable.app/privacy" />
        <meta property="og:title" content="Privacy Policy | Image Size Savior" />
        <meta property="og:description" content="Read our privacy policy. Your files are processed 100% in your browser and never uploaded to our servers. No tracking, no accounts, no data collection." />
        <meta property="og:url" content="https://image-size-pro.lovable.app/privacy" />
        <meta property="og:type" content="website" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Privacy Policy | Image Size Savior" />
        <meta name="twitter:description" content="Read our privacy policy. Your files are processed 100% in your browser and never uploaded to our servers. No tracking, no accounts, no data collection." />
      </Helmet>
      <Header />
      <main className="flex-1 container max-w-3xl mx-auto px-4 py-16">
        <h1 className="text-4xl font-extrabold text-foreground tracking-tight mb-2">Privacy Policy</h1>
        <p className="text-sm text-muted-foreground mb-10">Last updated: February 17, 2026</p>

        <div className="space-y-8 text-sm text-muted-foreground leading-relaxed">
          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-foreground">1. Overview</h2>
            <p>
              ImageSizePro ("we", "our", "us") is committed to protecting your privacy. This Privacy Policy explains how we handle information when you use our image compression tool at imagesizepro.com (the "Service").
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-foreground">2. No Data Collection</h2>
            <p>
              Our Service processes all images entirely within your web browser using client-side JavaScript. We do <strong className="text-foreground">not</strong> upload, transmit, store, or access your images or any personal data on our servers.
            </p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>No images are uploaded to any server</li>
              <li>No personal information is collected</li>
              <li>No accounts or registrations are required</li>
              <li>No cookies are used for tracking purposes</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-foreground">3. URL-Based Processing</h2>
            <p>
              When you paste image URLs for compression, the images are fetched directly by your browser. Our servers are never involved in this process. The URLs you provide are not stored or logged.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-foreground">4. Analytics</h2>
            <p>
              We may use privacy-respecting analytics tools to understand general usage patterns (such as page views and device types). These analytics do not collect personally identifiable information and are used solely to improve the Service.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-foreground">5. Third-Party Links</h2>
            <p>
              Our Service may contain links to third-party websites. We are not responsible for the privacy practices of those websites. We encourage you to review their privacy policies before providing any personal information.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-foreground">6. Children's Privacy</h2>
            <p>
              Our Service is not directed at children under 13. We do not knowingly collect any information from children.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-foreground">7. Changes to This Policy</h2>
            <p>
              We may update this Privacy Policy from time to time. Any changes will be posted on this page with an updated "Last updated" date. Your continued use of the Service after changes constitutes acceptance of the updated policy.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-foreground">8. Contact Us</h2>
            <p>
              If you have questions about this Privacy Policy, please contact us at <span className="text-primary">support@imagesizepro.com</span>.
            </p>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Privacy;
