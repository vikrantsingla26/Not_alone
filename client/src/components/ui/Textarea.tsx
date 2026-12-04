import React, { forwardRef } from 'react';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  helperText?: string;
  maxLength?: number;
  currentLength?: number;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, error, helperText, maxLength, currentLength, className = '', id, ...props }, ref) => {
    const textareaId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

    return (
      <div className="w-full">
        <div className="flex justify-between items-center mb-1.5">
          {label && (
            <label
              htmlFor={textareaId}
              className="block text-xs font-semibold tracking-wide text-stone-text"
            >
              {label}
            </label>
          )}
          {maxLength && (
            <span
              className={`text-xs ${
                currentLength !== undefined && currentLength >= maxLength
                  ? 'text-red-600 font-semibold'
                  : 'text-stone-muted'
              }`}
            >
              {currentLength ?? 0} / {maxLength}
            </span>
          )}
        </div>
        <textarea
          id={textareaId}
          ref={ref}
          maxLength={maxLength}
          rows={3}
          className={`w-full bg-white text-stone-text placeholder-stone-muted/70 rounded-xl border transition-all duration-150 p-3.5 text-sm outline-none resize-none focus:ring-2 focus:ring-forest/20 focus:border-forest ${
            error
              ? 'border-red-500 focus:ring-red-300'
              : 'border-stone-border hover:border-stone-muted/50'
          } ${className}`}
          {...props}
        />
        {error && <p className="mt-1.5 text-xs text-red-600 font-medium">{error}</p>}
        {helperText && !error && (
          <p className="mt-1.5 text-xs text-stone-muted">{helperText}</p>
        )}
      </div>
    );
  }
);

Textarea.displayName = 'Textarea';
