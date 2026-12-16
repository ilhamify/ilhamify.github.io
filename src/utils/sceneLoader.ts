import { VisualSceneId } from '../types/studio';

export interface VisualSceneEngine {
  renderVisualScene: (
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    sceneId: VisualSceneId,
    progress: number,
    isAnimated: boolean
  ) => void;
}

let cachedEngine: VisualSceneEngine | null = null;
let enginePromise: Promise<VisualSceneEngine> | null = null;

export function getCachedVisualSceneEngine(): VisualSceneEngine | null {
  return cachedEngine;
}

export function loadVisualSceneEngine(): Promise<VisualSceneEngine> {
  if (cachedEngine) {
    return Promise.resolve(cachedEngine);
  }
  if (!enginePromise) {
    enginePromise = import('./visualScenes').then((mod) => {
      cachedEngine = { renderVisualScene: mod.renderVisualScene };
      return cachedEngine;
    });
  }
  return enginePromise;
}

const imageCache = new Map<string, HTMLImageElement>();
const pendingImageLoads = new Map<string, Promise<HTMLImageElement | null>>();

export function getCachedBackgroundImage(url: string | null | undefined): HTMLImageElement | null {
  if (!url) return null;
  return imageCache.get(url) ?? null;
}

export function loadBackgroundImageAsset(url: string | null | undefined): Promise<HTMLImageElement | null> {
  if (!url) return Promise.resolve(null);

  const existing = imageCache.get(url);
  if (existing) {
    return Promise.resolve(existing);
  }

  const inflight = pendingImageLoads.get(url);
  if (inflight) {
    return inflight;
  }

  const promise = new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    if (!url.startsWith('data:') && !url.startsWith('blob:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => {
      imageCache.set(url, img);
      pendingImageLoads.delete(url);
      resolve(img);
    };
    img.onerror = () => {
      pendingImageLoads.delete(url);
      resolve(null);
    };
    img.src = url;
  });

  pendingImageLoads.set(url, promise);
  return promise;
}

/**
 * গ্যালারি থেকে আপলোড করা বড় ছবিকে ক্যানভাস ও রিল এক্সপোর্টের উপযোগী মাপে (সর্বোচ্চ ১৯২০px)
 * ব্রাউজারেই হালকা করে নেয় যাতে মেমোরি ও রেন্ডারিং গতি ঠিক থাকে।
 */
export function downscaleGalleryImageFile(file: File, maxDimension = 1920): Promise<string> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      try {
        const w = img.naturalWidth || 1080;
        const h = img.naturalHeight || 1080;
        const scale = Math.min(1, maxDimension / Math.max(w, h));
        const targetW = Math.max(1, Math.round(w * scale));
        const targetH = Math.max(1, Math.round(h * scale));

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          reject(new Error('Canvas context unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
        URL.revokeObjectURL(objectUrl);
        resolve(dataUrl);
      } catch (err) {
        URL.revokeObjectURL(objectUrl);
        reject(err);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Image load failed'));
    };

    img.src = objectUrl;
  });
}
