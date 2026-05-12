import PdfToImagesTool from '@/components/converter/PdfToImagesTool';

const PdfToPng = () => (
  <PdfToImagesTool
    config={{
      format: 'png',
      title: 'PDF to PNG Converter',
      metaTitle: 'PDF to PNG Converter — Convert PDF Pages to PNG Free | ImageSizePro',
      metaDescription:
        'Convert PDF pages to high-quality PNG images online free. Choose DPI, page range and download all images as ZIP. 100% browser-based, no uploads.',
      canonical: 'https://image-size-pro.lovable.app/pdf-to-png',
      h1: 'PDF to PNG Converter',
      intro:
        'Convert each PDF page into a crisp PNG image. Render at up to 216 DPI for the highest quality, pick a specific page range, and download all images as a ZIP.',
      faq: [
        { q: 'How do I convert PDF to PNG?', a: 'Upload your PDF, choose a quality level and optional page range, then click Convert to PNG to render and download the images.' },
        { q: 'What is the maximum quality?', a: 'You can render up to Ultra (216 DPI), which produces detailed PNG images suitable for printing or archiving.' },
        { q: 'Can I convert just one page?', a: 'Yes. Set the same number for both From and To page (e.g. 3 and 3) to convert a single page.' },
        { q: 'Is this PDF to PNG converter free?', a: 'Yes, it is 100% free, with no signup, watermark or page limit.' },
        { q: 'Will my PDF be uploaded to your servers?', a: 'No. Rendering runs entirely in your browser using JavaScript, so your file never leaves your device.' },
        { q: 'Can I get all PNG images in a ZIP?', a: 'Yes. Once conversion is done, click Download All as ZIP to download every page in a single archive.' },
      ],
      related: [
        { label: 'PDF to JPG', to: '/pdf-to-jpg' },
        { label: 'PNG to PDF', to: '/png-to-pdf' },
        { label: 'JPG to PDF', to: '/jpg-to-pdf' },
        { label: 'PDF Compressor', to: '/pdf-compress' },
        { label: 'Background Remover', to: '/background-remover' },
      ],
    }}
  />
);

export default PdfToPng;
