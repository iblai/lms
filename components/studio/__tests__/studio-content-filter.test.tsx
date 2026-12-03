import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';

import { StudioContentFilter } from '../studio-content-filter';

describe('StudioContentFilter', () => {
  it('checks the selected types and adds one in a stable order', () => {
    const onChange = vi.fn();
    render(<StudioContentFilter name="content" views={['programs']} onChange={onChange} />);

    expect(screen.getByRole('checkbox', { name: 'Programs' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Courses' })).not.toBeChecked();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Courses' }));
    expect(onChange).toHaveBeenCalledWith(['courses', 'programs']);
  });

  it('clears one of two selected types', () => {
    const onChange = vi.fn();
    render(
      <StudioContentFilter name="content" views={['courses', 'programs']} onChange={onChange} />,
    );
    fireEvent.click(screen.getByRole('checkbox', { name: 'Courses' }));
    expect(onChange).toHaveBeenCalledWith(['programs']);
  });

  it('keeps the last selected type from being cleared', () => {
    render(<StudioContentFilter name="content" views={['courses']} onChange={() => {}} />);
    expect(screen.getByRole('checkbox', { name: 'Courses' })).toBeDisabled();
    expect(screen.getByRole('checkbox', { name: 'Programs' })).toBeEnabled();
  });

  it('keeps two instances apart by name', () => {
    render(
      <>
        <StudioContentFilter name="a" views={['courses']} onChange={() => {}} />
        <StudioContentFilter name="b" views={['courses']} onChange={() => {}} />
      </>,
    );
    expect(document.querySelectorAll('input[name="a"]')).toHaveLength(2);
    expect(document.querySelectorAll('input[name="b"]')).toHaveLength(2);
  });
});
