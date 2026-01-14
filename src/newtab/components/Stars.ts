export interface Star {
  x: number;
  y: number;
  size: number;
  brightness: number;
  twinkleSpeed: number;
  twinkleOffset: number;
  layer: number;
  baseX: number; // Original position for stable parallax
  baseY: number;
}

// Seeded random for consistent star positions
function seededRandom(seed: number): () => number {
  return () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };
}

let cachedStars: Star[] = [];
let cachedDimensions = { width: 0, height: 0 };

export function generateStars(width: number, height: number, count: number = 200): Star[] {
  // Only regenerate if dimensions changed significantly
  if (
    cachedStars.length > 0 &&
    Math.abs(cachedDimensions.width - width) < 50 &&
    Math.abs(cachedDimensions.height - height) < 50
  ) {
    // Just scale existing stars to new dimensions
    const scaleX = width / cachedDimensions.width;
    const scaleY = height / cachedDimensions.height;

    for (const star of cachedStars) {
      star.baseX = star.baseX * scaleX;
      star.baseY = star.baseY * scaleY;
      star.x = star.baseX;
      star.y = star.baseY;
    }
    cachedDimensions = { width, height };
    return cachedStars;
  }

  // Generate new stars with seeded random for consistency
  const random = seededRandom(42);
  const stars: Star[] = [];

  for (let i = 0; i < count; i++) {
    const layer = Math.floor(random() * 3);
    const x = random() * width;
    const y = random() * height;

    stars.push({
      x,
      y,
      baseX: x,
      baseY: y,
      size: 0.5 + random() * (layer === 2 ? 2 : layer === 1 ? 1.5 : 1),
      brightness: 0.3 + random() * 0.7,
      twinkleSpeed: 0.001 + random() * 0.002,
      twinkleOffset: random() * Math.PI * 2,
      layer,
    });
  }

  cachedStars = stars;
  cachedDimensions = { width, height };
  return stars;
}

export function drawStars(
  ctx: CanvasRenderingContext2D,
  stars: Star[],
  time: number,
  mouseX?: number,
  mouseY?: number,
  width?: number,
  height?: number
): void {
  for (const star of stars) {
    // Smooth twinkle effect
    const twinkle = Math.sin(time * star.twinkleSpeed + star.twinkleOffset);
    const alpha = star.brightness * (0.6 + twinkle * 0.4);

    // Subtle parallax offset based on mouse position
    let displayX = star.baseX;
    let displayY = star.baseY;

    if (mouseX !== undefined && mouseY !== undefined && width && height) {
      const parallaxStrength = (2 - star.layer) * 2;
      const offsetX = ((mouseX - width / 2) / width) * parallaxStrength;
      const offsetY = ((mouseY - height / 2) / height) * parallaxStrength;
      displayX = star.baseX + offsetX;
      displayY = star.baseY + offsetY;
    }

    // Smoothly update actual position
    star.x += (displayX - star.x) * 0.05;
    star.y += (displayY - star.y) * 0.05;

    // Draw star
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);

    // Color tint based on layer (distant = bluer, near = warmer)
    const r = star.layer === 2 ? 255 : star.layer === 1 ? 240 : 220;
    const g = star.layer === 2 ? 255 : star.layer === 1 ? 245 : 235;
    const b = 255;

    ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha})`;
    ctx.fill();

    // Add glow for brighter/larger stars
    if (star.size > 1.3 && star.brightness > 0.65) {
      const glowGradient = ctx.createRadialGradient(
        star.x, star.y, 0,
        star.x, star.y, star.size * 4
      );
      glowGradient.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${alpha * 0.4})`);
      glowGradient.addColorStop(0.5, `rgba(${r}, ${g}, ${b}, ${alpha * 0.1})`);
      glowGradient.addColorStop(1, 'transparent');

      ctx.beginPath();
      ctx.arc(star.x, star.y, star.size * 4, 0, Math.PI * 2);
      ctx.fillStyle = glowGradient;
      ctx.fill();
    }
  }
}
