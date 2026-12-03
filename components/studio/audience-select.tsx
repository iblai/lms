'use client';

import { ChevronDown, X } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

export const AUDIENCE_OPTIONS = [
  { value: 'learners', label: 'Learners' },
  { value: 'watchers', label: 'Watchers' },
  { value: 'admins', label: 'Admins' },
];

const labelOf = (value: string) =>
  AUDIENCE_OPTIONS.find((option) => option.value === value)?.label ?? value;

/** Picks which users a content mode applies to. */
export function AudienceSelect({
  id,
  values,
  onChange,
}: {
  id: string;
  values: string[];
  onChange: (values: string[]) => void;
}) {
  const toggle = (value: string) =>
    onChange(
      values.includes(value)
        ? values.filter((entry) => entry !== value)
        : AUDIENCE_OPTIONS.map((option) => option.value).filter(
            (entry) => entry === value || values.includes(entry),
          ),
    );

  return (
    <div className="flex items-center gap-2">
      <Popover>
        <PopoverTrigger asChild>
          <button
            type="button"
            id={id}
            className="flex min-h-10 flex-1 items-center justify-between gap-2 rounded-md border border-gray-300 bg-white px-3 py-1.5 text-left text-sm focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:outline-none"
          >
            <span className="flex flex-wrap gap-1.5" data-testid={`${id}-values`}>
              {values.length === 0 ? (
                <span className="text-gray-500">Select target users</span>
              ) : (
                values.map((value) => (
                  <span key={value} className="rounded bg-gray-100 px-2 py-0.5 text-gray-800">
                    {labelOf(value)}
                  </span>
                ))
              )}
            </span>
            <ChevronDown className="h-4 w-4 shrink-0 text-gray-500" aria-hidden />
          </button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          className="bg-white p-1"
          style={{ width: 'var(--radix-popover-trigger-width)' }}
        >
          {AUDIENCE_OPTIONS.map((option) => (
            <label
              key={option.value}
              htmlFor={`${id}-${option.value}`}
              className="flex cursor-pointer items-center gap-2 rounded px-2 py-2 text-sm hover:bg-gray-50"
            >
              <Checkbox
                id={`${id}-${option.value}`}
                checked={values.includes(option.value)}
                onCheckedChange={() => toggle(option.value)}
              />
              {option.label}
            </label>
          ))}
        </PopoverContent>
      </Popover>
      {values.length > 0 && (
        <button
          type="button"
          onClick={() => onChange([])}
          className="rounded p-1 text-gray-400 hover:text-gray-600"
          aria-label="Clear target users"
        >
          <X className="h-4 w-4" aria-hidden />
        </button>
      )}
    </div>
  );
}
