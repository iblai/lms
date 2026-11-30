import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';

import { TagsInput } from '../tags-input';

describe('TagsInput', () => {
  const setup = (values: string[] = ['math']) => {
    const onChange = vi.fn();
    render(<TagsInput id="tags" values={values} onChange={onChange} placeholder="Add a tag" />);
    return { onChange, input: screen.getByPlaceholderText('Add a tag') };
  };

  it('lists the current values with a remove button each', () => {
    const { onChange } = setup(['math', 'logic']);
    expect(screen.getByTestId('tags-values')).toHaveTextContent('math');
    fireEvent.click(screen.getByRole('button', { name: 'Remove logic' }));
    expect(onChange).toHaveBeenCalledWith(['math']);
  });

  it('adds the typed value on Enter and clears the box', () => {
    const { onChange, input } = setup();
    fireEvent.change(input, { target: { value: ' algebra ' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onChange).toHaveBeenCalledWith(['math', 'algebra']);
    expect(input).toHaveValue('');
  });

  it('adds on Tab only when something was typed', () => {
    const { onChange, input } = setup();
    fireEvent.keyDown(input, { key: 'Tab' });
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.change(input, { target: { value: 'sets' } });
    fireEvent.keyDown(input, { key: 'Tab' });
    expect(onChange).toHaveBeenCalledWith(['math', 'sets']);
  });

  it('adds through the + button and ignores blanks and duplicates', () => {
    const { onChange, input } = setup();
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.change(input, { target: { value: 'math' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));
    expect(onChange).not.toHaveBeenCalled();
    expect(input).toHaveValue('');
  });

  it('removes the last value on Backspace in an empty box', () => {
    const { onChange, input } = setup(['math', 'logic']);
    fireEvent.keyDown(input, { key: 'Backspace' });
    expect(onChange).toHaveBeenCalledWith(['math']);
  });

  it('leaves an empty list alone on Backspace', () => {
    const { onChange, input } = setup([]);
    expect(screen.queryByTestId('tags-values')).not.toBeInTheDocument();
    fireEvent.keyDown(input, { key: 'Backspace' });
    expect(onChange).not.toHaveBeenCalled();
  });
});
