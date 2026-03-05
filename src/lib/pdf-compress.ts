import { PDFDocument } from 'pdf-lib';
import * as pdfjsLib from 'pdfjs-dist';

// Use CDN worker for pdfjs-dist v3.x (no top-level await issues)
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js`;

export type CompressionLevel = 'extreme' | 'recommended' | 'less';

export interface PdfFile {
  id: string;
  file: File;
  name: string;
  originalSize: number;
  compressedSize: number | null;
  compressedBlob: Blob | null;
  status: 'pending' | 'processing' | 'done' | 'error';
  progress: number;
  error?: string;
  pages?: number;
}

export function generatePdfId(): string {
  return Math.random().toString(36).substring(2, 12);
}

export function formatSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

export function getReduction(original: number, compressed: number): number {
  if (original === 0) return 0;
  return Math.round(((original - compressed) / original) * 100);
}

function getSettingsForLevel(level: CompressionLevel): { quality: number; scaleFactor: number } {
  switch (level) {
    case 'extreme': return { quality: 0.2, scaleFactor: 0.5 };
    case 'recommended': return { quality: 0.4, scaleFactor: 0.75 };
    case 'less': return { quality: 0.65, scaleFactor: 0.9 };
  }
}

/**
 * Render a PDF page to canvas and return JPEG bytes.
 */
async function renderPageToJpeg(
  page: pdfjsLib.PDFPageProxy,
  quality: number,
  scaleFactor: number
): Promise<Uint8Array> {
  const viewport = page.getViewport({ scale: scaleFactor * 1.5 });
  const canvas = document.createElement('canvas');
  canvas.width = Math.floor(viewport.width);
  canvas.height = Math.floor(viewport.height);
  const ctx = canvas.getContext('2d')!;

  // White background (JPEG doesn't support transparency)
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  await page.render({ canvasContext: ctx, viewport }).promise;

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) { reject(new Error('Canvas toBlob failed')); return; }
        blob.arrayBuffer().then(ab => resolve(new Uint8Array(ab)));
      },
      'image/jpeg',
      quality
    );
  });
}

export async function compressPdf(
  file: File,
  level: CompressionLevel,
  onProgress: (p: number) => void
): Promise<{ blob: Blob; size: number; pages: number }> {
  onProgress(5);
  const arrayBuffer = await file.arrayBuffer();
  onProgress(10);

  const { quality, scaleFactor } = getSettingsForLevel(level);

  // Load with pdf.js for rendering
  const loadingTask = pdfjsLib.getDocument({ 
    data: new Uint8Array(arrayBuffer),
    useSystemFonts: true,
  });
  const pdfDoc = await loadingTask.promise;
  const pageCount = pdfDoc.numPages;
  onProgress(15);

  // Create new PDF from rendered page images
  const newDoc = await PDFDocument.create();

  for (let i = 1; i <= pageCount; i++) {
    const page = await pdfDoc.getPage(i);
    const viewport = page.getViewport({ scale: 1.0 });
    // pdf.js viewport is in CSS pixels (96 DPI), PDF points are 72 DPI
    const pageWidth = viewport.width * 0.75;
    const pageHeight = viewport.height * 0.75;

    const jpegBytes = await renderPageToJpeg(page, quality, scaleFactor);

    const jpegImage = await newDoc.embedJpg(jpegBytes);
    const newPage = newDoc.addPage([pageWidth, pageHeight]);
    newPage.drawImage(jpegImage, {
      x: 0,
      y: 0,
      width: pageWidth,
      height: pageHeight,
    });

    // Clean up page resources
    page.cleanup();

    const progress = 15 + Math.round((i / pageCount) * 75);
    onProgress(progress);
  }

  // Strip metadata
  newDoc.setTitle('');
  newDoc.setAuthor('');
  newDoc.setSubject('');
  newDoc.setKeywords([]);
  newDoc.setProducer('');
  newDoc.setCreator('');

  const savedBytes = await newDoc.save({
    useObjectStreams: true,
    addDefaultPage: false,
  });
  onProgress(95);

  const blob = new Blob([(savedBytes as Uint8Array).buffer as ArrayBuffer], { type: 'application/pdf' });
  
  onProgress(100);

  // Always return compressed version - the JPEG re-rendering approach
  // should always produce smaller files for image-heavy PDFs
  return { blob, size: blob.size, pages: pageCount };
}
