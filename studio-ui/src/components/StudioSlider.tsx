import { useId, type CSSProperties } from 'react';

interface StudioSliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  displayValue?: string;
  accentColor?: string;
  vertical?: boolean;
  disabled?: boolean;
  onChange: (value: number) => void;
}

export function StudioSlider({
  label,
  value,
  min,
  max,
  step = 1,
  displayValue,
  accentColor,
  vertical = false,
  disabled = false,
  onChange,
}: StudioSliderProps) {
  const id = useId();
  const clamped = Math.min(max, Math.max(min, value));
  const style = {
    '--attr-min': min,
    '--attr-max': max,
    '--control-value': clamped,
    ...(accentColor ? { '--slider-fill-color': accentColor } : {}),
  } as CSSProperties;

  if (vertical) {
    return (
      <div className="vertical-fader-wrap">
        <input
          id={id}
          type="range"
          className="studio-range vertical"
          min={min}
          max={max}
          step={step}
          value={clamped}
          disabled={disabled}
          aria-label={label}
          aria-valuetext={displayValue ?? String(clamped)}
          style={style}
          onChange={(e) => onChange(Number(e.target.value))}
        />
      </div>
    );
  }

  return (
    <div className="slider-field">
      <div className="slider-meta">
        <label htmlFor={id} className="slider-label">
          {label}
        </label>
        <span className="slider-value">{displayValue ?? clamped}</span>
      </div>
      <input
        id={id}
        type="range"
        className="studio-range"
        min={min}
        max={max}
        step={step}
        value={clamped}
        disabled={disabled}
        aria-valuetext={displayValue ?? String(clamped)}
        style={style}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  );
}
