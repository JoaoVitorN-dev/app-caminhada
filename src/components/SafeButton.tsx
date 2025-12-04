import React from 'react';

interface SafeButtonProps {
  children: React.ReactNode;
  variant?: 'primary' | 'secondary';
  onClick?: () => void;
  type?: 'button' | 'submit';
  className?: string;
  disabled?: boolean;
}

export function SafeButton({
  children,
  variant = 'primary',
  onClick,
  type = 'button',
  className = '',
  disabled = false
}: SafeButtonProps) {
  const baseStyles = "h-12 rounded-[12px] px-6 transition-all duration-200 active:scale-[0.98]";

  const variantStyles = {
    primary: "bg-[#4ADE80] text-black hover:bg-[#22C55E] active:bg-[#22C55E]",
    secondary: "bg-transparent border border-[rgba(255,255,255,0.06)] text-white hover:border-[rgba(255,255,255,0.12)]"
  };

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`${baseStyles} ${variantStyles[variant]} ${className} ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
    >
      {children}
    </button>
  );
}