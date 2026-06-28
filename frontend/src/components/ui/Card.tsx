import React from 'react';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'glass' | 'solid';
  hoverable?: boolean;
}

export const Card: React.FC<CardProps> = ({ className = '', variant = 'glass', hoverable = false, children, ...props }) => {
  const cardStyles = variant === 'glass'
    ? `glass-card ${hoverable ? 'glass-card-hover' : ''}`
    : 'bg-[var(--bg-secondary)] border border-[var(--separator)] shadow-sm';

  return (
    <div 
      className={`
        rounded-[20px] p-6
        ${cardStyles}
        ${className}
      `}
      {...props}
    >
      {children}
    </div>
  );
};
