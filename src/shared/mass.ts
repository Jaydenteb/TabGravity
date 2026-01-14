import type { GravityTab, GravityConfig } from './types';

export function calculateMass(tab: GravityTab, config: GravityConfig): number {
  const hoursSinceVisit = (Date.now() - tab.lastVisitedAt) / 3600000;
  const decay = Math.exp(-config.decayRate * hoursSinceVisit);

  const base =
    (tab.visitCount * config.massWeights.visitBoost) +
    (tab.totalActiveMs / 1000 * config.massWeights.activeTimeMultiplier) +
    (tab.childTabIds.length * config.massWeights.hubBonus) +
    (tab.isPinned ? config.massWeights.pinBonus : 0);

  return Math.max(0, base * decay);
}

export function getOrbitRing(mass: number, maxMass: number): 1 | 2 | 3 {
  const ratio = mass / maxMass;
  if (ratio > 0.6) return 1;
  if (ratio > 0.3) return 2;
  return 3;
}

export function isArchiveCandidate(mass: number, config: GravityConfig): boolean {
  return mass < config.archiveThreshold;
}
