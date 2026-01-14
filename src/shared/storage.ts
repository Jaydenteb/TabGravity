import type {
  GravityTab,
  Planet,
  ArchivedPlanet,
  GravityConfig,
  StorageData,
  Achievement,
  GravityStats,
  SessionSnapshot,
  ClosedTab,
  Constellation,
} from './types';
import { DEFAULT_CONFIG } from './config';
import { DEFAULT_ACHIEVEMENTS, DEFAULT_STATS } from './achievements';

const STORAGE_KEYS = {
  TABS: 'gravity_tabs',
  PLANETS: 'gravity_planets',
  ARCHIVED_PLANETS: 'gravity_archived_planets',
  CONFIG: 'gravity_config',
  SESSION_ID: 'gravity_session_id',
  ACHIEVEMENTS: 'gravity_achievements',
  STATS: 'gravity_stats',
  SNAPSHOTS: 'gravity_snapshots',
  CLOSED_HISTORY: 'gravity_closed_history',
  CONSTELLATIONS: 'gravity_constellations',
} as const;

const MAX_CLOSED_HISTORY = 50;

export async function saveTabs(tabs: Record<string, GravityTab>): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEYS.TABS]: tabs });
}

export async function loadTabs(): Promise<Record<string, GravityTab>> {
  const result = await chrome.storage.local.get(STORAGE_KEYS.TABS);
  return result[STORAGE_KEYS.TABS] || {};
}

export async function savePlanets(planets: Record<string, Planet>): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEYS.PLANETS]: planets });
}

export async function loadPlanets(): Promise<Record<string, Planet>> {
  const result = await chrome.storage.local.get(STORAGE_KEYS.PLANETS);
  return result[STORAGE_KEYS.PLANETS] || {};
}

export async function saveArchivedPlanets(archived: ArchivedPlanet[]): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEYS.ARCHIVED_PLANETS]: archived });
}

export async function loadArchivedPlanets(): Promise<ArchivedPlanet[]> {
  const result = await chrome.storage.local.get(STORAGE_KEYS.ARCHIVED_PLANETS);
  return result[STORAGE_KEYS.ARCHIVED_PLANETS] || [];
}

export async function saveConfig(config: GravityConfig): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEYS.CONFIG]: config });
}

export async function loadConfig(): Promise<GravityConfig> {
  const result = await chrome.storage.local.get(STORAGE_KEYS.CONFIG);
  return result[STORAGE_KEYS.CONFIG] || DEFAULT_CONFIG;
}

export async function saveSessionId(sessionId: string): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEYS.SESSION_ID]: sessionId });
}

export async function loadSessionId(): Promise<string | null> {
  const result = await chrome.storage.local.get(STORAGE_KEYS.SESSION_ID);
  return result[STORAGE_KEYS.SESSION_ID] || null;
}

// Achievements
export async function saveAchievements(achievements: Achievement[]): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEYS.ACHIEVEMENTS]: achievements });
}

export async function loadAchievements(): Promise<Achievement[]> {
  const result = await chrome.storage.local.get(STORAGE_KEYS.ACHIEVEMENTS);
  return result[STORAGE_KEYS.ACHIEVEMENTS] || DEFAULT_ACHIEVEMENTS;
}

// Stats
export async function saveStats(stats: GravityStats): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEYS.STATS]: stats });
}

export async function loadStats(): Promise<GravityStats> {
  const result = await chrome.storage.local.get(STORAGE_KEYS.STATS);
  return result[STORAGE_KEYS.STATS] || DEFAULT_STATS;
}

// Session Snapshots
export async function saveSnapshots(snapshots: SessionSnapshot[]): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEYS.SNAPSHOTS]: snapshots });
}

export async function loadSnapshots(): Promise<SessionSnapshot[]> {
  const result = await chrome.storage.local.get(STORAGE_KEYS.SNAPSHOTS);
  return result[STORAGE_KEYS.SNAPSHOTS] || [];
}

// Closed Tab History
export async function saveClosedHistory(history: ClosedTab[]): Promise<void> {
  // Keep only the most recent entries
  const trimmed = history.slice(0, MAX_CLOSED_HISTORY);
  await chrome.storage.local.set({ [STORAGE_KEYS.CLOSED_HISTORY]: trimmed });
}

export async function loadClosedHistory(): Promise<ClosedTab[]> {
  const result = await chrome.storage.local.get(STORAGE_KEYS.CLOSED_HISTORY);
  return result[STORAGE_KEYS.CLOSED_HISTORY] || [];
}

export async function addClosedTab(tab: ClosedTab): Promise<void> {
  const history = await loadClosedHistory();
  history.unshift(tab);
  await saveClosedHistory(history);
}

// Constellations
export async function saveConstellations(constellations: Constellation[]): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEYS.CONSTELLATIONS]: constellations });
}

export async function loadConstellations(): Promise<Constellation[]> {
  const result = await chrome.storage.local.get(STORAGE_KEYS.CONSTELLATIONS);
  return result[STORAGE_KEYS.CONSTELLATIONS] || [];
}

export async function loadAllData(): Promise<StorageData> {
  const [
    tabs,
    planets,
    archivedPlanets,
    config,
    sessionId,
    achievements,
    stats,
    sessionSnapshots,
    closedTabHistory,
    constellations,
  ] = await Promise.all([
    loadTabs(),
    loadPlanets(),
    loadArchivedPlanets(),
    loadConfig(),
    loadSessionId(),
    loadAchievements(),
    loadStats(),
    loadSnapshots(),
    loadClosedHistory(),
    loadConstellations(),
  ]);

  return {
    tabs,
    planets,
    archivedPlanets,
    config,
    currentSessionId: sessionId || '',
    achievements,
    stats,
    sessionSnapshots,
    closedTabHistory,
    constellations,
  };
}
