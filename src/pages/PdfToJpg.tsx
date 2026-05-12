import PdfToImagesTool from '@/components/converter/PdfToImagesTool';

const PdfToJpg = () => (
  <PdfToImagesTool
    config={{
      format: 'jpeg',
      title: 'PDF to JPG Converter',
      metaTitle: 'PDF to JPG Converter — Convert PDF Pages to JPG Free | ImageSizePro',
      metaDescription:
        'Convert PDF pages to high-quality JPG images online free. Choose DPI, quality, page range and download as ZIP. 100% browser-based, no uploads required.',
      canonical: 'https://image-size-pro.lovable.app/pdf-to-jpg',
      h1: 'PDF to JPG Converter',
      intro:
        'Turn each page of your PDF into a sharp JPG image. Pick the quality level, render at up to 216 DPI, choose a page range, and download all images as a ZIP file.',
      faq: [
        { q: 'How do I convert PDF to JPG?', a: 'Upload your PDF, optionally choose a page range, click Convert to JPG, and download each image or grab the whole set as a ZIP.' },
        { q: 'What image quality will I get?', a: 'You can pick Standard (72 DPI), High (144 DPI) or Ultra (216 DPI) and adjust the JPG compression quality.' },
        { q: 'Can I convert only specific pages?', a: 'Yes. Set a from/to page range to convert only the pages you need; leave both blank to convert the whole PDF.' },
        { q: 'Is the PDF to JPG converter free?', a: 'Yes, it is 100% free with no signup, watermark or hidden limits.' },
        { q: 'Are my PDF files uploaded?', a: 'No. The PDF is rendered locally in your browser, so your file is never sent to a server.' },
        { q: 'Can I download all JPG images at once?', a: 'Yes — after conversion, click Download All as ZIP to get every page as a JPG inside one ZIP file.' },
      ],
      related: [
        { label: 'PDF to PNG', to: '/pdf-to-png' },
        { label: 'JPG to PDF', to: '/jpg-to-pdf' },
        { label: 'PNG to PDF', to: '/png-to-pdf' },
        { label: 'PDF Compressor', to: '/pdf-compress' },
        { label: 'Image Compressor', to: '/image-compressor' },
      ],
    }}
  />
);

export default PdfToJpg;
