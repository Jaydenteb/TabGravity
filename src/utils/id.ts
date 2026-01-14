export function generateStableId(url: string, createdAt: number): string {
  const input = `${url}:${createdAt}`;
  return hashString(input);
}

export function generateSessionId(): string {
  return `session_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
}

export function generatePlanetId(): string {
  return `planet_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
}

function hashString(str: string): string {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return `tab_${Math.abs(hash).toString(36)}`;
}
