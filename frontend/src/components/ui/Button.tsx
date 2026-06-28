import React from 'react';
import { motion } from 'framer-motion';
import { Loader2 } from 'lucide-react';

interface ButtonProps extends React.ComponentPropsWithoutRef<typeof motion.button> {
  variant?: 'primary' | 'secondary' | 'destructive';
  isLoading?: boolean;
  children?: React.ReactNode;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className = '', variant = 'primary', isLoading = false, children, disabled, ...props }, ref) => {
    
    let baseStyles = "h-[50px] rounded-[14px] px-[20px] text-[17px] font-semibold flex items-center justify-center transition-all duration-200 ease-out shadow-sm relative overflow-hidden";
    
    let variantStyles = "";
    if (variant === 'primary') {
      variantStyles = "bg-gradient-to-r from-[#007AFF] to-[#5856D6] hover:from-[#0A84FF] hover:to-[#5E5CE6] text-white shadow-lg shadow-blue-500/10 hover:shadow-blue-500/20";
    } else if (variant === 'secondary') {
      variantStyles = "glass-panel text-[var(--accent)] hover:bg-[var(--fill-primary)] hover:border-[var(--accent)]/30";
    } else if (variant === 'destructive') {
      variantStyles = "bg-[var(--accent-red)]/15 border border-[var(--accent-red)]/35 text-[var(--accent-red)] hover:bg-[var(--accent-red)]/25";
    }

    const disabledStyles = disabled || isLoading ? "opacity-45 cursor-not-allowed" : "";

    return (
      <motion.button
        ref={ref}
        whileHover={!(disabled || isLoading) ? { scale: 1.02, y: -1 } : {}}
        whileTap={!(disabled || isLoading) ? { scale: 0.98, y: 0 } : {}}
        className={`${baseStyles} ${variantStyles} ${disabledStyles} ${className}`}
        disabled={disabled || isLoading}
        {...props}
      >
        {/* Subtle inner reflection sheen for glass look */}
        {variant === 'primary' && (
          <span className="absolute inset-0 bg-gradient-to-b from-white/15 to-transparent pointer-events-none" />
        )}
        {isLoading ? <Loader2 className="animate-spin w-5 h-5" /> : children}
      </motion.button>
    );
  }
);

Button.displayName = 'Button';
