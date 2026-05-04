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
  removeMetadata: boolean;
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

function blobToCanvas(
  img: HTMLImageElement,
  maxWidth: number,
  quality: number,
  outputType: string,
  scaleOverride?: number
): Blob | null {
  const canvas = document.createElement('canvas');
  let { width, height } = img;

  // Apply scale override (for iterative dimension reduction)
  if (scaleOverride && scaleOverride < 1) {
    width = Math.round(width * scaleOverride);
    height = Math.round(height * scaleOverride);
  }

  if (width > maxWidth) {
    height = Math.round((height / width) * maxWidth);
    width = maxWidth;
  }

  // Minimum dimension guard
  width = Math.max(width, 1);
  height = Math.max(height, 1);

  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.drawImage(img, 0, 0, width, height);

  const dataUrl = canvas.toDataURL(outputType, quality);
  const byteString = atob(dataUrl.split(',')[1]);
  const ab = new ArrayBuffer(byteString.length);
  const ia = new Uint8Array(ab);
  for (let i = 0; i < byteString.length; i++) {
    ia[i] = byteString.charCodeAt(i);
  }
  return new Blob([ab], { type: outputType });
}

/** Get blob from an ImageFile (file upload or URL) */
async function getSourceBlob(imageFile: ImageFile): Promise<{ blob: Blob; objectUrl: string }> {
  if (imageFile.file instanceof File) {
    const objectUrl = URL.createObjectURL(imageFile.file);
    return { blob: imageFile.file, objectUrl };
  }
  if (imageFile.url) {
    const resp = await fetch(imageFile.url);
    if (!resp.ok) throw new Error(`Fetch failed: ${resp.status}`);
    const blob = await resp.blob();
    const objectUrl = URL.createObjectURL(blob);
    return { blob, objectUrl };
  }
  throw new Error('No file or URL provided');
}

export async function compressImage(
  imageFile: ImageFile,
  options: CompressionOptions,
  onProgress: (progress: number) => void
): Promise<{ blob: Blob; size: number }> {
  onProgress(10);

  const targetBytes = options.targetSize * 1024;

  // Step 1: get the source blob & object URL
  const { blob: sourceBlob, objectUrl } = await getSourceBlob(imageFile);
  const actualOriginalSize = sourceBlob.size;

  onProgress(25);

  // Step 2: if already under target, still convert to WebP if requested
  if (actualOriginalSize <= targetBytes) {
    if (options.convertToWebP && sourceBlob.type !== 'image/webp') {
      // Convert to WebP even though size is fine
      const img = await loadImage(objectUrl);
      URL.revokeObjectURL(objectUrl);
      onProgress(60);
      const converted = blobToCanvas(img, options.maxWidth, options.quality, 'image/webp');
      onProgress(100);
      if (converted) {
        return { blob: converted, size: converted.size };
      }
      return { blob: sourceBlob, size: actualOriginalSize };
    }
    URL.revokeObjectURL(objectUrl);
    onProgress(100);
    return { blob: sourceBlob, size: actualOriginalSize };
  }

  onProgress(40);

  // Step 3: load image onto canvas
  const img = await loadImage(objectUrl);
  onProgress(60);

  // Determine output MIME type
  const outputType = options.convertToWebP
    ? 'image/webp'
    : (sourceBlob.type || 'image/jpeg');

  // Step 4: try at requested quality
  let quality = options.quality;
  let resultBlob = blobToCanvas(img, options.maxWidth, quality, outputType);

  onProgress(75);

  // Step 5: iteratively reduce quality until under target
  if (resultBlob && resultBlob.size > targetBytes) {
    for (let q = quality - 0.05; q >= 0.2; q -= 0.05) {
      const attempt = blobToCanvas(img, options.maxWidth, q, outputType);
      if (attempt) {
        resultBlob = attempt;
        if (attempt.size <= targetBytes) break;
      }
    }
  }

  // Step 6: if still over target, reduce dimensions iteratively
  if (resultBlob && resultBlob.size > targetBytes) {
    for (let scale = 0.9; scale >= 0.1; scale -= 0.1) {
      const attempt = blobToCanvas(img, options.maxWidth, 0.2, outputType, scale);
      if (attempt) {
        resultBlob = attempt;
        if (attempt.size <= targetBytes) break;
      }
    }
  }

  URL.revokeObjectURL(objectUrl);
  onProgress(100);

  if (!resultBlob) throw new Error('Compression failed');
  return { blob: resultBlob, size: resultBlob.size };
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
  // Only process pending images
  const queue = images.filter(img => img.status === 'pending');
  let index = 0;

  async function processNext(): Promise<void> {
    while (index < queue.length) {
      const current = queue[index++];

      onUpdate(current.id, { status: 'processing', progress: 0 });

      try {
        const result = await compressImage(current, options, (progress) => {
          onUpdate(current.id, { progress });
        });

        // If the result is not smaller and no format conversion happened, mark as skipped
        const wasConverted = options.convertToWebP && result.blob.type === 'image/webp';
        const wasAlreadySmall = result.size === (current.originalSize || result.size)
          && result.size <= options.targetSize * 1024
          && !wasConverted;

        if (wasAlreadySmall && current.originalSize > 0) {
          onUpdate(current.id, {
            status: 'skipped',
            compressedSize: result.size,
            compressedBlob: result.blob,
            progress: 100,
          });
        } else {
          onUpdate(current.id, {
            status: 'done',
            compressedSize: result.size,
            compressedBlob: result.blob,
            // Update originalSize for URL images where it was 0
            originalSize: current.originalSize || result.size,
            progress: 100,
          });
        }
      } catch (err) {
        onUpdate(current.id, {
          status: 'error',
          progress: 0,
          error: err instanceof Error ? err.message : 'Unknown error',
        });
      }
    }
  }

  const workerCount = Math.max(1, Math.min(concurrency, queue.length));
  const workers = Array.from({ length: workerCount }, () => processNext());
  await Promise.all(workers);
}
