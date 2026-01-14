export interface BlackHoleParticle {
  angle: number;
  radius: number;
  speed: number;
  size: number;
  alpha: number;
}

export function generateBlackHoleParticles(count: number = 50): BlackHoleParticle[] {
  const particles: BlackHoleParticle[] = [];

  for (let i = 0; i < count; i++) {
    particles.push({
      angle: Math.random() * Math.PI * 2,
      radius: 50 + Math.random() * 150,
      speed: 0.5 + Math.random() * 1.5,
      size: 1 + Math.random() * 2,
      alpha: 0.3 + Math.random() * 0.5,
    });
  }

  return particles;
}

export function updateBlackHoleParticles(
  particles: BlackHoleParticle[],
  deltaTime: number
): void {
  for (const particle of particles) {
    // Spiral inward
    particle.angle += (particle.speed * deltaTime) / particle.radius;
    particle.radius -= deltaTime * 0.02;

    // Reset when reaching center
    if (particle.radius < 20) {
      particle.radius = 50 + Math.random() * 150;
      particle.angle = Math.random() * Math.PI * 2;
    }
  }
}

export function drawBlackHole(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number,
  particles: BlackHoleParticle[]
): void {
  const baseRadius = 40;

  // Outer accretion disk glow
  for (let i = 4; i >= 0; i--) {
    const diskRadius = baseRadius + i * 40;
    const rotation = time * 0.0003 * (i + 1);

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);

    // Spiral arms
    const armGradient = ctx.createConicGradient(0, 0, 0);
    armGradient.addColorStop(0, `rgba(100, 50, 150, ${0.15 - i * 0.02})`);
    armGradient.addColorStop(0.25, `rgba(150, 50, 200, ${0.2 - i * 0.03})`);
    armGradient.addColorStop(0.5, `rgba(100, 50, 150, ${0.15 - i * 0.02})`);
    armGradient.addColorStop(0.75, `rgba(150, 50, 200, ${0.2 - i * 0.03})`);
    armGradient.addColorStop(1, `rgba(100, 50, 150, ${0.15 - i * 0.02})`);

    ctx.beginPath();
    ctx.arc(0, 0, diskRadius, 0, Math.PI * 2);
    ctx.fillStyle = armGradient;
    ctx.fill();

    ctx.restore();
  }

  // Event horizon glow ring
  const ringGradient = ctx.createRadialGradient(x, y, baseRadius - 10, x, y, baseRadius + 20);
  ringGradient.addColorStop(0, 'rgba(200, 100, 255, 0.5)');
  ringGradient.addColorStop(0.5, 'rgba(150, 50, 200, 0.3)');
  ringGradient.addColorStop(1, 'transparent');

  ctx.beginPath();
  ctx.arc(x, y, baseRadius + 20, 0, Math.PI * 2);
  ctx.fillStyle = ringGradient;
  ctx.fill();

  // Black center
  const centerGradient = ctx.createRadialGradient(x, y, 0, x, y, baseRadius);
  centerGradient.addColorStop(0, '#000000');
  centerGradient.addColorStop(0.7, '#050510');
  centerGradient.addColorStop(1, 'rgba(30, 10, 50, 0.8)');

  ctx.beginPath();
  ctx.arc(x, y, baseRadius, 0, Math.PI * 2);
  ctx.fillStyle = centerGradient;
  ctx.fill();

  // Draw particles being sucked in
  for (const particle of particles) {
    const px = x + Math.cos(particle.angle) * particle.radius;
    const py = y + Math.sin(particle.angle) * particle.radius * 0.4; // Flatten for disk effect

    ctx.beginPath();
    ctx.arc(px, py, particle.size, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(200, 150, 255, ${particle.alpha * (particle.radius / 200)})`;
    ctx.fill();
  }

  // Inner glow pulse
  const pulseAlpha = 0.3 + Math.sin(time * 0.003) * 0.1;
  const innerGlow = ctx.createRadialGradient(x, y, 0, x, y, baseRadius * 0.8);
  innerGlow.addColorStop(0, `rgba(100, 0, 150, ${pulseAlpha})`);
  innerGlow.addColorStop(1, 'transparent');

  ctx.beginPath();
  ctx.arc(x, y, baseRadius * 0.8, 0, Math.PI * 2);
  ctx.fillStyle = innerGlow;
  ctx.fill();
}
