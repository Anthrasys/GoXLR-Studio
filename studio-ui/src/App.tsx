import { useEffect, useState } from 'react';
import {
  Mic,
  SlidersHorizontal,
  Grid2x2,
  Sparkles,
  Disc3,
  Palette,
  FolderKanban,
  Settings,
  Save,
} from 'lucide-react';
import { goxlrClient, type ConnectionState } from './api/goxlrClient';
import type { DaemonStatus } from './types/goxlr';
import { MicStudioPage } from './pages/MicStudioPage';
import { MixerPage } from './pages/MixerPage';
import { RoutingPage } from './pages/RoutingPage';
import { EffectsPage } from './pages/EffectsPage';
import { SamplerPage } from './pages/SamplerPage';
import { LightingPage } from './pages/LightingPage';
import { ProfilesPage, SystemPage } from './pages/ProfilesAndSystemPage';

type TabId = 'mic' | 'mixer' | 'routing' | 'effects' | 'sampler' | 'lighting' | 'profiles' | 'system';

const NAV_ITEMS: Array<{ id: TabId; label: string; icon: typeof Mic; badge?: string }> = [
  { id: 'mic', label: 'Micro & EQ', icon: Mic, badge: 'SM7B' },
  { id: 'mixer', label: 'Mixer & Faders', icon: SlidersHorizontal },
  { id: 'routing', label: 'Routing', icon: Grid2x2 },
  { id: 'effects', label: 'Effets FX', icon: Sparkles },
  { id: 'sampler', label: 'Sampler', icon: Disc3 },
  { id: 'lighting', label: 'Éclairage RGB', icon: Palette },
  { id: 'profiles', label: 'Profils', icon: FolderKanban },
  { id: 'system', label: 'Système', icon: Settings },
];

export function App() {
  const [tab, setTab] = useState<TabId>('mic');
  const [status, setStatus] = useState<DaemonStatus | null>(null);
  const [conn, setConn] = useState<ConnectionState>('connecting');
  const [connError, setConnError] = useState<string | undefined>();
  const [selectedSerial, setSelectedSerial] = useState<string>('');
  const [micLevel, setMicLevel] = useState<number>(0);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const offStatus = goxlrClient.onStatus((s) => {
      setStatus(s);
      const keys = Object.keys(s.mixers);
      if (keys.length > 0) {
        setSelectedSerial((prev) => (prev && s.mixers[prev] ? prev : keys[0]));
      }
    });
    const offConn = goxlrClient.onConnection((c, err) => {
      setConn(c);
      setConnError(err);
    });
    const offLevel = goxlrClient.onMicLevel((lvl) => setMicLevel(lvl));

    goxlrClient.connect();
    return () => {
      offStatus();
      offConn();
      offLevel();
    };
  }, []);

  useEffect(() => {
    if (selectedSerial) {
      goxlrClient.setActiveSerial(selectedSerial);
    }
  }, [selectedSerial]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((cur) => (cur === msg ? null : cur));
    }, 2800);
  };

  const mixer = status && selectedSerial ? status.mixers[selectedSerial] : null;
  const serials = status ? Object.keys(status.mixers) : [];

  const send = (command: Record<string, unknown>) => {
    if (!selectedSerial) return Promise.reject(new Error('Aucune GoXLR détectée'));
    return goxlrClient.sendCommand(selectedSerial, command);
  };

  const sendDaemon = (command: string | Record<string, unknown>) => {
    return goxlrClient.sendDaemonCommand(command);
  };

  const micDb = micLevel > 0.0001 ? Math.max(-60, Math.min(0, 20 * Math.log10(micLevel))) : -60;
  const meterRatio = Math.max(0, Math.min(1, (micDb + 60) / 60));

  return (
    <div className="studio-shell">
      {/* Slim Top Console Bar */}
      <header className="studio-header">
        <div className="brand-group">
          <div className="brand-logo" aria-hidden="true">
            <SlidersHorizontal size={15} />
          </div>
          <div>
            <div className="brand-title">GoXLR Studio</div>
            <div className="brand-sub">
              <span>{mixer ? `GoXLR ${mixer.hardware.device_type}` : 'Hors ligne'}</span>
              <span>·</span>
              <span style={{ color: 'var(--accent-copper)' }}>Shure SM7B</span>
            </div>
          </div>
        </div>

        <div className="header-controls">
          {serials.length > 1 && (
            <div className="profile-pill">
              <label htmlFor="device-select">Unit</label>
              <select
                id="device-select"
                value={selectedSerial}
                onChange={(e) => setSelectedSerial(e.target.value)}
              >
                {serials.map((s) => (
                  <option key={s} value={s}>
                    {status?.mixers[s]?.hardware.device_type} ({s.slice(-6)})
                  </option>
                ))}
              </select>
            </div>
          )}

          {mixer && status && (
            <>
              <div className="profile-pill">
                <label htmlFor="header-profile">Profil</label>
                <select
                  id="header-profile"
                  value={mixer.profile_name}
                  onChange={(e) => send({ LoadProfile: [e.target.value, true] })}
                >
                  {status.files.profiles.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
                <button
                  type="button"
                  className="icon-btn"
                  title="Sauvegarder le profil"
                  onClick={() => send({ SaveProfile: [] }).then(() => showToast('Profil sauvegardé'))}
                >
                  <Save size={13} />
                </button>
              </div>

              <div className="profile-pill">
                <label htmlFor="header-mic-profile">Micro</label>
                <select
                  id="header-mic-profile"
                  value={mixer.mic_profile_name}
                  onChange={(e) => send({ LoadMicProfile: [e.target.value, true] })}
                >
                  {status.files.mic_profiles.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
                <button
                  type="button"
                  className="icon-btn"
                  title="Sauvegarder le profil micro"
                  onClick={() => send({ SaveMicProfile: [] }).then(() => showToast('Profil micro sauvegardé'))}
                >
                  <Save size={13} />
                </button>
              </div>

              {/* 12-segment Hardware LED VU Meter */}
              <div className="header-meter" title="Niveau Micro SM7B en temps réel">
                <div className="led-strip" aria-hidden="true">
                  {Array.from({ length: 12 }, (_, idx) => {
                    const segNorm = (idx + 1) / 12;
                    const on = meterRatio >= segNorm;
                    const cls = !on ? '' : segNorm > 0.85 ? 'on-red' : segNorm > 0.66 ? 'on-amber' : 'on-green';
                    return <span key={idx} className={`led-seg ${cls}`} />;
                  })}
                </div>
                <span className="tabular" style={{ fontSize: 11, color: 'var(--text-secondary)', width: 34, textAlign: 'right' }}>
                  {micDb <= -59 ? '-∞' : `${Math.round(micDb)}`}
                </span>
              </div>
            </>
          )}

          <div className={`status-badge ${conn}`}>
            <span className="status-dot" aria-hidden="true" />
            <span>
              {conn === 'connected' ? 'Connecté' : conn === 'connecting' ? 'Connexion...' : 'Hors ligne'}
            </span>
          </div>
        </div>
      </header>

      {/* Left Sidebar Navigation */}
      <aside className="studio-sidebar">
        <div>
          <div className="nav-section-label">Console</div>
          <nav className="nav-list" aria-label="Navigation principale">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`nav-item ${tab === item.id ? 'active' : ''}`}
                  aria-current={tab === item.id ? 'page' : undefined}
                  onClick={() => setTab(item.id)}
                >
                  <Icon size={15} aria-hidden="true" />
                  <span>{item.label}</span>
                  {item.badge && <span className="nav-badge">{item.badge}</span>}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="sidebar-footer">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>Shure SM7B</span>
            <span className="tabular" style={{ color: 'var(--accent-copper)', fontWeight: 700 }}>
              {mixer ? `${mixer.mic_status.mic_gains[mixer.mic_status.mic_type]} dB` : '—'}
            </span>
          </div>
          <div style={{ color: 'var(--text-muted)', fontSize: 11 }}>
            Direct XLR · F0 ~104 Hz
          </div>
        </div>
      </aside>

      {/* Main Workspace */}
      <main className="studio-main">
        {!status || !mixer ? (
          <div className="card" style={{ maxWidth: 520, margin: '64px auto', textAlign: 'center', padding: 28 }}>
            <h1 className="page-title" style={{ marginBottom: 8 }}>
              {conn === 'connected' ? 'Aucune GoXLR détectée sur USB' : 'Connexion au daemon GoXLR...'}
            </h1>
            <p className="page-subtitle" style={{ marginBottom: 16 }}>
              {connError || 'Vérifie que ta GoXLR est branchée et que l’ancienne app officielle TC-Helicon est fermée.'}
            </p>
            <button type="button" className="btn btn-primary" onClick={() => goxlrClient.connect()}>
              Reconnecter
            </button>
          </div>
        ) : (
          <>
            {tab === 'mic' && <MicStudioPage mixer={mixer} micLevel={micLevel} send={send} onToast={showToast} />}
            {tab === 'mixer' && <MixerPage mixer={mixer} send={send} />}
            {tab === 'routing' && <RoutingPage mixer={mixer} send={send} />}
            {tab === 'effects' && (
              <EffectsPage mixer={mixer} presets={status.files.presets} send={send} onToast={showToast} />
            )}
            {tab === 'sampler' && (
              <SamplerPage mixer={mixer} files={status.files} send={send} sendDaemon={sendDaemon} />
            )}
            {tab === 'lighting' && <LightingPage mixer={mixer} send={send} onToast={showToast} />}
            {tab === 'profiles' && (
              <ProfilesPage
                mixer={mixer}
                files={status.files}
                send={send}
                sendDaemon={sendDaemon}
                onToast={showToast}
              />
            )}
            {tab === 'system' && (
              <SystemPage
                status={status}
                mixer={mixer}
                send={send}
                sendDaemon={sendDaemon}
                onToast={showToast}
              />
            )}
          </>
        )}

        {toast && (
          <div
            role="status"
            aria-live="polite"
            style={{
              position: 'fixed',
              right: 20,
              bottom: 20,
              padding: '8px 14px',
              borderRadius: 8,
              background: 'var(--bg-raised)',
              border: '1px solid var(--accent-copper)',
              color: 'var(--text-primary)',
              fontWeight: 500,
              fontSize: 12.5,
              boxShadow: '0 10px 28px rgba(0,0,0,0.6)',
              zIndex: 100,
            }}
          >
            {toast}
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
