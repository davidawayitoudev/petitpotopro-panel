import React, { useState, useEffect } from 'react';
import { cn } from '@/lib/utils';

interface TeamAvatarProps {
  logoUrl?: string | null;
  name: string;
  size?: string;
  textSize?: string;
  gradient?: string;
  className?: string;
}

export const TeamAvatar: React.FC<TeamAvatarProps> = ({
  logoUrl,
  name,
  size = 'w-8 h-8',
  textSize = 'text-xs',
  gradient = 'from-gray-200 to-gray-300',
  className,
}) => {
  const [imgHasError, setImgHasError] = useState(false);

  useEffect(() => {
    setImgHasError(!logoUrl); // Initial state based on logoUrl presence
  }, [logoUrl]);

  if (logoUrl && !imgHasError) {
    return (
      <img
        src={logoUrl}
        alt={`${name} logo`}
        className={cn('rounded-full object-cover border border-border', size, className)}
        onError={() => setImgHasError(true)}
      />
    );
  }

  // Fallback
  return (
    <div
      className={cn('rounded-full flex items-center justify-center bg-gradient-to-br', size, gradient, className)}
    >
      <span className={cn('font-bold text-primary-foreground', textSize)}>
        {name.substring(0, 2).toUpperCase()}
      </span>
    </div>
  );
};