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
    default: 'bg-[#6366F1] text-[#FFFFFF] border-[#6366F1]',
    secondary: 'bg-[#F3F4F6] text-[#6B7280] border-[#E5E7EB]',
    success: 'bg-[#0D9488]/10 text-[#0D9488] border-[#0D9488]/25',
    warning: 'bg-[#D97706]/10 text-[#D97706] border-[#D97706]/25',
    destructive: 'bg-[#F3F4F6] text-[#6B7280] border-[#E5E7EB]',
    outline: 'border border-[#E5E7EB] text-[#6B7280] bg-[#FFFFFF]',
    cyan: 'bg-[#6366F1]/10 text-[#6366F1] border-[#6366F1]/25',
    purple: 'bg-[#F3F4F6] text-[#171923] border-[#E5E7EB]',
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
