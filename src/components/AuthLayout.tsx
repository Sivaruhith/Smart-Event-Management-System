import React from 'react';
import { Link } from 'react-router-dom';
import { cn } from '../lib/utils';

interface AuthLayoutProps {
  icon: React.ReactNode;
  title: string;
  subtitle?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

const AuthLayout = ({ icon, title, subtitle, children, className }: AuthLayoutProps) => {
  return (
    <div className="min-h-screen bg-background flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center">
          <div className="h-12 w-12 text-primary">
            {icon}
          </div>
        </div>
        <h2 className="mt-6 text-center text-3xl font-extrabold text-foreground">
          {title}
        </h2>
        {subtitle && (
          <div className="mt-2 text-center text-sm text-foreground/60">
            {subtitle}
          </div>
        )}
      </div>

      <div className={cn("mt-8 sm:mx-auto sm:w-full sm:max-w-md", className)}>
        <div className="bg-white py-8 px-4 shadow-xl rounded-lg sm:px-10 border border-primary/10">
          {children}
        </div>
      </div>
    </div>
  );
};

export default AuthLayout;