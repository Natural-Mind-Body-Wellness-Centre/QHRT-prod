import {
  BADGE_MAX_SOURCE_BYTES,
  BADGE_MAX_STORED_BYTES,
  BADGE_PIXEL_SIZE,
} from '@/lib/moduleBadges';
import { isAvatarMime } from '@/lib/userAvatar';

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not read that image.'));
    };
    image.src = url;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), type, quality);
  });
}

function drawContained(image: HTMLImageElement, size: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not process that image.');
  const scale = Math.min(size / image.naturalWidth, size / image.naturalHeight);
  const width = Math.max(1, Math.round(image.naturalWidth * scale));
  const height = Math.max(1, Math.round(image.naturalHeight * scale));
  ctx.clearRect(0, 0, size, size);
  ctx.drawImage(
    image,
    Math.floor((size - width) / 2),
    Math.floor((size - height) / 2),
    width,
    height
  );
  return canvas;
}

async function compressedBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
  const png = await canvasToBlob(canvas, 'image/png');
  if (png && png.size <= BADGE_MAX_STORED_BYTES) return png;

  let quality = 0.86;
  let webp = await canvasToBlob(canvas, 'image/webp', quality);
  while (webp && webp.size > BADGE_MAX_STORED_BYTES && quality > 0.45) {
    quality -= 0.1;
    webp = await canvasToBlob(canvas, 'image/webp', quality);
  }
  if (webp && webp.size <= BADGE_MAX_STORED_BYTES) return webp;
  return null;
}

/** Fit badge art inside a square and keep transparency when the file allows it. */
export async function resizeBadgeFile(file: File): Promise<Blob> {
  if (!isAvatarMime(file.type)) throw new Error('Use a JPEG, PNG, or WebP image.');
  if (file.size > BADGE_MAX_SOURCE_BYTES) throw new Error('That image is too large. Try a smaller image.');

  const image = await loadImage(file);
  if (image.naturalWidth < 1 || image.naturalHeight < 1) throw new Error('Could not read that image.');

  for (const size of [BADGE_PIXEL_SIZE, 256]) {
    const blob = await compressedBlob(drawContained(image, size));
    if (blob) return blob;
  }

  throw new Error('That image is too large. Try a smaller image.');
}
