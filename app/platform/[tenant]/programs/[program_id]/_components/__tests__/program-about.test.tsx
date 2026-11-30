import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

vi.mock('@/utils/helpers', () => ({
  resolveLmsAssetUrl: (path?: string | null) =>
    !path ? '' : path.startsWith('http') ? path : `https://lms.example.com${path}`,
}));

import { ProgramAbout } from '../program-about';

describe('ProgramAbout', () => {
  it('shows the banner, subject, description and chips', () => {
    render(
      <ProgramAbout
        details={{
          banner_image: '/banner.png',
          subject: 'Data Science',
          description: 'Line one\nLine two',
          topics: ['stats', 'ml'],
          tags: ['beginner'],
        }}
      />,
    );

    expect(screen.getByTestId('program-about-banner')).toHaveAttribute(
      'src',
      'https://lms.example.com/banner.png',
    );
    expect(screen.getByText('Data Science')).toBeInTheDocument();
    expect(screen.getByText(/Line one/)).toHaveClass('whitespace-pre-line');
    expect(screen.getByText('stats')).toBeInTheDocument();
    expect(screen.getByText('beginner')).toBeInTheDocument();
    expect(screen.getByText('Topics')).toBeInTheDocument();
    expect(screen.getByText('Tags')).toBeInTheDocument();
  });

  it('falls back to a placeholder without a description and skips empty parts', () => {
    render(<ProgramAbout details={{ topics: 'not-a-list', tags: null, subject: '  ' }} />);

    expect(screen.getByText('No description available.')).toBeInTheDocument();
    expect(screen.queryByTestId('program-about-banner')).not.toBeInTheDocument();
    expect(screen.queryByTestId('program-chips')).not.toBeInTheDocument();
  });

  it('shows only the tags group when there are no topics', () => {
    render(<ProgramAbout details={{ tags: ['a'] }} />);
    expect(screen.getByText('Tags')).toBeInTheDocument();
    expect(screen.queryByText('Topics')).not.toBeInTheDocument();
  });
});
