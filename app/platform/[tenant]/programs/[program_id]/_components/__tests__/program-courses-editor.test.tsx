import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import '@testing-library/jest-dom';

const mockToast = vi.hoisted(() => ({ error: vi.fn(), success: vi.fn() }));
vi.mock('sonner', () => ({ toast: mockToast }));

vi.mock('@/components/ui/popover', () => ({
  Popover: ({ children, onOpenChange }: any) => (
    <div>
      {children}
      <button type="button" data-testid="picker-open" onClick={() => onOpenChange(true)} />
      <button type="button" data-testid="picker-close" onClick={() => onOpenChange(false)} />
    </div>
  ),
  PopoverTrigger: ({ children }: any) => children,
  PopoverContent: ({ children }: any) => <div data-testid="picker">{children}</div>,
}));

vi.mock('@/components/discover-content-card', () => ({
  DiscoverContentCard: ({ content }: any) => (
    <div
      data-testid="discover-content-card"
      data-id={content.id}
      data-type={content.contentType}
      data-image-course={content.imageCourseId}
    >
      {content.title}
    </div>
  ),
}));

vi.mock('@/components/default-empty-box', () => ({
  DefaultEmptyBox: ({ message }: any) => <div data-testid="empty-box">{message}</div>,
}));

const PROGRAM = {
  program_id: 'ds',
  name: 'Data Science',
  org: 'org1',
  program_key: 'program-v1:org1+ds',
  enabled: true,
  slug: null,
  platform_key: 'acme',
  program_type: 'Standard',
  course_list: ['course-v1:org1+A+1'],
};

const programState = vi.hoisted(() => ({
  data: undefined as any,
  isLoading: false,
  isError: false,
}));
const mockUseProgram = vi.fn((_args: unknown, _options?: unknown) => programState);
const mockUpdateProgram = vi.fn();
const mutationState = vi.hoisted(() => ({ isLoading: false }));

vi.mock('@/services/studio', () => ({
  useGetStudioProgramQuery: (args: unknown, options?: unknown) => mockUseProgram(args, options),
  useGetStudioCoursesQuery: () => ({
    data: [
      { course_key: 'course-v1:org1+A+1', display_name: 'Algebra', archived: false },
      { course_key: 'course-v1:org1+B+1', display_name: 'Biology', archived: false },
      { course_key: 'course-v1:org1+C+1', display_name: 'Chemistry', archived: false },
      { course_key: 'course-v1:org1+OLD+1', display_name: 'Old Course', archived: true },
    ],
  }),
  useUpdateStudioProgramMutation: () => [mockUpdateProgram, mutationState],
}));

import { ProgramCoursesEditor } from '../program-courses-editor';

const unwrapResolve = (value: unknown) => ({ unwrap: () => Promise.resolve(value) });
const unwrapReject = (error: unknown) => ({ unwrap: () => Promise.reject(error) });

describe('ProgramCoursesEditor', () => {
  const onSaved = vi.fn();
  const renderEditor = () =>
    render(<ProgramCoursesEditor programId="ds" org="org1" onSaved={onSaved} />);
  const rows = () =>
    within(screen.getByRole('list', { name: 'Program courses' })).getAllByRole('listitem');
  const options = () =>
    within(screen.getByRole('listbox', { name: 'Courses to add' }))
      .queryAllByRole('option')
      .map((option) => option.textContent);
  const search = (value: string) =>
    fireEvent.change(screen.getByLabelText('Search courses to add'), { target: { value } });

  beforeEach(() => {
    vi.clearAllMocks();
    programState.data = { ...PROGRAM };
    programState.isLoading = false;
    programState.isError = false;
    mutationState.isLoading = false;
  });

  it('reads the program by its id and edX org', () => {
    renderEditor();
    expect(mockUseProgram).toHaveBeenCalledWith(
      { programId: 'ds', org: 'org1' },
      expect.objectContaining({ skip: false }),
    );
  });

  it('shows the program courses as catalog cards, named or falling back to the course ID', () => {
    programState.data = { ...PROGRAM, course_list: ['course-v1:org1+A+1', 'course-v1:x+Y+Z'] };
    renderEditor();
    const card = within(rows()[0]).getByTestId('discover-content-card');
    expect(card).toHaveTextContent('Algebra');
    expect(card).toHaveAttribute('data-id', 'course-v1:org1+A+1');
    expect(card).toHaveAttribute('data-type', 'course');
    expect(card).toHaveAttribute('data-image-course', 'course-v1:org1+A+1');
    expect(rows()[1]).toHaveTextContent('course-v1:x+Y+Z');
    expect(screen.queryByRole('button', { name: 'Save Changes' })).not.toBeInTheDocument();
  });

  it('offers the unarchived courses not yet in the program, filtered by the search', () => {
    renderEditor();
    expect(options()).toEqual(['Biologycourse-v1:org1+B+1', 'Chemistrycourse-v1:org1+C+1']);
    search('chem');
    expect(options()).toEqual(['Chemistrycourse-v1:org1+C+1']);
    search('C+1');
    expect(options()).toEqual(['Chemistrycourse-v1:org1+C+1']);
  });

  it('adds a picked course and saves the whole program with the new list', async () => {
    mockUpdateProgram.mockReturnValue(unwrapResolve({}));
    renderEditor();
    fireEvent.click(screen.getByRole('option', { name: /Biology/ }));
    expect(rows()).toHaveLength(2);

    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));
    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(mockUpdateProgram).toHaveBeenCalledWith({
      ...PROGRAM,
      course_list: ['course-v1:org1+A+1', 'course-v1:org1+B+1'],
    });
    expect(mockToast.success).toHaveBeenCalledWith('Program courses saved.');
  });

  it('adds a pasted course ID that is not in the list, like Studio does', () => {
    renderEditor();
    search('course-v1:other+X+2026');
    expect(options()).toEqual(['Add this course IDcourse-v1:other+X+2026']);
    fireEvent.keyDown(screen.getByLabelText('Search courses to add'), { key: 'Enter' });
    expect(rows()[1]).toHaveTextContent('course-v1:other+X+2026');
  });

  it('adds a pasted course ID from its option', () => {
    renderEditor();
    search('course-v1:other+X+2026');
    fireEvent.click(screen.getByRole('option', { name: /Add this course ID/ }));
    expect(rows()[1]).toHaveTextContent('course-v1:other+X+2026');
    expect(screen.getByLabelText('Search courses to add')).toHaveValue('');
  });

  it('keeps the search while the picker opens and clears it when the picker closes', () => {
    renderEditor();
    search('chem');
    fireEvent.click(screen.getByTestId('picker-open'));
    expect(screen.getByLabelText('Search courses to add')).toHaveValue('chem');
    fireEvent.click(screen.getByTestId('picker-close'));
    expect(screen.getByLabelText('Search courses to add')).toHaveValue('');
    expect(options()).toHaveLength(2);
  });

  it('adds the only match on Enter and explains when nothing matches', () => {
    renderEditor();
    search('zzz');
    expect(screen.getByText(/No courses match/)).toBeInTheDocument();
    search('bio');
    fireEvent.keyDown(screen.getByLabelText('Search courses to add'), { key: 'Enter' });
    expect(rows()[1]).toHaveTextContent('Biology');
  });

  it('removes a course and discards the edits', () => {
    renderEditor();
    fireEvent.click(screen.getByRole('button', { name: 'Remove Algebra' }));
    expect(screen.getByTestId('empty-box')).toHaveTextContent('No courses in this program yet.');
    fireEvent.click(screen.getByRole('button', { name: 'Discard Changes' }));
    expect(rows()).toHaveLength(1);
    expect(screen.queryByRole('button', { name: 'Save Changes' })).not.toBeInTheDocument();
  });

  it('reports a failed save and keeps the edits', async () => {
    mockUpdateProgram.mockReturnValue(unwrapReject(new Error('boom')));
    renderEditor();
    fireEvent.click(screen.getByRole('button', { name: 'Remove Algebra' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));
    await waitFor(() =>
      expect(mockToast.error).toHaveBeenCalledWith(
        'Could not save the program courses. Please try again.',
      ),
    );
    expect(onSaved).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Save Changes' })).toBeInTheDocument();
  });

  it('disables the actions while a save is in flight', () => {
    mutationState.isLoading = true;
    renderEditor();
    fireEvent.click(screen.getByRole('button', { name: 'Remove Algebra' }));
    expect(screen.getByRole('button', { name: 'Save Changes' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Discard Changes' })).toBeDisabled();
  });

  it('shows a spinner while loading and a message when the program cannot be read', () => {
    programState.isLoading = true;
    const { rerender } = renderEditor();
    expect(screen.getByTestId('program-courses-editor-loading')).toBeInTheDocument();

    programState.isLoading = false;
    programState.isError = true;
    rerender(<ProgramCoursesEditor programId="ds" org="org1" onSaved={onSaved} />);
    expect(screen.getByTestId('empty-box')).toHaveTextContent(
      "We couldn't load this program's courses.",
    );
  });
});
