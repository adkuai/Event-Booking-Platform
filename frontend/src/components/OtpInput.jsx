import { useRef } from 'react';

export default function OtpInput({ value = '', onChange, length = 6, disabled = false }) {
  const inputsRef = useRef([]);
  const digits = Array.from({ length }, (_, idx) => value[idx] || '');

  const focusIndex = (idx) => {
    const el = inputsRef.current[idx];
    if (el) el.focus();
  };

  const handleChange = (idx, raw) => {
    const clean = raw.replace(/\D/g, '');
    if (!clean) {
      const next = digits.slice();
      next[idx] = '';
      onChange(next.join(''));
      return;
    }

    const next = digits.slice();
    if (clean.length > 1) {
      for (let i = 0; i < clean.length && idx + i < length; i += 1) {
        next[idx + i] = clean[i];
      }
      onChange(next.join(''));
      focusIndex(Math.min(length - 1, idx + clean.length));
      return;
    }

    next[idx] = clean;
    onChange(next.join(''));
    if (idx < length - 1) focusIndex(idx + 1);
  };

  const handleKeyDown = (idx, e) => {
    if (e.key === 'Backspace' && !digits[idx] && idx > 0) {
      focusIndex(idx - 1);
    } else if (e.key === 'ArrowLeft' && idx > 0) {
      focusIndex(idx - 1);
    } else if (e.key === 'ArrowRight' && idx < length - 1) {
      focusIndex(idx + 1);
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = (e.clipboardData.getData('text') || '').replace(/\D/g, '').slice(0, length);
    if (pasted) {
      onChange(pasted);
      focusIndex(Math.min(length - 1, pasted.length - 1));
    }
  };

  return (
    <div className="flex items-center justify-center gap-2 sm:gap-2.5" onPaste={handlePaste}>
      {digits.map((digit, idx) => (
        <input
          key={idx}
          ref={(el) => {
            inputsRef.current[idx] = el;
          }}
          type="text"
          inputMode="numeric"
          autoComplete={idx === 0 ? 'one-time-code' : 'off'}
          maxLength={length}
          value={digit}
          disabled={disabled}
          onChange={(e) => handleChange(idx, e.target.value)}
          onKeyDown={(e) => handleKeyDown(idx, e)}
          aria-label={`Digit ${idx + 1}`}
          className="h-12 w-11 rounded-xl border border-slate-200 bg-slate-50 text-center font-mono text-lg font-bold text-indigo-700 shadow-sm transition-all focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-100 disabled:opacity-60 sm:h-13 sm:w-12"
        />
      ))}
    </div>
  );
}
