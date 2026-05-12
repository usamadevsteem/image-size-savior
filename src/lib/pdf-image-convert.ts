import { PDFDocument, PageSizes } from 'pdf-lib';
import * as pdfjsLib from 'pdfjs-dist';

pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js`;

export type PageSize = 'A4' | 'Letter' | 'Auto';
export type Orientation = 'portrait' | 'landscape';
export type Margin = 'none' | 'small' | 'medium' | 'large';

export interface ImagesToPdfOptions {
  pageSize: PageSize;
  orientation: Orientation;
  margin: Margin;
  quality: number; // 0..1
}

const MARGIN_PT: Record<Margin, number> = {
  none: 0,
  small: 18,
  medium: 36,
  large: 72,
};

async function fileToImage(file: File, quality: number): Promise<{ bytes: Uint8Array; width: number; height: number; isJpg: boolean }> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = reject;
    r.readAsDataURL(file);
  });
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const i = new Image();
    i.onload = () => resolve(i);
    i.onerror = reject;
    i.src = dataUrl;
  });
  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;
  const ctx = canvas.getContext('2d')!;
  // White background for JPG
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0);

  // Always re-encode as JPEG to control size unless image is PNG with transparency we want to preserve
  // For simplicity always JPEG
  const blob: Blob = await new Promise((resolve, reject) =>
    canvas.toBlob(b => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/jpeg', quality)
  );
  const ab = await blob.arrayBuffer();
  return { bytes: new Uint8Array(ab), width: canvas.width, height: canvas.height, isJpg: true };
}

export async function imagesToPdf(
  files: File[],
  opts: ImagesToPdfOptions,
  onProgress?: (p: number) => void
): Promise<Blob> {
  const doc = await PDFDocument.create();
  const margin = MARGIN_PT[opts.margin];

  for (let i = 0; i < files.length; i++) {
    const { bytes, width, height } = await fileToImage(files[i], opts.quality);
    const embedded = await doc.embedJpg(bytes);

    let pageWidth: number;
    let pageHeight: number;

    if (opts.pageSize === 'Auto') {
      // Use image native dims (px treated as pt)
      pageWidth = width + margin * 2;
      pageHeight = height + margin * 2;
    } else {
      const base = opts.pageSize === 'A4' ? PageSizes.A4 : PageSizes.Letter;
      [pageWidth, pageHeight] = base;
      if (opts.orientation === 'landscape') {
        [pageWidth, pageHeight] = [pageHeight, pageWidth];
      }
    }

    const page = doc.addPage([pageWidth, pageHeight]);
    const availW = pageWidth - margin * 2;
    const availH = pageHeight - margin * 2;
    const scale = Math.min(availW / width, availH / height);
    const drawW = width * scale;
    const drawH = height * scale;
    const x = (pageWidth - drawW) / 2;
    const y = (pageHeight - drawH) / 2;

    page.drawImage(embedded, { x, y, width: drawW, height: drawH });

    onProgress?.(Math.round(((i + 1) / files.length) * 100));
  }

  const out = await doc.save();
  return new Blob([new Uint8Array(out)], { type: 'application/pdf' });
}

export interface PdfToImagesOptions {
  format: 'jpeg' | 'png';
  quality: number; // 0..1 (jpeg only)
  scale: number; // render scale, e.g. 2
  pageRange?: { from: number; to: number } | null;
}

export interface RenderedImage {
  pageNumber: number;
  blob: Blob;
  url: string;
  width: number;
  height: number;
}

export async function pdfToImages(
  file: File,
  opts: PdfToImagesOptions,
  onProgress?: (p: number) => void
): Promise<RenderedImage[]> {
  const ab = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(ab), useSystemFonts: true }).promise;
  const total = pdf.numPages;
  const from = Math.max(1, opts.pageRange?.from ?? 1);
  const to = Math.min(total, opts.pageRange?.to ?? total);
  const results: RenderedImage[] = [];

  const mime = opts.format === 'png' ? 'image/png' : 'image/jpeg';
  const ext = opts.format;

  for (let p = from; p <= to; p++) {
    const page = await pdf.getPage(p);
    const viewport = page.getViewport({ scale: opts.scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    const ctx = canvas.getContext('2d')!;
    if (opts.format === 'jpeg') {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    await page.render({ canvasContext: ctx, viewport }).promise;
    const blob: Blob = await new Promise((resolve, reject) =>
      canvas.toBlob(
        b => (b ? resolve(b) : reject(new Error('toBlob failed'))),
        mime,
        opts.format === 'jpeg' ? opts.quality : undefined
      )
    );
    page.cleanup();
    results.push({
      pageNumber: p,
      blob,
      url: URL.createObjectURL(blob),
      width: canvas.width,
      height: canvas.height,
    });
    onProgress?.(Math.round(((p - from + 1) / (to - from + 1)) * 100));
    void ext;
  }

  return results;
}

export function formatBytes(bytes: number): string {
  if (!bytes) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i]}`;
}
