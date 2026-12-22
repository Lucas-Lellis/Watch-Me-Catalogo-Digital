"use client";

import { useState } from "react";
import { Delete, Eye, EyeOff, Keyboard, Lock } from "lucide-react";

interface PinKeypadFieldProps {
  id: string;
  label?: string;
  value: string;
  onChange: (nextValue: string) => void;
  error?: string | null;
  autoFocus?: boolean;
  defaultShowKeypad?: boolean;
  autoComplete?: string;
}

export function PinKeypadField({
  id,
  label = "Senha numérica (PIN)",
  value,
  onChange,
  error,
  autoFocus = false,
  defaultShowKeypad = true,
  autoComplete = "off",
}: PinKeypadFieldProps) {
  const [showPin, setShowPin] = useState(false);
  const [showKeypad, setShowKeypad] = useState(defaultShowKeypad);

  function handleInputChange(raw: string) {
    onChange(raw.replace(/\D/g, "").slice(0, 6));
  }

  function appendDigit(digit: string) {
    if (value.length >= 6) return;
    onChange(value + digit);
  }

  function removeLastDigit() {
    onChange(value.slice(0, -1));
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={id}
          className="text-sm font-semibold text-[var(--text-primary)]"
        >
          {label}
        </label>
        <span className="shrink-0 whitespace-nowrap font-mono text-xs font-semibold tabular-nums text-[var(--text-muted)]">
          {value.length}/6 dígitos
        </span>
      </div>

      <div className="relative">
        <Lock
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
        />
        <input
          id={id}
          type={showPin ? "text" : "password"}
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete={autoComplete}
          autoFocus={autoFocus}
          maxLength={6}
          placeholder="••••"
          value={value}
          onChange={(e) => handleInputChange(e.target.value)}
          aria-invalid={Boolean(error)}
          className="h-12 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] pr-20 pl-10 font-mono text-lg tracking-[0.3em] tabular-nums text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
        />
        <div className="absolute top-1/2 right-1.5 flex -translate-y-1/2 items-center gap-0.5">
          <button
            type="button"
            onClick={() => setShowPin((v) => !v)}
            aria-label={showPin ? "Ocultar PIN" : "Mostrar PIN"}
            className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--text-muted)] transition hover:bg-[var(--surface-card)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            {showPin ? (
              <EyeOff className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Eye className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setShowKeypad((v) => !v)}
            aria-label="Alternar teclado numérico"
            aria-pressed={showKeypad}
            className={`flex h-9 w-9 items-center justify-center rounded-full transition cursor-pointer ${
              showKeypad
                ? "bg-[var(--accent-primary-soft)] text-[var(--accent-primary-text)]"
                : "text-[var(--text-muted)] hover:bg-[var(--surface-card)] hover:text-[var(--text-primary)]"
            }`}
          >
            <Keyboard className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {error ? (
        <p role="alert" className="text-xs font-medium text-[var(--status-danger-text)]">
          {error}
        </p>
      ) : null}

      {showKeypad ? (
        <div className="grid grid-cols-3 gap-2 pt-1" role="group" aria-label="Teclado numérico do PIN">
          {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => appendDigit(d)}
              className="h-11 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-subtle)] font-mono text-base font-bold text-[var(--text-primary)] transition hover:border-[var(--accent-primary-border)] hover:bg-[var(--surface-card)] active:scale-95 cursor-pointer"
            >
              {d}
            </button>
          ))}
          <button
            type="button"
            onClick={() => onChange("")}
            className="h-11 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-subtle)] text-xs font-semibold text-[var(--text-muted)] transition hover:text-[var(--text-primary)] cursor-pointer"
          >
            Limpar
          </button>
          <button
            type="button"
            onClick={() => appendDigit("0")}
            className="h-11 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-subtle)] font-mono text-base font-bold text-[var(--text-primary)] transition hover:border-[var(--accent-primary-border)] hover:bg-[var(--surface-card)] active:scale-95 cursor-pointer"
          >
            0
          </button>
          <button
            type="button"
            onClick={removeLastDigit}
            aria-label="Apagar dígito"
            className="flex h-11 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--surface-subtle)] text-[var(--text-muted)] transition hover:text-[var(--text-primary)] cursor-pointer"
          >
            <Delete className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      ) : null}
    </div>
  );
}
