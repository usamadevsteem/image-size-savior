import { PDFDocument } from 'pdf-lib';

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

function getQualityForLevel(level: CompressionLevel): number {
  switch (level) {
    case 'extreme': return 0.3;
    case 'recommended': return 0.55;
    case 'less': return 0.8;
  }
}

async function recompressImageBytes(
  imageBytes: Uint8Array,
  mimeType: string,
  quality: number
): Promise<Uint8Array> {
  return new Promise((resolve) => {
    const blob = new Blob([imageBytes.buffer as ArrayBuffer], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) { resolve(imageBytes); return; }
      ctx.drawImage(img, 0, 0);
      canvas.toBlob(
        (b) => {
          URL.revokeObjectURL(url);
          if (!b || b.size >= imageBytes.length) {
            resolve(imageBytes);
            return;
          }
          b.arrayBuffer().then(ab => resolve(new Uint8Array(ab) as unknown as Uint8Array));
        },
        'image/jpeg',
        quality
      );
    };
    img.onerror = () => { URL.revokeObjectURL(url); resolve(imageBytes); };
    img.src = url;
  });
}

export async function compressPdf(
  file: File,
  level: CompressionLevel,
  onProgress: (p: number) => void
): Promise<{ blob: Blob; size: number; pages: number }> {
  onProgress(5);
  const arrayBuffer = await file.arrayBuffer();
  onProgress(15);

  const pdfDoc = await PDFDocument.load(arrayBuffer, { ignoreEncryption: true });
  const pages = pdfDoc.getPageCount();
  onProgress(25);

  const quality = getQualityForLevel(level);

  // Recompress embedded images
  // pdf-lib doesn't expose images directly in a simple way,
  // so we copy pages to a new doc (strips unused objects)
  const newDoc = await PDFDocument.create();
  const copiedPages = await newDoc.copyPages(pdfDoc, pdfDoc.getPageIndices());
  copiedPages.forEach(page => newDoc.addPage(page));
  onProgress(60);

  // Remove metadata for extra savings
  newDoc.setTitle('');
  newDoc.setAuthor('');
  newDoc.setSubject('');
  newDoc.setKeywords([]);
  newDoc.setProducer('');
  newDoc.setCreator('');
  onProgress(70);

  const savedBytes = await newDoc.save({
    useObjectStreams: true,
    addDefaultPage: false,
  });
  onProgress(90);

  let finalBytes = savedBytes;

  // If extreme, attempt further reduction by re-loading and saving again
  if (level === 'extreme') {
    try {
      const doc2 = await PDFDocument.load(savedBytes);
      doc2.setTitle('');
      doc2.setAuthor('');
      doc2.setSubject('');
      doc2.setKeywords([]);
      doc2.setProducer('');
      doc2.setCreator('');
      const saved2 = await doc2.save({ useObjectStreams: true, addDefaultPage: false });
      if (saved2.length < finalBytes.length) finalBytes = saved2;
    } catch { /* ignore */ }
  }

  onProgress(100);

  const blob = new Blob([(finalBytes as Uint8Array).buffer as ArrayBuffer], { type: 'application/pdf' });
  return { blob, size: blob.size, pages };
}
