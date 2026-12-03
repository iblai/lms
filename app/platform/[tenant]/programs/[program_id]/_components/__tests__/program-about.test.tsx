import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import '@testing-library/jest-dom';

vi.mock('@/utils/helpers', () => ({
  resolveLmsAssetUrl: (path?: string | null) =>
    !path ? '' : path.startsWith('http') ? path : `https://lms.example.com${path}`,
}));

const mockCourseCardImage = vi.fn((_courseId: string) => ({ image: '', isPending: false }));
vi.mock('@/hooks/courses/use-course-card-image', () => ({
  useCourseCardImage: (courseId: string) => mockCourseCardImage(courseId),
}));

import { ProgramAbout } from '../program-about';

const COURSES = [
  { id: 'c1', title: 'Statistics', href: '/courses/c1' },
  { id: 'c2', title: 'Machine Learning', href: '/courses/c2' },
];

describe('ProgramAbout', () => {
  it('shows the subject, description, skills and tags, leaving the banner to the hero', () => {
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

    expect(screen.queryByTestId('program-about-banner')).not.toBeInTheDocument();
    expect(screen.getByText('Data Science')).toBeInTheDocument();
    expect(screen.getByText(/Line one/)).toHaveClass('whitespace-pre-line');
    expect(screen.getByRole('heading', { name: "Skills you'll gain" })).toBeInTheDocument();
    expect(
      within(screen.getByRole('list', { name: 'Skills' })).getAllByRole('listitem'),
    ).toHaveLength(2);
    expect(
      within(screen.getByRole('list', { name: 'Tags' })).getByText('beginner'),
    ).toBeInTheDocument();
  });

  it('falls back to a placeholder without a description and skips empty parts', () => {
    render(<ProgramAbout details={{ topics: 'not-a-list', tags: null, subject: '  ' }} />);

    expect(screen.getByText('No description available.')).toBeInTheDocument();
    expect(screen.queryByTestId('program-chips')).not.toBeInTheDocument();
  });

  it('shows only the tags group when there are no topics', () => {
    render(<ProgramAbout details={{ tags: ['a'] }} />);
    expect(screen.getByText('Tags')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: "Skills you'll gain" })).not.toBeInTheDocument();
  });

  it('lists the course series in order, each linking to its course', () => {
    mockCourseCardImage.mockImplementation((courseId: string) => ({
      image: courseId === 'c1' ? 'https://cdn.example.com/c1.png' : '',
      isPending: false,
    }));
    const onViewCourses = vi.fn();
    render(
      <ProgramAbout
        details={{}}
        courses={COURSES}
        fallbackImage="/fallback.png"
        onViewCourses={onViewCourses}
      />,
    );

    const series = screen.getByTestId('program-course-series');
    expect(series).toHaveTextContent('There are 2 courses in this program');
    const links = within(series).getAllByRole('link');
    expect(links[0]).toHaveTextContent('Course 1Statistics');
    expect(links[0]).toHaveAttribute('href', '/courses/c1');
    expect(links[1]).toHaveTextContent('Course 2Machine Learning');
    expect(links[0].querySelector('img')).toHaveAttribute('src', 'https://cdn.example.com/c1.png');
    expect(links[1].querySelector('img')).toHaveAttribute(
      'src',
      expect.stringContaining('/fallback.png'),
    );
    fireEvent.error(links[0].querySelector('img')!);
    expect(links[0].querySelector('img')).toHaveAttribute(
      'src',
      expect.stringContaining('/fallback.png'),
    );

    fireEvent.click(within(series).getByRole('button', { name: 'View all courses' }));
    expect(onViewCourses).toHaveBeenCalled();
  });

  it('shows a placeholder while the course artwork is being looked up', () => {
    mockCourseCardImage.mockImplementation(() => ({ image: '', isPending: true }));
    render(<ProgramAbout details={{}} courses={[COURSES[0]]} fallbackImage="/fallback.png" />);
    expect(screen.getByRole('link').querySelector('img')).toBeNull();
  });

  it('words a single course and covers the loading and empty states', () => {
    const { rerender } = render(<ProgramAbout details={{}} courses={[COURSES[0]]} />);
    expect(screen.getByTestId('program-course-series')).toHaveTextContent(
      'There is 1 course in this program',
    );

    rerender(<ProgramAbout details={{}} coursesLoading />);
    expect(screen.getByLabelText('Loading courses')).toBeInTheDocument();

    rerender(<ProgramAbout details={{}} />);
    expect(screen.getByText('No courses have been added yet.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'View all courses' })).not.toBeInTheDocument();
  });
});
