import { useState } from 'react';
import { FolderOpen, Plus, Save, Trash2, Settings, Shield, Power, Cpu } from 'lucide-react';
import type { DaemonStatus, MixerStatus, MuteFunction, VodMode } from '../types/goxlr';
import { StudioSlider } from '../components/StudioSlider';
import { StudioSwitch } from '../components/StudioSwitch';
import { StudioDialog } from '../components/StudioDialog';

interface ProfilesPageProps {
  mixer: MixerStatus;
  files: DaemonStatus['files'];
  send: (command: Record<string, unknown>) => Promise<unknown>;
  sendDaemon: (command: string | Record<string, unknown>) => Promise<unknown>;
  onToast: (msg: string) => void;
}

export function ProfilesPage({ mixer, files, send, sendDaemon, onToast }: ProfilesPageProps) {
  const [modalMode, setModalMode] = useState<'new-profile' | 'new-mic' | 'saveas-profile' | 'saveas-mic' | null>(null);
  const [nameInput, setNameInput] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<{ kind: 'profile' | 'mic'; name: string } | null>(null);

  const handleSubmitModal = async () => {
    const trimmed = nameInput.trim();
    if (!trimmed) return;
    if (modalMode === 'new-profile') await send({ NewProfile: trimmed });
    if (modalMode === 'new-mic') await send({ NewMicProfile: trimmed });
    if (modalMode === 'saveas-profile') await send({ SaveProfileAs: trimmed });
    if (modalMode === 'saveas-mic') await send({ SaveMicProfileAs: trimmed });
    onToast(`Enregistré : ${trimmed}`);
    setNameInput('');
    setModalMode(null);
  };

  return (
    <div className="stack-md">
      <div className="page-header">
        <div>
          <h1 className="page-title">Profils &amp; Profils Micro</h1>
          <p className="page-subtitle">
            Tous tes profils existants (`.goxlr` et `.goxlrMicProfile`) sont directement utilisables et sauvegardables ici.
          </p>
        </div>
        <div className="row">
          <button type="button" className="btn btn-sm" onClick={() => sendDaemon({ OpenPath: 'Profiles' })}>
            <FolderOpen size={14} />
            Dossier Profils
          </button>
          <button type="button" className="btn btn-sm" onClick={() => sendDaemon({ OpenPath: 'MicProfiles' })}>
            <FolderOpen size={14} />
            Dossier Profils Micro
          </button>
        </div>
      </div>

      <div className="grid-2">
        {/* Device Profiles */}
        <section className="card stack-sm">
          <div className="card-header" style={{ marginBottom: 4 }}>
            <h2 className="card-title">Profils GoXLR ({files.profiles.length})</h2>
            <div className="row">
              <button
                type="button"
                className="btn btn-sm btn-primary"
                onClick={() => send({ SaveProfile: [] }).then(() => onToast('Profil sauvegardé'))}
              >
                <Save size={13} />
                Save
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  setNameInput('');
                  setModalMode('saveas-profile');
                }}
              >
                Save As
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  setNameInput('');
                  setModalMode('new-profile');
                }}
              >
                <Plus size={13} />
                Nouveau
              </button>
            </div>
          </div>

          {files.profiles.map((p) => {
            const active = mixer.profile_name === p;
            return (
              <div
                key={p}
                className="row"
                style={{
                  justifyContent: 'space-between',
                  padding: '9px 12px',
                  borderRadius: 9,
                  background: active ? 'var(--accent-cyan-soft)' : 'var(--bg-elevated)',
                  border: `1px solid ${active ? 'var(--accent-cyan)' : 'var(--border-subtle)'}`,
                }}
              >
                <button
                  type="button"
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--text-primary)',
                    fontWeight: active ? 700 : 500,
                    cursor: 'pointer',
                    textAlign: 'left',
                    flex: 1,
                  }}
                  onClick={() => send({ LoadProfile: [p, true] }).then(() => onToast(`Profil "${p}" chargé`))}
                >
                  {p} {active && '• Actif'}
                </button>
                {!active && (
                  <button
                    type="button"
                    className="btn btn-sm btn-danger"
                    aria-label={`Supprimer profil ${p}`}
                    onClick={() => setDeleteTarget({ kind: 'profile', name: p })}
                  >
                    <Trash2 size={13} />
                  </button>
                )}
              </div>
            );
          })}
        </section>

        {/* Mic Profiles */}
        <section className="card stack-sm">
          <div className="card-header" style={{ marginBottom: 4 }}>
            <h2 className="card-title">Profils Micro SM7B ({files.mic_profiles.length})</h2>
            <div className="row">
              <button
                type="button"
                className="btn btn-sm btn-primary"
                onClick={() => send({ SaveMicProfile: [] }).then(() => onToast('Profil micro sauvegardé'))}
              >
                <Save size={13} />
                Save
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  setNameInput('Shure SM7B Studio');
                  setModalMode('saveas-mic');
                }}
              >
                Save As
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  setNameInput('');
                  setModalMode('new-mic');
                }}
              >
                <Plus size={13} />
                Nouveau
              </button>
            </div>
          </div>

          {files.mic_profiles.map((p) => {
            const active = mixer.mic_profile_name === p;
            return (
              <div
                key={p}
                className="row"
                style={{
                  justifyContent: 'space-between',
                  padding: '9px 12px',
                  borderRadius: 9,
                  background: active ? 'var(--accent-amber-soft)' : 'var(--bg-elevated)',
                  border: `1px solid ${active ? 'var(--accent-amber)' : 'var(--border-subtle)'}`,
                }}
              >
                <button
                  type="button"
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--text-primary)',
                    fontWeight: active ? 700 : 500,
                    cursor: 'pointer',
                    textAlign: 'left',
                    flex: 1,
                  }}
                  onClick={() => send({ LoadMicProfile: [p, true] }).then(() => onToast(`Profil micro "${p}" chargé`))}
                >
                  {p} {active && '• Actif'}
                </button>
                {!active && (
                  <button
                    type="button"
                    className="btn btn-sm btn-danger"
                    aria-label={`Supprimer profil micro ${p}`}
                    onClick={() => setDeleteTarget({ kind: 'mic', name: p })}
                  >
                    <Trash2 size={13} />
                  </button>
                )}
              </div>
            );
          })}
        </section>
      </div>

      {/* Create / Save-As Modal */}
      <StudioDialog
        open={modalMode !== null}
        title={
          modalMode === 'new-profile'
            ? 'Nouveau profil GoXLR'
            : modalMode === 'new-mic'
              ? 'Nouveau profil Micro'
              : 'Enregistrer sous'
        }
        onClose={() => setModalMode(null)}
      >
        <input
          type="text"
          className="studio-input"
          autoFocus
          placeholder="Nom du profil..."
          value={nameInput}
          onChange={(e) => setNameInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleSubmitModal();
          }}
        />
        <div className="dialog-actions">
          <button type="button" className="btn" onClick={() => setModalMode(null)}>
            Annuler
          </button>
          <button type="button" className="btn btn-primary" onClick={handleSubmitModal}>
            Valider
          </button>
        </div>
      </StudioDialog>

      {/* Delete Confirmation Modal */}
      <StudioDialog
        open={deleteTarget !== null}
        title="Confirmer la suppression"
        onClose={() => setDeleteTarget(null)}
      >
        <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
          Supprimer définitivement <strong>{deleteTarget?.name}</strong> ?
        </p>
        <div className="dialog-actions">
          <button type="button" className="btn" autoFocus onClick={() => setDeleteTarget(null)}>
            Annuler
          </button>
          <button
            type="button"
            className="btn btn-danger"
            onClick={async () => {
              if (!deleteTarget) return;
              if (deleteTarget.kind === 'profile') await send({ DeleteProfile: deleteTarget.name });
              else await send({ DeleteMicProfile: deleteTarget.name });
              onToast(`Supprimé : ${deleteTarget.name}`);
              setDeleteTarget(null);
            }}
          >
            Supprimer
          </button>
        </div>
      </StudioDialog>
    </div>
  );
}

interface SystemPageProps {
  status: DaemonStatus;
  mixer: MixerStatus;
  send: (command: Record<string, unknown>) => Promise<unknown>;
  sendDaemon: (command: string | Record<string, unknown>) => Promise<unknown>;
  onToast: (msg: string) => void;
}

export function SystemPage({ status, mixer, send, sendDaemon, onToast }: SystemPageProps) {
  const { settings, cough_button, levels, hardware } = mixer;
  const { config } = status;

  return (
    <div className="stack-md">
      <div className="page-header">
        <div>
          <h1 className="page-title">Système &amp; Matériel GoXLR</h1>
          <p className="page-subtitle">
            Bouton Cough, Bleep, comportement des faders et configuration du daemon Rust GoXLR Studio.
          </p>
        </div>
      </div>

      <div className="grid-2">
        <section className="card stack-sm">
          <div className="card-header" style={{ marginBottom: 4 }}>
            <h2 className="card-title">
              <Settings size={16} color="var(--accent-cyan)" />
              Contrôles Matériels
            </h2>
          </div>

          <div className="row" style={{ justifyContent: 'space-between' }}>
            <span>Cible du bouton Cough</span>
            <select
              className="studio-select"
              value={cough_button.mute_type}
              onChange={(e) => send({ SetCoughMuteFunction: e.target.value as MuteFunction })}
            >
              <option value="All">Tout couper (All)</option>
              <option value="ToStream">Vers Stream</option>
              <option value="ToVoiceChat">Vers Voice Chat</option>
              <option value="ToPhones">Vers Casque</option>
              <option value="ToLineOut">Vers Line Out</option>
            </select>
          </div>

          <StudioSwitch
            label="Bouton Cough en mode Maintien (Hold) au lieu de Toggle"
            checked={!cough_button.is_toggle}
            onChange={(hold) => send({ SetCoughIsHold: hold })}
          />

          <StudioSlider
            label="Volume du bouton Bleep"
            value={levels.bleep}
            min={-34}
            max={0}
            accentColor="#f43f5e"
            displayValue={`${levels.bleep} dB`}
            onChange={(v) => send({ SetSwearButtonVolume: v })}
          />

          <StudioSlider
            label="Durée d'appui long Mute → All"
            value={settings.mute_hold_duration}
            min={0}
            max={5000}
            step={50}
            displayValue={`${settings.mute_hold_duration} ms`}
            onChange={(v) => send({ SetMuteHoldDuration: v })}
          />

          <StudioSwitch
            label="Verrouiller les faders quand Mute All"
            checked={settings.lock_faders}
            onChange={(v) => send({ SetLockFaders: v })}
          />
          <StudioSwitch
            label="Couper Voice Chat coupe aussi Chat Mic"
            checked={settings.vc_mute_also_mute_cm}
            onChange={(v) => send({ SetVCMuteAlsoMuteCM: v })}
          />
          <StudioSwitch
            label="Écouter les effets FX dans le retour casque"
            checked={settings.enable_monitor_with_fx}
            onChange={(v) => send({ SetMonitorWithFx: v })}
          />

          <div className="row" style={{ justifyContent: 'space-between', marginTop: 6 }}>
            <span>Mode VOD Twitch</span>
            <select
              className="studio-select"
              value={settings.vod_mode}
              onChange={(e) => send({ SetVodMode: e.target.value as VodMode })}
            >
              <option value="Routable">Routable</option>
              <option value="StreamNoMusic">Stream sans Musique</option>
            </select>
          </div>
        </section>

        <section className="card stack-sm">
          <div className="card-header" style={{ marginBottom: 4 }}>
            <h2 className="card-title">
              <Cpu size={16} color="var(--accent-amber)" />
              Daemon GoXLR Studio &amp; Infos
            </h2>
          </div>

          <div
            style={{
              padding: '10px 12px',
              borderRadius: 10,
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border-subtle)',
              fontSize: 12.5,
              display: 'grid',
              gap: 4,
            }}
          >
            <div>Modèle : <strong>GoXLR {hardware.device_type}</strong> ({hardware.colour_way})</div>
            <div>Numéro de série : <span className="tabular">{hardware.serial_number}</span></div>
            <div>Firmware : <span className="tabular">{hardware.versions.firmware.filter((x) => x !== null).join('.')}</span></div>
            <div>Daemon : <span className="tabular">v{config.daemon_version}</span> ({config.platform})</div>
          </div>

          <StudioSwitch
            label="Démarrer automatiquement avec Windows"
            checked={config.autostart_enabled}
            onChange={(v) => sendDaemon({ SetAutoStartEnabled: v })}
          />
          <StudioSwitch
            label="Afficher l'icône dans la barre des tâches (Tray)"
            checked={config.show_tray_icon}
            onChange={(v) => sendDaemon({ SetShowTrayIcon: v })}
          />
          <StudioSwitch
            label="Ouvrir GoXLR Studio au lancement du daemon"
            checked={config.open_ui_on_launch}
            onChange={(v) => sendDaemon({ SetUiLaunchOnLoad: v })}
          />
          <StudioSwitch
            label="Autoriser l'accès réseau local (contrôle mobile/tablette)"
            checked={config.allow_network_access}
            onChange={(v) => sendDaemon({ SetAllowNetworkAccess: v })}
          />

          <div className="row" style={{ marginTop: 10, paddingTop: 12, borderTop: '1px solid var(--border-subtle)' }}>
            <button type="button" className="btn btn-sm" onClick={() => sendDaemon({ OpenPath: 'Logs' })}>
              <Shield size={14} />
              Ouvrir les Logs
            </button>
            <button
              type="button"
              className="btn btn-sm btn-danger"
              onClick={() => {
                sendDaemon('StopDaemon');
                onToast('Arrêt du daemon demandé');
              }}
            >
              <Power size={14} />
              Arrêter le Daemon
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
