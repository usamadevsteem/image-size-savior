export interface ImageFile {
  id: string;
  file: File | null;
  url?: string;
  name: string;
  originalSize: number;
  compressedSize: number | null;
  compressedBlob: Blob | null;
  status: 'pending' | 'processing' | 'done' | 'error' | 'skipped';
  progress: number;
  error?: string;
  preview?: string;
}

export interface CompressionOptions {
  quality: number; // 0.5 - 0.9
  maxWidth: number;
  targetSize: number; // in KB
  convertToWebP: boolean;
  removeMetadata: boolean; // always true with canvas
}

export function generateId(): string {
  return Math.random().toString(36).substring(2, 12);
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

export function getReductionPercent(original: number, compressed: number): number {
  if (original === 0) return 0;
  return Math.round(((original - compressed) / original) * 100);
}

async function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load image'));
    img.src = src;
  });
}

function resizeAndCompress(
  img: HTMLImageElement,
  options: CompressionOptions,
  outputType: string
): Blob | null {
  const canvas = document.createElement('canvas');
  let { width, height } = img;

  if (width > options.maxWidth) {
    height = Math.round((height / width) * options.maxWidth);
    width = options.maxWidth;
  }

  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.drawImage(img, 0, 0, width, height);

  // Convert canvas to blob synchronously via dataURL
  const dataUrl = canvas.toDataURL(outputType, options.quality);
  const byteString = atob(dataUrl.split(',')[1]);
  const ab = new ArrayBuffer(byteString.length);
  const ia = new Uint8Array(ab);
  for (let i = 0; i < byteString.length; i++) {
    ia[i] = byteString.charCodeAt(i);
  }
  return new Blob([ab], { type: outputType });
}

export async function compressImage(
  imageFile: ImageFile,
  options: CompressionOptions,
  onProgress: (progress: number) => void
): Promise<{ blob: Blob; size: number }> {
  onProgress(10);

  const targetBytes = options.targetSize * 1024;

  // Skip if already under target (only for file uploads where we know the size)
  if (imageFile.originalSize > 0 && imageFile.originalSize <= targetBytes) {
    const blob = imageFile.file instanceof File
      ? imageFile.file
      : await fetch(imageFile.url!).then(r => r.blob());
    onProgress(100);
    return { blob, size: imageFile.originalSize };
  }

  onProgress(20);

  let src: string;
  if (imageFile.file) {
    src = URL.createObjectURL(imageFile.file);
  } else if (imageFile.url) {
    // Fetch URL as blob first
    const resp = await fetch(imageFile.url);
    const blob = await resp.blob();
    src = URL.createObjectURL(blob);
  } else {
    throw new Error('No file or URL provided');
  }

  onProgress(40);

  const img = await loadImage(src);
  
  onProgress(60);

  const outputType = options.convertToWebP ? 'image/webp' : (imageFile.file?.type || 'image/jpeg');
  
  // Try with current quality first
  let quality = options.quality;
  let blob = resizeAndCompress(img, { ...options, quality }, outputType);
  
  onProgress(80);

  // If still over target, iteratively reduce quality
  if (blob && blob.size > targetBytes && quality > 0.3) {
    for (let q = quality - 0.1; q >= 0.2; q -= 0.05) {
      const newBlob = resizeAndCompress(img, { ...options, quality: q }, outputType);
      if (newBlob) {
        blob = newBlob;
        if (newBlob.size <= targetBytes) break;
      }
    }
  }

  URL.revokeObjectURL(src);
  onProgress(100);

  if (!blob) throw new Error('Compression failed');
  return { blob, size: blob.size };
}

export async function fetchImageFromUrl(url: string): Promise<{ blob: Blob; name: string; size: number }> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Failed to fetch: ${response.status}`);
  const blob = await response.blob();
  const urlPath = new URL(url).pathname;
  const name = urlPath.split('/').pop() || 'image.webp';
  return { blob, name, size: blob.size };
}

export async function processQueue(
  images: ImageFile[],
  options: CompressionOptions,
  onUpdate: (id: string, updates: Partial<ImageFile>) => void,
  concurrency: number = 4
): Promise<void> {
  const queue = [...images].filter(img => img.status === 'pending');
  let index = 0;

  async function processNext(): Promise<void> {
    while (index < queue.length) {
      const current = queue[index++];
      
      // Skip if already under target (only when originalSize is known > 0)
      if (current.originalSize > 0 && current.originalSize <= options.targetSize * 1024) {
        onUpdate(current.id, {
          status: 'skipped',
          compressedSize: current.originalSize,
          progress: 100,
        });
        continue;
      }

      onUpdate(current.id, { status: 'processing', progress: 0 });

      try {
        const result = await compressImage(current, options, (progress) => {
          onUpdate(current.id, { progress });
        });

        onUpdate(current.id, {
          status: 'done',
          compressedSize: result.size,
          compressedBlob: result.blob,
          progress: 100,
        });
      } catch (err) {
        onUpdate(current.id, {
          status: 'error',
          progress: 0,
          error: err instanceof Error ? err.message : 'Unknown error',
        });
      }
    }
  }

  const workers = Array.from({ length: Math.min(concurrency, queue.length) }, () => processNext());
  await Promise.all(workers);
}
