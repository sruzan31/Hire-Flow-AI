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
      'inline-flex items-center justify-center whitespace-nowrap font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#09090B] focus-visible:ring-offset-1 disabled:opacity-50 disabled:pointer-events-none active:scale-[0.98] select-none rounded-[8px]';

    const variants = {
      primary:
        'bg-[#18181B] text-[#FFFFFF] hover:bg-[#27272A] border border-[#18181B] shadow-2xs',
      secondary:
        'bg-[#F4F4F5] text-[#09090B] border border-[#E4E4E7] hover:bg-[#E4E4E7]/70',
      outline:
        'border border-[#E4E4E7] bg-[#FFFFFF] text-[#09090B] hover:bg-[#F4F4F5] hover:border-[#D4D4D8]',
      ghost:
        'hover:bg-[#F4F4F5] hover:text-[#09090B] text-[#52525B]',
      destructive:
        'bg-[#18181B] text-[#FFFFFF] hover:bg-[#27272A] border border-[#18181B] shadow-2xs',
      link: 'text-[#09090B] underline-offset-4 hover:underline p-0 h-auto',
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
