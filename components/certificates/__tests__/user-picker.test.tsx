import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import '@testing-library/jest-dom';
import React from 'react';

const trigger = vi.hoisted(() => vi.fn());
const state = vi.hoisted(() => ({ data: undefined as any, isFetching: false }));
vi.mock('@/services/platform', () => ({
  useLazySearchPlatformUsersQuery: () => [trigger, state],
}));
vi.mock('@/hooks/use-debounced-value', () => ({ useDebouncedValue: (value: unknown) => value }));
vi.mock('@/hooks/use-tenant-param', () => ({ useTenantParam: () => 'acme' }));

import { UserPicker, userLabel } from '../user-picker';

const ada = { user_id: 1, username: 'ada', email: 'ada@x.org', name: 'Ada Lovelace' };
const grace = { user_id: 2, username: 'grace', email: 'grace@x.org', name: '' };
const nameless = { user_id: 3, username: 'anon', email: '', name: '' };

describe('userLabel', () => {
  it('prefers the name, then the email, then the username', () => {
    expect(userLabel(ada)).toBe('Ada Lovelace');
    expect(userLabel(grace)).toBe('grace@x.org');
    expect(userLabel(nameless)).toBe('anon');
  });
});

describe('UserPicker', () => {
  beforeEach(() => {
    trigger.mockReset();
    state.data = undefined;
    state.isFetching = false;
  });

  it('searches the directory on focus and on typing, then adds a learner', async () => {
    state.data = { results: [ada, grace] };
    const onChange = vi.fn();
    render(<UserPicker selected={[]} onChange={onChange} />);

    const input = screen.getByLabelText('Learners');
    fireEvent.focus(input);
    expect(trigger).toHaveBeenCalledWith(
      { platformKey: 'acme', query: undefined, pageSize: 8 },
      true,
    );
    expect(screen.getByText('Ada Lovelace')).toBeInTheDocument();
    expect(screen.getByText('ada@x.org · ada')).toBeInTheDocument();
    expect(screen.getByText('grace')).toBeInTheDocument();

    fireEvent.change(input, { target: { value: 'gra' } });
    await waitFor(() =>
      expect(trigger).toHaveBeenCalledWith(
        { platformKey: 'acme', query: 'gra', pageSize: 8 },
        true,
      ),
    );

    fireEvent.click(screen.getByRole('button', { name: /grace@x.org/ }));
    expect(onChange).toHaveBeenCalledWith([grace]);
  });

  it('hides selected learners from the results and removes them from the chips', () => {
    state.data = { results: [ada, grace] };
    const onChange = vi.fn();
    render(<UserPicker selected={[ada]} onChange={onChange} />);
    fireEvent.focus(screen.getByLabelText('Learners'));
    expect(screen.getByTestId('user-picker-selected')).toHaveTextContent('Ada Lovelace');
    const results = within(screen.getByRole('list', { name: 'Learner results' }));
    expect(results.queryByText('Ada Lovelace')).not.toBeInTheDocument();
    expect(results.getByText('grace')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Remove Ada Lovelace' }));
    expect(onChange).toHaveBeenCalledWith([]);
  });

  it('shows the searching and empty states', () => {
    state.isFetching = true;
    const { rerender } = render(<UserPicker selected={[]} onChange={() => {}} />);
    fireEvent.focus(screen.getByLabelText('Learners'));
    expect(screen.getByText('Searching…')).toBeInTheDocument();
    state.isFetching = false;
    state.data = { results: [] };
    rerender(<UserPicker selected={[]} onChange={() => {}} />);
    expect(screen.getByText('No learners match.')).toBeInTheDocument();
  });

  it('is read-only when disabled', () => {
    render(<UserPicker selected={[ada]} onChange={() => {}} disabled />);
    expect(screen.getByText('Ada Lovelace')).toBeInTheDocument();
    expect(screen.queryByLabelText('Learners')).not.toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(trigger).not.toHaveBeenCalled();
  });
});
