export interface ResizeFile {
  id: string;
  file: File;
  name: string;
  originalWidth: number;
  originalHeight: number;
  originalSize: number;
  preview: string;
  resizedBlob: Blob | null;
  resizedUrl: string | null;
  resizedSize: number | null;
  status: 'idle' | 'loading' | 'ready' | 'resizing' | 'done' | 'error';
  error?: string;
}

export type ResizeMode = 'dimensions' | 'percentage' | 'preset';

export interface PresetSize {
  label: string;
  width: number;
  height: number;
}

export const SOCIAL_PRESETS: PresetSize[] = [
  { label: 'Instagram Post', width: 1080, height: 1080 },
  { label: 'Instagram Story', width: 1080, height: 1920 },
  { label: 'Facebook Cover', width: 820, height: 312 },
  { label: 'Twitter Header', width: 1500, height: 500 },
  { label: 'YouTube Thumbnail', width: 1280, height: 720 },
  { label: 'LinkedIn Banner', width: 1584, height: 396 },
  { label: 'HD (1080p)', width: 1920, height: 1080 },
  { label: '4K', width: 3840, height: 2160 },
];

let idC = 0;
export function genResizeId() {
  return `rsz-${Date.now()}-${idC++}`;
}

export function loadImageDimensions(file: File): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
      URL.revokeObjectURL(img.src);
    };
    img.onerror = () => reject(new Error('Failed to load image'));
    img.src = URL.createObjectURL(file);
  });
}

export async function resizeImage(
  file: File,
  targetWidth: number,
  targetHeight: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = targetWidth;
      canvas.height = targetHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) return reject(new Error('Canvas context failed'));
      ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

      // Determine output format from original file
      let mime = file.type || 'image/png';
      if (!['image/png', 'image/jpeg', 'image/webp'].includes(mime)) {
        mime = 'image/png';
      }
      const quality = mime === 'image/png' ? undefined : 0.92;

      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error('Resize failed'));
        },
        mime,
        quality
      );
    };
    img.onerror = () => reject(new Error('Failed to load image'));
    img.src = URL.createObjectURL(file);
  });
}
