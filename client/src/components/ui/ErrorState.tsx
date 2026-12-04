import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Button } from './Button.js';

export interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
  className?: string;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  title = 'Something went wrong',
  message = 'We encountered an issue loading this information. Please try again.',
  onRetry,
  className = '',
}) => {
  return (
    <div
      role="alert"
      className={`flex flex-col items-center justify-center text-center p-8 rounded-3xl border border-red-200 bg-[#FCF6F5] ${className}`}
    >
      <div className="w-12 h-12 rounded-2xl bg-white border border-red-200 flex items-center justify-center text-red-600 mb-4 shadow-soft">
        <AlertTriangle className="w-5 h-5" />
      </div>
      <h4 className="text-base font-bold text-stone-text mb-1.5">{title}</h4>
      <p className="text-xs text-stone-muted max-w-sm mb-5 leading-relaxed">
        {message}
      </p>
      {onRetry && (
        <Button
          size="sm"
          variant="outline"
          leftIcon={<RotateCcw className="w-4 h-4" />}
          onClick={onRetry}
        >
          Try Again
        </Button>
      )}
    </div>
  );
};
