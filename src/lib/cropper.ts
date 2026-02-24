export interface CropArea {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface CropFile {
  id: string;
  file: File;
  name: string;
  originalSize: number;
  preview: string;
  croppedBlob: Blob | null;
  croppedUrl: string | null;
  status: 'idle' | 'cropping' | 'done' | 'error';
}

let idC = 0;
export function genCropId() {
  return `crop-${Date.now()}-${idC++}`;
}

/**
 * Creates a cropped image from a source image URL and pixel crop area.
 */
export async function getCroppedImg(
  imageSrc: string,
  pixelCrop: CropArea,
  outputType: string = 'image/png',
): Promise<Blob> {
  const image = await createImage(imageSrc);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas context failed');

  canvas.width = pixelCrop.width;
  canvas.height = pixelCrop.height;

  ctx.drawImage(
    image,
    pixelCrop.x,
    pixelCrop.y,
    pixelCrop.width,
    pixelCrop.height,
    0,
    0,
    pixelCrop.width,
    pixelCrop.height,
  );

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Crop failed'));
      },
      outputType,
      outputType === 'image/png' ? undefined : 0.92,
    );
  });
}

function createImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.addEventListener('load', () => resolve(img));
    img.addEventListener('error', (e) => reject(e));
    img.crossOrigin = 'anonymous';
    img.src = url;
  });
}
