import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center rounded-full px-2.5 py-1 text-label-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-primary/50 focus:ring-offset-2',
  {
    variants: {
      variant: {
        default: 'border border-outline-variant bg-surface-container-lowest text-on-surface',
        secondary: 'border border-outline-variant bg-surface-container-low text-on-surface',
        destructive: 'border border-error/30 bg-error-container text-on-error-container',
        outline: 'border border-outline-variant bg-transparent text-on-surface',
        success: 'border border-primary-container/30 bg-primary-fixed/20 text-primary',
        primary: 'bg-primary-container text-on-primary-container',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };