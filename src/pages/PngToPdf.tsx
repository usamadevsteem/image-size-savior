import ImagesToPdfTool from '@/components/converter/ImagesToPdfTool';

const PngToPdf = () => (
  <ImagesToPdfTool
    config={{
      format: 'png',
      title: 'PNG to PDF Converter',
      metaTitle: 'PNG to PDF Converter — Convert PNG Images to PDF Free | ImageSizePro',
      metaDescription:
        'Convert PNG images to PDF online for free. Combine multiple PNGs into one PDF with custom page size, orientation and margins. 100% browser-based, secure.',
      canonical: 'https://image-size-pro.lovable.app/png-to-pdf',
      h1: 'PNG to PDF Converter',
      intro:
        'Convert PNG images to a clean PDF document. Merge multiple files, pick page size and orientation, and download instantly — fully client-side and private.',
      faq: [
        { q: 'How do I convert PNG to PDF?', a: 'Upload one or more PNG files, choose page size and margin, and click Convert to PDF. The merged PDF downloads instantly.' },
        { q: 'Can I combine multiple PNG files into one PDF?', a: 'Yes. Add as many PNG files as needed — they will be combined into a single PDF in the order they appear.' },
        { q: 'Does this tool keep PNG transparency?', a: 'PNGs are flattened against a white background when added to PDF, since the PDF page itself uses a white canvas for printing.' },
        { q: 'Is the PNG to PDF converter free to use?', a: 'Yes, it is completely free with no signup, no watermark and no file limit.' },
        { q: 'Is it safe to convert sensitive PNG files here?', a: 'Yes. The conversion runs entirely in your browser, so your PNG images never get uploaded to any server.' },
        { q: 'Which page sizes can I choose?', a: 'A4, US Letter, or Auto — which fits each PDF page to the size of the original PNG.' },
      ],
      related: [
        { label: 'JPG to PDF', to: '/jpg-to-pdf' },
        { label: 'PDF to PNG', to: '/pdf-to-png' },
        { label: 'PDF to JPG', to: '/pdf-to-jpg' },
        { label: 'PDF Compressor', to: '/pdf-compress' },
        { label: 'Image Converter', to: '/converter' },
      ],
    }}
  />
);

export default PngToPdf;
