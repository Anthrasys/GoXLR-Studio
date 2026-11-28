import { Volume2, VolumeX, SlidersHorizontal, Link2, Unlink2 } from 'lucide-react';
import {
  ALL_CHANNELS,
  FADER_CHANNELS,
  type ChannelName,
  type FaderName,
  type MixerStatus,
  type MuteFunction,
  type SubMixChannelName,
} from '../types/goxlr';
import { StudioSlider } from '../components/StudioSlider';
import { StudioSwitch } from '../components/StudioSwitch';

interface MixerPageProps {
  mixer: MixerStatus;
  send: (command: Record<string, unknown>) => Promise<unknown>;
}

const FADERS: FaderName[] = ['A', 'B', 'C', 'D'];
const MUTE_OPTIONS: Array<{ value: MuteFunction; label: string }> = [
  { value: 'All', label: 'Tout couper (All)' },
  { value: 'ToStream', label: 'Couper vers Stream' },
  { value: 'ToVoiceChat', label: 'Couper vers Voice Chat' },
  { value: 'ToPhones', label: 'Couper vers Casque' },
  { value: 'ToLineOut', label: 'Couper vers Line Out' },
  { value: 'ToStream2', label: 'Couper vers Stream 2' },
  { value: 'ToStreams', label: 'Couper vers tous les Streams' },
];

export function MixerPage({ mixer, send }: MixerPageProps) {
  const { fader_status, levels } = mixer;
  const submixEnabled = levels.submix !== null;

  return (
    <div className="stack-md">
      <div className="page-header">
        <div>
          <h1 className="page-title">Mixer &amp; Faders Motorisés</h1>
          <p className="page-subtitle">
            Synchronisé en temps réel avec les 4 faders motorisés, écrans scribble et volumes de ta GoXLR.
          </p>
        </div>
        {levels.submix_supported && (
          <StudioSwitch
            label="Submixes (Mix A / B)"
            checked={submixEnabled}
            onChange={(checked) => send({ SetSubMixEnabled: checked })}
          />
        )}
      </div>

      {/* 4 Motorized Faders */}
      <section className="fader-deck" aria-label="Faders Motorisés A à D">
        {FADERS.map((faderKey) => {
          const fader = fader_status[faderKey];
          const chMeta = ALL_CHANNELS.find((c) => c.key === fader.channel);
          const vol = levels.volumes[fader.channel] ?? 0;
          const pct = Math.round((vol / 255) * 100);
          const isMuted = fader.mute_state !== 'Unmuted';
          const scribble = fader.scribble;

          return (
            <div key={faderKey} className="fader-unit">
              <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="tabular" style={{ fontWeight: 700, fontSize: 12, color: 'var(--text-secondary)' }}>
                  FADER {faderKey}
                </span>
                <span className="tabular" style={{ fontWeight: 700, fontSize: 13, color: chMeta?.color ?? 'var(--accent-cyan)' }}>
                  {pct}%
                </span>
              </div>

              {/* Scribble Strip Preview */}
              <div className={`scribble-screen ${scribble?.inverted ? 'inverted' : ''}`}>
                <span style={{ fontSize: 10, opacity: 0.72, fontFamily: 'var(--font-mono)' }}>
                  {scribble?.left_text || faderKey}
                </span>
                <strong style={{ fontSize: 13.5, letterSpacing: '0.02em' }}>
                  {scribble?.bottom_text || chMeta?.label || fader.channel}
                </strong>
              </div>

              {/* Channel Selector */}
              <select
                className="studio-select"
                style={{ width: '100%' }}
                aria-label={`Canal du fader ${faderKey}`}
                value={fader.channel}
                onChange={(e) => send({ SetFader: [faderKey, e.target.value as ChannelName] })}
              >
                {FADER_CHANNELS.map((ch) => (
                  <option key={ch} value={ch}>
                    {ALL_CHANNELS.find((c) => c.key === ch)?.label ?? ch}
                  </option>
                ))}
              </select>

              {/* Vertical Motorized Fader */}
              <StudioSlider
                label={`Volume Fader ${faderKey}`}
                value={vol}
                min={0}
                max={255}
                vertical
                accentColor={chMeta?.color ?? '#22d3ee'}
                displayValue={`${pct}%`}
                onChange={(val) => send({ SetVolume: [fader.channel, val] })}
              />

              {/* Mute Button */}
              <button
                type="button"
                className={`btn ${isMuted ? 'btn-danger' : ''}`}
                style={{ width: '100%' }}
                onClick={() =>
                  send({
                    SetFaderMuteState: [faderKey, isMuted ? 'Unmuted' : 'MutedToX'],
                  })
                }
              >
                {isMuted ? <VolumeX size={15} /> : <Volume2 size={15} />}
                {isMuted ? 'MUTÉ' : 'Actif'}
              </button>

              {/* Mute Function */}
              <select
                className="studio-select"
                style={{ width: '100%', fontSize: 12 }}
                aria-label={`Comportement Mute Fader ${faderKey}`}
                value={fader.mute_type}
                onChange={(e) => send({ SetFaderMuteFunction: [faderKey, e.target.value as MuteFunction] })}
              >
                {MUTE_OPTIONS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>

              {/* Quick Scribble Text Edit */}
              {scribble && (
                <div style={{ width: '100%', display: 'flex', gap: 6 }}>
                  <input
                    type="text"
                    className="studio-input"
                    style={{ flex: 1, minWidth: 0, padding: '5px 8px', fontSize: 12 }}
                    placeholder="Texte écran..."
                    aria-label={`Texte scribble fader ${faderKey}`}
                    defaultValue={scribble.bottom_text ?? ''}
                    onBlur={(e) => send({ SetScribbleText: [faderKey, e.target.value] })}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        send({ SetScribbleText: [faderKey, (e.target as HTMLInputElement).value] });
                      }
                    }}
                  />
                  <button
                    type="button"
                    className={`btn btn-sm ${scribble.inverted ? 'btn-primary' : ''}`}
                    title="Inverser écran OLED"
                    onClick={() => send({ SetScribbleInvert: [faderKey, !scribble.inverted] })}
                  >
                    Inv
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </section>

      {/* All Channels Master Mixer */}
      <section className="card" aria-label="Tous les canaux du mixer">
        <div className="card-header">
          <h2 className="card-title">
            <SlidersHorizontal size={16} color="var(--accent-cyan)" aria-hidden="true" />
            Tous les Canaux &amp; Sorties
          </h2>
          <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
            Contrôle direct de tous les bus audio (même ceux non assignés à un fader physique)
          </span>
        </div>

        <div className="grid-3">
          {ALL_CHANNELS.map((ch) => {
            const vol = levels.volumes[ch.key] ?? 0;
            const pct = Math.round((vol / 255) * 100);
            const subInput = levels.submix?.inputs[ch.key as SubMixChannelName];
            return (
              <div
                key={ch.key}
                style={{
                  padding: '12px 14px',
                  borderRadius: 10,
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <StudioSlider
                  label={ch.label}
                  value={vol}
                  min={0}
                  max={255}
                  accentColor={ch.color}
                  displayValue={`${pct}%`}
                  onChange={(val) => send({ SetVolume: [ch.key, val] })}
                />

                {subInput && (
                  <div style={{ marginTop: 8, paddingTop: 8, borderTop: '1px solid var(--border-subtle)' }}>
                    <div className="row" style={{ justifyContent: 'space-between', marginBottom: 4 }}>
                      <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                        Submix B ({Math.round((subInput.volume / 255) * 100)}%)
                      </span>
                      <button
                        type="button"
                        className="btn btn-sm"
                        style={{ padding: '2px 6px', fontSize: 11 }}
                        onClick={() => send({ SetSubMixLinked: [ch.key, !subInput.linked] })}
                      >
                        {subInput.linked ? <Link2 size={12} /> : <Unlink2 size={12} />}
                        {subInput.linked ? 'Lié' : 'Libre'}
                      </button>
                    </div>
                    <StudioSlider
                      label={`Submix ${ch.label}`}
                      value={subInput.volume}
                      min={0}
                      max={255}
                      accentColor="#a855f7"
                      displayValue={`${Math.round((subInput.volume / 255) * 100)}%`}
                      onChange={(val) => send({ SetSubMixVolume: [ch.key, val] })}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
