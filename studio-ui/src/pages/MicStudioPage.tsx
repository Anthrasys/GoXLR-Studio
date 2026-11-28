import { useState } from 'react';
import { Mic, Sparkles, ShieldAlert, Activity, Waves, CheckCircle2, Volume2 } from 'lucide-react';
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
  const [appliedPreset, setAppliedPreset] = useState<string | null>(null);
  const [applying, setApplying] = useState(false);

  const activeGain = mic.mic_gains[mic.mic_type] ?? 0;
  const micDb = micLevel > 0.0001 ? Math.max(-60, Math.min(0, 20 * Math.log10(micLevel))) : -60;
  const meterPct = Math.max(0, Math.min(100, ((micDb + 60) / 60) * 100));
  const gateOpen = !mic.noise_gate.enabled || micDb >= mic.noise_gate.threshold;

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

      setAppliedPreset(preset.id);
      onToast(`Preset "${preset.name}" appliqué sur la GoXLR`);
    } catch (err) {
      onToast(`Erreur preset : ${(err as Error).message}`);
    } finally {
      setApplying(false);
    }
  };

  const handleBatchEq = async (gains: Record<EqFrequency, number>) => {
    for (const [band, gain] of Object.entries(gains)) {
      await send({ SetEqGain: [band, gain] });
    }
  };

  // Compute live Compressor Transfer Curve SVG points (-60dB .. 0dB)
  const compThresh = mic.compressor.threshold;
  const compRatio = COMP_RATIO_VALUES[mic.compressor.ratio] ?? 1;
  const compMakeup = mic.compressor.makeup_gain;
  const compCurvePath = (() => {
    const pts: string[] = [];
    for (let inDb = -60; inDb <= 0; inDb += 2) {
      let outDb = inDb <= compThresh ? inDb : compThresh + (inDb - compThresh) / compRatio;
      outDb = Math.max(-60, Math.min(0, outDb + compMakeup * 0.5));
      const x = 14 + ((inDb + 60) / 60) * 192;
      const y = 114 - ((outDb + 60) / 60) * 102;
      pts.push(`${pts.length === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`);
    }
    return pts.join(' ');
  })();

  const threshX = 14 + ((compThresh + 60) / 60) * 192;

  return (
    <div className="stack-md">
      <div className="page-header">
        <div>
          <h1 className="page-title">Studio Micro — Shure SM7B</h1>
          <p className="page-subtitle">
            Chaîne vocale complète calibrée pour un Shure SM7B branché en direct sur le préampli Midas de ta GoXLR.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => send({ SaveMicProfile: [] }).then(() => onToast('Profil micro sauvegardé !'))}
        >
          Sauvegarder le profil micro ({mixer.mic_profile_name})
        </button>
      </div>

      {/* Shure SM7B 1-click Presets */}
      <section className="card" aria-label="Presets Shure SM7B">
        <div className="card-header">
          <h2 className="card-title">
            <Sparkles size={16} color="var(--accent-amber)" aria-hidden="true" />
            Presets Shure SM7B (Direct XLR → GoXLR)
          </h2>
          <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
            Règle Gain + Gate + EQ 10 bandes + Compresseur + De-Esser en 1 clic
          </span>
        </div>
        <div className="preset-grid">
          {SM7B_PRESETS.map((p) => {
            const isApplied = appliedPreset === p.id;
            return (
              <button
                key={p.id}
                type="button"
                disabled={applying}
                className={`preset-card ${isApplied ? 'applied' : ''}`}
                onClick={() => applySm7bPreset(p)}
              >
                <div className="preset-card-top">
                  <span className="preset-name">{p.name}</span>
                  <span className="preset-tag">
                    {isApplied ? 'Actif' : p.badge}
                  </span>
                </div>
                <p className="preset-desc">{p.description}</p>
                <div className="tabular" style={{ fontSize: 11, color: 'var(--accent-cyan)', marginTop: 2 }}>
                  Gain {p.gainDb} dB • Gate {p.gate.enabled ? `${p.gate.threshold} dB` : 'OFF'} • Comp {COMP_RATIOS[p.compressor.ratioIdx]}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Preamp & Live Gain Meter */}
      <section className="card" aria-label="Préampli et Gain Micro">
        <div className="card-header">
          <h2 className="card-title">
            <Mic size={16} color="var(--accent-cyan)" aria-hidden="true" />
            Préampli Midas &amp; Gain d&apos;entrée
          </h2>
          <div className="row">
            {(['Dynamic', 'Condenser', 'Jack'] as MicrophoneType[]).map((t) => (
              <button
                key={t}
                type="button"
                className={`btn btn-sm ${mic.mic_type === t ? 'btn-active' : ''}`}
                onClick={() => send({ SetMicrophoneType: t })}
              >
                {t === 'Dynamic' ? 'Dynamic (SM7B)' : t === 'Condenser' ? 'Condenser (+48V)' : '3.5mm Jack'}
              </button>
            ))}
          </div>
        </div>

        {mic.mic_type === 'Condenser' && (
          <div
            className="row"
            style={{
              padding: '9px 12px',
              marginBottom: 12,
              borderRadius: 8,
              background: 'var(--accent-rose-soft)',
              border: '1px solid var(--accent-rose)',
              fontSize: 12.5,
            }}
          >
            <ShieldAlert size={16} color="var(--accent-rose)" aria-hidden="true" />
            <span>
              <strong>Attention SM7B :</strong> le Shure SM7B est un micro dynamique qui ne nécessite pas d&apos;alimentation fantôme +48V. Bascule sur <strong>Dynamic</strong>.
            </span>
          </div>
        )}

        <div className="grid-2" style={{ alignItems: 'center' }}>
          <div className="stack-sm">
            <StudioSlider
              label={`Gain Préampli (${mic.mic_type})`}
              value={activeGain}
              min={0}
              max={72}
              step={1}
              accentColor={activeGain >= 54 && activeGain <= 63 ? '#10b981' : '#f59e0b'}
              displayValue={`${activeGain} dB`}
              onChange={(val) => send({ SetMicrophoneGain: [mic.mic_type, val] })}
            />
            <div style={{ fontSize: 12, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 6 }}>
              <CheckCircle2 size={14} color="var(--accent-emerald)" aria-hidden="true" />
              Zone optimale SM7B direct sur GoXLR : <strong className="tabular">55 – 60 dB</strong> (évite de dépasser 64 dB pour garder le souffle minimal).
            </div>
          </div>

          <div className="stack-sm">
            <div className="slider-meta">
              <span className="slider-label" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Volume2 size={14} color="var(--accent-cyan)" aria-hidden="true" />
                Niveau d&apos;entrée en direct
              </span>
              <span className="slider-value">
                {micDb <= -59 ? '-∞ dB' : `${micDb.toFixed(1)} dB`} •{' '}
                <span style={{ color: gateOpen ? 'var(--accent-emerald)' : 'var(--accent-amber)' }}>
                  {gateOpen ? 'OUVERT' : 'GATE FERMÉ'}
                </span>
              </span>
            </div>
            <div className="meter-bar-track" style={{ height: 14 }}>
              <div className="meter-bar-fill" style={{ width: `${meterPct}%` }} />
            </div>
            <div className="tabular" style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10.5, color: 'var(--text-muted)' }}>
              <span>-60 dB</span>
              <span>-36 dB</span>
              <span>-18 dB (voix idéale)</span>
              <span>-6 dB</span>
              <span>0 dB</span>
            </div>
          </div>
        </div>
      </section>

      {/* Flagship Pro 10-Band Parametric Equalizer */}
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

      {/* Dynamics Rack: Noise Gate + Compressor + De-Esser */}
      <div className="grid-2">
        {/* Noise Gate */}
        <section className="card" aria-label="Noise Gate">
          <div className="card-header">
            <h2 className="card-title">
              <Activity size={16} color="var(--accent-emerald)" aria-hidden="true" />
              Noise Gate (Coupe-bruit)
            </h2>
            <StudioSwitch
              label={mic.noise_gate.enabled ? 'Activé' : 'Désactivé'}
              checked={mic.noise_gate.enabled}
              onChange={(checked) => send({ SetGateActive: checked })}
            />
          </div>

          <div className="stack-sm">
            <StudioSlider
              label="Seuil (Threshold)"
              value={mic.noise_gate.threshold}
              min={-59}
              max={0}
              accentColor="#10b981"
              displayValue={`${mic.noise_gate.threshold} dB`}
              onChange={(v) => send({ SetGateThreshold: v })}
            />
            <StudioSlider
              label="Atténuation"
              value={mic.noise_gate.attenuation}
              min={0}
              max={100}
              accentColor="#10b981"
              displayValue={`${mic.noise_gate.attenuation} %`}
              onChange={(v) => send({ SetGateAttenuation: v })}
            />
            <div className="grid-2">
              <StudioSlider
                label="Attack"
                value={mic.noise_gate.attack}
                min={0}
                max={GATE_TIMES_MS.length - 1}
                accentColor="#10b981"
                displayValue={`${GATE_TIMES_MS[mic.noise_gate.attack] ?? 10} ms`}
                onChange={(v) => send({ SetGateAttack: v })}
              />
              <StudioSlider
                label="Release"
                value={mic.noise_gate.release}
                min={0}
                max={GATE_TIMES_MS.length - 1}
                accentColor="#10b981"
                displayValue={`${GATE_TIMES_MS[mic.noise_gate.release] ?? 200} ms`}
                onChange={(v) => send({ SetGateRelease: v })}
              />
            </div>

            <div style={{ marginTop: 10, paddingTop: 12, borderTop: '1px solid var(--border-subtle)' }}>
              <StudioSlider
                label="De-Esser (Adoucit les « S » et « Ch »)"
                value={levels.deess}
                min={0}
                max={100}
                accentColor="#a855f7"
                displayValue={`${levels.deess} %`}
                onChange={(v) => send({ SetDeeser: v })}
              />
            </div>
          </div>
        </section>

        {/* Compressor with live Transfer Curve */}
        <section className="card" aria-label="Compresseur">
          <div className="card-header">
            <h2 className="card-title">
              <Waves size={16} color="var(--accent-amber)" aria-hidden="true" />
              Compresseur Vocal
            </h2>
            <span className="tabular" style={{ fontSize: 12, color: 'var(--accent-amber)', fontWeight: 700 }}>
              {mic.compressor.threshold} dB • {COMP_RATIOS[mic.compressor.ratio] ?? '1.0:1'} • +{mic.compressor.makeup_gain} dB
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 220px', gap: 14, alignItems: 'center' }}>
            <div className="stack-sm">
              <StudioSlider
                label="Threshold"
                value={mic.compressor.threshold}
                min={-40}
                max={0}
                accentColor="#f59e0b"
                displayValue={`${mic.compressor.threshold} dB`}
                onChange={(v) => send({ SetCompressorThreshold: v })}
              />
              <StudioSlider
                label="Ratio"
                value={mic.compressor.ratio}
                min={0}
                max={COMP_RATIOS.length - 1}
                accentColor="#f59e0b"
                displayValue={COMP_RATIOS[mic.compressor.ratio] ?? '1.0:1'}
                onChange={(v) => send({ SetCompressorRatio: v })}
              />
              <div className="grid-2">
                <StudioSlider
                  label="Attack"
                  value={mic.compressor.attack}
                  min={0}
                  max={COMP_ATTACK_MS.length - 1}
                  accentColor="#f59e0b"
                  displayValue={`${COMP_ATTACK_MS[mic.compressor.attack] ?? 0} ms`}
                  onChange={(v) => send({ SetCompressorAttack: v })}
                />
                <StudioSlider
                  label="Release"
                  value={mic.compressor.release}
                  min={0}
                  max={COMP_RELEASE_MS.length - 1}
                  accentColor="#f59e0b"
                  displayValue={`${COMP_RELEASE_MS[mic.compressor.release] ?? 100} ms`}
                  onChange={(v) => send({ SetCompressorReleaseTime: v })}
                />
              </div>
              <StudioSlider
                label="Make-up Gain"
                value={mic.compressor.makeup_gain}
                min={0}
                max={24}
                accentColor="#f59e0b"
                displayValue={`+${mic.compressor.makeup_gain} dB`}
                onChange={(v) => send({ SetCompressorMakeupGain: v })}
              />
            </div>

            <div className="eq-canvas-wrap" style={{ padding: 6 }}>
              <svg viewBox="0 0 220 128" style={{ width: '100%', height: 150, display: 'block' }} role="img" aria-label="Courbe du compresseur">
                <line x1="14" y1="114" x2="206" y2="12" stroke="#283247" strokeDasharray="3 3" />
                <line x1={threshX} y1="12" x2={threshX} y2="114" stroke="#f59e0b" strokeOpacity="0.45" strokeDasharray="4 3" />
                <path d={compCurvePath} fill="none" stroke="#f59e0b" strokeWidth="2.5" />
                <text x="16" y="22" fill="#94a3b8" fontSize="9" fontFamily="var(--font-mono)">OUT (dB)</text>
                <text x="155" y="124" fill="#94a3b8" fontSize="9" fontFamily="var(--font-mono)">IN (dB)</text>
              </svg>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
