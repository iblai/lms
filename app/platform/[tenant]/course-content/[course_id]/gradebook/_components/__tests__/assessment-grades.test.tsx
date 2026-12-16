import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import '@testing-library/jest-dom';
import React from 'react';

vi.mock('@/hooks/users/use-user-display-name', () => ({
  useUserDisplayName: (username: string, fallback?: string) => fallback || username,
}));
const results = vi.hoisted(() => vi.fn());
const gradebook = vi.hoisted(() => vi.fn());
vi.mock('@iblai/iblai-js/data-layer', () => ({ useGetCourseGradeResultsQuery: results }));
vi.mock('@iblai/iblai-js/web-containers', () => ({
  AssessmentUnitResult: ({ unit, attempts, defaultOpen, canOverride }: any) => (
    <div data-testid="unit-result">
      {`${unit.name}|${attempts.length}|${defaultOpen ? 'open' : 'closed'}|${canOverride}`}
    </div>
  ),
}));
vi.mock('@/services/instructor', () => ({ useGetGradebookQuery: gradebook }));

import { AssessmentGrades } from '../assessment-grades';

const unit = (usageId: string, name: string, sectionName = 'Consent') => ({
  usageId,
  mentorId: `agent-${usageId}`,
  name,
  sectionId: sectionName,
  sectionName,
  subsectionId: 'ss',
});
const UNITS = [unit('u1', 'Case Brief'), unit('u2', 'Interview')];
const result = (username: string, graded_at: string, extra = {}) => ({
  id: `${username}-${graded_at}`,
  student: { username, name: `${username} name`, email: `${username}@x.org` },
  score: 0.84,
  effective_score: 0.84,
  override_score: null,
  status: 'published',
  override_status: null,
  graded_at,
  ...extra,
});
const serve = (u1: unknown[], u2: unknown[] = [], unavailable: string[] = []) =>
  results.mockReturnValue({ data: { attempts: { u1, u2 }, unavailable } });

const view = (units = UNITS) =>
  render(
    <AssessmentGrades
      courseId="c1"
      tenantKey="acme"
      units={units}
      viewSwitch={<span>switch</span>}
    />,
  );
const rows = () => screen.getAllByTestId('assessment-grades-row').map((row) => row.textContent);

describe('AssessmentGrades', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    gradebook.mockImplementation(({ userContains }: any) => ({
      data: {
        total_users_count: 24,
        // The search matches other users too; the cell must pick the right one.
        results: userContains
          ? [
              { username: `${userContains}x`, percent: 0.11 },
              { username: userContains, percent: 0.58 },
            ]
          : [],
      },
    }));
  });

  it('lists each user once with the latest grade per unit, most recent first', () => {
    serve(
      [
        result('ada', '2026-12-11T12:00:00Z'),
        result('ada', '2026-12-09T12:00:00Z', { effective_score: 0.2 }),
      ],
      [result('bob', '2026-12-14T12:00:00Z', { effective_score: 0.9 })],
    );
    view();

    expect(results).toHaveBeenCalledWith({ org: 'acme', units: UNITS });
    expect(screen.getByText('2 of 24 users have taken an assessment')).toBeInTheDocument();
    expect(rows()).toEqual([
      'bob namebob@x.org–Not taken yet90%Dec 14, 202658%',
      'ada nameada@x.org84%–Not taken yetDec 11, 202658%',
    ]);
  });

  it('marks adjusted grades and grades that did not reach the course', () => {
    serve(
      [
        result('ada', '2026-12-11T12:00:00Z', {
          override_score: 0.8,
          override_status: 'published',
        }),
      ],
      [result('ada', '2026-12-12T12:00:00Z', { status: 'failed' })],
    );
    view();

    expect(screen.getByText('Adjusted')).toBeInTheDocument();
    expect(screen.getByText('Not in course grade')).toBeInTheDocument();
  });

  it('searches by name or email', () => {
    serve([result('ada', '2026-12-11T12:00:00Z'), result('bob', '2026-12-10T12:00:00Z')]);
    view();

    fireEvent.change(screen.getByLabelText('Search users'), { target: { value: 'BOB@' } });
    expect(rows()).toHaveLength(1);
    fireEvent.change(screen.getByLabelText('Search users'), { target: { value: 'nobody' } });
    expect(screen.getByText('No users match your search.')).toBeInTheDocument();
  });

  it('pages through more than 25 users', () => {
    serve(
      Array.from({ length: 30 }, (_, i) =>
        result(`user${i}`, `2026-12-11T12:00:${String(59 - i).padStart(2, '0')}Z`),
      ),
    );
    view();

    expect(rows()).toHaveLength(25);
    fireEvent.click(screen.getByRole('button', { name: /Next/ }));
    expect(rows()).toHaveLength(5);
    expect(screen.getByRole('button', { name: /Next/ })).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: /Previous/ }));
    expect(rows()).toHaveLength(25);
    expect(screen.getByRole('button', { name: /Previous/ })).toBeDisabled();
  });

  it('filters to the users and column of one assessment, back on the first page', () => {
    const many = (name: string) =>
      Array.from({ length: 30 }, (_, i) =>
        result(`${name}${i}`, `2026-12-11T12:00:${String(59 - i).padStart(2, '0')}Z`),
      );
    serve(many('brief'), many('interview'));
    view();
    fireEvent.click(screen.getByRole('button', { name: /Next/ }));

    fireEvent.keyDown(screen.getByRole('combobox', { name: 'Assessment' }), { key: 'ArrowDown' });
    fireEvent.keyDown(screen.getByRole('option', { name: 'Interview' }), { key: 'Enter' });

    expect(screen.getByRole('button', { name: /Previous/ })).toBeDisabled();
    expect(rows()).toHaveLength(25);
    expect(rows().every((text) => text?.startsWith('interview'))).toBe(true);
    expect(screen.getByRole('columnheader', { name: /Interview/ })).toBeInTheDocument();
    expect(screen.queryByRole('columnheader', { name: /Case Brief/ })).not.toBeInTheDocument();
  });

  it("opens a user's results, starting with the first unit they took", () => {
    serve([], [result('ada', '2026-12-11T12:00:00Z')]);
    view();
    fireEvent.click(screen.getByRole('button', { name: 'ada name' }));

    const panel = screen.getByTestId('user-assessment-panel');
    expect(panel).toHaveTextContent('1 of 2 assessments graded. Course grade is 58%.');
    expect(
      within(panel)
        .getAllByTestId('unit-result')
        .map((node) => node.textContent),
    ).toEqual(['Case Brief|0|closed|true', 'Interview|1|open|true']);

    fireEvent.click(within(panel).getByRole('button', { name: 'Close' }));
    expect(screen.queryByTestId('user-assessment-panel')).not.toBeInTheDocument();
  });

  it("opens a user's results from anywhere on their row", () => {
    serve([], [result('ada', '2026-12-11T12:00:00Z')]);
    view();
    fireEvent.click(within(screen.getByTestId('assessment-grades-row')).getByText('Dec 11, 2026'));
    expect(screen.getByTestId('user-assessment-panel')).toBeInTheDocument();
  });

  it('names the section of each unit, so units with the same name can be told apart', () => {
    serve([result('ada', '2026-12-11T12:00:00Z')]);
    view([unit('u1', 'AI Test', 'Module 1'), unit('u2', 'AI Test', 'Module 2')]);
    fireEvent.click(screen.getByTestId('assessment-grades-row'));

    const panel = screen.getByTestId('user-assessment-panel');
    expect(
      within(panel)
        .getAllByRole('heading', { level: 3 })
        .map((node) => node.textContent),
    ).toEqual(['Module 1', 'Module 2']);
  });

  it('leaves out assessments the viewer may not read and says so', () => {
    serve([result('ada', '2026-12-11T12:00:00Z')], [], ['u2']);
    view();

    expect(screen.queryByText('Interview')).not.toBeInTheDocument();
    expect(screen.getByText(/^1 assessment isn't shown/)).toBeInTheDocument();
  });

  it('explains when no result is readable, and when there are none yet', () => {
    serve([], [], ['u1', 'u2']);
    const { unmount } = view();
    expect(screen.getByText('Assessment Results Not Available')).toBeInTheDocument();
    expect(screen.getByText('switch')).toBeInTheDocument();
    unmount();

    serve([]);
    view();
    expect(screen.getByText('No Results Yet')).toBeInTheDocument();
  });

  it('offers Retry when the results fail to load', () => {
    const refetch = vi.fn();
    results.mockReturnValue({ isError: true, refetch });
    view();

    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });
});
