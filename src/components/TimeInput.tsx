import { Input } from 'nebula-ds-react-library';
import { formatTimeInput, maskTimeInput, parseTime } from '../lib/time';

interface TimeInputProps {
  value: string;
  onChange: (value: string) => void;
  errors?: string[];
  helperText?: string;
  isRequired?: boolean;
  onBlur?: () => void;
}

/** Nebula `Input` with an automatic `XX:XX.YYY` mask (colon and dot inserted for you). */
export function TimeInput({ value, onChange, errors, helperText, isRequired, onBlur }: TimeInputProps) {
  return (
    <Input
      label="Time"
      placeholder="00:00.000"
      value={value}
      inputMode="numeric"
      autoComplete="off"
      onChange={(event) => onChange(maskTimeInput(event.target.value))}
      onPaste={(event) => {
        const text = event.clipboardData.getData('text');
        if (!/[.:,]/.test(text)) return;
        const pasted = parseTime(text);
        if (pasted === null) return;
        event.preventDefault();
        onChange(formatTimeInput(pasted));
      }}
      onFocus={(event) => event.currentTarget.select()}
      onBlur={() => {
        const parsed = parseTime(value);
        if (parsed !== null && value.trim()) onChange(formatTimeInput(parsed));
        onBlur?.();
      }}
      clearable
      onClear={() => onChange('')}
      errors={errors}
      helperText={helperText}
      isRequired={isRequired}
      fullWidth
    />
  );
}
