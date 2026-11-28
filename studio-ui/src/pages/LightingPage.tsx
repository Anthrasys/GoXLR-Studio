import { Palette, Sparkles } from 'lucide-react';
import type {
  AnimationMode,
  FaderDisplayStyle,
  FaderName,
  MixerStatus,
  WaterfallDirection,
} from '../types/goxlr';
import { StudioSlider } from '../components/StudioSlider';

interface LightingPageProps {
  mixer: MixerStatus;
  send: (command: Record<string, unknown>) => Promise<unknown>;
  onToast: (msg: string) => void;
}

const FADERS: FaderName[] = ['A', 'B', 'C', 'D'];
const FADER_STYLES: FaderDisplayStyle[] = ['TwoColour', 'Gradient', 'Meter', 'GradientMeter'];
const ANIM_MODES: AnimationMode[] = ['None', 'Simple', 'RetroRainbow', 'RainbowDark', 'RainbowBright', 'Ripple'];

const STUDIO_THEMES = [
  { name: 'Cyber Cyan', global: '06B6D4', top: '22D3EE', bottom: '0F172A', accent: '38BDF8' },
  { name: 'SM7B Amber Gold', global: 'F59E0B', top: 'FBBF24', bottom: '451A03', accent: 'F97316' },
  { name: 'Vaporwave', global: 'EC4899', top: 'A855F7', bottom: '06B6D4', accent: 'F472B6' },
  { name: 'Stealth Studio', global: '334155', top: '94A3B8', bottom: '090B10', accent: '22D3EE' },
];

function toInputHex(raw?: string): string {
  if (!raw) return '#22d3ee';
  const clean = raw.replace('#', '').slice(0, 6);
  return `#${clean.padEnd(6, '0')}`;
}

function toGoXlrHex(inputHex: string): string {
  return inputHex.replace('#', '').toUpperCase();
}

export function LightingPage({ mixer, send, onToast }: LightingPageProps) {
  const { lighting } = mixer;

  const applyTheme = async (t: (typeof STUDIO_THEMES)[number]) => {
    await send({ SetAnimationMode: 'None' });
    await send({ SetGlobalColour: t.global });
    await send({ SetAllFaderColours: [t.top, t.bottom] });
    await send({ SetAllFaderDisplayStyle: 'GradientMeter' });
    await send({ SetSimpleColour: ['Accent', t.accent] });
    await send({ SetButtonGroupColours: ['FaderMute', t.top, t.bottom] });
    await send({ SetButtonGroupColours: ['EffectSelector', t.accent, t.bottom] });
    await send({ SetButtonGroupColours: ['EffectTypes', t.global, t.bottom] });
    onToast(`Thème LED "${t.name}" appliqué`);
  };

  return (
    <div className="stack-md">
      <div className="page-header">
        <div>
          <h1 className="page-title">Éclairage RGB &amp; Animations</h1>
          <p className="page-subtitle">
            Personnalise les LEDs des faders, boutons, écrans scribble et effets lumineux de ta GoXLR.
          </p>
        </div>
      </div>

      {/* One-Click Studio LED Themes */}
      <section className="card">
        <div className="card-header">
          <h2 className="card-title">
            <Sparkles size={16} color="var(--accent-amber)" />
            Thèmes LED Studio en 1 clic
          </h2>
        </div>
        <div className="grid-4">
          {STUDIO_THEMES.map((t) => (
            <button
              key={t.name}
              type="button"
              className="preset-card"
              onClick={() => applyTheme(t)}
            >
              <div className="row" style={{ gap: 6 }}>
                <span style={{ width: 14, height: 14, borderRadius: 99, background: `#${t.global}`, border: '1px solid #fff3' }} />
                <span style={{ width: 14, height: 14, borderRadius: 99, background: `#${t.top}`, border: '1px solid #fff3' }} />
                <span style={{ width: 14, height: 14, borderRadius: 99, background: `#${t.accent}`, border: '1px solid #fff3' }} />
              </div>
              <span className="preset-name">{t.name}</span>
            </button>
          ))}
        </div>
      </section>

      <div className="grid-2">
        {/* Global & Animation */}
        <section className="card stack-sm">
          <div className="card-header" style={{ marginBottom: 4 }}>
            <h2 className="card-title">
              <Palette size={16} color="var(--accent-cyan)" />
              Global &amp; Animations
            </h2>
          </div>

          <div className="row" style={{ justifyContent: 'space-between' }}>
            <span>Couleur Globale</span>
            <input
              type="color"
              className="color-swatch"
              aria-label="Couleur globale GoXLR"
              value={toInputHex(lighting.simple?.Global?.colour_one)}
              onChange={(e) => send({ SetGlobalColour: toGoXlrHex(e.target.value) })}
            />
          </div>

          <div className="row" style={{ justifyContent: 'space-between' }}>
            <span>Couleur Accent</span>
            <input
              type="color"
              className="color-swatch"
              aria-label="Couleur accent GoXLR"
              value={toInputHex(lighting.simple?.Accent?.colour_one)}
              onChange={(e) => send({ SetSimpleColour: ['Accent', toGoXlrHex(e.target.value)] })}
            />
          </div>

          {lighting.animation?.supported && (
            <>
              <div className="row" style={{ justifyContent: 'space-between', marginTop: 8 }}>
                <span>Mode d&apos;animation</span>
                <select
                  className="studio-select"
                  value={lighting.animation.mode}
                  onChange={(e) => send({ SetAnimationMode: e.target.value as AnimationMode })}
                >
                  {ANIM_MODES.map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <span>Direction Waterfall</span>
                <select
                  className="studio-select"
                  value={lighting.animation.waterfall_direction}
                  onChange={(e) => send({ SetAnimationWaterfall: e.target.value as WaterfallDirection })}
                >
                  <option value="Off">Off</option>
                  <option value="Down">Vers le bas</option>
                  <option value="Up">Vers le haut</option>
                </select>
              </div>
              <StudioSlider
                label="Animation Mod 1"
                value={lighting.animation.mod1}
                min={0}
                max={100}
                displayValue={`${lighting.animation.mod1}%`}
                onChange={(v) => send({ SetAnimationMod1: v })}
              />
              <StudioSlider
                label="Animation Mod 2"
                value={lighting.animation.mod2}
                min={0}
                max={100}
                displayValue={`${lighting.animation.mod2}%`}
                onChange={(v) => send({ SetAnimationMod2: v })}
              />
            </>
          )}
        </section>

        {/* Per-Fader Lighting */}
        <section className="card stack-sm">
          <div className="card-header" style={{ marginBottom: 4 }}>
            <h2 className="card-title">LEDs des Faders A – D</h2>
          </div>

          {FADERS.map((f) => {
            const fl = lighting.faders?.[f];
            if (!fl) return null;
            return (
              <div
                key={f}
                className="row"
                style={{
                  justifyContent: 'space-between',
                  padding: '8px 10px',
                  borderRadius: 8,
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <strong className="tabular">Fader {f}</strong>
                <select
                  className="studio-select"
                  style={{ padding: '4px 8px', fontSize: 12 }}
                  value={fl.style}
                  onChange={(e) => send({ SetFaderDisplayStyle: [f, e.target.value as FaderDisplayStyle] })}
                >
                  {FADER_STYLES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
                <div className="row" style={{ gap: 6 }}>
                  <input
                    type="color"
                    className="color-swatch"
                    aria-label={`Couleur haute Fader ${f}`}
                    value={toInputHex(fl.colours.colour_one)}
                    onChange={(e) =>
                      send({ SetFaderColours: [f, toGoXlrHex(e.target.value), fl.colours.colour_two] })
                    }
                  />
                  <input
                    type="color"
                    className="color-swatch"
                    aria-label={`Couleur basse Fader ${f}`}
                    value={toInputHex(fl.colours.colour_two)}
                    onChange={(e) =>
                      send({ SetFaderColours: [f, fl.colours.colour_one, toGoXlrHex(e.target.value)] })
                    }
                  />
                </div>
              </div>
            );
          })}
        </section>
      </div>
    </div>
  );
}
