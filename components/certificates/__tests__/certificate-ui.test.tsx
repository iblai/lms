import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import React from 'react';
import {
  ActionButton,
  Chip,
  Notice,
  Panel,
  actionButtonClass,
  errorMessage,
} from '../certificate-ui';

describe('errorMessage', () => {
  it('prefers the error message and falls back otherwise', () => {
    expect(errorMessage(new Error('boom'), 'fallback')).toBe('boom');
    expect(errorMessage({ message: '' }, 'fallback')).toBe('fallback');
    expect(errorMessage(undefined, 'fallback')).toBe('fallback');
  });
});

describe('Notice', () => {
  it('is an alert when it carries an error, a status otherwise', () => {
    const { rerender } = render(<Notice tone="error">bad</Notice>);
    expect(screen.getByRole('alert')).toHaveTextContent('bad');
    rerender(<Notice tone="success">ok</Notice>);
    expect(screen.getByRole('status')).toHaveTextContent('ok');
    rerender(
      <Notice tone="info" className="extra">
        hi
      </Notice>,
    );
    expect(screen.getByRole('status').className).toContain('extra');
  });
});

describe('Panel', () => {
  it('renders the title, description, actions and body', () => {
    render(
      <Panel title="Issued" description="All copies" actions={<button>Act</button>} testId="p">
        body
      </Panel>,
    );
    const panel = screen.getByTestId('p');
    expect(panel).toHaveAttribute('aria-label', 'Issued');
    expect(screen.getByRole('heading', { name: 'Issued' })).toBeInTheDocument();
    expect(screen.getByText('All copies')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Act' })).toBeInTheDocument();
    expect(screen.getByText('body')).toBeInTheDocument();
  });

  it('works without the optional parts', () => {
    render(<Panel title="Bare">body</Panel>);
    expect(screen.getByRole('heading', { name: 'Bare' })).toBeInTheDocument();
  });
});

describe('Chip', () => {
  it('shows the label and removes on request', () => {
    const onRemove = vi.fn();
    render(<Chip label="Course A" onRemove={onRemove} />);
    fireEvent.click(screen.getByRole('button', { name: 'Remove Course A' }));
    expect(onRemove).toHaveBeenCalled();
  });

  it('has no remove button when nothing can be removed, and takes a custom remove label', () => {
    const { rerender } = render(<Chip label="Fixed" />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    rerender(<Chip label="X" onRemove={() => {}} removeLabel="Drop X" />);
    expect(screen.getByRole('button', { name: 'Drop X' })).toBeInTheDocument();
  });
});

describe('ActionButton', () => {
  it('is a secondary, non-submitting button unless told otherwise', () => {
    const { rerender } = render(<ActionButton>Cancel</ActionButton>);
    const button = screen.getByRole('button', { name: 'Cancel' });
    expect(button).toHaveAttribute('type', 'button');
    expect(button.className).toContain('h-9');
    expect(button.className).toContain('border-gray-200');

    rerender(
      <ActionButton type="submit" variant="primary" className="extra">
        Save
      </ActionButton>,
    );
    const primary = screen.getByRole('button', { name: 'Save' });
    expect(primary).toHaveAttribute('type', 'submit');
    expect(primary.className).toContain('from-[var(--button-primary-gradient-from)]');
    expect(primary.className).toContain('extra');
  });

  it('builds the same classes for links', () => {
    expect(actionButtonClass('danger')).toContain('text-red-600');
    expect(actionButtonClass('destructive')).toContain('bg-red-600');
    expect(actionButtonClass()).toContain('bg-white');
  });
});
