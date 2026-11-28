import { useState } from 'react';
import { Mic, ShieldAlert, Activity, Waves, Save, Sparkles } from 'lucide-react';
import {
  COMP_ATTACK_MS,
  COMP_RATIOS,
  COMP_RATIO_VALUES,
  COMP_RELEASE_MS,
  GATE_TIMES_MS,
  type EqFrequency,
  type MicrophoneType,
  type MixerStatus,
} from '../types/goxlr';
import { SM7B_PRESETS, type Sm7bPreset } from '../data/sm7bPresets';
import { StudioSlider } from '../components/StudioSlider';
import { StudioSwitch } from '../components/StudioSwitch';
import { ProEqualizer } from '../components/ProEqualizer';

interface MicStudioPageProps {
  mixer: MixerStatus;
  micLevel: number;
  send: (command: Record<string, unknown>) => Promise<unknown>;
  onToast: (msg: string) => void;
}

export function MicStudioPage({ mixer, micLevel, send, onToast }: MicStudioPageProps) {
  const { mic_status: mic, levels } = mixer;
  const [selectedPresetId, setSelectedPresetId] = useState<string>('ma-voix-goat');
  const [applying, setApplying] = useState(false);

  const activeGain = mic.mic_gains[mic.mic_type] ?? 0;
  const micDb = micLevel > 0.0001 ? Math.max(-60, Math.min(0, 20 * Math.log10(micLevel))) : -60;
  const meterRatio = Math.max(0, Math.min(1, (micDb + 60) / 60));
  const gateOpen = !mic.noise_gate.enabled || micDb >= mic.noise_gate.threshold;

  const activePresetMeta = SM7B_PRESETS.find((p) => p.id === selectedPresetId) ?? SM7B_PRESETS[0];

  const applySm7bPreset = async (preset: Sm7bPreset) => {
    setApplying(true);
    try {
      await send({ SetMicrophoneType: 'Dynamic' });
      await send({ SetMicrophoneGain: ['Dynamic', preset.gainDb] });
      await send({ SetGateActive: preset.gate.enabled });
      await send({ SetGateThreshold: preset.gate.threshold });
      await send({ SetGateAttenuation: preset.gate.attenuation });
      await send({ SetGateAttack: preset.gate.attackIdx });
      await send({ SetGateRelease: preset.gate.releaseIdx });

      for (const [band, gain] of Object.entries(preset.eq)) {
        await send({ SetEqGain: [band, gain] });
      }

      await send({ SetCompressorThreshold: preset.compressor.threshold });
      await send({ SetCompressorRatio: preset.compressor.ratioIdx });
      await send({ SetCompressorAttack: preset.compressor.attackIdx });
      await send({ SetCompressorReleaseTime: preset.compressor.releaseIdx });
      await send({ SetCompressorMakeupGain: preset.compressor.makeupGain });
      await send({ SetDeeser: preset.deesser });

      setSelectedPresetId(preset.id);
      onToast(`Preset « ${preset.name} » appliqué`);
    } catch (err) {
      onToast(`Erreur : ${(err as Error).message}`);
    } finally {
      setApplying(false);
    }
  };

  const handleBatchEq = async (gains: Record<EqFrequency, number>) => {
    for (const [band, gain] of Object.entries(gains)) {
      await send({ SetEqGain: [band, gain] });
    }
  };

  // Live Compressor transfer curve SVG
  const compThresh = mic.compressor.threshold;
  const compRatio = COMP_RATIO_VALUES[mic.compressor.ratio] ?? 1;
  const compMakeup = mic.compressor.makeup_gain;
  const compCurvePath = (() => {
    const pts: string[] = [];
    for (let inDb = -60; inDb <= 0; inDb += 2) {
      let outDb = inDb <= compThresh ? inDb : compThresh + (inDb - compThresh) / compRatio;
      outDb = Math.max(-60, Math.min(0, outDb + compMakeup * 0.45));
      const x = 10 + ((inDb + 60) / 60) * 200;
      const y = 78 - ((outDb + 60) / 60) * 68;
      pts.push(`${pts.length === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`);
    }
    return pts.join(' ');
  })();
  const threshX = 10 + ((compThresh + 60) / 60) * 200;

  return (
    <div className="stack-md">
      {/* Compact Header + Single-Row SM7B Presets */}
      <div className="page-header" style={{ marginBottom: 4 }}>
        <div>
          <h1 className="page-title">Chaîne Vocale · Shure SM7B</h1>
          <p className="page-subtitle">{activePresetMeta.summary}</p>
        </div>

        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => send({ SaveMicProfile: [] }).then(() => onToast(`Profil « ${mixer.mic_profile_name} » sauvegardé`))}
        >
          <Save size={13} />
          Sauvegarder ({mixer.mic_profile_name})
        </button>
      </div>

      {/* Sleek 1-Row Preset Strip */}
      <div className="preset-strip" role="group" aria-label="Presets Shure SM7B">
        {SM7B_PRESETS.map((p) => {
          const isApplied = selectedPresetId === p.id;
          return (
            <button
              key={p.id}
              type="button"
              disabled={applying}
              className={`preset-pill ${p.hero ? 'hero' : ''} ${isApplied ? 'applied' : ''}`}
              onClick={() => applySm7bPreset(p)}
              title={p.summary}
            >
              {p.hero && <Sparkles size={12} color="var(--accent-copper)" aria-hidden="true" />}
              <span>{p.shortName}</span>
            </button>
          );
        })}
      </div>

      {/* Hero Centerpiece: Pro-Q Style 10-Band Parametric Equalizer */}
      <ProEqualizer
        mic={mic}
        onSetGain={(band, gain) => {
          send({ SetEqGain: [band, gain] });
        }}
        onSetFreq={(band, freq) => {
          send({ SetEqFreq: [band, freq] });
        }}
        onBatchEq={handleBatchEq}
      />

      {/* 3-Column Outboard Hardware Dynamics Rack */}
      <div className="grid-3">
        {/* 1. Midas Preamp */}
        <section className="card stack-sm" aria-label="Préampli Midas">
          <div className="card-header" style={{ marginBottom: 4 }}>
            <h2 className="card-title">
              <Mic size={14} color="var(--accent-copper)" aria-hidden="true" />
              Préampli Midas
            </h2>
            <span className="tabular" style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent-copper)' }}>
              {activeGain} dB
            </span>
          </div>

          <div className="segmented" style={{ width: '100%' }}>
            {(['Dynamic', 'Condenser', 'Jack'] as MicrophoneType[]).map((t) => (
              <button
                key={t}
                type="button"
                className={`segmented-btn ${mic.mic_type === t ? 'active' : ''}`}
                style={{ flex: 1 }}
                onClick={() => send({ SetMicrophoneType: t })}
              >
                {t === 'Dynamic' ? 'Dynamic' : t === 'Condenser' ? '+48V' : 'Jack'}
              </button>
            ))}
          </div>

          {mic.mic_type === 'Condenser' && (
            <div
              className="row"
              style={{
                padding: '7px 9px',
                borderRadius: 6,
                background: 'var(--crimson-tint)',
                border: '1px solid color-mix(in oklab, var(--accent-crimson) 45%, transparent)',
                fontSize: 11.5,
                color: '#fda4af',
              }}
            >
              <ShieldAlert size={14} aria-hidden="true" />
              <span>SM7B = Dynamic (coupe le +48V)</span>
            </div>
          )}

          <StudioSlider
            label="Gain d'entrée"
            value={activeGain}
            min={0}
            max={72}
            step={1}
            accentColor={activeGain >= 55 && activeGain <= 63 ? '#e8944c' : '#60a5fa'}
            displayValue={`${activeGain} dB`}
            onChange={(val) => send({ SetMicrophoneGain: [mic.mic_type, val] })}
          />

          {/* Recessed LED Level Well */}
          <div
            style={{
              marginTop: 4,
              padding: '10px 11px',
              borderRadius: 8,
              background: 'var(--bg-well)',
              border: '1px solid var(--line-subtle)',
              display: 'flex',
              flexDirection: 'column',
              gap: 7,
            }}
          >
            <div className="slider-meta">
              <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600 }}>NIVEAU LIVE</span>
              <span className="tabular" style={{ fontSize: 11, color: gateOpen ? 'var(--accent-emerald)' : 'var(--text-muted)' }}>
                {micDb <= -59 ? '-∞ dB' : `${micDb.toFixed(1)} dB`} · {gateOpen ? 'OPEN' : 'GATE'}
              </span>
            </div>
            <div className="led-strip" style={{ justifyContent: 'space-between' }}>
              {Array.from({ length: 24 }, (_, idx) => {
                const segNorm = (idx + 1) / 24;
                const on = meterRatio >= segNorm;
                const cls = !on ? '' : segNorm > 0.88 ? 'on-red' : segNorm > 0.7 ? 'on-amber' : 'on-green';
                return <span key={idx} className={`led-seg ${cls}`} style={{ flex: 1, height: 10 }} />;
              })}
            </div>
          </div>

          <div style={{ marginTop: 'auto', paddingTop: 6, borderTop: '1px solid var(--line-subtle)' }}>
            <StudioSlider
              label="De-Esser (Sibilance)"
              value={levels.deess}
              min={0}
              max={100}
              accentColor="#a78bfa"
              displayValue={`${levels.deess} %`}
              onChange={(v) => send({ SetDeeser: v })}
            />
          </div>
        </section>

        {/* 2. Noise Gate */}
        <section className="card stack-sm" aria-label="Noise Gate">
          <div className="card-header" style={{ marginBottom: 4 }}>
            <h2 className="card-title">
              <Activity size={14} color="var(--accent-emerald)" aria-hidden="true" />
              Noise Gate
            </h2>
            <StudioSwitch
              label={mic.noise_gate.enabled ? 'ON' : 'OFF'}
              checked={mic.noise_gate.enabled}
              onChange={(checked) => send({ SetGateActive: checked })}
            />
          </div>

          <StudioSlider
            label="Threshold"
            value={mic.noise_gate.threshold}
            min={-59}
            max={0}
            accentColor="#34d399"
            displayValue={`${mic.noise_gate.threshold} dB`}
            onChange={(v) => send({ SetGateThreshold: v })}
          />
          <StudioSlider
            label="Atténuation"
            value={mic.noise_gate.attenuation}
            min={0}
            max={100}
            accentColor="#34d399"
            displayValue={`${mic.noise_gate.attenuation} %`}
            onChange={(v) => send({ SetGateAttenuation: v })}
          />
          <StudioSlider
            label="Attack"
            value={mic.noise_gate.attack}
            min={0}
            max={GATE_TIMES_MS.length - 1}
            accentColor="#34d399"
            displayValue={`${GATE_TIMES_MS[mic.noise_gate.attack] ?? 10} ms`}
            onChange={(v) => send({ SetGateAttack: v })}
          />
          <StudioSlider
            label="Release"
            value={mic.noise_gate.release}
            min={0}
            max={GATE_TIMES_MS.length - 1}
            accentColor="#34d399"
            displayValue={`${GATE_TIMES_MS[mic.noise_gate.release] ?? 200} ms`}
            onChange={(v) => send({ SetGateRelease: v })}
          />
        </section>

        {/* 3. Vocal Compressor */}
        <section className="card stack-sm" aria-label="Compresseur">
          <div className="card-header" style={{ marginBottom: 4 }}>
            <h2 className="card-title">
              <Waves size={14} color="var(--accent-copper)" aria-hidden="true" />
              Compresseur
            </h2>
            <span className="tabular" style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
              {COMP_RATIOS[mic.compressor.ratio] ?? '1.0:1'} · +{mic.compressor.makeup_gain} dB
            </span>
          </div>

          <div
            style={{
              borderRadius: 7,
              background: 'var(--bg-well)',
              border: '1px solid var(--line-subtle)',
              padding: 4,
            }}
          >
            <svg viewBox="0 0 220 86" style={{ width: '100%', height: 76, display: 'block' }} role="img" aria-label="Courbe du compresseur">
              <line x1="10" y1="78" x2="210" y2="10" stroke="rgba(255,255,255,0.08)" strokeDasharray="3 3" />
              <line x1={threshX} y1="8" x2={threshX} y2="78" stroke="#e8944c" strokeOpacity="0.4" strokeDasharray="3 3" />
              <path d={compCurvePath} fill="none" stroke="#e8944c" strokeWidth="2.2" />
            </svg>
          </div>

          <div className="grid-2" style={{ gap: 8 }}>
            <StudioSlider
              label="Threshold"
              value={mic.compressor.threshold}
              min={-40}
              max={0}
              accentColor="#e8944c"
              displayValue={`${mic.compressor.threshold} dB`}
              onChange={(v) => send({ SetCompressorThreshold: v })}
            />
            <StudioSlider
              label="Ratio"
              value={mic.compressor.ratio}
              min={0}
              max={COMP_RATIOS.length - 1}
              accentColor="#e8944c"
              displayValue={COMP_RATIOS[mic.compressor.ratio] ?? '1.0:1'}
              onChange={(v) => send({ SetCompressorRatio: v })}
            />
            <StudioSlider
              label="Attack"
              value={mic.compressor.attack}
              min={0}
              max={COMP_ATTACK_MS.length - 1}
              accentColor="#e8944c"
              displayValue={`${COMP_ATTACK_MS[mic.compressor.attack] ?? 0} ms`}
              onChange={(v) => send({ SetCompressorAttack: v })}
            />
            <StudioSlider
              label="Release"
              value={mic.compressor.release}
              min={0}
              max={COMP_RELEASE_MS.length - 1}
              accentColor="#e8944c"
              displayValue={`${COMP_RELEASE_MS[mic.compressor.release] ?? 100} ms`}
              onChange={(v) => send({ SetCompressorReleaseTime: v })}
            />
          </div>

          <StudioSlider
            label="Make-up Gain"
            value={mic.compressor.makeup_gain}
            min={0}
            max={24}
            accentColor="#e8944c"
            displayValue={`+${mic.compressor.makeup_gain} dB`}
            onChange={(v) => send({ SetCompressorMakeupGain: v })}
          />
        </section>
      </div>
    </div>
  );
}
