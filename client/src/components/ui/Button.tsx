import React from 'react';
import { cn } from '../../lib/utils';
import { Loader2 } from 'lucide-react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'destructive' | 'link';
  size?: 'sm' | 'md' | 'lg' | 'icon';
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = 'primary',
      size = 'md',
      loading = false,
      leftIcon,
      rightIcon,
      children,
      disabled,
      ...props
    },
    ref
  ) => {
    const baseStyles =
      'inline-flex items-center justify-center whitespace-nowrap font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366F1] focus-visible:ring-offset-1 disabled:opacity-50 disabled:pointer-events-none active:scale-[0.98] select-none rounded-[8px]';

    const variants = {
      primary:
        'bg-[#6366F1] text-[#FFFFFF] hover:bg-[#4F46E5] border border-[#6366F1] shadow-2xs',
      secondary:
        'bg-[#F3F4F6] text-[#171923] border border-[#E5E7EB] hover:bg-[#E5E7EB]/70',
      outline:
        'border border-[#E5E7EB] bg-[#FFFFFF] text-[#171923] hover:bg-[#F5F6F8] hover:border-[#D1D5DB]',
      ghost:
        'hover:bg-[#F3F4F6] hover:text-[#171923] text-[#6B7280]',
      destructive:
        'bg-[#171923] text-[#FFFFFF] hover:bg-[#171923]/90 border border-[#171923] shadow-2xs',
      link: 'text-[#6366F1] underline-offset-4 hover:underline p-0 h-auto',
    };

    const sizes = {
      sm: 'h-8 px-3 text-xs gap-1.5 rounded-[8px]',
      md: 'h-9 px-3.5 text-[13px] gap-2 rounded-[8px]',
      lg: 'h-10 px-5 text-sm gap-2 rounded-[8px]',
      icon: 'h-9 w-9 p-0 rounded-[8px]',
    };

    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        className={cn(baseStyles, variants[variant], sizes[size], className)}
        {...props}
      >
        {loading ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          leftIcon && <span className="inline-flex shrink-0">{leftIcon}</span>
        )}
        {children}
        {!loading && rightIcon && (
          <span className="inline-flex shrink-0">{rightIcon}</span>
        )}
      </button>
    );
  }
);
Button.displayName = 'Button';
