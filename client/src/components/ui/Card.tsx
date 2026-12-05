import React from 'react';
import { motion, HTMLMotionProps } from 'framer-motion';
import { twMerge } from 'tailwind-merge';

export interface CardProps extends HTMLMotionProps<'div'> {
  hoverable?: boolean;
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

export const Card: React.FC<CardProps> = ({
  children,
  hoverable = false,
  padding = 'md',
  className = '',
  ...props
}) => {
  const paddingStyles = {
    none: '',
    sm: 'p-4',
    md: 'p-6',
    lg: 'p-8',
  };

  return (
    <motion.div
      whileHover={hoverable ? { y: -3, transition: { duration: 0.2, ease: 'easeOut' } } : undefined}
      className={twMerge(
        'bg-white rounded-2xl border border-stone-border shadow-card transition-all duration-200',
        hoverable ? 'hover:shadow-card-hover hover:border-forest/30 cursor-pointer' : '',
        paddingStyles[padding],
        className
      )}
      {...props}
    >
      {children}
    </motion.div>
  );
};
