import { PDFDocument } from 'pdf-lib';
import * as pdfjsLib from 'pdfjs-dist';

// Set worker source
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.0.379/pdf.worker.min.mjs`;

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
    case 'extreme': return { quality: 0.25, scaleFactor: 0.6 };
    case 'recommended': return { quality: 0.5, scaleFactor: 0.85 };
    case 'less': return { quality: 0.75, scaleFactor: 1.0 };
  }
}

/**
 * Render a PDF page to a canvas and return JPEG bytes.
 */
async function renderPageToJpeg(
  page: pdfjsLib.PDFPageProxy,
  quality: number,
  scaleFactor: number
): Promise<Uint8Array> {
  const viewport = page.getViewport({ scale: scaleFactor * 1.5 }); // 1.5 for decent DPI
  const canvas = document.createElement('canvas');
  canvas.width = viewport.width;
  canvas.height = viewport.height;
  const ctx = canvas.getContext('2d')!;

  await page.render({ canvasContext: ctx, viewport }).promise;

  return new Promise((resolve) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) { resolve(new Uint8Array()); return; }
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
  const pdfDoc = await pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) }).promise;
  const pageCount = pdfDoc.numPages;
  onProgress(15);

  // Create new PDF from rendered page images
  const newDoc = await PDFDocument.create();

  for (let i = 1; i <= pageCount; i++) {
    const page = await pdfDoc.getPage(i);
    const viewport = page.getViewport({ scale: 1.0 });
    const pageWidth = viewport.width * 0.75; // Convert to points (pdf.js uses 96 DPI, PDF uses 72)
    const pageHeight = viewport.height * 0.75;

    const jpegBytes = await renderPageToJpeg(page, quality, scaleFactor);
    if (jpegBytes.length === 0) continue;

    const jpegImage = await newDoc.embedJpg(jpegBytes);
    const newPage = newDoc.addPage([pageWidth, pageHeight]);
    newPage.drawImage(jpegImage, {
      x: 0,
      y: 0,
      width: pageWidth,
      height: pageHeight,
    });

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

  // If compressed is larger than original, return original
  if (blob.size >= file.size) {
    onProgress(100);
    return { blob: file, size: file.size, pages: pageCount };
  }

  onProgress(100);
  return { blob, size: blob.size, pages: pageCount };
}
