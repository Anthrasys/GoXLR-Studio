import { Play, Square, Trash2, Plus, Disc3 } from 'lucide-react';
import type {
  DaemonStatus,
  MixerStatus,
  SampleBank,
  SampleButton,
  SamplePlayOrder,
  SamplePlaybackMode,
} from '../types/goxlr';
import { StudioSlider } from '../components/StudioSlider';

interface SamplerPageProps {
  mixer: MixerStatus;
  files: DaemonStatus['files'];
  send: (command: Record<string, unknown>) => Promise<unknown>;
  sendDaemon: (command: string | Record<string, unknown>) => Promise<unknown>;
}

const BANKS: SampleBank[] = ['A', 'B', 'C'];
const PADS: Array<{ key: SampleButton; label: string }> = [
  { key: 'TopLeft', label: 'Pad Haut-Gauche' },
  { key: 'TopRight', label: 'Pad Haut-Droit' },
  { key: 'BottomLeft', label: 'Pad Bas-Gauche' },
  { key: 'BottomRight', label: 'Pad Bas-Droit' },
];
const PLAYBACK_MODES: SamplePlaybackMode[] = [
  'PlayNext',
  'PlayStop',
  'PlayFade',
  'StopOnRelease',
  'FadeOnRelease',
  'Loop',
];

export function SamplerPage({ mixer, files, send, sendDaemon }: SamplerPageProps) {
  const sampler = mixer.sampler;
  if (!sampler) {
    return (
      <div className="card">
        <h2 className="card-title">Sampler</h2>
        <p className="page-subtitle">Le sampler matériel n&apos;est pas disponible sur ce modèle.</p>
      </div>
    );
  }

  const activeBank = sampler.active_bank;
  const bankPads = sampler.banks[activeBank];
  const sampleNames = Object.keys(files.samples);

  return (
    <div className="stack-md">
      <div className="page-header">
        <div>
          <h1 className="page-title">Sampler &amp; Pads</h1>
          <p className="page-subtitle">
            Banques A, B et C — assigne tes samples audio, règle le mode de lecture et déclenche-les en direct.
          </p>
        </div>
        <div className="row">
          {BANKS.map((b) => (
            <button
              key={b}
              type="button"
              className={`btn ${activeBank === b ? 'btn-active' : ''}`}
              onClick={() => send({ SetActiveSamplerBank: b })}
            >
              Banque {b}
            </button>
          ))}
          <button
            type="button"
            className="btn"
            onClick={() => sendDaemon({ OpenPath: 'Samples' })}
          >
            Ouvrir dossier Samples
          </button>
        </div>
      </div>

      <section className="card">
        <StudioSlider
          label="Pré-buffer d'enregistrement (Pre-Record)"
          value={sampler.record_buffer}
          min={0}
          max={30000}
          step={500}
          accentColor="#a855f7"
          displayValue={`${(sampler.record_buffer / 1000).toFixed(1)} s`}
          onChange={(v) => send({ SetSamplerPreBufferDuration: v })}
        />
      </section>

      <div className="grid-2">
        {PADS.map((pad) => {
          const padState = bankPads?.[pad.key];
          if (!padState) return null;

          return (
            <section key={pad.key} className="card stack-sm">
              <div className="card-header" style={{ marginBottom: 4 }}>
                <h2 className="card-title">
                  <Disc3 size={16} color={padState.is_playing ? 'var(--accent-emerald)' : 'var(--accent-violet)'} />
                  {pad.label}
                </h2>
                <div className="row">
                  <button
                    type="button"
                    className="btn btn-sm btn-primary"
                    disabled={padState.samples.length === 0}
                    onClick={() => send({ PlayNextSample: [activeBank, pad.key] })}
                  >
                    <Play size={13} />
                    Play
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-danger"
                    onClick={() => send({ StopSamplePlayback: [activeBank, pad.key] })}
                  >
                    <Square size={13} />
                    Stop
                  </button>
                </div>
              </div>

              <div className="grid-2">
                <select
                  className="studio-select"
                  aria-label={`Mode de lecture ${pad.label}`}
                  value={padState.function}
                  onChange={(e) =>
                    send({ SetSamplerFunction: [activeBank, pad.key, e.target.value as SamplePlaybackMode] })
                  }
                >
                  {PLAYBACK_MODES.map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
                <select
                  className="studio-select"
                  aria-label={`Ordre de lecture ${pad.label}`}
                  value={padState.order}
                  onChange={(e) =>
                    send({ SetSamplerOrder: [activeBank, pad.key, e.target.value as SamplePlayOrder] })
                  }
                >
                  <option value="Sequential">Séquentiel</option>
                  <option value="Random">Aléatoire</option>
                </select>
              </div>

              {/* Assigned samples */}
              <div className="stack-sm" style={{ marginTop: 4 }}>
                {padState.samples.length === 0 ? (
                  <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
                    Aucun sample assigné à ce pad.
                  </p>
                ) : (
                  padState.samples.map((s, idx) => (
                    <div
                      key={`${s.name}-${idx}`}
                      className="row"
                      style={{
                        justifyContent: 'space-between',
                        padding: '6px 10px',
                        borderRadius: 8,
                        background: 'var(--bg-elevated)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <span style={{ fontSize: 12.5, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {s.name}
                      </span>
                      <div className="row" style={{ gap: 6 }}>
                        <button
                          type="button"
                          className="btn btn-sm"
                          title="Lire ce sample"
                          onClick={() => send({ PlaySampleByIndex: [activeBank, pad.key, idx] })}
                        >
                          <Play size={12} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-danger"
                          title="Retirer ce sample"
                          onClick={() => send({ RemoveSampleByIndex: [activeBank, pad.key, idx] })}
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                  ))
                )}

                {sampleNames.length > 0 && (
                  <div className="row" style={{ marginTop: 4 }}>
                    <Plus size={14} color="var(--text-secondary)" />
                    <select
                      className="studio-select"
                      style={{ flex: 1 }}
                      defaultValue=""
                      onChange={(e) => {
                        if (e.target.value) {
                          send({ AddSample: [activeBank, pad.key, e.target.value] });
                          e.target.value = '';
                        }
                      }}
                    >
                      <option value="">Ajouter un sample depuis Documents\GoXLR\Samples...</option>
                      {sampleNames.map((name) => (
                        <option key={name} value={name}>
                          {name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
