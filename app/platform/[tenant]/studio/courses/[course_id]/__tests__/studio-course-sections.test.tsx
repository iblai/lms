import { describe, it, expect, vi } from 'vitest';
import type { ComponentType } from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

vi.mock('@/app/platform/[tenant]/course-content/[course_id]/analytics/page', () => ({
  default: () => <div data-testid="course-analytics" />,
}));
vi.mock('@/app/platform/[tenant]/course-content/[course_id]/configuration/page', () => ({
  default: () => <div data-testid="course-configuration" />,
}));
vi.mock('@/app/platform/[tenant]/course-content/[course_id]/gradebook/page', () => ({
  default: () => <div data-testid="course-gradebook" />,
}));
vi.mock('@/app/platform/[tenant]/course-content/[course_id]/monetization/page', () => ({
  default: () => <div data-testid="course-monetization" />,
}));

import StudioAnalyticsPage from '../analytics/page';
import StudioConfigurationPage from '../configuration/page';
import StudioGradebookPage from '../gradebook/page';
import StudioMonetizationPage from '../monetization/page';

describe('Studio course sections shared with course content', () => {
  it.each<[string, ComponentType]>([
    ['analytics', StudioAnalyticsPage],
    ['configuration', StudioConfigurationPage],
    ['gradebook', StudioGradebookPage],
    ['monetization', StudioMonetizationPage],
  ])('renders the course-content %s page', (section, Page) => {
    render(<Page />);
    expect(screen.getByTestId(`course-${section}`)).toBeInTheDocument();
  });
});
