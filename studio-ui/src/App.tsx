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
  Wifi,
  WifiOff,
  Loader2,
  Volume2,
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
  { id: 'effects', label: 'Effets (FX)', icon: Sparkles },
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
    }, 3000);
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
  const headerMeterPct = Math.max(0, Math.min(100, ((micDb + 60) / 60) * 100));

  return (
    <div className="studio-shell">
      {/* Persistent Top Studio Bar */}
      <header className="studio-header">
        <div className="brand-group">
          <div className="brand-logo" aria-hidden="true">
            <SlidersHorizontal size={18} />
          </div>
          <div>
            <div className="brand-title">GoXLR Studio</div>
            <div className="brand-sub">
              <span>{mixer ? `GoXLR ${mixer.hardware.device_type}` : 'En attente de GoXLR'}</span>
              <span>•</span>
              <span style={{ color: 'var(--accent-amber)', fontWeight: 600 }}>Shure SM7B Edition</span>
            </div>
          </div>
        </div>

        <div className="header-controls">
          {serials.length > 1 && (
            <div className="profile-pill">
              <label htmlFor="device-select">Appareil</label>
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
                  className="btn btn-sm"
                  style={{ padding: '3px 6px' }}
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
                  className="btn btn-sm"
                  style={{ padding: '3px 6px' }}
                  title="Sauvegarder le profil micro"
                  onClick={() => send({ SaveMicProfile: [] }).then(() => showToast('Profil micro sauvegardé'))}
                >
                  <Save size={13} />
                </button>
              </div>

              <div className="header-meter" title="Niveau Micro SM7B en temps réel">
                <Volume2 size={14} color="var(--accent-cyan)" aria-hidden="true" />
                <div className="meter-bar-track">
                  <div className="meter-bar-fill" style={{ width: `${headerMeterPct}%` }} />
                </div>
                <span className="tabular" style={{ fontSize: 11, width: 44, textAlign: 'right' }}>
                  {micDb <= -59 ? '-∞' : `${Math.round(micDb)}dB`}
                </span>
              </div>
            </>
          )}

          <div className={`status-badge ${conn}`}>
            {conn === 'connected' && <Wifi size={13} aria-hidden="true" />}
            {conn === 'connecting' && <Loader2 size={13} aria-hidden="true" />}
            {conn === 'disconnected' && <WifiOff size={13} aria-hidden="true" />}
            <span>
              {conn === 'connected'
                ? 'Connecté'
                : conn === 'connecting'
                  ? 'Connexion...'
                  : 'Déconnecté'}
            </span>
          </div>
        </div>
      </header>

      {/* Left Sidebar Navigation */}
      <aside className="studio-sidebar">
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
                <Icon size={17} aria-hidden="true" />
                <span>{item.label}</span>
                {item.badge && <span className="nav-badge">{item.badge}</span>}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div style={{ fontWeight: 700, color: 'var(--text-primary)', marginBottom: 4 }}>
            Shure SM7B Direct
          </div>
          <div>
            Gain recommandé : <strong className="tabular">55–60 dB</strong>
          </div>
          {mixer && (
            <div style={{ marginTop: 4 }}>
              Gain actuel :{' '}
              <strong className="tabular" style={{ color: 'var(--accent-cyan)' }}>
                {mixer.mic_status.mic_gains[mixer.mic_status.mic_type]} dB
              </strong>{' '}
              ({mixer.mic_status.mic_type})
            </div>
          )}
        </div>
      </aside>

      {/* Main Workspace */}
      <main className="studio-main">
        {!status || !mixer ? (
          <div className="card" style={{ maxWidth: 620, margin: '48px auto', textAlign: 'center', padding: 32 }}>
            <h1 className="page-title" style={{ marginBottom: 10 }}>
              {conn === 'connected'
                ? 'Aucune GoXLR détectée sur USB'
                : 'Connexion au daemon GoXLR Studio...'}
            </h1>
            <p className="page-subtitle" style={{ marginBottom: 18 }}>
              {connError ||
                'Vérifie que ta GoXLR est branchée en USB et que l’ancienne application officielle TC-Helicon GoXLR est fermée (les deux ne peuvent pas contrôler l’USB en même temps).'}
            </p>
            <button type="button" className="btn btn-primary" onClick={() => goxlrClient.connect()}>
              Réessayer la connexion
            </button>
          </div>
        ) : (
          <>
            {tab === 'mic' && (
              <MicStudioPage mixer={mixer} micLevel={micLevel} send={send} onToast={showToast} />
            )}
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
              right: 22,
              bottom: 22,
              padding: '10px 16px',
              borderRadius: 10,
              background: 'var(--bg-elevated)',
              border: '1px solid var(--accent-cyan)',
              color: 'var(--text-primary)',
              fontWeight: 600,
              fontSize: 13,
              boxShadow: '0 10px 30px rgba(0,0,0,0.55)',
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
