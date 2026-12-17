import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import React from 'react';

vi.mock('next/navigation', () => ({ useParams: () => ({ tenant: 'acme' }) }));
vi.mock('@/utils/helpers', () => ({ getUserName: () => 'staff' }));
vi.mock('../all-grades', () => ({
  AllGrades: ({ viewSwitch }: any) => <div data-testid="all-grades">{viewSwitch}</div>,
}));
vi.mock('../assessment-grades', () => ({
  AssessmentGrades: ({ viewSwitch, units, tenantKey }: any) => (
    <div data-testid="assessment-grades">
      {tenantKey}:{units.length}
      {viewSwitch}
    </div>
  ),
}));

const outline = vi.hoisted(() => vi.fn());
const gradebook = vi.hoisted(() => vi.fn());
vi.mock('@iblai/iblai-js/data-layer', () => ({
  useGetLearnerCourseOutlineQuery: outline,
  getAssessmentUnits: (root: any) => root.units,
}));
vi.mock('@/services/instructor', () => ({ useGetGradebookQuery: gradebook }));

import { CourseGradebook } from '../course-gradebook';

const graded = { data: { units: [{ usageId: 'u1' }] } };

/** Answers the outline query by username; anyone else gets a 404. */
const serveOutlines = (byUser: Record<string, unknown>) =>
  outline.mockImplementation(({ username }: any, options?: { skip?: boolean }) =>
    options?.skip ? {} : (byUser[username] ?? { isError: true }),
  );

describe('CourseGradebook', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    gradebook.mockReturnValue({});
  });

  it('opens on the assessments and switches to all grades', () => {
    serveOutlines({ staff: graded });
    render(<CourseGradebook courseId="c1" />);

    expect(screen.getByTestId('assessment-grades')).toHaveTextContent('acme:1');
    expect(screen.getByRole('button', { name: 'Assessments' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    fireEvent.click(screen.getByRole('button', { name: 'All Grades' }));
    expect(screen.getByTestId('all-grades')).toBeInTheDocument();
    expect(screen.queryByTestId('assessment-grades')).not.toBeInTheDocument();
  });

  it('shows all grades without a switch when no unit is graded by an agent', () => {
    serveOutlines({ staff: { data: { units: [] } } });
    render(<CourseGradebook courseId="c1" />);

    expect(screen.getByTestId('all-grades')).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'Gradebook view' })).not.toBeInTheDocument();
  });

  it("uses a learner's outline when the viewer is not enrolled", () => {
    serveOutlines({ ada: graded });
    gradebook.mockReturnValue({ data: { results: [{ username: 'ada' }] } });
    render(<CourseGradebook courseId="c1" />);

    expect(screen.getByTestId('assessment-grades')).toBeInTheDocument();
  });

  it.each([
    ['nobody is enrolled', { data: { results: [] } }],
    ['the learner list fails', { isError: true }],
    ["the learner's outline fails too", { data: { results: [{ username: 'ada' }] } }],
  ])('falls back to all grades when %s', (_label, result) => {
    serveOutlines({});
    gradebook.mockReturnValue(result);
    render(<CourseGradebook courseId="c1" />);

    expect(screen.getByTestId('all-grades')).toBeInTheDocument();
  });

  it('waits for the outline before choosing a view', () => {
    serveOutlines({ staff: {} });
    render(<CourseGradebook courseId="c1" />);

    expect(screen.getByText('Loading grades…')).toBeInTheDocument();
    expect(screen.queryByTestId('all-grades')).not.toBeInTheDocument();
  });
});
