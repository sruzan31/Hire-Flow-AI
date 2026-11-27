import React from 'react';
import { cn } from '../../lib/utils';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'secondary' | 'success' | 'warning' | 'destructive' | 'outline' | 'cyan' | 'purple';
  size?: 'sm' | 'md';
}

export function Badge({
  className,
  variant = 'default',
  size = 'md',
  children,
  ...props
}: BadgeProps) {
  const variants = {
    default: 'bg-[#18181B] text-[#FFFFFF] border-[#18181B]',
    secondary: 'bg-[#F4F4F5] text-[#52525B] border-[#E4E4E7]',
    success: 'bg-[#FFFFFF] text-[#09090B] border-[#D4D4D8]',
    warning: 'bg-[#FFFFFF] text-[#52525B] border-[#E4E4E7]',
    destructive: 'bg-[#F4F4F5] text-[#52525B] border-[#E4E4E7]',
    outline: 'border border-[#E4E4E7] text-[#52525B] bg-[#FFFFFF]',
    cyan: 'bg-[#F4F4F5] text-[#09090B] border-[#E4E4E7]',
    purple: 'bg-[#F4F4F5] text-[#52525B] border-[#E4E4E7]',
  };

  const sizes = {
    sm: 'text-[11px] px-2 py-0.5 font-medium whitespace-nowrap',
    md: 'text-xs px-2.5 py-0.5 font-medium whitespace-nowrap',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border transition-colors select-none tracking-wide',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}
