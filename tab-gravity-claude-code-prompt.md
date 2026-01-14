# Tab Gravity — Claude Code Prompt

Use this prompt to start the project in Claude Code.

---

Build a Chrome extension called "Tab Gravity" that turns tab management into a physics simulation.

## Core concept

Tabs have "mass" based on usage (visits, time spent, child tabs opened). Tabs attract each other based on similarity (domain, URL patterns, timing, parent-child). High-similarity tabs cluster into "planets". Low-mass tabs decay toward an archive.

## Technical stack

- Chrome Extension Manifest V3
- TypeScript
- Preact for UI (lightweight)
- Chrome Storage API for persistence
- New Tab page override for main solar system view
- Side Panel API for quick access

## MVP scope (Phase 1)

1. Background service worker that:
   - Listens to chrome.tabs events (onCreated, onActivated, onRemoved, onUpdated)
   - Tracks visit counts, active time, parent-child relationships
   - Calculates mass scores with time decay
   - Persists tab data to chrome.storage.local

2. New Tab page that shows:
   - All open tabs as circles sized by mass
   - Basic clustering by domain (same domain = same color group)
   - Click to switch to that tab
   - Visual "comet trail" area for new/unused tabs
   - "Black hole" area showing tabs below archive threshold

3. Data model — use these interfaces:

```typescript
interface GravityTab {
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

interface Planet {
  id: string;
  name: string;
  coreTabId: string;
  color: string;
  isCollapsed: boolean;
  createdAt: number;
  totalMass: number;
  memberCount: number;
}

interface ArchivedPlanet {
  id: string;
  name: string;
  archivedAt: number;
  tabs: ArchivedTab[];
  notes?: string;
}

interface ArchivedTab {
  url: string;
  title: string;
  faviconUrl?: string;
  mass: number;
}

interface TabSimilarity {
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

interface GravityConfig {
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
```

4. Mass calculation:

```typescript
function calculateMass(tab: GravityTab, config: GravityConfig): number {
  const hoursSinceVisit = (Date.now() - tab.lastVisitedAt) / 3600000;
  const decay = Math.exp(-config.decayRate * hoursSinceVisit);
  
  const base = 
    (tab.visitCount * config.massWeights.visitBoost) +
    (tab.totalActiveMs / 1000 * config.massWeights.activeTimeMultiplier) +
    (tab.childTabIds.length * config.massWeights.hubBonus) +
    (tab.isPinned ? config.massWeights.pinBonus : 0);
  
  return base * decay;
}
```

## Phase 2 (after MVP works)

- Full similarity scoring beyond just domain
- Planet naming and manual reorganization
- Duplicate detection and merging
- Archive with restore
- Side panel view
- Keyboard shortcuts (Ctrl+Shift+Space for overlay, etc.)

## Key constraints

- No page content access in Phase 1 (privacy, performance)
- All similarity from URL/title/timing/lineage only
- Mass recalculates on each tab event, not on interval
- Stable IDs survive browser restart (hash URL + original createdAt)

## Where to start

Start with the background service worker and data persistence. Get tab tracking working before any UI. Verify data is persisting correctly to chrome.storage.local before building the new tab page.
