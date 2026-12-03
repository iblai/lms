'use client';

import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

export const errorMessage = (error: unknown, fallback: string) =>
  (error as { message?: string })?.message || fallback;

/** Message shown under a form after an API call; `tone` picks the colour. */
export const Notice = ({
  tone,
  children,
  className,
}: {
  tone: 'success' | 'error' | 'info';
  children: ReactNode;
  className?: string;
}) => (
  <p
    role={tone === 'error' ? 'alert' : 'status'}
    className={cn(
      'rounded-md border px-3 py-2 text-sm',
      tone === 'success' && 'border-emerald-200 bg-emerald-50 text-emerald-800',
      tone === 'error' && 'border-red-200 bg-red-50 text-red-700',
      tone === 'info' && 'border-gray-200 bg-gray-50 text-gray-700',
      className,
    )}
  >
    {children}
  </p>
);

export const Panel = ({
  title,
  description,
  actions,
  children,
  className,
  testId,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  testId?: string;
}) => (
  <section
    className={cn('rounded-lg border border-gray-200 bg-white', className)}
    aria-label={title}
    data-testid={testId}
  >
    <header className="flex flex-wrap items-start justify-between gap-3 border-b border-gray-100 px-4 py-3">
      <div>
        <h3 className="text-sm font-semibold text-gray-900">{title}</h3>
        {description && <p className="mt-0.5 text-xs text-gray-500">{description}</p>}
      </div>
      {actions}
    </header>
    <div className="space-y-4 px-4 py-4">{children}</div>
  </section>
);

/** A removable pill, for the items a picker has selected. */
export const Chip = ({
  label,
  onRemove,
  removeLabel,
}: {
  label: string;
  onRemove?: () => void;
  removeLabel?: string;
}) => (
  <span className="inline-flex max-w-full items-center gap-1 rounded-full border border-amber-200 bg-amber-50 py-0.5 pr-1 pl-2.5 text-xs font-medium text-amber-800">
    <span className="truncate">{label}</span>
    {onRemove && (
      <button
        type="button"
        onClick={onRemove}
        aria-label={removeLabel ?? `Remove ${label}`}
        className="rounded-full p-0.5 text-amber-700 hover:bg-amber-100 hover:text-amber-900"
      >
        <X className="h-3 w-3" aria-hidden />
      </button>
    )}
  </span>
);

const BUTTON_VARIANTS = {
  primary:
    'bg-gradient-to-r from-[var(--button-primary-gradient-from)] to-[var(--button-primary-gradient-to)] text-[var(--button-primary-text)] transition-opacity hover:opacity-[var(--button-primary-hover-opacity)]',
  secondary: 'border border-gray-200 bg-white text-gray-700 transition-colors hover:bg-gray-50',
  danger: 'border border-gray-200 bg-white text-red-600 transition-colors hover:bg-red-50',
  destructive: 'bg-red-600 text-white transition-colors hover:bg-red-700',
} as const;

export type ActionButtonVariant = keyof typeof BUTTON_VARIANTS;

/** The app's standard button look (the home hero's Explore Catalog / My Courses), for buttons and links alike. */
export const actionButtonClass = (variant: ActionButtonVariant = 'secondary', className?: string) =>
  cn(
    'inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-md px-4 text-sm font-medium whitespace-nowrap focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50',
    BUTTON_VARIANTS[variant],
    className,
  );

export const ActionButton = forwardRef<
  HTMLButtonElement,
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ActionButtonVariant }
>(({ variant = 'secondary', className, type = 'button', ...props }, ref) => (
  <button ref={ref} type={type} className={actionButtonClass(variant, className)} {...props} />
));
ActionButton.displayName = 'ActionButton';
