import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';

vi.mock('@/components/ui/popover', () => ({
  Popover: ({ children }: any) => <div>{children}</div>,
  PopoverTrigger: ({ children }: any) => children,
  PopoverContent: ({ children }: any) => <div data-testid="options">{children}</div>,
}));
vi.mock('@/components/ui/checkbox', () => ({
  Checkbox: ({ id, checked, onCheckedChange }: any) => (
    <input type="checkbox" id={id} checked={checked} onChange={() => onCheckedChange()} />
  ),
}));

import { AudienceSelect } from '../audience-select';

describe('AudienceSelect', () => {
  it('shows a placeholder when nothing is chosen', () => {
    render(<AudienceSelect id="aud" values={[]} onChange={() => {}} />);
    expect(screen.getByTestId('aud-values')).toHaveTextContent('Select target users');
    expect(screen.queryByRole('button', { name: 'Clear target users' })).not.toBeInTheDocument();
  });

  it('lists the chosen users and adds one in a stable order', () => {
    const onChange = vi.fn();
    render(<AudienceSelect id="aud" values={['admins', 'custom']} onChange={onChange} />);
    expect(screen.getByTestId('aud-values')).toHaveTextContent('Adminscustom');
    expect(screen.getByLabelText('Admins')).toBeChecked();
    fireEvent.click(screen.getByLabelText('Learners'));
    expect(onChange).toHaveBeenCalledWith(['learners', 'admins']);
  });

  it('removes a chosen user and clears them all', () => {
    const onChange = vi.fn();
    render(<AudienceSelect id="aud" values={['learners', 'watchers']} onChange={onChange} />);
    fireEvent.click(screen.getByLabelText('Watchers'));
    expect(onChange).toHaveBeenLastCalledWith(['learners']);
    fireEvent.click(screen.getByRole('button', { name: 'Clear target users' }));
    expect(onChange).toHaveBeenLastCalledWith([]);
  });
});
