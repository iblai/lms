import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import { BookOpen } from 'lucide-react';

import { ProgramHero } from '../program-hero';

const base = {
  title: 'Data Science',
  image: 'https://cdn.example.com/card.png',
  fallbackImage: '/fallback.png',
  facts: [],
};

describe('ProgramHero', () => {
  it('shows the title, subject, description and runs the CTA', () => {
    const onClick = vi.fn();
    render(
      <ProgramHero
        {...base}
        subject="Analytics"
        description="Learn data science"
        cta={{ label: 'Enroll Now', onClick }}
        ctaNote="Enroll by Jan 1, 2026"
      />,
    );
    expect(screen.getByTestId('program-hero-title')).toHaveTextContent('Data Science');
    expect(screen.getByText('Program · Analytics')).toBeInTheDocument();
    expect(screen.getByText('Learn data science')).toBeInTheDocument();
    expect(screen.getByText('Enroll by Jan 1, 2026')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('program-page-cta'));
    expect(onClick).toHaveBeenCalled();
  });

  it('tells enrolled learners so and shows their capped progress', () => {
    render(<ProgramHero {...base} cta={null} enrolled completion={120} />);
    expect(screen.queryByTestId('program-page-cta')).not.toBeInTheDocument();
    expect(screen.getByText("You're enrolled")).toBeInTheDocument();
    expect(screen.getByTestId('program-progress')).toHaveTextContent('120%');
    expect(
      screen.getByTestId('program-progress').querySelector('[style]') as HTMLElement,
    ).toHaveStyle({ width: '100%' });
  });

  it('holds the CTA place with the course page skeleton until the CTA is known', () => {
    const { rerender } = render(
      <ProgramHero {...base} cta={{ label: 'Enroll Now', onClick: vi.fn() }} ctaLoading enrolled />,
    );
    expect(screen.getByTestId('program-page-cta-loading')).toHaveClass('w-56');
    expect(
      screen.getByTestId('program-page-cta-loading').querySelector('.animate-pulse'),
    ).toBeInTheDocument();
    expect(screen.queryByTestId('program-page-cta')).not.toBeInTheDocument();
    expect(screen.queryByText("You're enrolled")).not.toBeInTheDocument();

    rerender(<ProgramHero {...base} cta={{ label: 'Enroll Now', onClick: vi.fn() }} />);
    expect(screen.queryByTestId('program-page-cta-loading')).not.toBeInTheDocument();
    expect(screen.getByTestId('program-page-cta')).toHaveTextContent('Enroll Now');
  });

  it('lists each fact label above its value and hides the strip without any', () => {
    const { rerender } = render(
      <ProgramHero
        {...base}
        facts={[{ key: 'courses', icon: BookOpen, value: '3 courses', label: 'Course series' }]}
      />,
    );
    expect(screen.getByTestId('program-page-facts')).toHaveTextContent('Course series3 courses');

    rerender(<ProgramHero {...base} />);
    expect(screen.queryByTestId('program-page-facts')).not.toBeInTheDocument();
    expect(screen.queryByTestId('program-progress')).not.toBeInTheDocument();
  });

  it('swaps in the fallback image when the card image fails', () => {
    render(<ProgramHero {...base} />);
    const image = screen.getByTestId('program-page-card-image');
    fireEvent.error(image);
    expect(image).toHaveAttribute('src', '/fallback.png');
  });

  it('lays the banner behind the hero with light text, and falls back when it fails', () => {
    render(<ProgramHero {...base} banner="https://cdn.example.com/banner.png" />);
    const hero = screen.getByTestId('program-hero');
    expect(hero).toHaveAttribute('data-banner', 'true');
    expect(screen.getByTestId('program-hero-title')).toHaveClass('text-white');
    fireEvent.error(screen.getByTestId('program-hero-background'));
    expect(hero).not.toHaveAttribute('data-banner');
    expect(screen.queryByTestId('program-hero-background')).not.toBeInTheDocument();
    expect(screen.getByTestId('program-hero-title')).toHaveClass('text-gray-900');
  });
});
