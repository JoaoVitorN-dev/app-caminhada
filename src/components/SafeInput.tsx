import React from 'react';

interface SafeInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  className?: string;
}

export function SafeInput({
  className = '',
  ...props
}: SafeInputProps) {
  return (
    <input
      {...props}
      className={`w-full h-12 bg-[#0E0E0E] rounded-[12px] px-4 text-white placeholder-[#A1A1A1] border border-transparent focus:border-[#4ADE80] focus:outline-none transition-colors ${className}`}
    />
  );
}