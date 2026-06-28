import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className = '', label, error, ...props }, ref) => {
    return (
      <div className="flex flex-col gap-1 w-full">
        {label && <label className="text-[17px] font-semibold text-[var(--text-secondary)] mb-1">{label}</label>}
        <input
          ref={ref}
          className={`
            h-[48px] rounded-[14px] px-[16px] text-[17px]
            glass-input text-[var(--text-primary)] placeholder-[var(--text-tertiary)]
            focus:outline-none transition-all duration-200
            ${error ? '!border-[var(--accent-red)] focus:ring-[var(--accent-red)]' : ''}
            ${className}
          `}
          {...props}
        />
        {error && <span className="text-[12px] text-[var(--accent-red)] mt-0.5">{error}</span>}
      </div>
    );
  }
);

Input.displayName = 'Input';
