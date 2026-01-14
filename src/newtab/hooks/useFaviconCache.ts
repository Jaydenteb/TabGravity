interface CacheEntry {
  img: HTMLImageElement;
  loaded: boolean;
  failed: boolean;
}

const faviconCache = new Map<string, CacheEntry>();

export function preloadFavicon(url: string | undefined): void {
  if (!url || faviconCache.has(url)) return;

  const img = new Image();
  const entry: CacheEntry = { img, loaded: false, failed: false };
  faviconCache.set(url, entry);

  img.onload = () => {
    entry.loaded = true;
  };

  img.onerror = () => {
    entry.failed = true;
  };

  // Don't use crossOrigin for chrome-extension favicons
  img.src = url;
}

export function getFavicon(url: string | undefined): HTMLImageElement | null {
  if (!url) return null;
  const entry = faviconCache.get(url);
  if (entry && entry.loaded && !entry.failed) {
    return entry.img;
  }
  return null;
}

export function preloadAllFavicons(urls: (string | undefined)[]): void {
  urls.forEach(preloadFavicon);
}

export function isFaviconLoaded(url: string | undefined): boolean {
  if (!url) return false;
  const entry = faviconCache.get(url);
  return entry?.loaded === true && !entry.failed;
}
