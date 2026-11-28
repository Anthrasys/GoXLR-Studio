import { useCallback, useMemo, useRef, useState } from 'react';
import { Sliders, RotateCcw, Eye, EyeOff, ArrowLeftRight, Sparkles } from 'lucide-react';
import { EQ_BANDS, type EqFrequency, type MicSettings } from '../types/goxlr';
import { StudioSlider } from './StudioSlider';

interface ProEqualizerProps {
  mic: MicSettings;
  onSetGain: (band: EqFrequency, gain: number) => void;
  onSetFreq: (band: EqFrequency, freq: number) => void;
  onBatchEq: (gains: Record<EqFrequency, number>) => void;
}

const SVG_W = 920;
const SVG_H = 250;
const PAD_L = 42;
const PAD_R = 20;
const PAD_T = 22;
const PAD_B = 30;
const PLOT_W = SVG_W - PAD_L - PAD_R;
const PLOT_H = SVG_H - PAD_T - PAD_B;
const MIN_HZ = 20;
const MAX_HZ = 20000;
const LOG_MIN = Math.log10(MIN_HZ);
const LOG_MAX = Math.log10(MAX_HZ);

// GoXLR Full valid frequency ranges per band (from GoXLR hardware spec)
const BAND_FREQ_RANGES: Record<EqFrequency, { min: number; max: number; step: number }> = {
  Equalizer31Hz: { min: 30, max: 300, step: 0.5 },
  Equalizer63Hz: { min: 30, max: 300, step: 0.5 },
  Equalizer125Hz: { min: 30, max: 300, step: 0.5 },
  Equalizer250Hz: { min: 30, max: 300, step: 0.5 },
  Equalizer500Hz: { min: 300, max: 2000, step: 10 },
  Equalizer1KHz: { min: 300, max: 2000, step: 10 },
  Equalizer2KHz: { min: 300, max: 2000, step: 10 },
  Equalizer4KHz: { min: 2000, max: 18000, step: 100 },
  Equalizer8KHz: { min: 2000, max: 18000, step: 100 },
  Equalizer16KHz: { min: 2000, max: 18000, step: 100 },
};

const SM7B_EQ_CURVES: Array<{ id: string; label: string; gains: Record<EqFrequency, number> }> = [
  {
    id: 'de-mud',
    label: 'SM7B De-Mud Pro',
    gains: {
      Equalizer31Hz: -6, Equalizer63Hz: -3, Equalizer125Hz: 1, Equalizer250Hz: -4,
      Equalizer500Hz: -1, Equalizer1KHz: 0, Equalizer2KHz: 2, Equalizer4KHz: 3,
      Equalizer8KHz: 2, Equalizer16KHz: 1,
    },
  },
  {
    id: 'radio-punch',
    label: 'Radio Punch',
    gains: {
      Equalizer31Hz: -5, Equalizer63Hz: 1, Equalizer125Hz: 3, Equalizer250Hz: -3,
      Equalizer500Hz: -2, Equalizer1KHz: 1, Equalizer2KHz: 3, Equalizer4KHz: 4,
      Equalizer8KHz: 2, Equalizer16KHz: 2,
    },
  },
  {
    id: 'discord-crisp',
    label: 'Clarté Discord',
    gains: {
      Equalizer31Hz: -9, Equalizer63Hz: -6, Equalizer125Hz: -2, Equalizer250Hz: -4,
      Equalizer500Hz: -1, Equalizer1KHz: 1, Equalizer2KHz: 3, Equalizer4KHz: 4,
      Equalizer8KHz: 2, Equalizer16KHz: 0,
    },
  },
  {
    id: 'silk-air',
    label: 'Voix Douce & Air',
    gains: {
      Equalizer31Hz: -4, Equalizer63Hz: -1, Equalizer125Hz: 1, Equalizer250Hz: -2,
      Equalizer500Hz: 0, Equalizer1KHz: 0, Equalizer2KHz: 1, Equalizer4KHz: 2,
      Equalizer8KHz: 3, Equalizer16KHz: 3,
    },
  },
];

const SM7B_ZONES = [
  { label: 'Rumble / Bras', from: 20, to: 80, color: 'rgba(244, 63, 94, 0.08)' },
  { label: 'Proximité', from: 80, to: 180, color: 'rgba(245, 158, 11, 0.07)' },
  { label: 'Mud SM7B', from: 180, to: 400, color: 'rgba(168, 85, 247, 0.08)' },
  { label: 'Présence SM7B', from: 1800, to: 5200, color: 'rgba(34, 211, 238, 0.09)' },
  { label: 'Air', from: 8000, to: 19000, color: 'rgba(16, 185, 129, 0.07)' },
];

function hzToX(hz: number): number {
  const clamped = Math.max(MIN_HZ, Math.min(MAX_HZ, hz));
  return PAD_L + ((Math.log10(clamped) - LOG_MIN) / (LOG_MAX - LOG_MIN)) * PLOT_W;
}

function xToHz(x: number): number {
  const norm = Math.max(0, Math.min(1, (x - PAD_L) / PLOT_W));
  return Math.pow(10, LOG_MIN + norm * (LOG_MAX - LOG_MIN));
}

function dbToY(db: number): number {
  const clamped = Math.max(-9, Math.min(9, db));
  return PAD_T + ((9 - clamped) / 18) * PLOT_H;
}

function yToDb(y: number): number {
  const norm = Math.max(0, Math.min(1, (y - PAD_T) / PLOT_H));
  return Math.round(9 - norm * 18);
}

export function ProEqualizer({ mic, onSetGain, onSetFreq, onBatchEq }: ProEqualizerProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [draggingBand, setDraggingBand] = useState<EqFrequency | null>(null);
  const [selectedBand, setSelectedBand] = useState<EqFrequency>('Equalizer250Hz');
  const [fineTune, setFineTune] = useState(false);
  const [showZones, setShowZones] = useState(true);
  const [bypassed, setBypassed] = useState(false);
  const [savedBeforeBypass, setSavedBeforeBypass] = useState<Record<EqFrequency, number> | null>(null);

  // A/B comparator slots
  const [slotA, setSlotA] = useState<Record<EqFrequency, number> | null>(null);
  const [slotB, setSlotB] = useState<Record<EqFrequency, number> | null>(null);
  const [activeSlot, setActiveSlot] = useState<'A' | 'B'>('A');

  const bands = useMemo(() => {
    return EQ_BANDS.map((b) => ({
      ...b,
      gain: mic.equaliser.gain[b.key] ?? 0,
      freq: mic.equaliser.frequency[b.key] ?? b.hz,
    }));
  }, [mic.equaliser]);

  // Compute smooth composite parametric EQ response curve in log-frequency space
  const { linePath, areaPath } = useMemo(() => {
    const samples = 180;
    const pts: Array<{ x: number; y: number }> = [];
    const bandwidthOctaves = 0.27; // realistic Q for 10-band graphic/parametric bell

    for (let i = 0; i <= samples; i++) {
      const logF = LOG_MIN + (i / samples) * (LOG_MAX - LOG_MIN);
      const f = Math.pow(10, logF);
      let totalDb = 0;
      for (const b of bands) {
        if (b.gain === 0) continue;
        const dist = Math.log2(f / Math.max(20, b.freq));
        totalDb += b.gain * Math.exp(-(dist * dist) / (2 * bandwidthOctaves * bandwidthOctaves));
      }
      const clampedDb = Math.max(-9, Math.min(9, totalDb));
      pts.push({ x: hzToX(f), y: dbToY(clampedDb) });
    }

    const line = pts.map((p, idx) => `${idx === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
    const zeroY = dbToY(0).toFixed(1);
    const area = `${line} L${pts[pts.length - 1].x.toFixed(1)},${zeroY} L${pts[0].x.toFixed(1)},${zeroY} Z`;
    return { linePath: line, areaPath: area };
  }, [bands]);

  const handleSvgPointerMove = useCallback(
    (e: React.PointerEvent<SVGSVGElement>) => {
      if (!draggingBand || !svgRef.current) return;
      const rect = svgRef.current.getBoundingClientRect();
      const sx = ((e.clientX - rect.left) / rect.width) * SVG_W;
      const sy = ((e.clientY - rect.top) / rect.height) * SVG_H;
      const nextGain = yToDb(sy);
      const currentGain = mic.equaliser.gain[draggingBand] ?? 0;
      if (nextGain !== currentGain) {
        onSetGain(draggingBand, nextGain);
      }

      if (fineTune || e.shiftKey) {
        const range = BAND_FREQ_RANGES[draggingBand];
        const rawHz = xToHz(sx);
        const clamped = Math.max(range.min, Math.min(range.max, rawHz));
        const snapped = Math.round(clamped / range.step) * range.step;
        if (Math.abs(snapped - (mic.equaliser.frequency[draggingBand] ?? 0)) >= range.step) {
          onSetFreq(draggingBand, snapped);
        }
      }
    },
    [draggingBand, fineTune, mic.equaliser.frequency, mic.equaliser.gain, onSetFreq, onSetGain]
  );

  const handleToggleBypass = () => {
    if (!bypassed) {
      setSavedBeforeBypass({ ...mic.equaliser.gain });
      const flat = {} as Record<EqFrequency, number>;
      EQ_BANDS.forEach((b) => {
        flat[b.key] = 0;
      });
      onBatchEq(flat);
      setBypassed(true);
    } else {
      if (savedBeforeBypass) {
        onBatchEq(savedBeforeBypass);
      }
      setBypassed(false);
    }
  };

  const handleResetFlat = () => {
    const flat = {} as Record<EqFrequency, number>;
    EQ_BANDS.forEach((b) => {
      flat[b.key] = 0;
    });
    setBypassed(false);
    onBatchEq(flat);
  };

  const handleAbSwitch = () => {
    const current = { ...mic.equaliser.gain };
    if (activeSlot === 'A') {
      setSlotA(current);
      if (slotB) onBatchEq(slotB);
      setActiveSlot('B');
    } else {
      setSlotB(current);
      if (slotA) onBatchEq(slotA);
      setActiveSlot('A');
    }
  };

  const selectedMeta = bands.find((b) => b.key === selectedBand) ?? bands[3];
  const gridTicks = [31, 63, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];
  const dbTicks = [9, 6, 3, 0, -3, -6, -9];

  return (
    <section className="card" aria-label="Égaliseur Paramétrique 10 Bandes">
      <div className="card-header">
        <div>
          <h2 className="card-title">
            <Sliders size={16} color="var(--accent-cyan)" aria-hidden="true" />
            Égaliseur Paramétrique 10 Bandes — Studio SM7B
          </h2>
          <p className="page-subtitle" style={{ fontSize: 12 }}>
            Glisse les points directement sur la courbe (double-clic = 0 dB • Shift + glisser ou Fine-Tune pour déplacer la fréquence en Hz)
          </p>
        </div>

        <div className="row">
          <button
            type="button"
            className={`btn btn-sm ${showZones ? 'btn-primary' : ''}`}
            onClick={() => setShowZones((v) => !v)}
          >
            {showZones ? <Eye size={14} /> : <EyeOff size={14} />}
            Zones SM7B
          </button>
          <button
            type="button"
            className={`btn btn-sm ${fineTune ? 'btn-amber' : ''}`}
            onClick={() => setFineTune((v) => !v)}
          >
            Fine-Tune Hz
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={handleAbSwitch}
            title="Compare deux courbes EQ en un clic"
          >
            <ArrowLeftRight size={14} />
            Compare {activeSlot === 'A' ? 'A → B' : 'B → A'}
          </button>
          <button
            type="button"
            className={`btn btn-sm ${bypassed ? 'btn-danger' : ''}`}
            onClick={handleToggleBypass}
          >
            {bypassed ? 'Bypass ACTIF (Cliquer pour réactiver)' : 'Bypass EQ'}
          </button>
          <button type="button" className="btn btn-sm" onClick={handleResetFlat}>
            <RotateCcw size={14} />
            Flat
          </button>
        </div>
      </div>

      {/* Quick EQ curves bar */}
      <div className="row" style={{ marginBottom: 12 }}>
        <span style={{ fontSize: 12, color: 'var(--text-secondary)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
          <Sparkles size={13} color="var(--accent-amber)" aria-hidden="true" />
          Courbes SM7B rapides :
        </span>
        {SM7B_EQ_CURVES.map((curve) => (
          <button
            key={curve.id}
            type="button"
            className="btn btn-sm"
            onClick={() => {
              setBypassed(false);
              onBatchEq(curve.gains);
            }}
          >
            {curve.label}
          </button>
        ))}
      </div>

      {/* Interactive Parametric SVG Curve */}
      <div className="eq-canvas-wrap">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${SVG_W} ${SVG_H}`}
          className="eq-svg"
          onPointerMove={handleSvgPointerMove}
          onPointerUp={() => setDraggingBand(null)}
          onPointerLeave={() => setDraggingBand(null)}
          role="img"
          aria-label="Courbe de réponse de l'égaliseur 10 bandes"
        >
          <defs>
            <linearGradient id="eqFillGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.34" />
              <stop offset="50%" stopColor="#22d3ee" stopOpacity="0.06" />
              <stop offset="100%" stopColor="#a855f7" stopOpacity="0.28" />
            </linearGradient>
            <linearGradient id="eqStrokeGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#f59e0b" />
              <stop offset="45%" stopColor="#22d3ee" />
              <stop offset="100%" stopColor="#10b981" />
            </linearGradient>
          </defs>

          {/* SM7B Acoustic Zone overlays */}
          {showZones &&
            SM7B_ZONES.map((z) => {
              const x1 = hzToX(z.from);
              const x2 = hzToX(z.to);
              return (
                <g key={z.label}>
                  <rect x={x1} y={PAD_T} width={x2 - x1} height={PLOT_H} fill={z.color} />
                  <text
                    x={(x1 + x2) / 2}
                    y={PAD_T + 12}
                    textAnchor="middle"
                    fill="#94a3b8"
                    fontSize="10"
                    fontWeight="600"
                  >
                    {z.label}
                  </text>
                </g>
              );
            })}

          {/* Horizontal dB grid */}
          {dbTicks.map((db) => {
            const y = dbToY(db);
            const isZero = db === 0;
            return (
              <g key={db}>
                <line
                  x1={PAD_L}
                  x2={SVG_W - PAD_R}
                  y1={y}
                  y2={y}
                  stroke={isZero ? '#475569' : '#1e2636'}
                  strokeWidth={isZero ? 1.4 : 1}
                  strokeDasharray={isZero ? undefined : '3 3'}
                />
                <text
                  x={PAD_L - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  fill={isZero ? '#e2e8f0' : '#7c8ca8'}
                  fontSize="10"
                  fontFamily="var(--font-mono)"
                >
                  {db > 0 ? `+${db}` : db}
                </text>
              </g>
            );
          })}

          {/* Vertical frequency grid */}
          {gridTicks.map((hz) => {
            const x = hzToX(hz);
            const label = hz >= 1000 ? `${hz / 1000}k` : `${hz}`;
            return (
              <g key={hz}>
                <line x1={x} x2={x} y1={PAD_T} y2={SVG_H - PAD_B} stroke="#1a2232" strokeWidth="1" />
                <text
                  x={x}
                  y={SVG_H - 10}
                  textAnchor="middle"
                  fill="#7c8ca8"
                  fontSize="10"
                  fontFamily="var(--font-mono)"
                >
                  {label}
                </text>
              </g>
            );
          })}

          {/* Composite EQ curve fill & stroke */}
          <path d={areaPath} fill="url(#eqFillGrad)" opacity={bypassed ? 0.2 : 1} />
          <path
            d={linePath}
            fill="none"
            stroke="url(#eqStrokeGrad)"
            strokeWidth="2.6"
            strokeLinejoin="round"
            opacity={bypassed ? 0.35 : 1}
          />

          {/* Draggable Band Control Points */}
          {bands.map((b) => {
            const cx = hzToX(b.freq);
            const cy = dbToY(b.gain);
            const isSelected = selectedBand === b.key;
            const isDragging = draggingBand === b.key;
            const dotColor =
              b.gain > 0 ? '#22d3ee' : b.gain < 0 ? '#f59e0b' : '#cbd5e1';

            return (
              <g
                key={b.key}
                style={{ cursor: 'grab' }}
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture?.(e.pointerId);
                  setSelectedBand(b.key);
                  setDraggingBand(b.key);
                }}
                onDoubleClick={() => onSetGain(b.key, 0)}
              >
                {isSelected && (
                  <circle cx={cx} cy={cy} r={14} fill={dotColor} fillOpacity="0.2" />
                )}
                <circle
                  cx={cx}
                  cy={cy}
                  r={isDragging ? 8 : 6.5}
                  fill="#090b10"
                  stroke={dotColor}
                  strokeWidth={isSelected ? 3 : 2.2}
                />
                <text
                  x={cx}
                  y={cy - 12}
                  textAnchor="middle"
                  fill={isSelected ? '#f8fafc' : '#94a3b8'}
                  fontSize="10"
                  fontWeight="700"
                  fontFamily="var(--font-mono)"
                >
                  {b.gain > 0 ? `+${b.gain}` : b.gain}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Selected band readout */}
      <div
        className="row"
        style={{
          marginTop: 10,
          justifyContent: 'space-between',
          padding: '8px 12px',
          borderRadius: 8,
          background: 'var(--bg-elevated)',
          border: '1px solid var(--border-subtle)',
          fontSize: 12,
        }}
      >
        <span>
          Bande sélectionnée : <strong>{selectedMeta.label}</strong> ({selectedMeta.freq} Hz) —{' '}
          <span style={{ color: 'var(--accent-amber)' }}>{selectedMeta.hint}</span>
        </span>
        <span className="tabular" style={{ color: 'var(--accent-cyan)', fontWeight: 700 }}>
          {selectedMeta.gain > 0 ? `+${selectedMeta.gain}` : selectedMeta.gain} dB
        </span>
      </div>

      {/* 10 Vertical Fader Strips */}
      <div className="eq-strips">
        {bands.map((b) => {
          const range = BAND_FREQ_RANGES[b.key];
          const isSelected = selectedBand === b.key;
          return (
            <div
              key={b.key}
              className={`eq-strip ${isSelected ? 'active-band' : ''}`}
              onClick={() => setSelectedBand(b.key)}
            >
              <span
                className="eq-strip-gain"
                style={{
                  color:
                    b.gain > 0
                      ? 'var(--accent-cyan)'
                      : b.gain < 0
                        ? 'var(--accent-amber)'
                        : 'var(--text-secondary)',
                }}
              >
                {b.gain > 0 ? `+${b.gain}` : b.gain} dB
              </span>

              <StudioSlider
                label={`Gain ${b.label}`}
                value={b.gain}
                min={-9}
                max={9}
                step={1}
                vertical
                accentColor={b.gain < 0 ? '#f59e0b' : '#22d3ee'}
                displayValue={`${b.gain > 0 ? '+' : ''}${b.gain} dB`}
                onChange={(val) => {
                  setSelectedBand(b.key);
                  onSetGain(b.key, val);
                }}
              />

              {fineTune ? (
                <input
                  type="number"
                  className="eq-strip-hz-input"
                  aria-label={`Fréquence ${b.label} en Hz`}
                  min={range.min}
                  max={range.max}
                  step={range.step}
                  value={b.freq}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    if (!Number.isNaN(v) && v >= range.min && v <= range.max) {
                      onSetFreq(b.key, v);
                    }
                  }}
                />
              ) : (
                <span className="eq-strip-freq">
                  {b.freq >= 1000 ? `${(b.freq / 1000).toFixed(b.freq % 1000 === 0 ? 0 : 1)}k` : `${Math.round(b.freq)}`}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
