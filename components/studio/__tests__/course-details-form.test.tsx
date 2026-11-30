import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import '@testing-library/jest-dom';

const mockToast = vi.hoisted(() => ({ error: vi.fn(), success: vi.fn() }));
vi.mock('sonner', () => ({ toast: mockToast }));
vi.mock('@/hooks/use-tenant-param', () => ({ useTenantParam: () => 'acme' }));
vi.mock('@/lib/config', () => ({
  config: { urls: { studioUrl: () => 'https://studio.example.com' } },
}));
vi.mock('@/utils/helpers', () => ({
  resolveLmsAssetUrl: (path?: string | null) =>
    !path ? '' : path.startsWith('http') ? path : `https://lms.example.com${path}`,
}));
vi.mock('@/components/default-empty-box', () => ({
  DefaultEmptyBox: ({ message }: { message: string }) => <div data-testid="empty">{message}</div>,
}));
vi.mock('@/components/ui/select', () => ({
  Select: ({ value, onValueChange, children }: any) => (
    <select data-testid="select" value={value} onChange={(e) => onValueChange(e.target.value)}>
      {children}
    </select>
  ),
  SelectTrigger: () => null,
  SelectValue: () => null,
  SelectContent: ({ children }: any) => <>{children}</>,
  SelectItem: ({ value, children }: any) => <option value={value}>{children}</option>,
}));
const mockUploadAsset = vi.fn();
vi.mock('@/hooks/studio/use-studio-asset-upload', () => ({
  STUDIO_IMAGE_TYPES: ['image/jpeg', 'image/png'],
  useStudioAssetUpload: () => mockUploadAsset,
}));
vi.mock('@/components/ui/popover', () => ({
  Popover: ({ children }: any) => <div>{children}</div>,
  PopoverTrigger: ({ children }: any) => children,
  PopoverContent: ({ children }: any) => <div>{children}</div>,
}));
vi.mock('@/components/ui/checkbox', () => ({
  Checkbox: ({ id, checked, onCheckedChange }: any) => (
    <input
      type="checkbox"
      id={id}
      checked={checked}
      onChange={(event) => onCheckedChange(event.target.checked)}
    />
  ),
}));
vi.mock('@/components/ui/radio-group', async () => {
  const React = await import('react');
  const Context = React.createContext<any>({});
  return {
    RadioGroup: ({ value, onValueChange, disabled, children, className }: any) => (
      <Context.Provider value={{ value, onValueChange, disabled }}>
        <div role="radiogroup" data-disabled={String(!!disabled)} className={className}>
          {children}
        </div>
      </Context.Provider>
    ),
    RadioGroupItem: ({ value, id }: any) => {
      const ctx = React.useContext(Context);
      return (
        <button
          type="button"
          role="radio"
          id={id}
          aria-checked={ctx.value === value}
          data-state={ctx.value === value ? 'checked' : 'unchecked'}
          disabled={ctx.disabled}
          onClick={() => ctx.onValueChange(value)}
        />
      );
    },
  };
});

const query = vi.hoisted(() => ({ data: undefined as any, isLoading: false, isError: false }));
const courses = vi.hoisted(() => ({ data: undefined as any }));
const mutation = vi.hoisted(() => ({ isLoading: false }));
const mockUpdateSettings = vi.fn();
vi.mock('@/services/studio', () => ({
  useGetStudioCourseSettingsQuery: () => query,
  useGetStudioCoursesQuery: () => courses,
  useUpdateStudioCourseSettingsMutation: () => [mockUpdateSettings, mutation],
}));

import { fromDateTimeInputValue, toDateTimeInputValue } from '@/utils/studio';
import {
  CourseDetailsForm,
  buildSettingsPayload,
  imageNameFromPath,
  toValues,
} from '../course-details-form';

const COURSE_KEY = 'course-v1:org+CS101+2026';
const FORM_DATA = {
  org: 'org',
  course_id: 'CS101',
  run: '2026',
  title: 'Algebra',
  subtitle: null,
  short_description: 'Short',
  description: 'Long',
  overview: '<p>Hi</p>',
  language: 'en',
  duration: '',
  effort: null,
  subject: null,
  level: null,
  intro_video: 'Yq0QkCxoTHM',
  start_date: '2030-06-19T19:28:12Z',
  end_date: null,
  enrollment_start: '2030-06-18T19:28:12Z',
  enrollment_end: null,
  tags: null,
  topics: ['math', 'logic'],
  promotion: 'featured',
  learning_info: ['Solve equations'],
  instructor_info: {
    instructors: [
      { name: 'Ada', title: 'Prof', organization: 'Uni', bio: 'Bio', image: '/ada.png' },
    ],
  },
  pre_requisite_courses: ['course-v1:org+PRE+1'],
  self_paced: true,
  course_image_asset_path: '/asset-v1:org+CS101+2026+type@asset+block@card.png',
  course_image_name: 'card.png',
  banner_image_asset_path: null,
  banner_image_name: null,
  video_thumbnail_image_asset_path: null,
  video_thumbnail_image_name: null,
  mentor_uuid: 'mentor-1',
  mentor_hidden: null,
  agent_content_mode: true,
  agent_content_mode_audience: ['learners'],
  course_content_mode: false,
  course_content_mode_audience: null,
  agent_autoplay: null,
  enable_agent_based_completion: null,
  course_key: COURSE_KEY,
};
const STUDIO_COURSES = [
  {
    course_key: COURSE_KEY,
    display_name: 'Algebra',
    org: 'org',
    number: 'CS101',
    run: '2026',
    archived: false,
  },
  {
    course_key: 'course-v1:org+PRE+1',
    display_name: 'Prereq',
    org: 'org',
    number: 'PRE',
    run: '1',
    archived: false,
  },
  {
    course_key: 'course-v1:other+X+1',
    display_name: 'Other',
    org: 'other',
    number: 'X',
    run: '1',
    archived: false,
  },
];
const unwrapResolve = (value: unknown) => ({ unwrap: () => Promise.resolve(value) });
const unwrapReject = (error: unknown) => ({ unwrap: () => Promise.reject(error) });

describe('CourseDetailsForm', () => {
  const change = (label: string, value: string) =>
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  const save = () => fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
  const saveButton = () => screen.getByRole('button', { name: 'Save changes' });
  const selects = () => screen.getAllByTestId('select') as HTMLSelectElement[];
  const savedSettings = () => mockUpdateSettings.mock.calls[0][0].settings;

  beforeEach(() => {
    vi.clearAllMocks();
    query.data = {
      formData: FORM_DATA,
      formChoices: {
        level: [
          { value: '', label: '---' },
          { value: 'Beginner', label: 'Beginner' },
        ],
      },
    };
    query.isLoading = false;
    query.isError = false;
    courses.data = STUDIO_COURSES;
    mutation.isLoading = false;
    mockUpdateSettings.mockReturnValue(unwrapResolve({}));
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('shows a spinner while the settings load', () => {
    query.data = undefined;
    query.isLoading = true;
    render(<CourseDetailsForm courseId={COURSE_KEY} />);
    expect(screen.getByTestId('course-details-loading')).toBeInTheDocument();
  });

  it('shows an error when the settings cannot be loaded', () => {
    query.data = undefined;
    query.isError = true;
    render(<CourseDetailsForm courseId={COURSE_KEY} />);
    expect(screen.getByTestId('empty')).toHaveTextContent("couldn't load this course's details");
  });

  it('fills every section from the loaded settings', () => {
    render(<CourseDetailsForm courseId={COURSE_KEY} />);

    const basic = screen.getByTestId('course-details-basic');
    expect(basic).toHaveTextContent('org');
    expect(basic).toHaveTextContent('CS101');
    expect(basic).toHaveTextContent('2026');
    expect(within(basic).getByRole('link', { name: /View the course page/ })).toHaveAttribute(
      'href',
      '/platform/acme/courses/course-v1%3Aorg%2BCS101%2B2026',
    );
    expect(screen.getByLabelText('Course Title *')).toHaveValue('Algebra');
    expect(screen.getByLabelText('Course Subtitle')).toHaveValue('');
    expect(screen.getByLabelText('Course Start *')).toHaveValue(
      toDateTimeInputValue(FORM_DATA.start_date),
    );
    expect(screen.getByLabelText('Course End')).toHaveValue('');
    expect(screen.getByTestId('course-topics-values')).toHaveTextContent('math');
    expect(screen.getByTestId('course-promotion-values')).toHaveTextContent('featured');
    expect(screen.queryByTestId('course-tags-values')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Learning outcome 1')).toHaveValue('Solve equations');
    expect(screen.getByLabelText('Name')).toHaveValue('Ada');
    expect(screen.getByRole('radio', { name: /Self-Paced/ })).toHaveAttribute(
      'data-state',
      'checked',
    );
    expect(screen.getByRole('radiogroup')).toHaveAttribute('data-disabled', 'false');
    expect(saveButton()).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Discard changes' })).toBeDisabled();
  });

  it('previews the card image, the intro video and an instructor photo path', () => {
    render(<CourseDetailsForm courseId={COURSE_KEY} />);
    expect(screen.getByAltText('Course Card Image')).toHaveAttribute(
      'src',
      'https://lms.example.com/asset-v1:org+CS101+2026+type@asset+block@card.png',
    );
    expect(screen.getByAltText('Introduction video')).toHaveAttribute(
      'src',
      'https://img.youtube.com/vi/Yq0QkCxoTHM/hqdefault.jpg',
    );
    fireEvent.error(screen.getByAltText('Course Card Image'));
    expect(screen.queryByAltText('Course Card Image')).not.toBeInTheDocument();
  });

  it('offers the org courses as prerequisites, without the course itself or other orgs', () => {
    render(<CourseDetailsForm courseId={COURSE_KEY} />);
    const prerequisite = selects()[2];
    expect(prerequisite).toHaveValue('course-v1:org+PRE+1');
    expect(within(prerequisite).getByRole('option', { name: 'Prereq' })).toBeInTheDocument();
    expect(within(prerequisite).queryByRole('option', { name: 'Algebra' })).not.toBeInTheDocument();
    expect(within(prerequisite).queryByRole('option', { name: 'Other' })).not.toBeInTheDocument();
  });

  it('keeps a prerequisite the course list does not know', () => {
    query.data = {
      ...query.data,
      formData: { ...FORM_DATA, pre_requisite_courses: ['course-v1:org+GONE+1'] },
    };
    courses.data = undefined;
    render(<CourseDetailsForm courseId={COURSE_KEY} />);
    expect(
      within(selects()[2]).getByRole('option', { name: 'course-v1:org+GONE+1' }),
    ).toBeInTheDocument();
  });

  it('keeps a language the built-in list does not have, and "Not set" for none', () => {
    query.data = { ...query.data, formData: { ...FORM_DATA, language: 'xx' } };
    const { unmount } = render(<CourseDetailsForm courseId={COURSE_KEY} />);
    expect(selects()[0]).toHaveValue('xx');
    expect(within(selects()[0]).getByRole('option', { name: 'xx' })).toBeInTheDocument();
    unmount();

    query.data = { ...query.data, formData: { ...FORM_DATA, language: null } };
    render(<CourseDetailsForm courseId={COURSE_KEY} />);
    expect(selects()[0]).toHaveValue('__none__');
    expect(within(selects()[0]).getAllByRole('option', { name: 'English' })).toHaveLength(1);
  });

  it('locks the pacing once the course has started', () => {
    query.data = {
      ...query.data,
      formData: { ...FORM_DATA, start_date: '2020-01-01T00:00:00Z' },
    };
    render(<CourseDetailsForm courseId={COURSE_KEY} />);
    expect(screen.getByRole('radiogroup')).toHaveAttribute('data-disabled', 'true');
    expect(
      screen.getByText('Course pacing cannot be changed once a course has started.'),
    ).toBeInTheDocument();
  });

  it('saves the edits laid over the full loaded settings', async () => {
    render(<CourseDetailsForm courseId={COURSE_KEY} />);

    change('Course Title *', ' Algebra II ');
    change('Course Subtitle', 'Sub');
    change('Hours of Effort per Week', '03:00');
    change('Course End', '2030-07-01T09:30');
    change('Course Introduction Video', 'https://youtu.be/dQw4w9WgXcQ');
    change('Course Card Image', '/asset-v1:org+CS101+2026+type@asset+block@New%20Card.png');
    const tags = screen.getByLabelText('Course Tags');
    fireEvent.change(tags, { target: { value: 'a' } });
    fireEvent.keyDown(tags, { key: 'Enter' });
    fireEvent.click(screen.getByRole('button', { name: 'Remove logic' }));
    change('Learning outcome 1', 'Solve equations well');
    fireEvent.click(screen.getByRole('button', { name: 'Add outcome' }));
    change('Learning outcome 2', 'New outcome');
    fireEvent.click(screen.getByRole('button', { name: 'Add instructor' }));
    fireEvent.change(screen.getAllByLabelText('Name')[1], { target: { value: 'Grace' } });
    const [language, level, prerequisite] = selects();
    fireEvent.change(language, { target: { value: 'fr' } });
    fireEvent.change(level, { target: { value: 'Beginner' } });
    fireEvent.change(prerequisite, { target: { value: '__none__' } });
    fireEvent.click(screen.getByRole('radio', { name: /Instructor-Paced/ }));
    expect(saveButton()).toBeEnabled();
    save();

    await waitFor(() => expect(mockToast.success).toHaveBeenCalledWith('Course details saved.'));
    expect(mockUpdateSettings).toHaveBeenCalledWith({
      courseKey: COURSE_KEY,
      settings: {
        ...FORM_DATA,
        title: 'Algebra II',
        subtitle: 'Sub',
        effort: '03:00',
        end_date: fromDateTimeInputValue('2030-07-01T09:30', null),
        intro_video: 'dQw4w9WgXcQ',
        course_image_asset_path: '/asset-v1:org+CS101+2026+type@asset+block@New%20Card.png',
        course_image_name: 'New Card.png',
        tags: ['a'],
        topics: ['math'],
        promotion: ['featured'],
        learning_info: ['Solve equations well', 'New outcome'],
        instructor_info: {
          instructors: [
            { name: 'Ada', title: 'Prof', organization: 'Uni', bio: 'Bio', image: '/ada.png' },
            { name: 'Grace', title: '', organization: '', bio: '', image: '' },
          ],
        },
        language: 'fr',
        level: 'Beginner',
        pre_requisite_courses: [],
        self_paced: false,
      },
    });
  });

  it('leaves untouched fields exactly as they were loaded', async () => {
    render(<CourseDetailsForm courseId={COURSE_KEY} />);
    change('Course Subtitle', 'A subtitle');
    save();

    await waitFor(() => expect(mockUpdateSettings).toHaveBeenCalled());
    expect(savedSettings()).toEqual({
      ...FORM_DATA,
      subtitle: 'A subtitle',
      promotion: ['featured'],
    });
  });

  it('shows the agent and content mode settings and saves only the flags that changed', async () => {
    render(<CourseDetailsForm courseId={COURSE_KEY} />);
    expect(screen.getByTestId('course-details-agent')).toHaveTextContent('Agent & Content Mode');
    expect(screen.queryByText(/mentor/i)).not.toBeInTheDocument();
    expect(screen.getByLabelText('Course Agent ID')).toHaveValue('mentor-1');
    expect(screen.getByLabelText(/Enable agent content mode/)).toBeChecked();
    expect(screen.getByLabelText(/Hide agent/)).not.toBeChecked();

    change('Course Agent ID', 'mentor-2');
    fireEvent.click(screen.getByLabelText(/Hide agent/));
    fireEvent.click(screen.getByLabelText(/Enable agent content mode/));
    fireEvent.click(screen.getByLabelText(/Enable agent autoplay/));
    fireEvent.click(screen.getByLabelText(/Enable agent autoplay/));
    save();

    await waitFor(() => expect(mockUpdateSettings).toHaveBeenCalled());
    const settings = savedSettings();
    expect(settings.mentor_uuid).toBe('mentor-2');
    expect(settings.mentor_hidden).toBe(true);
    expect(settings.agent_content_mode).toBe(false);
    // Flipped back: still unset, not written as false.
    expect(settings.agent_autoplay).toBeNull();
    expect(settings.enable_agent_based_completion).toBeNull();
    expect(settings.course_content_mode).toBe(false);
  });

  it('shows each content mode target-users field only while the mode is on', async () => {
    render(<CourseDetailsForm courseId={COURSE_KEY} />);
    expect(screen.getByTestId('course-agent_content_mode_audience-values')).toHaveTextContent(
      'Learners',
    );
    expect(screen.queryByText('Course Content Mode Target Users')).not.toBeInTheDocument();

    fireEvent.click(screen.getByLabelText(/Enable course content mode/));
    expect(screen.getByText('Course Content Mode Target Users')).toBeInTheDocument();
    expect(screen.getByTestId('course-course_content_mode_audience-values')).toHaveTextContent(
      'Select target users',
    );
    fireEvent.click(
      screen.getByLabelText('Admins', { selector: '#course-course_content_mode_audience-admins' }),
    );
    fireEvent.click(
      screen.getByLabelText('Watchers', {
        selector: '#course-agent_content_mode_audience-watchers',
      }),
    );
    save();

    await waitFor(() => expect(mockUpdateSettings).toHaveBeenCalled());
    expect(savedSettings().agent_content_mode_audience).toEqual(['learners', 'watchers']);
    expect(savedSettings().course_content_mode_audience).toEqual(['admins']);
    expect(savedSettings().course_content_mode).toBe(true);
  });

  it('hides the agent target users when agent content mode is switched off', () => {
    render(<CourseDetailsForm courseId={COURSE_KEY} />);
    fireEvent.click(screen.getByLabelText(/Enable agent content mode/));
    expect(screen.queryByText('Agent Content Mode Target Users')).not.toBeInTheDocument();
  });

  it('uploads an image to Studio and fills the field with its asset path', async () => {
    mockUploadAsset.mockResolvedValue({
      display_name: 'zem.jpg',
      url: '/asset-v1:org+CS101+2026+type@asset+block@zem.jpg',
    });
    render(<CourseDetailsForm courseId={COURSE_KEY} />);
    const file = new File(['x'], 'zem.jpg', { type: 'image/jpeg' });
    fireEvent.change(screen.getByLabelText('Upload Course Banner Image'), {
      target: { files: [file] },
    });

    await waitFor(() =>
      expect(screen.getByLabelText('Course Banner Image')).toHaveValue(
        '/asset-v1:org+CS101+2026+type@asset+block@zem.jpg',
      ),
    );
    expect(mockUploadAsset).toHaveBeenCalledWith(file);
    expect(mockToast.success).toHaveBeenCalledWith(
      'Course Banner Image uploaded. Save to apply it.',
    );
    save();
    await waitFor(() => expect(mockUpdateSettings).toHaveBeenCalled());
    expect(savedSettings().banner_image_name).toBe('zem.jpg');
  });

  it('opens the file picker from the Upload button and ignores an empty pick', () => {
    render(<CourseDetailsForm courseId={COURSE_KEY} />);
    const input = screen.getByLabelText('Upload Course Card Image') as HTMLInputElement;
    const click = vi.spyOn(input, 'click');
    fireEvent.click(screen.getAllByRole('button', { name: 'Upload' })[0]);
    expect(click).toHaveBeenCalled();
    fireEvent.change(input, { target: { files: [] } });
    expect(mockUploadAsset).not.toHaveBeenCalled();
  });

  it('shows the upload in progress and disables the other upload buttons', async () => {
    let finish: (value: unknown) => void = () => {};
    mockUploadAsset.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    render(<CourseDetailsForm courseId={COURSE_KEY} />);
    fireEvent.change(screen.getByLabelText('Upload Course Card Image'), {
      target: { files: [new File(['x'], 'a.png', { type: 'image/png' })] },
    });
    expect(await screen.findByRole('button', { name: 'Uploading' })).toBeDisabled();
    screen
      .getAllByRole('button', { name: 'Upload' })
      .forEach((button) => expect(button).toBeDisabled());
    finish({ display_name: 'a.png', url: '/a.png' });
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Uploading' })).not.toBeInTheDocument(),
    );
  });

  it('reports a rejected file type as is and other upload failures generically', async () => {
    mockUploadAsset.mockRejectedValueOnce(new Error('Only JPEG and PNG images can be uploaded.'));
    render(<CourseDetailsForm courseId={COURSE_KEY} />);
    const input = screen.getByLabelText('Upload Course Video Thumbnail Image');
    fireEvent.change(input, {
      target: { files: [new File(['x'], 'a.gif', { type: 'image/gif' })] },
    });
    await waitFor(() =>
      expect(mockToast.error).toHaveBeenCalledWith('Only JPEG and PNG images can be uploaded.'),
    );

    mockUploadAsset.mockRejectedValueOnce(new Error('Studio rejected the upload (500).'));
    fireEvent.change(input, {
      target: { files: [new File(['x'], 'a.png', { type: 'image/png' })] },
    });
    await waitFor(() =>
      expect(mockToast.error).toHaveBeenCalledWith(
        'Could not upload the course video thumbnail image. Please try again.',
      ),
    );
  });

  it('removes an instructor and a learning outcome', async () => {
    render(<CourseDetailsForm courseId={COURSE_KEY} />);
    fireEvent.click(screen.getByRole('button', { name: 'Remove instructor 1' }));
    fireEvent.click(screen.getByRole('button', { name: 'Remove learning outcome 1' }));
    save();

    await waitFor(() => expect(mockUpdateSettings).toHaveBeenCalled());
    expect(savedSettings().instructor_info).toEqual({ instructors: [] });
    expect(savedSettings().learning_info).toEqual([]);
  });

  it('discards the edits', () => {
    render(<CourseDetailsForm courseId={COURSE_KEY} />);
    change('Course Title *', 'Changed');
    fireEvent.click(screen.getByRole('button', { name: 'Discard changes' }));
    expect(screen.getByLabelText('Course Title *')).toHaveValue('Algebra');
    expect(saveButton()).toBeDisabled();
  });

  it('rejects a blank title', () => {
    render(<CourseDetailsForm courseId={COURSE_KEY} />);
    change('Course Title *', '  ');
    save();
    expect(mockToast.error).toHaveBeenCalledWith('Please enter a course title.');
    expect(mockUpdateSettings).not.toHaveBeenCalled();
  });

  it.each([
    [{ start_date: '' }, 'The course must have an assigned start date.'],
    [
      { start_date: '2030-06-01T10:00', enrollment_start: '2030-06-02T10:00' },
      'The course start date must be later than the enrollment start date.',
    ],
    [
      { start_date: '2030-06-01T10:00', enrollment_start: '', end_date: '2030-05-01T10:00' },
      'The course end date must be later than the course start date.',
    ],
    [
      {
        start_date: '2030-06-01T10:00',
        enrollment_start: '',
        end_date: '2030-07-01T10:00',
        enrollment_end: '2030-08-01T10:00',
      },
      'The enrollment end date cannot be after the course end date.',
    ],
    [
      {
        start_date: '2030-06-01T10:00',
        enrollment_start: '2030-05-20T10:00',
        end_date: '',
        enrollment_end: '2030-05-10T10:00',
      },
      'The enrollment start date cannot be after the enrollment end date.',
    ],
  ])('rejects an invalid schedule %j', (dates, message) => {
    render(<CourseDetailsForm courseId={COURSE_KEY} />);
    const labels: Record<string, string> = {
      start_date: 'Course Start *',
      end_date: 'Course End',
      enrollment_start: 'Enrollment Start',
      enrollment_end: 'Enrollment End',
    };
    Object.entries(dates).forEach(([field, value]) => change(labels[field], value));
    save();
    expect(mockToast.error).toHaveBeenCalledWith(message);
    expect(mockUpdateSettings).not.toHaveBeenCalled();
  });

  it('reports a failed save', async () => {
    mockUpdateSettings.mockReturnValue(unwrapReject(new Error('boom')));
    render(<CourseDetailsForm courseId={COURSE_KEY} />);
    change('Course Duration', '6 weeks');
    change('Course Subject', 'Math');
    change('Course Short Description', 'Shorter');
    change('Course Description', 'Longer');
    change('Course Overview', '<p>Over</p>');
    change('Course Banner Image', '/asset-v1:org+CS101+2026+type@asset+block@banner.png');
    change('Course Video Thumbnail Image', '');
    change('Enrollment Start', '2030-06-01T10:00');
    change('Enrollment End', '2030-06-10T10:00');
    fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'Dr' } });
    fireEvent.change(screen.getByLabelText('Organization'), { target: { value: 'MIT' } });
    fireEvent.change(screen.getByLabelText('Photo'), { target: { value: '/photo.png' } });
    fireEvent.change(screen.getByLabelText('Biography'), { target: { value: 'Long bio' } });
    save();

    await waitFor(() =>
      expect(mockToast.error).toHaveBeenCalledWith(
        'Could not save the course details. Please try again.',
      ),
    );
  });

  it('disables saving while a save is in flight', () => {
    mutation.isLoading = true;
    render(<CourseDetailsForm courseId={COURSE_KEY} />);
    change('Course Subtitle', 'x');
    expect(saveButton()).toBeDisabled();
  });
});

describe('toValues', () => {
  it('normalises odd shapes to strings, lists and instructors', () => {
    const values = toValues({
      title: 42,
      tags: 'single',
      promotion: null,
      learning_info: ['a', 7],
      instructor_info: null,
      pre_requisite_courses: null,
      self_paced: 'true',
    });
    expect(values.title).toBe('');
    expect(values.tags).toEqual(['single']);
    expect(values.promotion).toEqual([]);
    expect(values.learning_info).toEqual(['a']);
    expect(values.instructors).toEqual([]);
    expect(values.pre_requisite_course).toBe('');
    expect(values.self_paced).toBe(false);
  });
});

describe('imageNameFromPath', () => {
  it('reads the file name off an asset path, a URL or a bare name', () => {
    expect(imageNameFromPath('/asset-v1:o+c+r+type@asset+block@My%20Image.png')).toBe(
      'My Image.png',
    );
    expect(imageNameFromPath('https://cdn.example.com/images/pic.jpg')).toBe('pic.jpg');
    expect(imageNameFromPath(' pic.png ')).toBe('pic.png');
    expect(imageNameFromPath('block@%E0%A4%A')).toBe('%E0%A4%A');
  });
});

describe('buildSettingsPayload', () => {
  const values = toValues({});

  it('keeps null for fields that were null and are still empty', () => {
    const payload = buildSettingsPayload(
      { subtitle: null, tags: null, start_date: null, course_image_asset_path: null },
      values,
    );
    expect(payload.subtitle).toBeNull();
    expect(payload.tags).toBeNull();
    expect(payload.start_date).toBeNull();
    expect(payload.course_image_name).toBeUndefined();
  });

  it('writes empty values over fields that previously held something', () => {
    const payload = buildSettingsPayload(
      {
        subtitle: 'Old',
        tags: ['old'],
        course_image_asset_path: '/x/old.png',
        course_image_name: 'old.png',
      },
      values,
    );
    expect(payload.subtitle).toBe('');
    expect(payload.tags).toEqual([]);
    expect(payload.course_image_asset_path).toBe('');
    expect(payload.course_image_name).toBe('');
  });

  it('keeps the rest of instructor_info and drops blank instructors', () => {
    const payload = buildSettingsPayload(
      { instructor_info: { instructors: [], extra: true } },
      { ...values, instructors: [{ name: ' ', title: '', organization: '', bio: '', image: '' }] },
    );
    expect(payload.instructor_info).toEqual({ instructors: [], extra: true });
  });
});
