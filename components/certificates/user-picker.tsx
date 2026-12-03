'use client';

import { useEffect, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { useTenantParam } from '@/hooks/use-tenant-param';
import { useLazySearchPlatformUsersQuery } from '@/services/platform';
import type { PlatformUser } from '@/types/users';
import { Chip } from './certificate-ui';

export const userLabel = (user: Pick<PlatformUser, 'name' | 'email' | 'username'>) =>
  user.name?.trim() || user.email || user.username;

/**
 * Search-and-pick over the platform's members. The credential API only
 * accepts usernames, so learners are picked from the directory rather than
 * typed in.
 */
export function UserPicker({
  selected,
  onChange,
  disabled,
}: {
  selected: PlatformUser[];
  onChange: (next: PlatformUser[]) => void;
  disabled?: boolean;
}) {
  const tenant = useTenantParam();
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const debouncedQuery = useDebouncedValue(query.trim(), 300);
  const [search, { data, isFetching }] = useLazySearchPlatformUsersQuery();

  useEffect(() => {
    if (!focused && !debouncedQuery) return;
    search({ platformKey: tenant, query: debouncedQuery || undefined, pageSize: 8 }, true);
  }, [debouncedQuery, focused, tenant, search]);

  const selectedNames = new Set(selected.map((user) => user.username));
  const candidates = (data?.results ?? []).filter((user) => !selectedNames.has(user.username));

  return (
    <div className="space-y-2" data-testid="user-picker">
      <Label htmlFor="user-picker-input">Learners</Label>
      {selected.length > 0 && (
        <div className="flex flex-wrap gap-1.5" data-testid="user-picker-selected">
          {selected.map((user) => (
            <Chip
              key={user.username}
              label={userLabel(user)}
              onRemove={
                disabled
                  ? undefined
                  : () => onChange(selected.filter((s) => s.username !== user.username))
              }
            />
          ))}
        </div>
      )}
      {!disabled && (
        <>
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400"
              aria-hidden
            />
            <Input
              id="user-picker-input"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onFocus={() => setFocused(true)}
              placeholder="Search by name, email or username"
              className="h-9 pl-9"
              autoComplete="off"
            />
          </div>
          {focused && (
            <ul
              className="max-h-48 divide-y divide-gray-100 overflow-y-auto rounded-md border border-gray-200"
              aria-label="Learner results"
            >
              {isFetching && candidates.length === 0 && (
                <li className="px-3 py-2 text-xs text-gray-500">Searching…</li>
              )}
              {!isFetching && candidates.length === 0 && (
                <li className="px-3 py-2 text-xs text-gray-500">No learners match.</li>
              )}
              {candidates.map((user) => (
                <li key={user.username}>
                  <button
                    type="button"
                    onClick={() => onChange([...selected, user])}
                    className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm text-gray-800 hover:bg-amber-50"
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{userLabel(user)}</span>
                      <span className="block truncate text-xs text-gray-500">
                        {user.email && user.email !== userLabel(user) ? `${user.email} · ` : ''}
                        {user.username}
                      </span>
                    </span>
                    <Plus className="h-4 w-4 shrink-0 text-amber-600" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
