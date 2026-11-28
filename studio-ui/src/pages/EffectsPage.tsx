import { Sparkles, Save, Megaphone, Bot, Music2, AudioWaveform } from 'lucide-react';
import type {
  EchoStyle,
  EffectBankPreset,
  GenderStyle,
  HardTuneSource,
  HardTuneStyle,
  MegaphoneStyle,
  MixerStatus,
  PitchStyle,
  ReverbStyle,
  RobotStyle,
} from '../types/goxlr';
import { StudioSlider } from '../components/StudioSlider';
import { StudioSwitch } from '../components/StudioSwitch';

interface EffectsPageProps {
  mixer: MixerStatus;
  presets: string[];
  send: (command: Record<string, unknown>) => Promise<unknown>;
  onToast: (msg: string) => void;
}

const PRESET_SLOTS: EffectBankPreset[] = ['Preset1', 'Preset2', 'Preset3', 'Preset4', 'Preset5', 'Preset6'];

export function EffectsPage({ mixer, presets, send, onToast }: EffectsPageProps) {
  const fx = mixer.effects;

  if (!fx) {
    return (
      <div className="card">
        <h2 className="card-title">Effets Voix (FX)</h2>
        <p className="page-subtitle">Les effets FX matériels ne sont pas disponibles sur ce modèle (GoXLR Mini).</p>
      </div>
    );
  }

  const { reverb, echo, pitch, gender, megaphone, robot, hard_tune } = fx.current;

  return (
    <div className="stack-md">
      <div className="page-header">
        <div>
          <h1 className="page-title">Effets Voix (FX)</h1>
          <p className="page-subtitle">
            Banques FX 1 à 6, Reverb, Echo, Pitch, Gender, Megaphone, Robot et HardTune en temps réel.
          </p>
        </div>
        <div className="row">
          <StudioSwitch
            label={fx.is_enabled ? 'FX Global ACTIVÉ' : 'FX Global Coupé'}
            checked={fx.is_enabled}
            onChange={(checked) => send({ SetFXEnabled: checked })}
          />
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => send({ SaveActivePreset: [] }).then(() => onToast('Preset FX sauvegardé'))}
          >
            <Save size={15} />
            Sauvegarder ce preset
          </button>
        </div>
      </div>

      {/* 6 Effect Preset Slots */}
      <section className="card">
        <div className="card-header">
          <h2 className="card-title">
            <Sparkles size={16} color="var(--accent-violet)" aria-hidden="true" />
            Banques FX (Boutons 1 – 6)
          </h2>
          {presets.length > 0 && (
            <div className="row">
              <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Charger un fichier .preset :</span>
              <select
                className="studio-select"
                defaultValue=""
                onChange={(e) => {
                  if (e.target.value) {
                    send({ LoadEffectPreset: e.target.value }).then(() =>
                      onToast(`Preset "${e.target.value}" chargé`)
                    );
                    e.target.value = '';
                  }
                }}
              >
                <option value="">Choisir un preset...</option>
                {presets.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, minmax(0, 1fr))', gap: 8 }}>
          {PRESET_SLOTS.map((slot, idx) => {
            const active = fx.active_preset === slot;
            const name = fx.preset_names[slot] || `Preset ${idx + 1}`;
            return (
              <button
                key={slot}
                type="button"
                className={`btn ${active ? 'btn-active' : ''}`}
                style={{ flexDirection: 'column', padding: '10px 8px', gap: 2 }}
                onClick={() => send({ SetActiveEffectPreset: slot })}
              >
                <span className="tabular" style={{ fontSize: 10, opacity: 0.75 }}>
                  SLOT {idx + 1}
                </span>
                <span style={{ fontSize: 12.5, overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '100%' }}>
                  {name}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main 4 Encoders: Reverb, Echo, Pitch, Gender */}
      <div className="grid-2">
        <section className="card">
          <div className="card-header">
            <h2 className="card-title">
              <AudioWaveform size={16} color="var(--accent-cyan)" aria-hidden="true" />
              Reverb
            </h2>
            <select
              className="studio-select"
              value={reverb.style}
              onChange={(e) => send({ SetReverbStyle: e.target.value as ReverbStyle })}
            >
              {(['Library', 'DarkBloom', 'MusicClub', 'RealPlate', 'Chapel', 'HockeyArena'] as ReverbStyle[]).map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div className="stack-sm">
            <StudioSlider label="Amount" value={reverb.amount} min={0} max={100} displayValue={`${reverb.amount}%`} onChange={(v) => send({ SetReverbAmount: v })} />
            <StudioSlider label="Decay" value={reverb.decay} min={10} max={20000} step={50} displayValue={`${reverb.decay} ms`} onChange={(v) => send({ SetReverbDecay: v })} />
            <div className="grid-2">
              <StudioSlider label="Pre-Delay" value={reverb.pre_delay} min={0} max={100} displayValue={`${reverb.pre_delay} ms`} onChange={(v) => send({ SetReverbPreDelay: v })} />
              <StudioSlider label="Diffuse" value={reverb.diffuse} min={-50} max={50} displayValue={`${reverb.diffuse}`} onChange={(v) => send({ SetReverbDiffuse: v })} />
            </div>
          </div>
        </section>

        <section className="card">
          <div className="card-header">
            <h2 className="card-title">
              <AudioWaveform size={16} color="var(--accent-violet)" aria-hidden="true" />
              Echo
            </h2>
            <select
              className="studio-select"
              value={echo.style}
              onChange={(e) => send({ SetEchoStyle: e.target.value as EchoStyle })}
            >
              {(['Quarter', 'Eighth', 'Triplet', 'PingPong', 'ClassicSlap', 'MultiTap'] as EchoStyle[]).map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div className="stack-sm">
            <StudioSlider label="Amount" value={echo.amount} min={0} max={100} accentColor="#a855f7" displayValue={`${echo.amount}%`} onChange={(v) => send({ SetEchoAmount: v })} />
            <StudioSlider label="Feedback" value={echo.feedback} min={0} max={100} accentColor="#a855f7" displayValue={`${echo.feedback}%`} onChange={(v) => send({ SetEchoFeedback: v })} />
            <StudioSlider label="Tempo" value={echo.tempo} min={45} max={300} accentColor="#a855f7" displayValue={`${echo.tempo} BPM`} onChange={(v) => send({ SetEchoTempo: v })} />
          </div>
        </section>

        <section className="card">
          <div className="card-header">
            <h2 className="card-title">Pitch &amp; Gender</h2>
          </div>
          <div className="stack-sm">
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <strong>Pitch</strong>
              <select
                className="studio-select"
                value={pitch.style}
                onChange={(e) => send({ SetPitchStyle: e.target.value as PitchStyle })}
              >
                <option value="Narrow">Narrow (-12..+12)</option>
                <option value="Wide">Wide (-24..+24)</option>
              </select>
            </div>
            <StudioSlider
              label="Pitch Amount"
              value={pitch.amount}
              min={pitch.style === 'Wide' ? -24 : -12}
              max={pitch.style === 'Wide' ? 24 : 12}
              accentColor="#f59e0b"
              displayValue={`${pitch.amount > 0 ? '+' : ''}${pitch.amount}`}
              onChange={(v) => send({ SetPitchAmount: v })}
            />
            <StudioSlider
              label="Pitch Character"
              value={pitch.character}
              min={0}
              max={100}
              accentColor="#f59e0b"
              displayValue={`${pitch.character}%`}
              onChange={(v) => send({ SetPitchCharacter: v })}
            />

            <div className="row" style={{ justifyContent: 'space-between', marginTop: 8 }}>
              <strong>Gender</strong>
              <select
                className="studio-select"
                value={gender.style}
                onChange={(e) => send({ SetGenderStyle: e.target.value as GenderStyle })}
              >
                <option value="Narrow">Narrow</option>
                <option value="Medium">Medium</option>
                <option value="Wide">Wide</option>
              </select>
            </div>
            <StudioSlider
              label="Gender Amount"
              value={gender.amount}
              min={-50}
              max={50}
              accentColor="#ec4899"
              displayValue={`${gender.amount > 0 ? '+' : ''}${gender.amount}`}
              onChange={(v) => send({ SetGenderAmount: v })}
            />
          </div>
        </section>

        {/* Megaphone, Robot, HardTune */}
        <section className="card stack-sm">
          <div className="card-header" style={{ marginBottom: 4 }}>
            <h2 className="card-title">
              <Megaphone size={16} color="var(--accent-amber)" aria-hidden="true" />
              Megaphone
            </h2>
            <StudioSwitch
              label={megaphone.is_enabled ? 'ON' : 'OFF'}
              checked={megaphone.is_enabled}
              onChange={(c) => send({ SetMegaphoneEnabled: c })}
            />
          </div>
          <div className="row">
            <select
              className="studio-select"
              value={megaphone.style}
              onChange={(e) => send({ SetMegaphoneStyle: e.target.value as MegaphoneStyle })}
            >
              {(['Megaphone', 'Radio', 'OnThePhone', 'Overdrive', 'BuzzCutt', 'Tweed'] as MegaphoneStyle[]).map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <div style={{ flex: 1 }}>
              <StudioSlider label="Amount" value={megaphone.amount} min={0} max={100} displayValue={`${megaphone.amount}%`} onChange={(v) => send({ SetMegaphoneAmount: v })} />
            </div>
          </div>

          <div className="card-header" style={{ marginTop: 8, marginBottom: 4, paddingTop: 10, borderTop: '1px solid var(--border-subtle)' }}>
            <h2 className="card-title">
              <Bot size={16} color="var(--accent-cyan)" aria-hidden="true" />
              Robot
            </h2>
            <StudioSwitch
              label={robot.is_enabled ? 'ON' : 'OFF'}
              checked={robot.is_enabled}
              onChange={(c) => send({ SetRobotEnabled: c })}
            />
          </div>
          <div className="row">
            <select
              className="studio-select"
              value={robot.style}
              onChange={(e) => send({ SetRobotStyle: e.target.value as RobotStyle })}
            >
              {(['Robot1', 'Robot2', 'Robot3'] as RobotStyle[]).map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <div style={{ flex: 1 }}>
              <StudioSlider label="Dry Mix" value={robot.dry_mix} min={-36} max={0} displayValue={`${robot.dry_mix} dB`} onChange={(v) => send({ SetRobotDryMix: v })} />
            </div>
          </div>

          <div className="card-header" style={{ marginTop: 8, marginBottom: 4, paddingTop: 10, borderTop: '1px solid var(--border-subtle)' }}>
            <h2 className="card-title">
              <Music2 size={16} color="var(--accent-emerald)" aria-hidden="true" />
              HardTune
            </h2>
            <StudioSwitch
              label={hard_tune.is_enabled ? 'ON' : 'OFF'}
              checked={hard_tune.is_enabled}
              onChange={(c) => send({ SetHardTuneEnabled: c })}
            />
          </div>
          <div className="row">
            <select
              className="studio-select"
              value={hard_tune.style}
              onChange={(e) => send({ SetHardTuneStyle: e.target.value as HardTuneStyle })}
            >
              {(['Natural', 'Medium', 'Hard'] as HardTuneStyle[]).map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <select
              className="studio-select"
              value={hard_tune.source}
              onChange={(e) => send({ SetHardTuneSource: e.target.value as HardTuneSource })}
            >
              {(['All', 'Music', 'Game', 'LineIn', 'System'] as HardTuneSource[]).map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <div style={{ flex: 1 }}>
              <StudioSlider label="Amount" value={hard_tune.amount} min={0} max={100} accentColor="#10b981" displayValue={`${hard_tune.amount}%`} onChange={(v) => send({ SetHardTuneAmount: v })} />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
