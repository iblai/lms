'use client';

import { GraduationCap, Layers } from 'lucide-react';
import type { StudioView } from '@/utils/studio';

const VIEWS: { key: StudioView; label: string; icon: typeof GraduationCap }[] = [
  { key: 'courses', label: 'Courses', icon: GraduationCap },
  { key: 'programs', label: 'Programs', icon: Layers },
];

/**
 * The content types at the top of Studio's filters, styled like a facet. At
 * least one stays selected, so the last checked box cannot be cleared. `name`
 * keeps the sidebar's and the drawer's checkboxes apart.
 */
export function StudioContentFilter({
  name,
  views,
  onChange,
}: {
  name: string;
  views: StudioView[];
  onChange: (views: StudioView[]) => void;
}) {
  const toggle = (key: StudioView) =>
    onChange(
      views.includes(key)
        ? views.filter((view) => view !== key)
        : VIEWS.map((view) => view.key).filter((view) => view === key || views.includes(view)),
    );

  return (
    <fieldset className="mb-4" data-testid="studio-content-filter">
      <legend className="mb-2 text-sm font-medium text-gray-700">Content</legend>
      <div className="space-y-3">
        {VIEWS.map(({ key, label, icon: Icon }) => {
          const checked = views.includes(key);
          return (
            <div key={key} className="flex items-center">
              <input
                type="checkbox"
                id={`${name}-${key}`}
                name={name}
                value={key}
                checked={checked}
                disabled={checked && views.length === 1}
                onChange={() => toggle(key)}
                className="h-4 w-4 rounded border-gray-300 text-amber-500 accent-amber-500 focus:ring-amber-500 disabled:cursor-not-allowed"
              />
              <label
                htmlFor={`${name}-${key}`}
                className="ml-2 flex items-center gap-1.5 text-sm text-gray-700"
              >
                <Icon className="h-4 w-4 text-gray-400" aria-hidden />
                {label}
              </label>
            </div>
          );
        })}
      </div>
    </fieldset>
  );
}
