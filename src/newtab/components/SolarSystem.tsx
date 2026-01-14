import { useRef, useEffect, useCallback, useState } from 'preact/hooks';
import type { GravityTab, GravityConfig, ViewMode } from '../../shared/types';
import { getDomainColor } from '../../utils/domain';
import { preloadAllFavicons, getFavicon } from '../hooks/useFaviconCache';
import { drawSun } from './Sun';
import { generateStars, drawStars, type Star } from './Stars';
import { generateBlackHoleParticles, updateBlackHoleParticles, drawBlackHole, type BlackHoleParticle } from './BlackHole';
import { drawPlanet } from './Planet';
import {
  generateNebulas,
  generateAsteroids,
  drawNebulas,
  drawAsteroids,
  createShootingStar,
  createSupernova,
  updateShootingStars,
  drawShootingStars,
  updateSupernovas,
  drawSupernovas,
  type Nebula,
  type Asteroid,
  type ShootingStar,
  type Supernova,
} from './Effects';

interface Props {
  tabs: GravityTab[];
  config: GravityConfig;
  viewMode: ViewMode;
  constellations?: Constellation[];
  onTabClose?: (tab: GravityTab, x: number, y: number) => void;
  onCreateConstellation?: (tabIds: string[]) => void;
}

interface Constellation {
  id: string;
  name: string;
  color: string;
  tabIds: string[];
}

interface TabCircle {
  tab: GravityTab;
  x: number;
  y: number;
  radius: number;
  color: string;
  orbitAngle: number;
  orbitRadius: number;
  orbitSpeed: number;
  trail: Array<{ x: number; y: number }>;
  isBlackHoleTab: boolean;
  blackHoleAngle: number;
  blackHoleRadius: number;
  maxMass: number;
}

const MIN_RADIUS = 12;
const MAX_RADIUS = 45;
const SUN_SAFE_ZONE = 80;
const BLACK_HOLE_Y_OFFSET = 100;
const TRAIL_LENGTH = 15;

function hashCode(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash) + str.charCodeAt(i);
    hash = hash & hash;
  }
  return Math.abs(hash);
}

export function SolarSystem({ tabs, config, viewMode, constellations = [], onTabClose, onCreateConstellation }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const circlesRef = useRef<TabCircle[]>([]);
  const starsRef = useRef<Star[]>([]);
  const blackHoleParticlesRef = useRef<BlackHoleParticle[]>([]);
  const nebulasRef = useRef<Nebula[]>([]);
  const asteroidsRef = useRef<Asteroid[]>([]);
  const shootingStarsRef = useRef<ShootingStar[]>([]);
  const supernovasRef = useRef<Supernova[]>([]);
  const hoveredTabRef = useRef<GravityTab | null>(null);
  const animationRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);
  const mouseRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const viewModeRef = useRef<ViewMode>(viewMode);
  const constellationsRef = useRef<Constellation[]>(constellations);

  // Drag state for constellation creation
  const [dragState, setDragState] = useState<{
    isDragging: boolean;
    startTab: GravityTab | null;
    currentX: number;
    currentY: number;
    nearbyTabs: GravityTab[];
  }>({
    isDragging: false,
    startTab: null,
    currentX: 0,
    currentY: 0,
    nearbyTabs: [],
  });
  const dragStateRef = useRef(dragState);

  // Keep drag state ref in sync
  useEffect(() => {
    dragStateRef.current = dragState;
  }, [dragState]);

  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    tab: GravityTab;
  } | null>(null);

  // Keep constellations ref in sync
  useEffect(() => {
    constellationsRef.current = constellations;
  }, [constellations]);

  // Keep viewMode ref in sync
  useEffect(() => {
    viewModeRef.current = viewMode;
  }, [viewMode]);

  // Find duplicate URLs for duplicate view mode
  const getDuplicateUrls = useCallback((): Set<string> => {
    const urlCounts = new Map<string, number>();
    for (const tab of tabs) {
      const count = urlCounts.get(tab.url) || 0;
      urlCounts.set(tab.url, count + 1);
    }
    const duplicates = new Set<string>();
    for (const [url, count] of urlCounts) {
      if (count > 1) duplicates.add(url);
    }
    return duplicates;
  }, [tabs]);

  // Calculate tab age for age view mode (returns 0-1, where 0 is newest, 1 is oldest)
  const getTabAgeRatio = useCallback((tab: GravityTab): number => {
    const now = Date.now();
    const maxAge = 7 * 24 * 60 * 60 * 1000; // 7 days
    const age = now - tab.createdAt;
    return Math.min(age / maxAge, 1);
  }, []);

  // Calculate heatmap intensity (based on active time)
  const getHeatmapIntensity = useCallback((tab: GravityTab, maxActiveMs: number): number => {
    if (maxActiveMs === 0) return 0;
    return Math.min(tab.totalActiveMs / maxActiveMs, 1);
  }, []);

  // Preload favicons when tabs change
  useEffect(() => {
    preloadAllFavicons(tabs.map(t => t.faviconUrl));
  }, [tabs]);

  const massToRadius = useCallback((mass: number, maxMass: number): number => {
    if (maxMass === 0) return MIN_RADIUS;
    const ratio = Math.min(mass / maxMass, 1);
    return MIN_RADIUS + (MAX_RADIUS - MIN_RADIUS) * Math.sqrt(ratio);
  }, []);

  const initializeCircles = useCallback((width: number, height: number): TabCircle[] => {
    if (tabs.length === 0) return [];

    const maxMass = Math.max(...tabs.map(t => t.mass), 1);
    const sortedTabs = [...tabs].sort((a, b) => b.mass - a.mass);

    const domainGroups = new Map<string, GravityTab[]>();
    for (const tab of sortedTabs) {
      const group = domainGroups.get(tab.domain) || [];
      group.push(tab);
      domainGroups.set(tab.domain, group);
    }

    const circles: TabCircle[] = [];
    const sunX = width / 2;
    const sunY = (height - BLACK_HOLE_Y_OFFSET) / 2;
    const maxOrbitRadius = Math.min(width, height) * 0.4;

    let domainIndex = 0;

    for (const [domain, domainTabs] of domainGroups) {
      const domainAngle = (domainIndex / domainGroups.size) * Math.PI * 2;
      const color = getDomainColor(domain);

      domainTabs.forEach((tab, tabIndex) => {
        const radius = massToRadius(tab.mass, maxMass);
        const isBlackHoleTab = tab.mass < config.archiveThreshold;

        const existingCircle = circlesRef.current.find(c => c.tab.stableId === tab.stableId);

        let orbitRadius: number;
        let orbitAngle: number;
        let orbitSpeed: number;

        if (isBlackHoleTab) {
          const hash = hashCode(tab.stableId);
          orbitAngle = existingCircle?.blackHoleAngle ?? (hash % 1000) / 1000 * Math.PI * 2;
          orbitRadius = existingCircle?.blackHoleRadius ?? 60 + (hash % 100);
          orbitSpeed = 0.3 + (hash % 100) / 200;
        } else {
          const massRatio = tab.mass / maxMass;
          orbitRadius = SUN_SAFE_ZONE + (1 - massRatio) * (maxOrbitRadius - SUN_SAFE_ZONE);
          orbitAngle = existingCircle?.orbitAngle ?? (domainAngle + tabIndex * 0.3);
          orbitSpeed = 0.15 / Math.sqrt(orbitRadius / 100);
        }

        const targetX = isBlackHoleTab
          ? sunX
          : sunX + Math.cos(orbitAngle) * orbitRadius;
        const targetY = isBlackHoleTab
          ? height - BLACK_HOLE_Y_OFFSET
          : sunY + Math.sin(orbitAngle) * orbitRadius;

        circles.push({
          tab,
          x: existingCircle?.x ?? targetX,
          y: existingCircle?.y ?? targetY,
          radius,
          color,
          orbitAngle,
          orbitRadius,
          orbitSpeed,
          trail: existingCircle?.trail ?? [],
          isBlackHoleTab,
          blackHoleAngle: orbitAngle,
          blackHoleRadius: orbitRadius,
          maxMass,
        });
      });

      domainIndex++;
    }

    return circles;
  }, [tabs, config.archiveThreshold, massToRadius]);

  const draw = useCallback((
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    deltaTime: number,
    time: number
  ) => {
    const sunX = width / 2;
    const sunY = (height - BLACK_HOLE_Y_OFFSET) / 2;
    const blackHoleX = width / 2;
    const blackHoleY = height - BLACK_HOLE_Y_OFFSET;
    const currentViewMode = viewModeRef.current;

    // Clear with space background
    ctx.fillStyle = '#050510';
    ctx.fillRect(0, 0, width, height);

    // Draw nebulas (behind stars)
    drawNebulas(ctx, nebulasRef.current, width, height, deltaTime);

    // Draw stars
    drawStars(ctx, starsRef.current, time, mouseRef.current.x, mouseRef.current.y, width, height);

    // Update and draw black hole
    updateBlackHoleParticles(blackHoleParticlesRef.current, deltaTime);
    drawBlackHole(ctx, blackHoleX, blackHoleY, time, blackHoleParticlesRef.current);

    // Draw asteroids
    drawAsteroids(ctx, asteroidsRef.current, sunX, sunY, deltaTime);

    // Draw orbit paths (subtle)
    const drawnOrbits = new Set<number>();
    for (const circle of circlesRef.current) {
      if (circle.isBlackHoleTab) continue;
      const roundedRadius = Math.round(circle.orbitRadius / 20) * 20;
      if (!drawnOrbits.has(roundedRadius)) {
        drawnOrbits.add(roundedRadius);
        ctx.beginPath();
        ctx.arc(sunX, sunY, roundedRadius, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    // Draw sun
    drawSun(ctx, sunX, sunY, time);

    // Update positions
    for (const circle of circlesRef.current) {
      circle.orbitAngle += circle.orbitSpeed * deltaTime * 0.001;

      let targetX: number, targetY: number;

      if (circle.isBlackHoleTab) {
        circle.blackHoleAngle += circle.orbitSpeed * deltaTime * 0.002;
        circle.blackHoleRadius = Math.max(20, circle.blackHoleRadius - deltaTime * 0.005);

        if (circle.blackHoleRadius <= 25) {
          circle.blackHoleRadius = 60 + Math.random() * 80;
        }

        targetX = blackHoleX + Math.cos(circle.blackHoleAngle) * circle.blackHoleRadius;
        targetY = blackHoleY + Math.sin(circle.blackHoleAngle) * circle.blackHoleRadius * 0.4;
      } else {
        targetX = sunX + Math.cos(circle.orbitAngle) * circle.orbitRadius;
        targetY = sunY + Math.sin(circle.orbitAngle) * circle.orbitRadius;
      }

      circle.x += (targetX - circle.x) * 0.1;
      circle.y += (targetY - circle.y) * 0.1;

      // Update trail for comet effect
      const isNewTab = Date.now() - circle.tab.createdAt < 5 * 60 * 1000;
      if (isNewTab && !circle.isBlackHoleTab) {
        circle.trail.unshift({ x: circle.x, y: circle.y });
        if (circle.trail.length > TRAIL_LENGTH) {
          circle.trail.pop();
        }
      }
    }

    // Draw comet trails (behind planets)
    for (const circle of circlesRef.current) {
      if (circle.trail.length < 2) continue;

      for (let i = 1; i < circle.trail.length; i++) {
        const alpha = (1 - i / circle.trail.length) * 0.4;
        const trailRadius = circle.radius * (1 - i / circle.trail.length) * 0.8;

        ctx.beginPath();
        ctx.arc(circle.trail[i].x, circle.trail[i].y, trailRadius, 0, Math.PI * 2);
        ctx.fillStyle = circle.color.replace(')', `, ${alpha})`).replace('hsl', 'hsla');
        ctx.fill();
      }
    }

    // Get view mode data
    const duplicateUrls = getDuplicateUrls();
    const maxActiveMs = Math.max(...circlesRef.current.map(c => c.tab.totalActiveMs), 1);

    // Draw planets using enhanced renderer
    for (const circle of circlesRef.current) {
      const isHovered = hoveredTabRef.current?.stableId === circle.tab.stableId;
      const isDuplicate = duplicateUrls.has(circle.tab.url);
      const ageRatio = getTabAgeRatio(circle.tab);
      const heatIntensity = getHeatmapIntensity(circle.tab, maxActiveMs);

      // Calculate view-mode specific color
      let displayColor = circle.color;
      if (currentViewMode === 'age') {
        // Blue (new) to Red (old)
        const h = 240 - ageRatio * 240; // 240 = blue, 0 = red
        displayColor = `hsl(${h}, 70%, 50%)`;
      } else if (currentViewMode === 'heatmap') {
        // Cold (blue) to Hot (red/yellow)
        const h = 240 - heatIntensity * 240;
        const s = 70 + heatIntensity * 30;
        const l = 40 + heatIntensity * 20;
        displayColor = `hsl(${h}, ${s}%, ${l}%)`;
      }

      // Duplicate pulsing glow
      if (currentViewMode === 'duplicates' && isDuplicate) {
        const pulseIntensity = 0.5 + Math.sin(time * 0.005) * 0.3;
        const pulseRadius = circle.radius * (1.5 + pulseIntensity * 0.5);

        ctx.beginPath();
        ctx.arc(circle.x, circle.y, pulseRadius, 0, Math.PI * 2);
        const pulseGradient = ctx.createRadialGradient(
          circle.x, circle.y, circle.radius,
          circle.x, circle.y, pulseRadius
        );
        pulseGradient.addColorStop(0, `rgba(255, 100, 100, ${pulseIntensity * 0.6})`);
        pulseGradient.addColorStop(1, 'transparent');
        ctx.fillStyle = pulseGradient;
        ctx.fill();
      }

      drawPlanet(ctx, circle.x, circle.y, circle.radius, {
        baseColor: displayColor,
        isBlackHoleTab: circle.isBlackHoleTab,
        hasRings: circle.tab.childTabIds.length >= 3,
        isHovered: isHovered || (currentViewMode === 'duplicates' && isDuplicate),
        mass: circle.tab.mass,
        maxMass: circle.maxMass,
      }, time);

      // Favicon (using cache)
      const favicon = getFavicon(circle.tab.faviconUrl);
      if (favicon && circle.radius > 16) {
        const iconSize = Math.min(circle.radius * 0.65, 18);
        try {
          ctx.drawImage(
            favicon,
            circle.x - iconSize / 2,
            circle.y - iconSize / 2,
            iconSize,
            iconSize
          );
        } catch {
          // Favicon draw failed, ignore
        }
      }

      // Draw duplicate badge
      if (currentViewMode === 'duplicates' && isDuplicate) {
        ctx.beginPath();
        ctx.arc(circle.x + circle.radius * 0.7, circle.y - circle.radius * 0.7, 8, 0, Math.PI * 2);
        ctx.fillStyle = '#ff4444';
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 10px system-ui';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('!', circle.x + circle.radius * 0.7, circle.y - circle.radius * 0.7);
      }
    }

    // Draw constellation lines
    for (const constellation of constellationsRef.current) {
      const constellationCircles = circlesRef.current.filter(c =>
        constellation.tabIds.includes(c.tab.stableId)
      );

      if (constellationCircles.length >= 2) {
        ctx.strokeStyle = constellation.color.replace(')', ', 0.4)').replace('hsl', 'hsla');
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);

        // Draw lines connecting all tabs in constellation
        for (let i = 0; i < constellationCircles.length - 1; i++) {
          for (let j = i + 1; j < constellationCircles.length; j++) {
            ctx.beginPath();
            ctx.moveTo(constellationCircles[i].x, constellationCircles[i].y);
            ctx.lineTo(constellationCircles[j].x, constellationCircles[j].y);
            ctx.stroke();
          }
        }

        ctx.setLineDash([]);

        // Draw constellation name at center
        const centerX = constellationCircles.reduce((sum, c) => sum + c.x, 0) / constellationCircles.length;
        const centerY = constellationCircles.reduce((sum, c) => sum + c.y, 0) / constellationCircles.length;

        ctx.font = '12px system-ui';
        ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.textAlign = 'center';
        ctx.fillText(constellation.name, centerX, centerY - 15);
      }
    }

    // Update and draw shooting stars
    shootingStarsRef.current = updateShootingStars(shootingStarsRef.current, deltaTime);
    drawShootingStars(ctx, shootingStarsRef.current);

    // Update and draw supernovas
    supernovasRef.current = updateSupernovas(supernovasRef.current, deltaTime);
    drawSupernovas(ctx, supernovasRef.current);

    // Draw drag visualization for constellation creation
    const currentDrag = dragStateRef.current;
    if (currentDrag.isDragging && currentDrag.startTab) {
      const startCircle = circlesRef.current.find(c => c.tab.stableId === currentDrag.startTab?.stableId);
      if (startCircle) {
        // Draw line from start tab to current mouse position
        ctx.beginPath();
        ctx.moveTo(startCircle.x, startCircle.y);
        ctx.lineTo(currentDrag.currentX, currentDrag.currentY);
        ctx.strokeStyle = 'rgba(100, 200, 255, 0.5)';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        ctx.stroke();
        ctx.setLineDash([]);

        // Highlight nearby tabs
        for (const nearbyTab of currentDrag.nearbyTabs) {
          const nearbyCircle = circlesRef.current.find(c => c.tab.stableId === nearbyTab.stableId);
          if (nearbyCircle) {
            // Draw connection line
            ctx.beginPath();
            ctx.moveTo(startCircle.x, startCircle.y);
            ctx.lineTo(nearbyCircle.x, nearbyCircle.y);
            ctx.strokeStyle = 'rgba(100, 255, 150, 0.6)';
            ctx.lineWidth = 3;
            ctx.stroke();

            // Highlight glow
            ctx.beginPath();
            ctx.arc(nearbyCircle.x, nearbyCircle.y, nearbyCircle.radius + 10, 0, Math.PI * 2);
            const highlightGradient = ctx.createRadialGradient(
              nearbyCircle.x, nearbyCircle.y, nearbyCircle.radius,
              nearbyCircle.x, nearbyCircle.y, nearbyCircle.radius + 15
            );
            highlightGradient.addColorStop(0, 'rgba(100, 255, 150, 0.4)');
            highlightGradient.addColorStop(1, 'transparent');
            ctx.fillStyle = highlightGradient;
            ctx.fill();
          }
        }

        // Highlight start tab
        ctx.beginPath();
        ctx.arc(startCircle.x, startCircle.y, startCircle.radius + 8, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(100, 200, 255, 0.8)';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Show instruction text
        if (currentDrag.nearbyTabs.length > 0) {
          ctx.font = '14px system-ui';
          ctx.fillStyle = 'rgba(100, 255, 150, 0.9)';
          ctx.textAlign = 'center';
          ctx.fillText(
            `Release to create constellation (${currentDrag.nearbyTabs.length + 1} tabs)`,
            currentDrag.currentX,
            currentDrag.currentY - 30
          );
        } else {
          ctx.font = '12px system-ui';
          ctx.fillStyle = 'rgba(200, 200, 200, 0.7)';
          ctx.textAlign = 'center';
          ctx.fillText('Drag near other planets to group', currentDrag.currentX, currentDrag.currentY - 25);
        }
      }
    }

    // Draw tooltip
    if (hoveredTabRef.current) {
      const hoveredCircle = circlesRef.current.find(
        c => c.tab.stableId === hoveredTabRef.current?.stableId
      );
      if (hoveredCircle) {
        const tooltipY = hoveredCircle.y - hoveredCircle.radius - 35;
        const title = hoveredCircle.tab.title.slice(0, 45);
        const domain = hoveredCircle.tab.domain;

        ctx.font = 'bold 12px system-ui';
        const titleMetrics = ctx.measureText(title);
        ctx.font = '10px system-ui';
        const domainMetrics = ctx.measureText(domain);
        const maxWidth = Math.max(titleMetrics.width, domainMetrics.width);
        const padding = 12;
        const tooltipWidth = maxWidth + padding * 2;
        const tooltipHeight = 42;

        // Tooltip background with slight glow
        ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
        ctx.shadowBlur = 10;
        ctx.fillStyle = 'rgba(10, 10, 30, 0.95)';
        ctx.beginPath();
        ctx.roundRect(
          hoveredCircle.x - tooltipWidth / 2,
          tooltipY - tooltipHeight / 2,
          tooltipWidth,
          tooltipHeight,
          8
        );
        ctx.fill();
        ctx.shadowBlur = 0;

        // Border
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.fillStyle = '#fff';
        ctx.font = 'bold 12px system-ui';
        ctx.textAlign = 'center';
        ctx.fillText(title, hoveredCircle.x, tooltipY - 4);

        ctx.fillStyle = '#888';
        ctx.font = '10px system-ui';
        ctx.fillText(domain, hoveredCircle.x, tooltipY + 12);
      }
    }
  }, [config.archiveThreshold, getDuplicateUrls, getTabAgeRatio, getHeatmapIntensity]);

  // Initialize stars, nebulas, asteroids, and black hole particles once
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const width = canvas.width || window.innerWidth;
    const height = canvas.height || window.innerHeight;

    if (starsRef.current.length === 0) {
      starsRef.current = generateStars(width, height, 250);
    }
    if (blackHoleParticlesRef.current.length === 0) {
      blackHoleParticlesRef.current = generateBlackHoleParticles(60);
    }
    if (nebulasRef.current.length === 0) {
      nebulasRef.current = generateNebulas(width, height, 4);
    }
    if (asteroidsRef.current.length === 0) {
      asteroidsRef.current = generateAsteroids(30);
    }
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      circlesRef.current = initializeCircles(canvas.width, canvas.height);
      // Stars will auto-scale via generateStars caching
      starsRef.current = generateStars(canvas.width, canvas.height, 250);
    };

    resize();
    window.addEventListener('resize', resize);

    lastTimeRef.current = performance.now();

    const animate = (currentTime: number) => {
      const deltaTime = Math.min(currentTime - lastTimeRef.current, 50); // Cap deltaTime
      lastTimeRef.current = currentTime;

      draw(ctx, canvas.width, canvas.height, deltaTime, currentTime);
      animationRef.current = requestAnimationFrame(animate);
    };
    animationRef.current = requestAnimationFrame(animate);

    return () => {
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(animationRef.current);
    };
  }, [initializeCircles, draw]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    circlesRef.current = initializeCircles(canvas.width, canvas.height);
  }, [tabs, initializeCircles]);

  const handleMouseMove = useCallback((e: MouseEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    mouseRef.current = { x, y };

    // Update drag state if dragging
    if (dragState.isDragging && dragState.startTab) {
      // Find nearby tabs for potential constellation
      const nearby: GravityTab[] = [];
      for (const circle of circlesRef.current) {
        if (circle.tab.stableId === dragState.startTab.stableId) continue;
        const dx = x - circle.x;
        const dy = y - circle.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        if (distance < 100) { // Within 100px
          nearby.push(circle.tab);
        }
      }
      setDragState(prev => ({
        ...prev,
        currentX: x,
        currentY: y,
        nearbyTabs: nearby,
      }));
    }

    let found: GravityTab | null = null;
    for (const circle of circlesRef.current) {
      const dx = x - circle.x;
      const dy = y - circle.y;
      if (Math.sqrt(dx * dx + dy * dy) < circle.radius) {
        found = circle.tab;
        break;
      }
    }

    hoveredTabRef.current = found;
    canvas.style.cursor = dragState.isDragging ? 'grabbing' : (found ? 'pointer' : 'default');
  }, [dragState.isDragging, dragState.startTab]);

  const handleMouseDown = useCallback((e: MouseEvent) => {
    if (e.button !== 0) return; // Only left click

    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // Check if clicking on a planet
    for (const circle of circlesRef.current) {
      const dx = x - circle.x;
      const dy = y - circle.y;
      if (Math.sqrt(dx * dx + dy * dy) < circle.radius) {
        // Start dragging for constellation creation
        setDragState({
          isDragging: true,
          startTab: circle.tab,
          currentX: x,
          currentY: y,
          nearbyTabs: [],
        });
        e.preventDefault();
        return;
      }
    }
  }, []);

  const handleMouseUp = useCallback((_e: MouseEvent) => {
    if (!dragState.isDragging || !dragState.startTab) {
      setDragState({
        isDragging: false,
        startTab: null,
        currentX: 0,
        currentY: 0,
        nearbyTabs: [],
      });
      return;
    }

    // If we have nearby tabs and callback, create constellation
    if (dragState.nearbyTabs.length > 0 && onCreateConstellation) {
      const tabIds = [dragState.startTab.stableId, ...dragState.nearbyTabs.map(t => t.stableId)];
      onCreateConstellation(tabIds);
    }

    setDragState({
      isDragging: false,
      startTab: null,
      currentX: 0,
      currentY: 0,
      nearbyTabs: [],
    });
  }, [dragState.isDragging, dragState.startTab, dragState.nearbyTabs, onCreateConstellation]);

  const handleClick = useCallback((e: MouseEvent) => {
    // Close context menu on any click
    setContextMenu(null);

    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    for (const circle of circlesRef.current) {
      const dx = x - circle.x;
      const dy = y - circle.y;
      if (Math.sqrt(dx * dx + dy * dy) < circle.radius) {
        const tabId = parseInt(circle.tab.id, 10);
        if (!isNaN(tabId)) {
          chrome.tabs.update(tabId, { active: true });
        }
        break;
      }
    }
  }, []);

  const handleContextMenu = useCallback((e: MouseEvent) => {
    e.preventDefault();

    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    for (const circle of circlesRef.current) {
      const dx = x - circle.x;
      const dy = y - circle.y;
      if (Math.sqrt(dx * dx + dy * dy) < circle.radius) {
        setContextMenu({
          x: e.clientX,
          y: e.clientY,
          tab: circle.tab,
        });
        return;
      }
    }

    // Clicked on empty space, close menu
    setContextMenu(null);
  }, []);

  const handleCloseTab = useCallback(() => {
    if (!contextMenu) return;

    // Find the circle for this tab to get its position
    const circle = circlesRef.current.find(c => c.tab.stableId === contextMenu.tab.stableId);

    if (circle) {
      const isHighMass = contextMenu.tab.mass > config.archiveThreshold * 3;

      if (isHighMass) {
        // High mass tabs trigger a supernova
        supernovasRef.current.push(createSupernova(circle.x, circle.y, circle.color));
      } else {
        // Normal tabs become shooting stars
        shootingStarsRef.current.push(createShootingStar(circle.x, circle.y, circle.color, false));
      }

      // Callback for parent to handle (adding to closed history, stats, etc.)
      if (onTabClose) {
        onTabClose(contextMenu.tab, circle.x, circle.y);
      }
    }

    const tabId = parseInt(contextMenu.tab.id, 10);
    if (!isNaN(tabId)) {
      chrome.tabs.remove(tabId);
    }
    setContextMenu(null);
  }, [contextMenu, config.archiveThreshold, onTabClose]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    canvas.addEventListener('mousemove', handleMouseMove);
    canvas.addEventListener('mousedown', handleMouseDown);
    canvas.addEventListener('mouseup', handleMouseUp);
    canvas.addEventListener('click', handleClick);
    canvas.addEventListener('contextmenu', handleContextMenu);

    return () => {
      canvas.removeEventListener('mousemove', handleMouseMove);
      canvas.removeEventListener('mousedown', handleMouseDown);
      canvas.removeEventListener('mouseup', handleMouseUp);
      canvas.removeEventListener('click', handleClick);
      canvas.removeEventListener('contextmenu', handleContextMenu);
    };
  }, [handleMouseMove, handleMouseDown, handleMouseUp, handleClick, handleContextMenu]);

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <canvas ref={canvasRef} style={{ display: 'block' }} />

      {contextMenu && (
        <div
          style={{
            position: 'fixed',
            left: contextMenu.x,
            top: contextMenu.y,
            background: 'rgba(20, 20, 40, 0.95)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            borderRadius: '8px',
            padding: '4px 0',
            minWidth: '160px',
            boxShadow: '0 4px 20px rgba(0, 0, 0, 0.5)',
            zIndex: 1000,
            fontFamily: 'system-ui, sans-serif',
          }}
        >
          <div
            style={{
              padding: '6px 12px',
              borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
              color: '#888',
              fontSize: '11px',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              maxWidth: '200px',
            }}
          >
            {contextMenu.tab.title.slice(0, 30)}
          </div>
          <button
            onClick={handleCloseTab}
            style={{
              display: 'block',
              width: '100%',
              padding: '8px 12px',
              background: 'transparent',
              border: 'none',
              color: '#fff',
              fontSize: '13px',
              textAlign: 'left',
              cursor: 'pointer',
            }}
            onMouseEnter={(e) => {
              (e.target as HTMLButtonElement).style.background = 'rgba(255, 100, 100, 0.2)';
            }}
            onMouseLeave={(e) => {
              (e.target as HTMLButtonElement).style.background = 'transparent';
            }}
          >
            Close Tab
          </button>
        </div>
      )}
    </div>
  );
}
