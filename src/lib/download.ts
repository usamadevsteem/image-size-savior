import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import type { ImageFile } from './compression';

export function downloadSingle(image: ImageFile) {
  if (!image.compressedBlob) return;
  const ext = image.compressedBlob.type === 'image/webp' ? '.webp' : '.jpg';
  const name = image.name.replace(/\.[^.]+$/, '') + '-compressed' + ext;
  saveAs(image.compressedBlob, name);
}

export async function downloadAllAsZip(images: ImageFile[]) {
  const zip = new JSZip();
  const compressed = images.filter(img => img.compressedBlob);

  compressed.forEach((img) => {
    const ext = img.compressedBlob!.type === 'image/webp' ? '.webp' : '.jpg';
    const name = img.name.replace(/\.[^.]+$/, '') + '-compressed' + ext;
    zip.file(name, img.compressedBlob!);
  });

  const content = await zip.generateAsync({ type: 'blob' });
  saveAs(content, 'ImageSizePro-compressed.zip');
}
