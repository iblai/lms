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
  useUpdateStudioProgramMutation: () => [mockUpdateProgram, mutationState],
}));

vi.mock('use-debounce', () => ({ useDebounce: (value: unknown) => [value] }));
vi.mock('@/hooks/use-tenant-param', () => ({ useTenantParam: () => 'acme' }));
const tenantMetadata = vi.hoisted(() => ({ metadata: {} as any, isLoading: false }));
vi.mock('@iblai/iblai-js/web-utils', () => ({ useTenantMetadata: () => tenantMetadata }));

const CATALOG = [
  { course_id: 'course-v1:org1+A+1', name: 'Algebra' },
  { course_id: 'course-v1:org1+B+1', name: 'Biology' },
  { course_id: 'course-v1:org1+C+1', name: 'Chemistry' },
];
const catalogState = vi.hoisted(() => ({ isFetching: false, isError: false }));
const mockCatalogQuery = vi.fn(({ params, skip }: { params: any; skip: boolean }) => {
  if (skip) return { data: undefined, isLoading: true, isFetching: false };
  const term = (params.query ?? '').toLowerCase();
  const results = CATALOG.filter(
    (course) =>
      !term ||
      course.name.toLowerCase().includes(term) ||
      course.course_id.toLowerCase().includes(term),
  ).map((data) => ({ type: 'course', data }));
  return { data: { results }, isLoading: false, isFetching: catalogState.isFetching };
});
vi.mock('@/hooks/search/use-global-catalog', () => ({
  useGlobalCatalogQuery: (args: any) => mockCatalogQuery(args),
}));

import { ProgramCoursesEditor } from '../program-courses-editor';

const unwrapResolve = (value: unknown) => ({ unwrap: () => Promise.resolve(value) });
const unwrapReject = (error: unknown) => ({ unwrap: () => Promise.reject(error) });

describe('ProgramCoursesEditor', () => {
  const onSaved = vi.fn();
  const renderEditor = () =>
    render(
      <ProgramCoursesEditor
        programId="ds"
        org="org1"
        knownCourses={[{ id: 'course-v1:org1+A+1', title: 'Algebra' }]}
        onSaved={onSaved}
      />,
    );
  const openPicker = () => fireEvent.click(screen.getByTestId('picker-open'));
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
    tenantMetadata.metadata = {};
    tenantMetadata.isLoading = false;
    catalogState.isFetching = false;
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

  it('does not search the catalog until the picker opens', () => {
    renderEditor();
    expect(mockCatalogQuery).toHaveBeenLastCalledWith(expect.objectContaining({ skip: true }));
    expect(screen.getByTestId('course-search-loading')).toBeInTheDocument();
  });

  it('offers the catalog courses not yet in the program, searched by the query', () => {
    renderEditor();
    openPicker();
    expect(mockCatalogQuery).toHaveBeenLastCalledWith({
      params: { content: ['courses'], limit: 20, tenant: 'acme' },
      skip: false,
    });
    expect(options()).toEqual(['Biologycourse-v1:org1+B+1', 'Chemistrycourse-v1:org1+C+1']);
    search('chem');
    expect(mockCatalogQuery).toHaveBeenLastCalledWith(
      expect.objectContaining({ params: expect.objectContaining({ query: 'chem' }) }),
    );
    expect(options()).toEqual(['Chemistrycourse-v1:org1+C+1']);
  });

  it('searches beyond the tenant when it includes community courses, like Discover', () => {
    tenantMetadata.metadata = { skills_include_community_courses: true };
    renderEditor();
    openPicker();
    expect(mockCatalogQuery).toHaveBeenLastCalledWith({
      params: { content: ['courses'], limit: 20 },
      skip: false,
    });
  });

  it('waits for the tenant metadata before searching', () => {
    tenantMetadata.isLoading = true;
    renderEditor();
    openPicker();
    expect(mockCatalogQuery).toHaveBeenLastCalledWith(expect.objectContaining({ skip: true }));
  });

  it('adds a picked course and saves the whole program with the new list', async () => {
    mockUpdateProgram.mockReturnValue(unwrapResolve({}));
    renderEditor();
    openPicker();
    fireEvent.click(screen.getByRole('option', { name: /Biology/ }));
    expect(rows()).toHaveLength(2);
    expect(rows()[1]).toHaveTextContent('Biology');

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
    openPicker();
    expect(screen.getByLabelText('Search courses to add')).toHaveValue('chem');
    fireEvent.click(screen.getByTestId('picker-close'));
    expect(screen.getByLabelText('Search courses to add')).toHaveValue('');
    openPicker();
    expect(options()).toHaveLength(2);
  });

  it('adds the only match on Enter and explains when nothing matches', () => {
    renderEditor();
    openPicker();
    search('zzz');
    expect(screen.getByText(/No courses match/)).toBeInTheDocument();
    search('bio');
    fireEvent.keyDown(screen.getByLabelText('Search courses to add'), { key: 'Enter' });
    expect(rows()[1]).toHaveTextContent('Biology');
  });

  it('shows a spinner and ignores Enter while a search is in flight', () => {
    catalogState.isFetching = true;
    renderEditor();
    openPicker();
    search('zzz');
    expect(screen.getByTestId('course-search-loading')).toBeInTheDocument();
    expect(screen.queryByText(/No courses match/)).not.toBeInTheDocument();
    search('bio');
    fireEvent.keyDown(screen.getByLabelText('Search courses to add'), { key: 'Enter' });
    expect(rows()).toHaveLength(1);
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
    expect(screen.queryByTestId('program-courses-editor')).not.toBeInTheDocument();
    expect(screen.getByTestId('empty-box')).toHaveTextContent(
      "We couldn't load this program's courses.",
    );
  });
});
