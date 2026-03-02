/**
 * Extract dominant colors from an image using k-means clustering on canvas pixel data.
 */

export interface ExtractedColor {
  hex: string;
  rgb: [number, number, number];
  percentage: number;
}

function rgbToHex(r: number, g: number, b: number): string {
  return '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');
}

function colorDistance(a: number[], b: number[]): number {
  return Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2);
}

export function extractColors(imageElement: HTMLImageElement, colorCount = 6): ExtractedColor[] {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d')!;
  
  // Sample at reduced size for performance
  const maxDim = 150;
  const scale = Math.min(maxDim / imageElement.naturalWidth, maxDim / imageElement.naturalHeight, 1);
  canvas.width = Math.round(imageElement.naturalWidth * scale);
  canvas.height = Math.round(imageElement.naturalHeight * scale);
  
  ctx.drawImage(imageElement, 0, 0, canvas.width, canvas.height);
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const pixels: number[][] = [];
  
  for (let i = 0; i < imageData.data.length; i += 4) {
    const a = imageData.data[i + 3];
    if (a < 128) continue; // skip transparent pixels
    pixels.push([imageData.data[i], imageData.data[i + 1], imageData.data[i + 2]]);
  }
  
  if (pixels.length === 0) return [];
  
  // K-means clustering
  // Initialize centroids by picking evenly spaced pixels
  let centroids: number[][] = [];
  const step = Math.max(1, Math.floor(pixels.length / colorCount));
  for (let i = 0; i < colorCount; i++) {
    centroids.push([...pixels[Math.min(i * step, pixels.length - 1)]]);
  }
  
  const assignments = new Array(pixels.length).fill(0);
  
  for (let iter = 0; iter < 20; iter++) {
    // Assign pixels to nearest centroid
    let changed = false;
    for (let i = 0; i < pixels.length; i++) {
      let minDist = Infinity;
      let minIdx = 0;
      for (let c = 0; c < centroids.length; c++) {
        const d = colorDistance(pixels[i], centroids[c]);
        if (d < minDist) { minDist = d; minIdx = c; }
      }
      if (assignments[i] !== minIdx) { assignments[i] = minIdx; changed = true; }
    }
    if (!changed) break;
    
    // Update centroids
    const sums = centroids.map(() => [0, 0, 0]);
    const counts = new Array(centroids.length).fill(0);
    for (let i = 0; i < pixels.length; i++) {
      const c = assignments[i];
      sums[c][0] += pixels[i][0];
      sums[c][1] += pixels[i][1];
      sums[c][2] += pixels[i][2];
      counts[c]++;
    }
    for (let c = 0; c < centroids.length; c++) {
      if (counts[c] > 0) {
        centroids[c] = [
          Math.round(sums[c][0] / counts[c]),
          Math.round(sums[c][1] / counts[c]),
          Math.round(sums[c][2] / counts[c]),
        ];
      }
    }
  }
  
  // Count pixels per cluster
  const counts = new Array(centroids.length).fill(0);
  for (const a of assignments) counts[a]++;
  
  const total = pixels.length;
  const colors: ExtractedColor[] = centroids
    .map((c, i) => ({
      hex: rgbToHex(c[0], c[1], c[2]),
      rgb: [c[0], c[1], c[2]] as [number, number, number],
      percentage: Math.round((counts[i] / total) * 100),
    }))
    .filter(c => c.percentage > 0)
    .sort((a, b) => b.percentage - a.percentage);
  
  return colors;
}
