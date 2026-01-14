import { useEffect, useState, useCallback } from 'preact/hooks';
import type {
  GravityTab,
  GravityConfig,
  ViewMode,
  Achievement,
  GravityStats,
  SessionSnapshot,
  ClosedTab,
  Constellation,
} from '../shared/types';
import {
  loadTabs,
  loadConfig,
  loadAchievements,
  loadStats,
  loadSnapshots,
  loadClosedHistory,
  loadConstellations,
  saveAchievements,
  saveStats,
  saveSnapshots,
  saveClosedHistory,
  saveConstellations,
  addClosedTab,
} from '../shared/storage';
import { checkAchievements } from '../shared/achievements';
import { SolarSystem } from './components/SolarSystem';
import { ControlPanel } from './components/ControlPanel';

// Random constellation colors
const CONSTELLATION_COLORS = [
  'hsl(200, 70%, 60%)', // Blue
  'hsl(280, 70%, 60%)', // Purple
  'hsl(160, 70%, 50%)', // Teal
  'hsl(340, 70%, 60%)', // Pink
  'hsl(40, 80%, 55%)',  // Orange
  'hsl(120, 60%, 50%)', // Green
];

export function App() {
  const [tabs, setTabs] = useState<GravityTab[]>([]);
  const [config, setConfig] = useState<GravityConfig | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('default');
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [stats, setStats] = useState<GravityStats | null>(null);
  const [snapshots, setSnapshots] = useState<SessionSnapshot[]>([]);
  const [closedHistory, setClosedHistory] = useState<ClosedTab[]>([]);
  const [constellations, setConstellations] = useState<Constellation[]>([]);
  const [loading, setLoading] = useState(true);
  const [namingDialog, setNamingDialog] = useState<{
    isOpen: boolean;
    tabIds: string[];
    name: string;
  }>({ isOpen: false, tabIds: [], name: '' });

  // Load all data on mount
  useEffect(() => {
    async function loadData() {
      const [tabsData, configData, achievementsData, statsData, snapshotsData, closedData, constellationsData] = await Promise.all([
        loadTabs(),
        loadConfig(),
        loadAchievements(),
        loadStats(),
        loadSnapshots(),
        loadClosedHistory(),
        loadConstellations(),
      ]);
      setTabs(Object.values(tabsData));
      setConfig(configData);
      setAchievements(achievementsData);
      setStats(statsData);
      setSnapshots(snapshotsData);
      setClosedHistory(closedData);
      setConstellations(constellationsData);
      setLoading(false);
    }

    loadData();

    // Refresh tabs periodically
    const interval = setInterval(async () => {
      const tabsData = await loadTabs();
      setTabs(Object.values(tabsData));
    }, 2000);

    return () => clearInterval(interval);
  }, []);

  // Update achievements when stats change
  useEffect(() => {
    if (!stats || achievements.length === 0) return;

    const { updated, newlyUnlocked } = checkAchievements(achievements, stats);

    if (newlyUnlocked.length > 0) {
      setAchievements(updated);
      saveAchievements(updated);
    }
  }, [stats, achievements]);

  // Handle tab close (add to history, update stats)
  const handleTabClose = useCallback(async (tab: GravityTab) => {
    const closedTab: ClosedTab = {
      url: tab.url,
      title: tab.title,
      faviconUrl: tab.faviconUrl,
      domain: tab.domain,
      closedAt: Date.now(),
      mass: tab.mass,
      totalActiveMs: tab.totalActiveMs,
    };

    // Add to closed history
    await addClosedTab(closedTab);
    setClosedHistory(prev => [closedTab, ...prev].slice(0, 50));

    // Update stats
    if (stats) {
      const updatedStats: GravityStats = {
        ...stats,
        totalTabsClosed: stats.totalTabsClosed + 1,
      };
      await saveStats(updatedStats);
      setStats(updatedStats);
    }
  }, [stats]);

  // Save current session as snapshot
  const handleSaveSnapshot = useCallback(async () => {
    const snapshot: SessionSnapshot = {
      id: Date.now().toString(),
      name: `Session ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}`,
      createdAt: Date.now(),
      tabs: tabs.map(t => ({
        url: t.url,
        title: t.title,
        faviconUrl: t.faviconUrl,
        domain: t.domain,
      })),
      tabCount: tabs.length,
    };

    const updated = [snapshot, ...snapshots];
    await saveSnapshots(updated);
    setSnapshots(updated);

    // Update stats
    if (stats) {
      const updatedStats: GravityStats = {
        ...stats,
        snapshotsSaved: stats.snapshotsSaved + 1,
      };
      await saveStats(updatedStats);
      setStats(updatedStats);
    }
  }, [tabs, snapshots, stats]);

  // Restore a snapshot
  const handleRestoreSnapshot = useCallback(async (snapshot: SessionSnapshot) => {
    for (const tab of snapshot.tabs) {
      await chrome.tabs.create({ url: tab.url, active: false });
    }
  }, []);

  // Delete a snapshot
  const handleDeleteSnapshot = useCallback(async (id: string) => {
    const updated = snapshots.filter(s => s.id !== id);
    await saveSnapshots(updated);
    setSnapshots(updated);
  }, [snapshots]);

  // Restore a closed tab
  const handleRestoreTab = useCallback(async (tab: ClosedTab) => {
    await chrome.tabs.create({ url: tab.url, active: true });

    // Remove from closed history
    const updated = closedHistory.filter(t => t.closedAt !== tab.closedAt || t.url !== tab.url);
    await saveClosedHistory(updated);
    setClosedHistory(updated);
  }, [closedHistory]);

  // Start constellation creation (opens naming dialog)
  const handleCreateConstellation = useCallback((tabIds: string[]) => {
    // Get domain names for suggested name
    const tabsInConstellation = tabs.filter(t => tabIds.includes(t.stableId));
    const domains = [...new Set(tabsInConstellation.map(t => t.domain))];
    const suggestedName = domains.length === 1
      ? domains[0]
      : `Group of ${tabIds.length}`;

    setNamingDialog({
      isOpen: true,
      tabIds,
      name: suggestedName,
    });
  }, [tabs]);

  // Confirm constellation creation
  const handleConfirmConstellation = useCallback(async () => {
    if (!namingDialog.name.trim()) return;

    const newConstellation: Constellation = {
      id: Date.now().toString(),
      name: namingDialog.name.trim(),
      color: CONSTELLATION_COLORS[constellations.length % CONSTELLATION_COLORS.length],
      tabIds: namingDialog.tabIds,
      createdAt: Date.now(),
    };

    const updated = [...constellations, newConstellation];
    await saveConstellations(updated);
    setConstellations(updated);

    // Update stats
    if (stats) {
      const updatedStats: GravityStats = {
        ...stats,
        constellationsCreated: stats.constellationsCreated + 1,
      };
      await saveStats(updatedStats);
      setStats(updatedStats);
    }

    setNamingDialog({ isOpen: false, tabIds: [], name: '' });
  }, [namingDialog, constellations, stats]);

  // Cancel constellation creation
  const handleCancelConstellation = useCallback(() => {
    setNamingDialog({ isOpen: false, tabIds: [], name: '' });
  }, []);

  if (loading || !config || !stats) {
    return (
      <div style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#666',
        fontFamily: 'system-ui, sans-serif',
        background: '#050510',
      }}>
        Loading Tab Gravity...
      </div>
    );
  }

  return (
    <div style={{ width: '100%', height: '100%', position: 'relative' }}>
      <SolarSystem
        tabs={tabs}
        config={config}
        viewMode={viewMode}
        constellations={constellations}
        onTabClose={handleTabClose}
        onCreateConstellation={handleCreateConstellation}
      />
      <ControlPanel
        viewMode={viewMode}
        setViewMode={setViewMode}
        stats={stats}
        achievements={achievements}
        snapshots={snapshots}
        closedHistory={closedHistory}
        tabCount={tabs.length}
        onSaveSnapshot={handleSaveSnapshot}
        onRestoreSnapshot={handleRestoreSnapshot}
        onRestoreTab={handleRestoreTab}
        onDeleteSnapshot={handleDeleteSnapshot}
      />

      {/* Constellation naming dialog */}
      {namingDialog.isOpen && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0, 0, 0, 0.7)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
          }}
          onClick={handleCancelConstellation}
        >
          <div
            style={{
              background: 'rgba(20, 20, 40, 0.98)',
              borderRadius: '12px',
              padding: '24px',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              minWidth: '320px',
              boxShadow: '0 8px 32px rgba(0, 0, 0, 0.5)',
            }}
            onClick={e => e.stopPropagation()}
          >
            <div style={{ color: '#fff', fontSize: '18px', marginBottom: '16px', fontWeight: 'bold' }}>
              Name Your Constellation
            </div>
            <div style={{ color: '#888', fontSize: '12px', marginBottom: '16px' }}>
              {namingDialog.tabIds.length} tabs will be grouped together
            </div>
            <input
              type="text"
              value={namingDialog.name}
              onChange={(e) => setNamingDialog(prev => ({ ...prev, name: (e.target as HTMLInputElement).value }))}
              placeholder="Enter constellation name..."
              autoFocus
              style={{
                width: '100%',
                padding: '12px',
                background: 'rgba(255, 255, 255, 0.1)',
                border: '1px solid rgba(255, 255, 255, 0.2)',
                borderRadius: '8px',
                color: '#fff',
                fontSize: '14px',
                marginBottom: '16px',
                outline: 'none',
                boxSizing: 'border-box',
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleConfirmConstellation();
                if (e.key === 'Escape') handleCancelConstellation();
              }}
            />
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
              <button
                onClick={handleCancelConstellation}
                style={{
                  padding: '10px 20px',
                  background: 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  borderRadius: '6px',
                  color: '#888',
                  fontSize: '14px',
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmConstellation}
                style={{
                  padding: '10px 20px',
                  background: 'rgba(100, 200, 150, 0.3)',
                  border: '1px solid rgba(100, 200, 150, 0.5)',
                  borderRadius: '6px',
                  color: '#fff',
                  fontSize: '14px',
                  cursor: 'pointer',
                }}
              >
                Create Constellation
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
