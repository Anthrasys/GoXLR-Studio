import { useId } from 'react';

interface StudioSwitchProps {
  label: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}

export function StudioSwitch({ label, checked, disabled = false, onChange }: StudioSwitchProps) {
  const id = useId();
  return (
    <label htmlFor={id} className="switch-label">
      <input
        id={id}
        type="checkbox"
        {...({ switch: '' } as Record<string, string>)}
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span>{label}</span>
    </label>
  );
}
