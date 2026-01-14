import type { Achievement, GravityStats } from './types';

export const DEFAULT_ACHIEVEMENTS: Achievement[] = [
  // Tab management achievements
  {
    id: 'first_close',
    name: 'First Steps',
    description: 'Close your first tab',
    icon: '🚀',
    unlockedAt: null,
    progress: 0,
    target: 1,
    category: 'tabs',
  },
  {
    id: 'close_10',
    name: 'Cleanup Crew',
    description: 'Close 10 tabs',
    icon: '🧹',
    unlockedAt: null,
    progress: 0,
    target: 10,
    category: 'tabs',
  },
  {
    id: 'close_100',
    name: 'Tab Terminator',
    description: 'Close 100 tabs',
    icon: '💀',
    unlockedAt: null,
    progress: 0,
    target: 100,
    category: 'tabs',
  },
  {
    id: 'close_500',
    name: 'Mass Extinction',
    description: 'Close 500 tabs',
    icon: '☄️',
    unlockedAt: null,
    progress: 0,
    target: 500,
    category: 'tabs',
  },
  {
    id: 'tab_hoarder',
    name: 'Tab Hoarder',
    description: 'Have 50+ tabs open at once',
    icon: '📚',
    unlockedAt: null,
    progress: 0,
    target: 50,
    category: 'tabs',
  },
  {
    id: 'tab_minimalist',
    name: 'Minimalist',
    description: 'Keep under 10 tabs for a full day',
    icon: '✨',
    unlockedAt: null,
    progress: 0,
    target: 1,
    category: 'tabs',
  },

  // Time achievements
  {
    id: 'hour_active',
    name: 'Time Traveler',
    description: 'Spend 1 hour of active browsing',
    icon: '⏰',
    unlockedAt: null,
    progress: 0,
    target: 3600000,
    category: 'time',
  },
  {
    id: 'day_active',
    name: 'Day Tripper',
    description: 'Spend 24 hours of active browsing',
    icon: '🌅',
    unlockedAt: null,
    progress: 0,
    target: 86400000,
    category: 'time',
  },

  // Organization achievements
  {
    id: 'first_constellation',
    name: 'Stargazer',
    description: 'Create your first constellation',
    icon: '⭐',
    unlockedAt: null,
    progress: 0,
    target: 1,
    category: 'organization',
  },
  {
    id: 'snapshot_saved',
    name: 'Photographer',
    description: 'Save a session snapshot',
    icon: '📸',
    unlockedAt: null,
    progress: 0,
    target: 1,
    category: 'organization',
  },
  {
    id: 'five_constellations',
    name: 'Astronomer',
    description: 'Create 5 constellations',
    icon: '🔭',
    unlockedAt: null,
    progress: 0,
    target: 5,
    category: 'organization',
  },

  // Special achievements
  {
    id: 'supernova',
    name: 'Supernova',
    description: 'Close a high-mass tab',
    icon: '💥',
    unlockedAt: null,
    progress: 0,
    target: 1,
    category: 'special',
  },
  {
    id: 'duplicate_hunter',
    name: 'Duplicate Hunter',
    description: 'Close 10 duplicate tabs',
    icon: '🎯',
    unlockedAt: null,
    progress: 0,
    target: 10,
    category: 'special',
  },
  {
    id: 'streak_3',
    name: 'On a Roll',
    description: 'Keep under 20 tabs for 3 days',
    icon: '🔥',
    unlockedAt: null,
    progress: 0,
    target: 3,
    category: 'special',
  },
  {
    id: 'streak_7',
    name: 'Week Warrior',
    description: 'Keep under 20 tabs for 7 days',
    icon: '🏆',
    unlockedAt: null,
    progress: 0,
    target: 7,
    category: 'special',
  },
  {
    id: 'explorer',
    name: 'Explorer',
    description: 'Visit 50 different domains',
    icon: '🌍',
    unlockedAt: null,
    progress: 0,
    target: 50,
    category: 'special',
  },
];

export const DEFAULT_STATS: GravityStats = {
  totalTabsClosed: 0,
  totalTabsOpened: 0,
  totalActiveTimeMs: 0,
  longestSession: 0,
  peakTabCount: 0,
  currentStreak: 0,
  bestStreak: 0,
  lastActivityDate: new Date().toISOString().split('T')[0],
  domainsVisited: 0,
  duplicatesDetected: 0,
  snapshotsSaved: 0,
  constellationsCreated: 0,
};

export function checkAchievements(
  achievements: Achievement[],
  stats: GravityStats
): { updated: Achievement[]; newlyUnlocked: Achievement[] } {
  const newlyUnlocked: Achievement[] = [];
  const updated = achievements.map(achievement => {
    if (achievement.unlockedAt) return achievement;

    let newProgress = achievement.progress;

    switch (achievement.id) {
      case 'first_close':
      case 'close_10':
      case 'close_100':
      case 'close_500':
        newProgress = stats.totalTabsClosed;
        break;
      case 'tab_hoarder':
        newProgress = stats.peakTabCount;
        break;
      case 'hour_active':
      case 'day_active':
        newProgress = stats.totalActiveTimeMs;
        break;
      case 'first_constellation':
      case 'five_constellations':
        newProgress = stats.constellationsCreated;
        break;
      case 'snapshot_saved':
        newProgress = stats.snapshotsSaved;
        break;
      case 'duplicate_hunter':
        newProgress = stats.duplicatesDetected;
        break;
      case 'streak_3':
      case 'streak_7':
        newProgress = stats.currentStreak;
        break;
      case 'explorer':
        newProgress = stats.domainsVisited;
        break;
    }

    const updated = { ...achievement, progress: newProgress };

    if (newProgress >= achievement.target && !achievement.unlockedAt) {
      updated.unlockedAt = Date.now();
      newlyUnlocked.push(updated);
    }

    return updated;
  });

  return { updated, newlyUnlocked };
}

export function calculateGravityScore(stats: GravityStats, currentTabCount: number): number {
  // Base score from good habits
  let score = 0;

  // Bonus for keeping tab count low
  if (currentTabCount <= 10) score += 50;
  else if (currentTabCount <= 20) score += 30;
  else if (currentTabCount <= 30) score += 10;

  // Bonus for streaks
  score += stats.currentStreak * 10;

  // Bonus for organization
  score += stats.constellationsCreated * 5;
  score += stats.snapshotsSaved * 3;

  // Penalty for hoarding
  if (currentTabCount > 50) score -= 20;
  if (currentTabCount > 100) score -= 30;

  // Bonus for closing tabs
  score += Math.floor(stats.totalTabsClosed / 10);

  return Math.max(0, score);
}
