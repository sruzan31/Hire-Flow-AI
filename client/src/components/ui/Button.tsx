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
      'inline-flex items-center justify-center font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none active:scale-[0.98] select-none rounded-lg';

    const variants = {
      primary:
        'bg-[#FF6B02] text-[#020108] font-bold hover:bg-[#FF7A1A] shadow-sm shadow-[#FF6B02]/25 hover:shadow-[0_0_20px_rgba(255,107,2,0.35)] border border-[#FF6B02]',
      secondary:
        'bg-[#FF6B02]/5 text-[#F5F3F7] font-semibold border border-[#FF6B02]/40 hover:border-[#FF6B02] hover:bg-[#FF6B02]/15 hover:shadow-[0_0_15px_rgba(255,107,2,0.2)]',
      outline:
        'border border-[#292532] bg-[#0D0B14]/80 text-[#F5F3F7] hover:border-[#FF6B02]/60 hover:bg-[#17141F] hover:text-[#FF6B02]',
      ghost:
        'hover:bg-[#17141F] hover:text-[#FF6B02] text-[#77717F]',
      destructive:
        'bg-rose-500/10 text-rose-400 border border-rose-500/30 hover:bg-rose-500/20 shadow-sm shadow-rose-500/20',
      link: 'text-[#FF6B02] underline-offset-4 hover:underline p-0 h-auto',
    };

    const sizes = {
      sm: 'h-8 px-3 text-xs gap-1.5',
      md: 'h-9 px-4 text-sm gap-2',
      lg: 'h-11 px-6 text-base gap-2.5',
      icon: 'h-9 w-9 p-0',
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
