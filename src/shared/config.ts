import type { GravityConfig } from './types';

export const DEFAULT_CONFIG: GravityConfig = {
  massWeights: {
    visitBoost: 10,
    activeTimeMultiplier: 0.01,
    hubBonus: 15,
    pinBonus: 50,
  },
  decayRate: 0.05,
  clusterThreshold: 0.6,
  archiveThreshold: 5,
  duplicateMergeThreshold: 0.95,
};
