'use client';

import { OTPInput, REGEXP_ONLY_DIGITS } from 'input-otp';
import { cn } from '@/lib/utils';

interface OtpFieldProps {
  value: string;
  onChange: (value: string) => void;
  onComplete?: (value: string) => void;
  disabled?: boolean;
  ariaLabel?: string;
}

export default function OtpField({
  value,
  onChange,
  onComplete,
  disabled,
  ariaLabel = '6-digit authentication code',
}: OtpFieldProps) {
  return (
    <OTPInput
      value={value}
      onChange={onChange}
      onComplete={onComplete}
      maxLength={6}
      pattern={REGEXP_ONLY_DIGITS}
      inputMode="numeric"
      autoComplete="one-time-code"
      disabled={disabled}
      aria-label={ariaLabel}
      containerClassName="flex items-center justify-center"
      render={({ slots }) => (
        <div className="flex items-center gap-2">
          {slots.map((slot, index) => (
            <div
              key={index}
              className={cn(
                'relative flex h-12 w-10 items-center justify-center rounded-md border bg-background text-lg font-semibold tabular-nums transition-colors',
                slot.isActive && 'z-10 border-primary ring-2 ring-primary/40'
              )}
            >
              {slot.char ?? <span className="text-muted-foreground/40">•</span>}
              {slot.hasFakeCaret && (
                <span className="pointer-events-none absolute h-6 w-px animate-pulse bg-foreground" />
              )}
            </div>
          ))}
        </div>
      )}
    />
  );
}
