export interface ParsedUrl {
  domain: string;
  subdomain: string;
  path: string;
  fullHost: string;
}

export function parseUrl(url: string): ParsedUrl {
  try {
    const urlObj = new URL(url);
    const hostParts = urlObj.hostname.split('.');

    let domain: string;
    let subdomain: string;

    if (hostParts.length >= 2) {
      domain = hostParts.slice(-2).join('.');
      subdomain = hostParts.slice(0, -2).join('.');
    } else {
      domain = urlObj.hostname;
      subdomain = '';
    }

    return {
      domain,
      subdomain,
      path: urlObj.pathname + urlObj.search,
      fullHost: urlObj.hostname,
    };
  } catch {
    return {
      domain: 'unknown',
      subdomain: '',
      path: '',
      fullHost: 'unknown',
    };
  }
}

export function getDomainColor(domain: string): string {
  let hash = 0;
  for (let i = 0; i < domain.length; i++) {
    hash = domain.charCodeAt(i) + ((hash << 5) - hash);
  }
  const hue = Math.abs(hash) % 360;
  return `hsl(${hue}, 70%, 50%)`;
}
