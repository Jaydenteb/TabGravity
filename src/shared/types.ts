export interface GravityTab {
  id: string;
  stableId: string;
  url: string;
  domain: string;
  title: string;
  faviconUrl?: string;
  mass: number;
  visitCount: number;
  totalActiveMs: number;
  lastVisitedAt: number;
  createdAt: number;
  childTabIds: string[];
  isPinned: boolean;
  planetId: string | null;
  orbitRing: 1 | 2 | 3 | null;
  parentTabId?: string;
  sessionId: string;
}

export interface Planet {
  id: string;
  name: string;
  coreTabId: string;
  color: string;
  isCollapsed: boolean;
  createdAt: number;
  totalMass: number;
  memberCount: number;
}

export interface ArchivedPlanet {
  id: string;
  name: string;
  archivedAt: number;
  tabs: ArchivedTab[];
  notes?: string;
}

export interface ArchivedTab {
  url: string;
  title: string;
  faviconUrl?: string;
  mass: number;
}

export interface TabSimilarity {
  tabIdA: string;
  tabIdB: string;
  score: number;
  factors: {
    sameDomain: boolean;
    sameSubdomain: boolean;
    urlPathSimilarity: number;
    titleSimilarity: number;
    temporalProximity: number;
    parentChild: boolean;
    siblingTabs: boolean;
  };
}

export interface GravityConfig {
  massWeights: {
    visitBoost: number;
    activeTimeMultiplier: number;
    hubBonus: number;
    pinBonus: number;
  };
  decayRate: number;
  clusterThreshold: number;
  archiveThreshold: number;
  duplicateMergeThreshold: number;
}

export interface StorageData {
  tabs: Record<string, GravityTab>;
  planets: Record<string, Planet>;
  archivedPlanets: ArchivedPlanet[];
  config: GravityConfig;
  currentSessionId: string;
  achievements: Achievement[];
  stats: GravityStats;
  sessionSnapshots: SessionSnapshot[];
  closedTabHistory: ClosedTab[];
  constellations: Constellation[];
}

// Closed tab for time travel feature
export interface ClosedTab {
  url: string;
  title: string;
  faviconUrl?: string;
  domain: string;
  closedAt: number;
  mass: number;
  totalActiveMs: number;
}

// Session snapshot for save/restore
export interface SessionSnapshot {
  id: string;
  name: string;
  createdAt: number;
  tabs: Array<{
    url: string;
    title: string;
    faviconUrl?: string;
    domain: string;
  }>;
  tabCount: number;
}

// Constellation (tab group)
export interface Constellation {
  id: string;
  name: string;
  color: string;
  tabIds: string[];
  createdAt: number;
  x?: number;
  y?: number;
}

// Achievement system
export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  unlockedAt: number | null;
  progress: number;
  target: number;
  category: 'tabs' | 'time' | 'organization' | 'special';
}

// Statistics for gamification
export interface GravityStats {
  totalTabsClosed: number;
  totalTabsOpened: number;
  totalActiveTimeMs: number;
  longestSession: number;
  peakTabCount: number;
  currentStreak: number; // Days with < 20 tabs
  bestStreak: number;
  lastActivityDate: string;
  domainsVisited: number;
  duplicatesDetected: number;
  snapshotsSaved: number;
  constellationsCreated: number;
}

// View mode for different visualizations
export type ViewMode = 'default' | 'heatmap' | 'age' | 'duplicates';
