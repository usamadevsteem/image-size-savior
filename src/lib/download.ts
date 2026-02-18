import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import type { ImageFile } from './compression';

function getExtension(blob: Blob, originalName: string): string {
  if (blob.type === 'image/webp') return '.webp';
  if (blob.type === 'image/png') return '.png';
  if (blob.type === 'image/jpeg') return '.jpg';
  // fallback: keep original extension
  const match = originalName.match(/\.[^.]+$/);
  return match ? match[0] : '.jpg';
}

export function downloadSingle(image: ImageFile) {
  if (!image.compressedBlob) return;
  const ext = getExtension(image.compressedBlob, image.name);
  const baseName = image.name.replace(/\.[^.]+$/, '');
  const name = `${baseName}-compressed${ext}`;
  saveAs(image.compressedBlob, name);
}

export async function downloadAllAsZip(images: ImageFile[]) {
  const zip = new JSZip();
  // Include both 'done' and 'skipped' images (both have compressedBlob)
  const toDownload = images.filter(img => img.compressedBlob);

  if (toDownload.length === 0) return;

  toDownload.forEach((img) => {
    const ext = getExtension(img.compressedBlob!, img.name);
    const baseName = img.name.replace(/\.[^.]+$/, '');
    const name = `${baseName}-compressed${ext}`;
    zip.file(name, img.compressedBlob!);
  });

  const content = await zip.generateAsync({ type: 'blob' });
  saveAs(content, 'ImageSizePro-compressed.zip');
}
