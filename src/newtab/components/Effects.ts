// Visual effects: Shooting stars, Supernovas, Nebulas, Asteroids

export interface ShootingStar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  trail: Array<{ x: number; y: number; alpha: number }>;
  life: number;
  maxLife: number;
  isSupernova: boolean;
}

export interface SupernovaParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
}

export interface Supernova {
  x: number;
  y: number;
  particles: SupernovaParticle[];
  shockwaveRadius: number;
  shockwaveAlpha: number;
  color: string;
  life: number;
}

export interface Nebula {
  x: number;
  y: number;
  radius: number;
  color1: string;
  color2: string;
  rotation: number;
  rotationSpeed: number;
  driftX: number;
  driftY: number;
  alpha: number;
}

export interface Asteroid {
  angle: number;
  orbitRadius: number;
  orbitSpeed: number;
  size: number;
  rotation: number;
  rotationSpeed: number;
  shape: number[]; // Random polygon points
}

// Generate nebula clouds
export function generateNebulas(width: number, height: number, count: number = 4): Nebula[] {
  const nebulas: Nebula[] = [];
  const colors = [
    ['rgba(100, 50, 150, 0.15)', 'rgba(50, 100, 180, 0.1)'],
    ['rgba(150, 50, 100, 0.12)', 'rgba(180, 100, 50, 0.08)'],
    ['rgba(50, 150, 100, 0.1)', 'rgba(100, 180, 150, 0.08)'],
    ['rgba(80, 80, 180, 0.12)', 'rgba(150, 80, 180, 0.1)'],
  ];

  for (let i = 0; i < count; i++) {
    const colorPair = colors[i % colors.length];
    nebulas.push({
      x: Math.random() * width,
      y: Math.random() * (height - 150),
      radius: 150 + Math.random() * 200,
      color1: colorPair[0],
      color2: colorPair[1],
      rotation: Math.random() * Math.PI * 2,
      rotationSpeed: (Math.random() - 0.5) * 0.0001,
      driftX: (Math.random() - 0.5) * 0.02,
      driftY: (Math.random() - 0.5) * 0.02,
      alpha: 0.6 + Math.random() * 0.4,
    });
  }

  return nebulas;
}

// Generate asteroid field
export function generateAsteroids(count: number = 30): Asteroid[] {
  const asteroids: Asteroid[] = [];

  for (let i = 0; i < count; i++) {
    // Generate random polygon shape
    const points = 5 + Math.floor(Math.random() * 4);
    const shape: number[] = [];
    for (let j = 0; j < points; j++) {
      shape.push(0.6 + Math.random() * 0.4); // Radius variation
    }

    asteroids.push({
      angle: Math.random() * Math.PI * 2,
      orbitRadius: 120 + Math.random() * 180, // Between sun and outer planets
      orbitSpeed: 0.02 + Math.random() * 0.03,
      size: 2 + Math.random() * 4,
      rotation: Math.random() * Math.PI * 2,
      rotationSpeed: (Math.random() - 0.5) * 0.02,
      shape,
    });
  }

  return asteroids;
}

// Create shooting star from closed tab
export function createShootingStar(
  x: number,
  y: number,
  color: string,
  isSupernova: boolean = false
): ShootingStar {
  const angle = Math.random() * Math.PI * 2;
  const speed = isSupernova ? 2 : 8 + Math.random() * 6;

  return {
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    size: isSupernova ? 3 : 4 + Math.random() * 3,
    color,
    trail: [],
    life: isSupernova ? 30 : 60 + Math.random() * 40,
    maxLife: isSupernova ? 30 : 100,
    isSupernova,
  };
}

// Create supernova explosion
export function createSupernova(x: number, y: number, color: string): Supernova {
  const particles: SupernovaParticle[] = [];
  const particleCount = 40 + Math.floor(Math.random() * 20);

  for (let i = 0; i < particleCount; i++) {
    const angle = (i / particleCount) * Math.PI * 2 + Math.random() * 0.5;
    const speed = 2 + Math.random() * 6;

    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: 2 + Math.random() * 4,
      color,
      alpha: 1,
      life: 40 + Math.random() * 30,
    });
  }

  return {
    x,
    y,
    particles,
    shockwaveRadius: 0,
    shockwaveAlpha: 0.8,
    color,
    life: 80,
  };
}

// Update and draw nebulas
export function drawNebulas(
  ctx: CanvasRenderingContext2D,
  nebulas: Nebula[],
  width: number,
  height: number,
  deltaTime: number
): void {
  for (const nebula of nebulas) {
    // Drift movement
    nebula.x += nebula.driftX * deltaTime;
    nebula.y += nebula.driftY * deltaTime;
    nebula.rotation += nebula.rotationSpeed * deltaTime;

    // Wrap around screen
    if (nebula.x < -nebula.radius) nebula.x = width + nebula.radius;
    if (nebula.x > width + nebula.radius) nebula.x = -nebula.radius;
    if (nebula.y < -nebula.radius) nebula.y = height + nebula.radius;
    if (nebula.y > height + nebula.radius) nebula.y = -nebula.radius;

    ctx.save();
    ctx.translate(nebula.x, nebula.y);
    ctx.rotate(nebula.rotation);

    // Draw multiple layered gradients for cloud effect
    for (let i = 0; i < 3; i++) {
      const layerRadius = nebula.radius * (1 - i * 0.25);
      const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, layerRadius);
      gradient.addColorStop(0, nebula.color1);
      gradient.addColorStop(0.5, nebula.color2);
      gradient.addColorStop(1, 'transparent');

      ctx.globalAlpha = nebula.alpha * (1 - i * 0.3);
      ctx.beginPath();
      ctx.ellipse(0, 0, layerRadius, layerRadius * 0.6, i * 0.3, 0, Math.PI * 2);
      ctx.fillStyle = gradient;
      ctx.fill();
    }

    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

// Update and draw asteroids
export function drawAsteroids(
  ctx: CanvasRenderingContext2D,
  asteroids: Asteroid[],
  sunX: number,
  sunY: number,
  deltaTime: number
): void {
  for (const asteroid of asteroids) {
    // Update orbit
    asteroid.angle += asteroid.orbitSpeed * deltaTime * 0.001;
    asteroid.rotation += asteroid.rotationSpeed * deltaTime;

    const x = sunX + Math.cos(asteroid.angle) * asteroid.orbitRadius;
    const y = sunY + Math.sin(asteroid.angle) * asteroid.orbitRadius;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(asteroid.rotation);

    // Draw irregular polygon
    ctx.beginPath();
    const points = asteroid.shape.length;
    for (let i = 0; i < points; i++) {
      const angle = (i / points) * Math.PI * 2;
      const r = asteroid.size * asteroid.shape[i];
      const px = Math.cos(angle) * r;
      const py = Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();

    ctx.fillStyle = '#4a4a5a';
    ctx.fill();
    ctx.strokeStyle = '#3a3a4a';
    ctx.lineWidth = 0.5;
    ctx.stroke();

    ctx.restore();
  }
}

// Update and draw shooting stars
export function updateShootingStars(
  stars: ShootingStar[],
  deltaTime: number
): ShootingStar[] {
  return stars.filter(star => {
    star.life -= deltaTime * 0.1;

    // Add to trail
    star.trail.unshift({ x: star.x, y: star.y, alpha: star.life / star.maxLife });
    if (star.trail.length > 20) star.trail.pop();

    // Update position
    star.x += star.vx * deltaTime * 0.1;
    star.y += star.vy * deltaTime * 0.1;

    // Gravity pull (slight curve)
    star.vy += 0.02 * deltaTime * 0.1;

    return star.life > 0;
  });
}

export function drawShootingStars(
  ctx: CanvasRenderingContext2D,
  stars: ShootingStar[]
): void {
  for (const star of stars) {
    // Draw trail
    for (let i = 1; i < star.trail.length; i++) {
      const point = star.trail[i];
      const prevPoint = star.trail[i - 1];
      const progress = i / star.trail.length;

      ctx.beginPath();
      ctx.moveTo(prevPoint.x, prevPoint.y);
      ctx.lineTo(point.x, point.y);
      ctx.strokeStyle = star.color.replace(')', `, ${point.alpha * (1 - progress)})`).replace('hsl', 'hsla');
      ctx.lineWidth = star.size * (1 - progress);
      ctx.lineCap = 'round';
      ctx.stroke();
    }

    // Draw head
    const alpha = star.life / star.maxLife;
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);

    const gradient = ctx.createRadialGradient(star.x, star.y, 0, star.x, star.y, star.size * 2);
    gradient.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
    gradient.addColorStop(0.3, star.color.replace(')', `, ${alpha})`).replace('hsl', 'hsla'));
    gradient.addColorStop(1, 'transparent');

    ctx.fillStyle = gradient;
    ctx.fill();
  }
}

// Update and draw supernovas
export function updateSupernovas(supernovas: Supernova[], deltaTime: number): Supernova[] {
  return supernovas.filter(supernova => {
    supernova.life -= deltaTime * 0.1;
    supernova.shockwaveRadius += deltaTime * 0.5;
    supernova.shockwaveAlpha = Math.max(0, supernova.shockwaveAlpha - deltaTime * 0.01);

    // Update particles
    for (const particle of supernova.particles) {
      particle.x += particle.vx * deltaTime * 0.1;
      particle.y += particle.vy * deltaTime * 0.1;
      particle.vx *= 0.98;
      particle.vy *= 0.98;
      particle.alpha = Math.max(0, particle.alpha - deltaTime * 0.015);
      particle.life -= deltaTime * 0.1;
    }

    supernova.particles = supernova.particles.filter(p => p.life > 0);

    return supernova.life > 0;
  });
}

export function drawSupernovas(ctx: CanvasRenderingContext2D, supernovas: Supernova[]): void {
  for (const supernova of supernovas) {
    // Draw shockwave
    if (supernova.shockwaveAlpha > 0) {
      ctx.beginPath();
      ctx.arc(supernova.x, supernova.y, supernova.shockwaveRadius, 0, Math.PI * 2);
      ctx.strokeStyle = supernova.color.replace(')', `, ${supernova.shockwaveAlpha * 0.5})`).replace('hsl', 'hsla');
      ctx.lineWidth = 3;
      ctx.stroke();

      // Inner glow
      const glowGradient = ctx.createRadialGradient(
        supernova.x, supernova.y, 0,
        supernova.x, supernova.y, supernova.shockwaveRadius
      );
      glowGradient.addColorStop(0, supernova.color.replace(')', `, ${supernova.shockwaveAlpha * 0.3})`).replace('hsl', 'hsla'));
      glowGradient.addColorStop(1, 'transparent');
      ctx.fillStyle = glowGradient;
      ctx.fill();
    }

    // Draw particles
    for (const particle of supernova.particles) {
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);

      const gradient = ctx.createRadialGradient(
        particle.x, particle.y, 0,
        particle.x, particle.y, particle.size
      );
      gradient.addColorStop(0, `rgba(255, 255, 255, ${particle.alpha})`);
      gradient.addColorStop(0.5, particle.color.replace(')', `, ${particle.alpha})`).replace('hsl', 'hsla'));
      gradient.addColorStop(1, 'transparent');

      ctx.fillStyle = gradient;
      ctx.fill();
    }
  }
}
