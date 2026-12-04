import React from 'react';

export interface BadgeProps {
  variant?:
    | 'forest'
    | 'sage'
    | 'terracotta'
    | 'purple'
    | 'lavender'
    | 'success'
    | 'warning'
    | 'danger'
    | 'neutral';
  size?: 'sm' | 'md';
  children: React.ReactNode;
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  variant = 'forest',
  size = 'md',
  children,
  className = '',
}) => {
  const variantStyles = {
    forest: 'bg-forest-50 text-forest border border-forest-200/80',
    purple: 'bg-forest-50 text-forest border border-forest-200/80', // backward-compatible alias
    sage: 'bg-sage-light text-forest-700 border border-sage/40',
    lavender: 'bg-sage-light text-forest-700 border border-sage/40', // backward-compatible alias
    terracotta: 'bg-terracotta-light text-terracotta-dark border border-terracotta/30',
    success: 'bg-[#EAF3EE] text-[#1E5638] border border-[#C2DEC8]',
    warning: 'bg-[#FBF1E6] text-[#9E5D2A] border border-[#F0D5BE]',
    danger: 'bg-[#FDF0EE] text-[#9C362B] border border-[#F4CCC6]',
    neutral: 'bg-cream text-stone-text border border-stone-border',
  };

  const sizeStyles = {
    sm: 'text-[11px] font-medium px-2 py-0.5 rounded-md',
    md: 'text-xs font-semibold px-2.5 py-1 rounded-lg',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 leading-none tracking-normal ${variantStyles[variant]} ${sizeStyles[size]} ${className}`}
    >
      {children}
    </span>
  );
};
