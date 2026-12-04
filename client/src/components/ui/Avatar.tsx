import React from 'react';

export interface AvatarProps {
  src?: string;
  name: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  isOnline?: boolean;
  className?: string;
}

export const Avatar: React.FC<AvatarProps> = ({
  src,
  name,
  size = 'md',
  isOnline,
  className = '',
}) => {
  const sizeMap = {
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-14 h-14 text-base font-medium',
    xl: 'w-20 h-20 text-xl font-semibold',
  };

  const ringMap = {
    sm: 'w-2.5 h-2.5 bottom-0 right-0 ring-2',
    md: 'w-3 h-3 bottom-0 right-0 ring-2',
    lg: 'w-4 h-4 bottom-0.5 right-0.5 ring-2',
    xl: 'w-5 h-5 bottom-1 right-1 ring-4',
  };

  const getInitials = (n: string) => {
    if (!n) return 'U';
    const parts = n.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  return (
    <div className={`relative inline-block shrink-0 select-none ${className}`}>
      {src ? (
        <img
          src={src}
          alt={name}
          className={`${sizeMap[size]} rounded-full object-cover border border-stone-border bg-stone-light/60`}
          onError={(e) => {
            e.currentTarget.style.display = 'none';
            if (e.currentTarget.nextElementSibling) {
              (e.currentTarget.nextElementSibling as HTMLElement).style.display = 'flex';
            }
          }}
        />
      ) : null}
      <div
        className={`${sizeMap[size]} rounded-full flex items-center justify-center font-medium bg-sage-light text-forest border border-sage/40 ${
          src ? 'hidden' : 'flex'
        }`}
      >
        {getInitials(name)}
      </div>

      {isOnline !== undefined && (
        <span
          className={`absolute rounded-full ring-white ${
            isOnline ? 'bg-forest' : 'bg-stone-subtle'
          } ${ringMap[size]}`}
          title={isOnline ? 'Online' : 'Offline'}
        />
      )}
    </div>
  );
};
