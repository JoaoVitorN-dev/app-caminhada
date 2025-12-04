import React from 'react';

interface SafeCardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}

export function SafeCard({ children, className = '', onClick }: SafeCardProps) {
  return (
    <div
      onClick={onClick}
      className={`bg-[#181818] rounded-[18px] p-4 shadow-[0_4px_12px_rgba(0,0,0,0.6)] ${
        onClick ? 'cursor-pointer hover:bg-[#1F1F1F] transition-colors' : ''
      } ${className}`}
    >
      {children}
    </div>
  );
}