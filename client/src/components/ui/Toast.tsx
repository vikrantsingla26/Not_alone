import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'info';

export interface ToastItem {
  id: string;
  type?: ToastType;
  title?: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

export interface ToastProps extends ToastItem {
  onDismiss: (id: string) => void;
  duration?: number;
}

export const Toast: React.FC<ToastProps> = ({
  id,
  type = 'info',
  title,
  message,
  actionLabel,
  onAction,
  onDismiss,
  duration = 5000,
}) => {
  useEffect(() => {
    if (duration > 0) {
      const timer = setTimeout(() => onDismiss(id), duration);
      return () => clearTimeout(timer);
    }
  }, [id, duration, onDismiss]);

  const icons = {
    success: <CheckCircle2 className="w-4 h-4 text-forest shrink-0 mt-0.5" />,
    error: <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />,
    info: <Info className="w-4 h-4 text-forest shrink-0 mt-0.5" />,
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 15, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 10, scale: 0.98 }}
      transition={{ duration: 0.2 }}
      className="flex items-start gap-3 px-4 py-3 bg-white rounded-2xl shadow-card border border-stone-border text-sm text-stone-text max-w-sm w-full pointer-events-auto"
    >
      {icons[type]}
      <div className="flex-1 min-w-0 space-y-1">
        {title && (
          <p className="text-xs font-bold text-stone-text leading-snug truncate">
            {title}
          </p>
        )}
        <p className="text-xs text-stone-muted font-medium leading-relaxed break-words">
          {message}
        </p>
        {actionLabel && onAction && (
          <button
            type="button"
            onClick={() => {
              onAction();
              onDismiss(id);
            }}
            className="text-[11px] font-bold text-forest hover:underline pt-0.5"
          >
            {actionLabel} →
          </button>
        )}
      </div>
      <button
        type="button"
        onClick={() => onDismiss(id)}
        aria-label="Dismiss toast"
        className="text-stone-muted hover:text-stone-text p-1 rounded-md shrink-0"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </motion.div>
  );
};

export const ToastContainer: React.FC<{
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}> = ({ toasts, onDismiss }) => {
  return (
    <div className="fixed bottom-20 md:bottom-6 right-4 sm:right-6 z-50 flex flex-col gap-2 pointer-events-none">
      <AnimatePresence>
        {toasts.map((t) => (
          <Toast
            key={t.id}
            id={t.id}
            type={t.type}
            title={t.title}
            message={t.message}
            actionLabel={t.actionLabel}
            onAction={t.onAction}
            onDismiss={onDismiss}
          />
        ))}
      </AnimatePresence>
    </div>
  );
};
