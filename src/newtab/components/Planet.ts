export interface PlanetStyle {
  baseColor: string;
  isBlackHoleTab: boolean;
  hasRings: boolean;
  isHovered: boolean;
  mass: number;
  maxMass: number;
}

function parseHsl(color: string): { h: number; s: number; l: number } | null {
  const match = color.match(/hsl\((\d+),\s*(\d+)%,\s*(\d+)%\)/);
  if (!match) return null;
  return {
    h: parseInt(match[1], 10),
    s: parseInt(match[2], 10),
    l: parseInt(match[3], 10),
  };
}

export function drawPlanet(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  style: PlanetStyle,
  time: number
): void {
  const hsl = parseHsl(style.baseColor);
  const baseH = hsl?.h ?? 200;
  const baseS = hsl?.s ?? 70;
  const baseL = hsl?.l ?? 50;

  // Atmospheric glow (outer)
  if (!style.isBlackHoleTab) {
    const atmosRadius = radius * 1.4;
    const atmosGradient = ctx.createRadialGradient(x, y, radius * 0.9, x, y, atmosRadius);
    atmosGradient.addColorStop(0, `hsla(${baseH}, ${baseS}%, ${baseL + 20}%, 0.3)`);
    atmosGradient.addColorStop(0.5, `hsla(${baseH}, ${baseS}%, ${baseL + 10}%, 0.15)`);
    atmosGradient.addColorStop(1, 'transparent');

    ctx.beginPath();
    ctx.arc(x, y, atmosRadius, 0, Math.PI * 2);
    ctx.fillStyle = atmosGradient;
    ctx.fill();
  }

  // Hover glow
  if (style.isHovered) {
    const hoverGlow = ctx.createRadialGradient(x, y, radius, x, y, radius * 1.6);
    hoverGlow.addColorStop(0, `hsla(${baseH}, ${baseS}%, 70%, 0.4)`);
    hoverGlow.addColorStop(1, 'transparent');

    ctx.beginPath();
    ctx.arc(x, y, radius * 1.6, 0, Math.PI * 2);
    ctx.fillStyle = hoverGlow;
    ctx.fill();
  }

  // Planet base with 3D gradient
  const lightOffsetX = -radius * 0.35;
  const lightOffsetY = -radius * 0.35;

  const bodyGradient = ctx.createRadialGradient(
    x + lightOffsetX,
    y + lightOffsetY,
    0,
    x,
    y,
    radius
  );

  if (style.isBlackHoleTab) {
    bodyGradient.addColorStop(0, '#666');
    bodyGradient.addColorStop(0.5, '#444');
    bodyGradient.addColorStop(1, '#1a1a1a');
  } else {
    bodyGradient.addColorStop(0, `hsl(${baseH}, ${Math.min(baseS + 10, 100)}%, ${Math.min(baseL + 25, 90)}%)`);
    bodyGradient.addColorStop(0.3, `hsl(${baseH}, ${baseS}%, ${baseL + 10}%)`);
    bodyGradient.addColorStop(0.7, `hsl(${baseH}, ${baseS}%, ${baseL - 5}%)`);
    bodyGradient.addColorStop(1, `hsl(${baseH}, ${Math.max(baseS - 10, 0)}%, ${Math.max(baseL - 25, 10)}%)`);
  }

  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = bodyGradient;
  ctx.fill();

  // Surface bands (horizontal stripes for gas giant look)
  if (!style.isBlackHoleTab && radius > 15) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.clip();

    const bandCount = Math.floor(radius / 8);
    for (let i = 0; i < bandCount; i++) {
      const bandY = y - radius + (i / bandCount) * radius * 2;
      const bandHeight = (radius * 2) / bandCount;
      const bandAlpha = (i % 2 === 0) ? 0.08 : 0.04;
      const bandLightness = (i % 2 === 0) ? baseL + 5 : baseL - 5;

      ctx.fillStyle = `hsla(${baseH}, ${baseS}%, ${bandLightness}%, ${bandAlpha})`;
      ctx.fillRect(x - radius, bandY, radius * 2, bandHeight);
    }

    ctx.restore();
  }

  // Surface details (spots/storms)
  if (!style.isBlackHoleTab && radius > 20) {
    const spotCount = Math.min(3, Math.floor(style.mass / style.maxMass * 4));
    const spotSeed = Math.floor(baseH * baseS);

    for (let i = 0; i < spotCount; i++) {
      const angle = (spotSeed + i * 137.5 + time * 0.0001) % 360 * (Math.PI / 180);
      const dist = radius * (0.3 + ((spotSeed * (i + 1)) % 40) / 100);
      const spotX = x + Math.cos(angle) * dist;
      const spotY = y + Math.sin(angle) * dist * 0.6; // Flatten for perspective
      const spotRadius = radius * (0.1 + ((spotSeed * i) % 10) / 100);

      // Only draw if spot is on visible hemisphere
      const dx = spotX - x;
      const dy = spotY - y;
      if (dx * dx + dy * dy < radius * radius * 0.8) {
        ctx.beginPath();
        ctx.arc(spotX, spotY, spotRadius, 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${(baseH + 20) % 360}, ${baseS}%, ${baseL - 15}%, 0.25)`;
        ctx.fill();
      }
    }
  }

  // Specular highlight (shine)
  const highlightGradient = ctx.createRadialGradient(
    x + lightOffsetX * 0.8,
    y + lightOffsetY * 0.8,
    0,
    x + lightOffsetX * 0.5,
    y + lightOffsetY * 0.5,
    radius * 0.5
  );
  highlightGradient.addColorStop(0, 'rgba(255, 255, 255, 0.3)');
  highlightGradient.addColorStop(0.5, 'rgba(255, 255, 255, 0.1)');
  highlightGradient.addColorStop(1, 'transparent');

  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = highlightGradient;
  ctx.fill();

  // Edge definition
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.strokeStyle = style.isHovered
    ? 'rgba(255, 255, 255, 0.8)'
    : style.isBlackHoleTab
      ? 'rgba(100, 70, 130, 0.3)'
      : `hsla(${baseH}, ${baseS}%, ${baseL - 20}%, 0.4)`;
  ctx.lineWidth = style.isHovered ? 2 : 1;
  ctx.stroke();

  // Planet rings for hub tabs
  if (style.hasRings && !style.isBlackHoleTab) {
    drawPlanetRings(ctx, x, y, radius, baseH, baseS, baseL, time);
  }
}

function drawPlanetRings(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  h: number,
  s: number,
  l: number,
  time: number
): void {
  const ringInner = radius * 1.3;
  const ringOuter = radius * 2.0;
  const tilt = 0.25;
  const rotation = time * 0.0001;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);

  // Ring shadow on planet (back half)
  ctx.beginPath();
  ctx.ellipse(0, 0, ringOuter, ringOuter * tilt, 0, Math.PI * 0.1, Math.PI * 0.9);
  ctx.strokeStyle = `hsla(${h}, ${s}%, ${l - 20}%, 0.15)`;
  ctx.lineWidth = (ringOuter - ringInner) * 0.8;
  ctx.stroke();

  // Main ring (front half) - draw after planet in z-order
  // Multiple ring bands
  for (let i = 0; i < 3; i++) {
    const innerR = ringInner + i * (ringOuter - ringInner) / 3;
    const outerR = ringInner + (i + 1) * (ringOuter - ringInner) / 3;
    const midR = (innerR + outerR) / 2;

    ctx.beginPath();
    ctx.ellipse(0, 0, midR, midR * tilt, 0, -Math.PI * 0.1, Math.PI * 1.1);
    ctx.strokeStyle = `hsla(${h}, ${s - 10}%, ${l + (i * 5)}%, ${0.35 - i * 0.08})`;
    ctx.lineWidth = (outerR - innerR) * 0.7;
    ctx.stroke();
  }

  ctx.restore();
}
