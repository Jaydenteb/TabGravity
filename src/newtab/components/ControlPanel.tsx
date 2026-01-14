import type { FunctionComponent } from 'preact';
import { useState } from 'preact/hooks';
import type {
  ViewMode,
  Achievement,
  GravityStats,
  SessionSnapshot,
  ClosedTab,
} from '../../shared/types';
import { calculateGravityScore } from '../../shared/achievements';

interface Props {
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;
  stats: GravityStats;
  achievements: Achievement[];
  snapshots: SessionSnapshot[];
  closedHistory: ClosedTab[];
  tabCount: number;
  onSaveSnapshot: () => void;
  onRestoreSnapshot: (snapshot: SessionSnapshot) => void;
  onRestoreTab: (tab: ClosedTab) => void;
  onDeleteSnapshot: (id: string) => void;
}

export const ControlPanel: FunctionComponent<Props> = ({
  viewMode,
  setViewMode,
  stats,
  achievements,
  snapshots,
  closedHistory,
  tabCount,
  onSaveSnapshot,
  onRestoreSnapshot,
  onRestoreTab,
  onDeleteSnapshot,
}) => {
  const [expanded, setExpanded] = useState(false);
  const [activeTab, setActiveTab] = useState<'views' | 'history' | 'snapshots' | 'achievements'>('views');

  const gravityScore = calculateGravityScore(stats, tabCount);
  const unlockedCount = achievements.filter(a => a.unlockedAt).length;

  const buttonStyle = {
    padding: '6px 12px',
    background: 'rgba(255, 255, 255, 0.1)',
    border: '1px solid rgba(255, 255, 255, 0.2)',
    borderRadius: '6px',
    color: '#fff',
    fontSize: '12px',
    cursor: 'pointer',
    transition: 'all 0.2s',
  };

  const activeButtonStyle = {
    ...buttonStyle,
    background: 'rgba(100, 150, 255, 0.3)',
    borderColor: 'rgba(100, 150, 255, 0.5)',
  };

  return (
    <div
      style={{
        position: 'fixed',
        top: '10px',
        right: '10px',
        zIndex: 100,
        fontFamily: 'system-ui, sans-serif',
      }}
    >
      {/* Collapsed view - just score and toggle */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          padding: '8px 12px',
          background: 'rgba(20, 20, 40, 0.9)',
          borderRadius: '10px',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          cursor: 'pointer',
        }}
        onClick={() => setExpanded(!expanded)}
      >
        <div style={{ color: '#ffd700', fontWeight: 'bold', fontSize: '14px' }}>
          ⭐ {gravityScore}
        </div>
        <div style={{ color: '#888', fontSize: '12px' }}>
          {tabCount} tabs
        </div>
        <div style={{ color: '#666', fontSize: '10px' }}>
          🏆 {unlockedCount}/{achievements.length}
        </div>
        <div style={{ color: '#666', fontSize: '16px' }}>
          {expanded ? '▼' : '◀'}
        </div>
      </div>

      {/* Expanded panel */}
      {expanded && (
        <div
          style={{
            marginTop: '8px',
            padding: '12px',
            background: 'rgba(20, 20, 40, 0.95)',
            borderRadius: '10px',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            width: '300px',
            maxHeight: '400px',
            overflow: 'auto',
          }}
        >
          {/* Tab buttons */}
          <div style={{ display: 'flex', gap: '6px', marginBottom: '12px', flexWrap: 'wrap' }}>
            {(['views', 'history', 'snapshots', 'achievements'] as const).map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                style={activeTab === tab ? activeButtonStyle : buttonStyle}
              >
                {tab === 'views' && '👁️ Views'}
                {tab === 'history' && '⏰ History'}
                {tab === 'snapshots' && '📸 Snapshots'}
                {tab === 'achievements' && '🏆 Achievements'}
              </button>
            ))}
          </div>

          {/* Views tab */}
          {activeTab === 'views' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ color: '#888', fontSize: '11px', marginBottom: '4px' }}>
                Visualization Mode
              </div>
              {(['default', 'heatmap', 'age', 'duplicates'] as ViewMode[]).map(mode => (
                <button
                  key={mode}
                  onClick={() => setViewMode(mode)}
                  style={viewMode === mode ? activeButtonStyle : buttonStyle}
                >
                  {mode === 'default' && '🌌 Default'}
                  {mode === 'heatmap' && '🔥 Heat Map'}
                  {mode === 'age' && '📅 Tab Age'}
                  {mode === 'duplicates' && '👯 Duplicates'}
                </button>
              ))}
            </div>
          )}

          {/* History tab (Time Travel) */}
          {activeTab === 'history' && (
            <div>
              <div style={{ color: '#888', fontSize: '11px', marginBottom: '8px' }}>
                Recently Closed ({closedHistory.length})
              </div>
              {closedHistory.length === 0 ? (
                <div style={{ color: '#666', fontSize: '12px', textAlign: 'center', padding: '20px' }}>
                  No closed tabs yet
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {closedHistory.slice(0, 10).map((tab, i) => (
                    <div
                      key={i}
                      onClick={() => onRestoreTab(tab)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        padding: '8px',
                        background: 'rgba(255, 255, 255, 0.05)',
                        borderRadius: '6px',
                        cursor: 'pointer',
                      }}
                    >
                      {tab.faviconUrl && (
                        <img src={tab.faviconUrl} style={{ width: '16px', height: '16px' }} />
                      )}
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{
                          color: '#fff',
                          fontSize: '12px',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}>
                          {tab.title}
                        </div>
                        <div style={{ color: '#666', fontSize: '10px' }}>
                          {tab.domain} • {formatTimeAgo(tab.closedAt)}
                        </div>
                      </div>
                      <div style={{ color: '#4a9', fontSize: '10px' }}>↩️</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Snapshots tab */}
          {activeTab === 'snapshots' && (
            <div>
              <button
                onClick={onSaveSnapshot}
                style={{
                  ...buttonStyle,
                  width: '100%',
                  marginBottom: '12px',
                  background: 'rgba(100, 200, 100, 0.2)',
                }}
              >
                📸 Save Current Session
              </button>
              <div style={{ color: '#888', fontSize: '11px', marginBottom: '8px' }}>
                Saved Snapshots ({snapshots.length})
              </div>
              {snapshots.length === 0 ? (
                <div style={{ color: '#666', fontSize: '12px', textAlign: 'center', padding: '20px' }}>
                  No snapshots saved
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {snapshots.map(snapshot => (
                    <div
                      key={snapshot.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        padding: '8px',
                        background: 'rgba(255, 255, 255, 0.05)',
                        borderRadius: '6px',
                      }}
                    >
                      <div style={{ flex: 1 }}>
                        <div style={{ color: '#fff', fontSize: '12px' }}>
                          {snapshot.name}
                        </div>
                        <div style={{ color: '#666', fontSize: '10px' }}>
                          {snapshot.tabCount} tabs • {formatTimeAgo(snapshot.createdAt)}
                        </div>
                      </div>
                      <button
                        onClick={() => onRestoreSnapshot(snapshot)}
                        style={{ ...buttonStyle, padding: '4px 8px', fontSize: '10px' }}
                      >
                        Restore
                      </button>
                      <button
                        onClick={() => onDeleteSnapshot(snapshot.id)}
                        style={{ ...buttonStyle, padding: '4px 8px', fontSize: '10px', color: '#f66' }}
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Achievements tab */}
          {activeTab === 'achievements' && (
            <div>
              <div style={{ color: '#888', fontSize: '11px', marginBottom: '8px' }}>
                Progress: {unlockedCount}/{achievements.length} unlocked
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {achievements.map(achievement => (
                  <div
                    key={achievement.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      padding: '8px',
                      background: achievement.unlockedAt
                        ? 'rgba(255, 215, 0, 0.1)'
                        : 'rgba(255, 255, 255, 0.03)',
                      borderRadius: '6px',
                      opacity: achievement.unlockedAt ? 1 : 0.6,
                    }}
                  >
                    <div style={{ fontSize: '20px' }}>{achievement.icon}</div>
                    <div style={{ flex: 1 }}>
                      <div style={{ color: '#fff', fontSize: '12px' }}>
                        {achievement.name}
                      </div>
                      <div style={{ color: '#888', fontSize: '10px' }}>
                        {achievement.description}
                      </div>
                      {!achievement.unlockedAt && (
                        <div style={{
                          marginTop: '4px',
                          height: '3px',
                          background: 'rgba(255, 255, 255, 0.1)',
                          borderRadius: '2px',
                          overflow: 'hidden',
                        }}>
                          <div style={{
                            height: '100%',
                            width: `${Math.min(100, (achievement.progress / achievement.target) * 100)}%`,
                            background: 'rgba(100, 150, 255, 0.5)',
                          }} />
                        </div>
                      )}
                    </div>
                    {achievement.unlockedAt && (
                      <div style={{ color: '#ffd700', fontSize: '12px' }}>✓</div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

function formatTimeAgo(timestamp: number): string {
  const seconds = Math.floor((Date.now() - timestamp) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}
