import ImagesToPdfTool from '@/components/converter/ImagesToPdfTool';

const JpgToPdf = () => (
  <ImagesToPdfTool
    config={{
      format: 'jpg',
      title: 'JPG to PDF Converter',
      metaTitle: 'JPG to PDF Converter — Convert JPG Images to PDF Free | ImageSizePro',
      metaDescription:
        'Convert JPG images to PDF online for free. Merge multiple JPGs into a single PDF with custom page size, margins and quality. 100% browser-based, no uploads.',
      canonical: 'https://image-size-pro.lovable.app/jpg-to-pdf',
      h1: 'JPG to PDF Converter',
      intro:
        'Convert JPG images into a single PDF instantly. Choose A4, Letter or auto page size, set margins and image quality — all in your browser, no uploads.',
      faq: [
        { q: 'How do I convert JPG to PDF?', a: 'Drop your JPG files into the upload area, choose page size and margins, then click Convert to PDF. Your PDF downloads instantly.' },
        { q: 'Can I merge multiple JPG images into one PDF?', a: 'Yes. Add as many JPG files as you like — they will be combined into a single PDF in the order you uploaded them.' },
        { q: 'Is this JPG to PDF converter free?', a: 'Yes, it is 100% free. There is no signup, watermark or file limit. Conversion happens entirely in your browser.' },
        { q: 'Are my JPG files uploaded to a server?', a: 'No. All processing happens locally in your browser using JavaScript. Your images never leave your device.' },
        { q: 'What page sizes are supported?', a: 'You can choose A4, US Letter, or Auto, which sizes each PDF page to match the original image dimensions.' },
        { q: 'Will the image quality be preserved?', a: 'Yes. You can control the JPG quality level used inside the PDF from 30% up to 100% to balance size and clarity.' },
      ],
      related: [
        { label: 'PNG to PDF', to: '/png-to-pdf' },
        { label: 'PDF to JPG', to: '/pdf-to-jpg' },
        { label: 'PDF to PNG', to: '/pdf-to-png' },
        { label: 'PDF Compressor', to: '/pdf-compress' },
        { label: 'Image Compressor', to: '/image-compressor' },
      ],
    }}
  />
);

export default JpgToPdf;
