import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import '@testing-library/jest-dom';
import React from 'react';
import { FacebookIcon, LinkedInIcon, XIcon } from '../social-icons';

describe('social icons', () => {
  it.each([
    ['linkedin', LinkedInIcon],
    ['facebook', FacebookIcon],
    ['x', XIcon],
  ] as const)('draws the %s mark in the current colour, hidden from readers', (network, Icon) => {
    const { container } = render(<Icon className="h-4 w-4" />);
    const svg = container.querySelector('svg')!;
    expect(svg).toHaveAttribute('data-icon', network);
    expect(svg).toHaveAttribute('fill', 'currentColor');
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg).toHaveClass('h-4', 'w-4');
    expect(svg.querySelector('path')?.getAttribute('d')).toBeTruthy();
  });
});
