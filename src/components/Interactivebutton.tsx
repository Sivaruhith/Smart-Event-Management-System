import React from 'react';
import { cn } from '../lib/utils';

interface InteractiveButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
}

export const InteractiveButton = React.forwardRef<HTMLButtonElement, InteractiveButtonProps>(
  ({ className, variant = 'primary', size = 'md', fullWidth = false, children, ...props }, ref) => {
    const baseStyles = "relative inline-flex items-center justify-center font-medium rounded-lg transition-all duration-300";
    const beforeStyles = "before:absolute before:inset-0 before:rounded-lg before:transition-all before:duration-300";
    
    const variants = {
      primary: `${beforeStyles} before:bg-gradient-to-r before:from-blue-500 before:to-indigo-600 text-white 
                hover:before:scale-105 hover:before:opacity-90 active:before:scale-95`,
      secondary: `${beforeStyles} before:bg-gradient-to-r before:from-purple-500 before:to-pink-500 text-white 
                  hover:before:scale-105 hover:before:opacity-90 active:before:scale-95`,
      danger: `${beforeStyles} before:bg-gradient-to-r before:from-red-500 before:to-pink-600 text-white 
               hover:before:scale-105 hover:before:opacity-90 active:before:scale-95`
    };

    const sizes = {
      sm: 'px-4 py-2 text-sm',
      md: 'px-6 py-3 text-base',
      lg: 'px-8 py-4 text-lg'
    };

    return (
      <button
        ref={ref}
        className={cn(
          baseStyles,
          variants[variant],
          sizes[size],
          fullWidth && 'w-full',
          'disabled:opacity-50 disabled:cursor-not-allowed',
          'shadow-lg hover:shadow-xl',
          className
        )}
        {...props}
      >
        <span className="relative z-10">{children}</span>
      </button>
    );
  }
);

InteractiveButton.displayName = "InteractiveButton";