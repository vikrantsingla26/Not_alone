import React from 'react';
import { Button } from './Button.js';

export interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  className = '',
}) => {
  return (
    <div
      className={`flex flex-col items-center justify-center text-center p-8 sm:p-12 rounded-3xl border border-dashed border-stone-border bg-cream/60 ${className}`}
    >
      <div className="w-12 h-12 rounded-2xl bg-white border border-stone-border flex items-center justify-center text-forest mb-4 shadow-soft">
        {icon}
      </div>
      <h4 className="text-base font-bold text-stone-text mb-1.5">{title}</h4>
      <p className="text-xs text-stone-muted max-w-sm mb-5 leading-relaxed">
        {description}
      </p>
      {actionLabel && onAction && (
        <Button size="sm" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
};
