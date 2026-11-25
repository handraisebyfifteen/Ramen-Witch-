import { useState } from 'react';

/**
 * A number field that keeps what the user is typing while it has focus (review item 24).
 * Only a value that `parse` accepts reaches the store. On blur the field shows the stored value again.
 */
export function NumberField({ value, parse, onCommit, ariaLabel, placeholder, disabled, invalidHint }: {
  /** The stored value, as text for the field. Empty when nothing is stored. */
  value: string;
  parse: (text: string) => number | null;
  onCommit: (v: number) => void;
  ariaLabel?: string;
  placeholder?: string;
  disabled?: boolean;
  /** Shown while the typed text is not a valid value. */
  invalidHint?: string;
}) {
  const [text, setText] = useState<string | null>(null);
  const shown = text ?? value;
  const invalid = text !== null && text !== '' && parse(text) === null;
  return (
    <>
      <input type="text" inputMode="decimal" aria-label={ariaLabel} aria-invalid={invalid || undefined} value={shown} placeholder={placeholder} disabled={disabled}
        onFocus={() => setText(value)}
        onChange={(e) => {
          setText(e.target.value);
          const v = parse(e.target.value);
          if (v !== null) onCommit(v);
        }}
        onBlur={() => setText(null)} />
      {invalid && invalidHint && <span className="small" role="status">{invalidHint}</span>}
    </>
  );
}
