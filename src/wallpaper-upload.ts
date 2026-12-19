const MAX_DIMENSION = 2560;
const WEBP_QUALITY = 0.82;
const MAX_DATA_URL_BYTES = 2_500_000; // ~2.5 MB safety cap

export async function compressWallpaperFile(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Selected file is not an image.');
  }

  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, MAX_DIMENSION / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) {
      throw new Error('2D canvas context unavailable for image compression.');
    }

    ctx.drawImage(bitmap, 0, 0, width, height);

    let dataUrl = canvas.toDataURL('image/webp', WEBP_QUALITY);
    if (!dataUrl.startsWith('data:image/webp')) {
      dataUrl = canvas.toDataURL('image/jpeg', WEBP_QUALITY);
    }

    if (dataUrl.length > MAX_DATA_URL_BYTES) {
      throw new Error('Compressed image exceeds 2.5 MB limit. Choose a smaller image.');
    }

    return dataUrl;
  } finally {
    bitmap.close();
  }
}
