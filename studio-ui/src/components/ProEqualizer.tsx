import { useCallback, useMemo, useRef, useState } from 'react';
import { Sliders, RotateCcw, Eye, EyeOff, ArrowLeftRight } from 'lucide-react';
import { EQ_BANDS, type EqFrequency, type MicSettings } from '../types/goxlr';
import { StudioSlider } from './StudioSlider';

interface ProEqualizerProps {
  mic: MicSettings;
  onSetGain: (band: EqFrequency, gain: number) => void;
  onSetFreq: (band: EqFrequency, freq: number) => void;
  onBatchEq: (gains: Record<EqFrequency, number>) => void;
}

const SVG_W = 960;
const SVG_H = 268;
const PAD_L = 40;
const PAD_R = 18;
const PAD_T = 20;
const PAD_B = 28;
const PLOT_W = SVG_W - PAD_L - PAD_R;
const PLOT_H = SVG_H - PAD_T - PAD_B;
const MIN_HZ = 20;
const MAX_HZ = 20000;
const LOG_MIN = Math.log10(MIN_HZ);
const LOG_MAX = Math.log10(MAX_HZ);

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

const SM7B_ZONES = [
  { label: 'SUB', from: 20, to: 80, color: 'rgba(244, 63, 94, 0.045)' },
  { label: 'PROXIMITÉ', from: 80, to: 180, color: 'rgba(232, 148, 76, 0.045)' },
  { label: 'MUD SM7B', from: 180, to: 420, color: 'rgba(167, 139, 250, 0.05)' },
  { label: 'PRÉSENCE', from: 1800, to: 5200, color: 'rgba(96, 165, 250, 0.05)' },
  { label: 'AIR', from: 8000, to: 19000, color: 'rgba(52, 211, 153, 0.04)' },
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

  const [slotA, setSlotA] = useState<Record<EqFrequency, number> | null>(null);
  const [slotB, setSlotB] = useState<Record<EqFrequency, number> | null>(null);
  const [activeSlot, setActiveSlot] = useState<'A' | 'B'>('A');

  const bands = useMemo(
    () =>
      EQ_BANDS.map((b) => ({
        ...b,
        gain: mic.equaliser.gain[b.key] ?? 0,
        freq: mic.equaliser.frequency[b.key] ?? b.hz,
      })),
    [mic.equaliser]
  );

  const { linePath, areaPath } = useMemo(() => {
    const samples = 200;
    const pts: Array<{ x: number; y: number }> = [];
    const bwOctaves = 0.28;

    for (let i = 0; i <= samples; i++) {
      const logF = LOG_MIN + (i / samples) * (LOG_MAX - LOG_MIN);
      const f = Math.pow(10, logF);
      let totalDb = 0;
      for (const b of bands) {
        if (b.gain === 0) continue;
        const dist = Math.log2(f / Math.max(20, b.freq));
        totalDb += b.gain * Math.exp(-(dist * dist) / (2 * bwOctaves * bwOctaves));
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
      if (nextGain !== (mic.equaliser.gain[draggingBand] ?? 0)) {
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
      if (savedBeforeBypass) onBatchEq(savedBeforeBypass);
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
    <section className="card eq-rack" aria-label="Égaliseur Paramétrique 10 Bandes">
      {/* Sleek Console Toolbar */}
      <div className="eq-toolbar">
        <div className="row" style={{ gap: 10 }}>
          <h2 className="card-title">
            <Sliders size={14} color="var(--accent-copper)" aria-hidden="true" />
            Parametric EQ · 10 Bandes
          </h2>
          <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
            Glisser un point · Double-clic = 0 dB · Shift = Hz
          </span>
        </div>

        <div className="row" style={{ gap: 6 }}>
          <button
            type="button"
            className={`btn btn-sm ${showZones ? 'btn-amber' : ''}`}
            onClick={() => setShowZones((v) => !v)}
          >
            {showZones ? <Eye size={13} /> : <EyeOff size={13} />}
            Zones SM7B
          </button>
          <button
            type="button"
            className={`btn btn-sm ${fineTune ? 'btn-amber' : ''}`}
            onClick={() => setFineTune((v) => !v)}
          >
            Fine-Tune Hz
          </button>
          <button type="button" className="btn btn-sm" onClick={handleAbSwitch}>
            <ArrowLeftRight size={13} />
            {activeSlot === 'A' ? 'A / B' : 'B / A'}
          </button>
          <button
            type="button"
            className={`btn btn-sm ${bypassed ? 'btn-danger' : ''}`}
            onClick={handleToggleBypass}
          >
            {bypassed ? 'Bypass ON' : 'Bypass'}
          </button>
          <button type="button" className="btn btn-sm" onClick={handleResetFlat}>
            <RotateCcw size={13} />
            Flat
          </button>
        </div>
      </div>

      {/* Pro-Q Style Recessed Analyzer Graph */}
      <div className="eq-canvas-wrap">
        <div className="eq-readout-pill">
          <span className="tabular" style={{ color: 'var(--text-primary)', fontWeight: 700 }}>
            {selectedMeta.freq >= 1000
              ? `${(selectedMeta.freq / 1000).toFixed(selectedMeta.freq % 1000 === 0 ? 0 : 1)} kHz`
              : `${Math.round(selectedMeta.freq)} Hz`}
          </span>
          <span style={{ color: 'var(--line-strong)' }}>|</span>
          <span
            className="tabular"
            style={{
              color: selectedMeta.gain === 0 ? 'var(--text-secondary)' : 'var(--accent-copper)',
              fontWeight: 700,
            }}
          >
            {selectedMeta.gain > 0 ? `+${selectedMeta.gain}` : selectedMeta.gain} dB
          </span>
          <span style={{ color: 'var(--line-strong)' }}>|</span>
          <span style={{ color: 'var(--text-secondary)' }}>{selectedMeta.hint}</span>
        </div>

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
            <linearGradient id="proEqFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#e8944c" stopOpacity="0.28" />
              <stop offset="50%" stopColor="#e8944c" stopOpacity="0.03" />
              <stop offset="100%" stopColor="#60a5fa" stopOpacity="0.22" />
            </linearGradient>
            <linearGradient id="proEqLine" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#f4a261" />
              <stop offset="55%" stopColor="#e8944c" />
              <stop offset="100%" stopColor="#f3f4f6" />
            </linearGradient>
            <filter id="softGlow" x="-10%" y="-20%" width="120%" height="140%">
              <feGaussianBlur stdDeviation="3.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Subtle SM7B Acoustic Zones */}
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
                    fill="#6b7280"
                    fontSize="9"
                    fontWeight="700"
                    letterSpacing="0.08em"
                  >
                    {z.label}
                  </text>
                </g>
              );
            })}

          {/* Horizontal dB Grid */}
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
                  stroke={isZero ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.045)'}
                  strokeWidth={isZero ? 1 : 1}
                />
                <text
                  x={PAD_L - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  fill={isZero ? '#d1d5db' : '#525866'}
                  fontSize="9.5"
                  fontFamily="var(--font-mono)"
                >
                  {db > 0 ? `+${db}` : db}
                </text>
              </g>
            );
          })}

          {/* Vertical Frequency Grid */}
          {gridTicks.map((hz) => {
            const x = hzToX(hz);
            const label = hz >= 1000 ? `${hz / 1000}k` : `${hz}`;
            return (
              <g key={hz}>
                <line
                  x1={x}
                  x2={x}
                  y1={PAD_T}
                  y2={SVG_H - PAD_B}
                  stroke="rgba(255,255,255,0.045)"
                  strokeWidth="1"
                />
                <text
                  x={x}
                  y={SVG_H - 9}
                  textAnchor="middle"
                  fill="#525866"
                  fontSize="9.5"
                  fontFamily="var(--font-mono)"
                >
                  {label}
                </text>
              </g>
            );
          })}

          {/* Composite EQ Fill + Glowing Spline */}
          <path d={areaPath} fill="url(#proEqFill)" opacity={bypassed ? 0.15 : 1} />
          <path
            d={linePath}
            fill="none"
            stroke="url(#proEqLine)"
            strokeWidth="2.2"
            strokeLinejoin="round"
            filter="url(#softGlow)"
            opacity={bypassed ? 0.3 : 1}
          />

          {/* Interactive Band Nodes */}
          {bands.map((b) => {
            const cx = hzToX(b.freq);
            const cy = dbToY(b.gain);
            const isSelected = selectedBand === b.key;
            const isDragging = draggingBand === b.key;
            const dotColor =
              b.gain > 0 ? '#e8944c' : b.gain < 0 ? '#60a5fa' : '#9ca3af';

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
                  <circle cx={cx} cy={cy} r={13} fill={dotColor} fillOpacity="0.16" />
                )}
                <circle
                  cx={cx}
                  cy={cy}
                  r={isDragging ? 7.5 : 5.5}
                  fill="#0a0b0d"
                  stroke={dotColor}
                  strokeWidth={isSelected ? 2.6 : 2}
                />
                <text
                  x={cx}
                  y={b.gain >= 0 ? cy - 11 : cy + 17}
                  textAnchor="middle"
                  fill={isSelected ? '#f3f4f6' : '#8b92a1'}
                  fontSize="9.5"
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

      {/* Seamless Docked 10-Band Hardware Fader Strip */}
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
                      ? 'var(--accent-copper)'
                      : b.gain < 0
                        ? 'var(--accent-sky)'
                        : 'var(--text-muted)',
                }}
              >
                {b.gain > 0 ? `+${b.gain}` : b.gain}
              </span>

              <StudioSlider
                label={`Gain ${b.label}`}
                value={b.gain}
                min={-9}
                max={9}
                step={1}
                vertical
                accentColor={b.gain < 0 ? '#60a5fa' : '#e8944c'}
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
                  {b.freq >= 1000
                    ? `${(b.freq / 1000).toFixed(b.freq % 1000 === 0 ? 0 : 1)}k`
                    : `${Math.round(b.freq)}`}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
