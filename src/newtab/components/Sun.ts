export function drawSun(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number
): void {
  const baseRadius = 35;
  const pulseAmount = 5;
  const pulseSpeed = 0.002;
  const radius = baseRadius + Math.sin(time * pulseSpeed) * pulseAmount;

  // Outer corona glow
  const coronaGradient = ctx.createRadialGradient(x, y, radius, x, y, radius * 3);
  coronaGradient.addColorStop(0, 'rgba(255, 200, 100, 0.3)');
  coronaGradient.addColorStop(0.5, 'rgba(255, 150, 50, 0.1)');
  coronaGradient.addColorStop(1, 'transparent');

  ctx.beginPath();
  ctx.arc(x, y, radius * 3, 0, Math.PI * 2);
  ctx.fillStyle = coronaGradient;
  ctx.fill();

  // Inner glow
  const innerGlow = ctx.createRadialGradient(x, y, 0, x, y, radius * 1.5);
  innerGlow.addColorStop(0, 'rgba(255, 220, 150, 0.5)');
  innerGlow.addColorStop(0.7, 'rgba(255, 180, 80, 0.2)');
  innerGlow.addColorStop(1, 'transparent');

  ctx.beginPath();
  ctx.arc(x, y, radius * 1.5, 0, Math.PI * 2);
  ctx.fillStyle = innerGlow;
  ctx.fill();

  // Main sun body
  const sunGradient = ctx.createRadialGradient(
    x - radius * 0.3,
    y - radius * 0.3,
    0,
    x,
    y,
    radius
  );
  sunGradient.addColorStop(0, '#fffef0');
  sunGradient.addColorStop(0.3, '#ffee88');
  sunGradient.addColorStop(0.6, '#ffcc44');
  sunGradient.addColorStop(1, '#ff9922');

  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = sunGradient;
  ctx.fill();

  // Surface detail (subtle spots)
  const spotAngle = time * 0.0005;
  for (let i = 0; i < 3; i++) {
    const angle = spotAngle + (i * Math.PI * 2) / 3;
    const spotX = x + Math.cos(angle) * radius * 0.5;
    const spotY = y + Math.sin(angle) * radius * 0.5;
    const spotRadius = radius * 0.15;

    ctx.beginPath();
    ctx.arc(spotX, spotY, spotRadius, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 200, 100, 0.3)';
    ctx.fill();
  }
}
