# Tab Gravity — Data Model

## Core Tab Representation

```typescript
interface GravityTab {
  id: string;                    // Chrome tab ID (changes on restart, need stable ID strategy)
  stableId: string;              // Hash of URL + created timestamp for persistence
  url: string;
  domain: string;
  title: string;
  faviconUrl?: string;
  
  // Mass factors
  mass: number;                  // Computed score, updated on events
  visitCount: number;
  totalActiveMs: number;
  lastVisitedAt: number;
  createdAt: number;
  childTabIds: string[];         // Tabs opened from this one
  isPinned: boolean;
  
  // Clustering
  planetId: string | null;       // Null = comet (unassigned)
  orbitRing: 1 | 2 | 3 | null;   // 1 = core, 2 = close moon, 3 = outer/decaying
  
  // Lineage
  parentTabId?: string;          // Opener tab
  sessionId: string;             // Group tabs opened in same session
}
```

## Planet Structure

```typescript
interface Planet {
  id: string;
  name: string;                  // Auto-generated or user-renamed
  coreTabId: string;             // Highest mass tab
  color: string;                 // For visual distinction
  isCollapsed: boolean;          // Collapsed to single pill in UI
  createdAt: number;
  
  // Computed
  totalMass: number;             // Sum of member tabs
  memberCount: number;
}
```

## Archive Structures

```typescript
interface ArchivedPlanet {
  id: string;
  name: string;
  archivedAt: number;
  tabs: ArchivedTab[];           // Snapshot of tabs at archive time
  notes?: string;
}

interface ArchivedTab {
  url: string;
  title: string;
  faviconUrl?: string;
  mass: number;                  // Mass at time of archive
}
```

## Similarity Scoring

```typescript
// Similarity edge for attraction calculations
interface TabSimilarity {
  tabIdA: string;
  tabIdB: string;
  score: number;                 // 0-1, computed from factors below
  factors: {
    sameDomain: boolean;
    sameSubdomain: boolean;
    urlPathSimilarity: number;   // Levenshtein or token overlap
    titleSimilarity: number;
    temporalProximity: number;   // Opened within X seconds
    parentChild: boolean;
    siblingTabs: boolean;        // Same parent
  };
}
```

## Configuration

```typescript
interface GravityConfig {
  massWeights: {
    visitBoost: number;          // Per revisit
    activeTimeMultiplier: number;
    hubBonus: number;            // Per child tab opened
    pinBonus: number;
  };
  decayRate: number;             // Mass lost per hour of inactivity
  clusterThreshold: number;      // Similarity score to join planet
  archiveThreshold: number;      // Mass below which tab goes to black hole
  duplicateMergeThreshold: number;
}
```

## Mass Calculation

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

## Storage Strategy

- Use `chrome.storage.local` for persistence
- Key by `stableId` (hash of URL + createdAt) to survive browser restarts
- Chrome tab IDs change on restart, so reconcile on extension startup:
  1. Load stored tabs
  2. Query current `chrome.tabs`
  3. Match by URL, update Chrome IDs
  4. Mark orphans for archive consideration
