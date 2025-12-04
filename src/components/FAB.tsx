import React from 'react';

interface FABProps {
  icon: React.ReactNode;
  onClick?: () => void;
  className?: string;
}

export function FAB({ icon, onClick, className = '' }: FABProps) {
  return (
    <button
      onClick={onClick}
      className={`w-16 h-16 rounded-full bg-[#4ADE80] flex items-center justify-center shadow-[0_8px_24px_rgba(74,222,128,0.4)] hover:bg-[#22C55E] active:scale-95 transition-all ${className}`}
      style={{ elevation: 12 }}
    >
      {icon}
    </button>
  );
}