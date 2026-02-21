export type OutputFormat = 'webp' | 'jpeg' | 'png';

export const SUPPORTED_INPUT_FORMATS = [
  'image/webp', 'image/jpeg', 'image/png', 'image/jpg',
  'image/svg+xml', 'image/gif', 'image/avif',
  'image/tiff', 'image/heic', 'image/heif',
];

export const ACCEPTED_EXTENSIONS = '.webp,.jpg,.jpeg,.png,.svg,.gif,.avif,.tiff,.tif,.heic,.heif';

export interface ConvertFile {
  id: string;
  file: File;
  name: string;
  originalSize: number;
  originalFormat: string;
  convertedBlob: Blob | null;
  convertedSize: number | null;
  outputFormat: OutputFormat;
  status: 'pending' | 'converting' | 'done' | 'error';
  preview: string;
  error?: string;
}

let idCounter = 0;
export function genId() {
  return `conv-${Date.now()}-${idCounter++}`;
}

export function getExtension(format: OutputFormat) {
  return format === 'jpeg' ? 'jpg' : format;
}

export function getMimeType(format: OutputFormat) {
  return `image/${format}`;
}

export function detectFormat(file: File): string {
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  if (['jpg', 'jpeg'].includes(ext)) return 'JPEG';
  if (ext === 'png') return 'PNG';
  if (ext === 'webp') return 'WebP';
  if (ext === 'svg') return 'SVG';
  if (ext === 'gif') return 'GIF';
  if (ext === 'avif') return 'AVIF';
  if (['tiff', 'tif'].includes(ext)) return 'TIFF';
  if (ext === 'heic') return 'HEIC';
  if (ext === 'heif') return 'HEIF';
  return ext.toUpperCase() || 'Unknown';
}

export async function convertImage(
  file: File,
  outputFormat: OutputFormat,
  quality: number = 0.85
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) return reject(new Error('Canvas context failed'));
      ctx.drawImage(img, 0, 0);

      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error('Conversion failed'));
        },
        getMimeType(outputFormat),
        outputFormat === 'png' ? undefined : quality
      );
    };
    img.onerror = () => reject(new Error('Failed to load image'));
    img.src = URL.createObjectURL(file);
  });
}

export async function processConvertQueue(
  files: ConvertFile[],
  outputFormat: OutputFormat,
  quality: number,
  onUpdate: (id: string, updates: Partial<ConvertFile>) => void
) {
  const pending = files.filter(f => f.status === 'pending');
  const concurrency = 4;

  const run = async (file: ConvertFile) => {
    onUpdate(file.id, { status: 'converting' });
    try {
      const blob = await convertImage(file.file, outputFormat, quality);
      const baseName = file.name.replace(/\.[^.]+$/, '');
      onUpdate(file.id, {
        status: 'done',
        convertedBlob: blob,
        convertedSize: blob.size,
        outputFormat,
        name: `${baseName}.${getExtension(outputFormat)}`,
      });
    } catch (e: any) {
      onUpdate(file.id, { status: 'error', error: e.message });
    }
  };

  for (let i = 0; i < pending.length; i += concurrency) {
    const batch = pending.slice(i, i + concurrency);
    await Promise.all(batch.map(run));
  }
}
