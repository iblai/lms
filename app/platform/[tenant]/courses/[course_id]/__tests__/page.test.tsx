import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';

// Mock next/image
vi.mock('next/image', () => ({
  default: ({ src, alt, onError, ...props }: any) => (
    <img src={src} alt={alt} {...props} data-testid="course-image" onError={onError} />
  ),
}));

// Mock next/navigation
vi.mock('next/navigation', () => ({
  useParams: vi.fn(() => ({
    course_id: 'course-v1%3Atest%2Bcourse%2B2024',
    tenant: 'test-tenant',
  })),
  useSearchParams: vi.fn(() => ({ get: vi.fn(() => null) })),
}));

// Mock helpers
vi.mock('@/utils/helpers', () => ({
  resolveLmsAssetUrl: (path?: string | null) =>
    !path ? '' : path.startsWith('http') ? path : `https://lms.example.com${path}`,
  getRandomCourseImage: vi.fn(() => '/random-course-image.jpg'),
  getTenant: vi.fn(() => 'test-tenant'),
}));

// Mock config
vi.mock('@/lib/config', () => ({
  config: {
    urls: {
      lms: vi.fn(() => 'https://lms.example.com'),
    },
  },
}));

// Mock dayjs
vi.mock('dayjs', () => {
  const mockDayjs = (_date?: any) => ({
    format: vi.fn(() => 'Jan 1, 2024'),
  });
  mockDayjs.extend = vi.fn();
  return { default: mockDayjs };
});

vi.mock('dayjs/plugin/duration', () => ({
  default: {},
}));

// Mock useChatState
vi.mock('@/components/chat-button', () => ({
  useChatState: vi.fn(() => ({
    setCourseMentor: vi.fn(),
    setMentorSidebarHidden: vi.fn(),
  })),
}));

// Mock useCourseDetailContext
const mockHandleFetchCourseInfo = vi.fn();
const mockHandleFetchCourseSyllabus = vi.fn();
const mockHandleFetchCourseEligibilityInfo = vi.fn();
const mockHandleOpenLesson = vi.fn();

vi.mock('@/hooks/courses/course-detail-context', () => ({
  useCourseDetailContext: vi.fn(() => ({
    handleFetchCourseEligibilityInfo: mockHandleFetchCourseEligibilityInfo,
    handleFetchCourseInfo: mockHandleFetchCourseInfo,
    handleFetchCourseSyllabus: mockHandleFetchCourseSyllabus,
    handleOpenLesson: mockHandleOpenLesson,
    course: null,
    courseOutline: null,
    courseEligibility: { btn_label: 'Enroll', btn_action: vi.fn(), disabled: false },
    courseOutlineLoading: false,
    courseEligibilityLoading: false,
    courseButtonActionLoading: false,
    courseInfoLoadingState: 'successful',
  })),
}));

// Mock components
vi.mock('@/components/default-empty-box', () => ({
  DefaultEmptyBox: ({ message }: { message: string }) => (
    <div data-testid="empty-box">{message}</div>
  ),
}));

vi.mock('@/components/skeleton-course-access-btn', () => ({
  SkeletonCourseAccessBtn: () => <div data-testid="skeleton-btn">Loading...</div>,
}));

// Mock tab components
vi.mock('../_components/about-tab', () => ({
  AboutTab: ({ course }: any) => <div data-testid="about-tab">About: {course?.display_name}</div>,
}));

vi.mock('../_components/syllabus-tab', () => ({
  SyllabusTab: () => <div data-testid="syllabus-tab">Syllabus Tab</div>,
}));

import CourseDetailsPage from '../page';
import { useCourseDetailContext } from '@/hooks/courses/course-detail-context';
import { useChatState } from '@/components/chat-button';

describe('CourseDetailsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows loading spinner when loading', () => {
    vi.mocked(useCourseDetailContext).mockReturnValue({
      handleFetchCourseEligibilityInfo: mockHandleFetchCourseEligibilityInfo,
      handleFetchCourseInfo: mockHandleFetchCourseInfo,
      handleFetchCourseSyllabus: mockHandleFetchCourseSyllabus,
      handleOpenLesson: mockHandleOpenLesson,
      course: null,
      courseOutline: null,
      courseEligibility: { btn_label: 'Enroll', btn_action: vi.fn(), disabled: false },
      courseOutlineLoading: false,
      courseEligibilityLoading: false,
      courseButtonActionLoading: false,
      courseInfoLoadingState: 'loading',
    } as any);

    render(<CourseDetailsPage />);

    expect(document.querySelector('.animate-spin')).toBeInTheDocument();
  });

  it('shows empty state when no course data', () => {
    vi.mocked(useCourseDetailContext).mockReturnValue({
      handleFetchCourseEligibilityInfo: mockHandleFetchCourseEligibilityInfo,
      handleFetchCourseInfo: mockHandleFetchCourseInfo,
      handleFetchCourseSyllabus: mockHandleFetchCourseSyllabus,
      handleOpenLesson: mockHandleOpenLesson,
      course: null,
      courseOutline: null,
      courseEligibility: { btn_label: 'Enroll', btn_action: vi.fn(), disabled: false },
      courseOutlineLoading: false,
      courseEligibilityLoading: false,
      courseButtonActionLoading: false,
      courseInfoLoadingState: 'failure',
    } as any);

    render(<CourseDetailsPage />);

    expect(screen.getByTestId('empty-box')).toHaveTextContent('No course data found.');
  });

  it('renders course details when course is loaded', () => {
    const mockCourse = {
      display_name: 'Test Course',
      course_image_asset_path: '/course-image.jpg',
      title: 'Test Course Title',
      course_price: '$99',
      language: 'English',
      start_date: '2024-01-01',
      duration: '4 weeks',
    };

    vi.mocked(useCourseDetailContext).mockReturnValue({
      handleFetchCourseEligibilityInfo: mockHandleFetchCourseEligibilityInfo,
      handleFetchCourseInfo: mockHandleFetchCourseInfo,
      handleFetchCourseSyllabus: mockHandleFetchCourseSyllabus,
      handleOpenLesson: mockHandleOpenLesson,
      course: mockCourse,
      courseOutline: null,
      courseEligibility: { btn_label: 'Enroll Now', btn_action: vi.fn(), disabled: false },
      courseOutlineLoading: false,
      courseEligibilityLoading: false,
      courseButtonActionLoading: false,
      courseInfoLoadingState: 'successful',
    } as any);

    render(<CourseDetailsPage />);

    // The navbar title is the page's h1; the hero repeats it as an h2.
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
    expect(screen.getByTestId('course-hero-title')).toHaveTextContent('Test Course Title');
    expect(screen.getByTestId('about-tab')).toHaveTextContent('Test Course');
    expect(screen.getByText('$99')).toBeInTheDocument();
    expect(screen.getByText('English')).toBeInTheDocument();
    expect(screen.getByText('4 weeks')).toBeInTheDocument();
  });

  it('renders about tab by default', () => {
    const mockCourse = {
      display_name: 'Test Course',
      course_image_asset_path: '/course-image.jpg',
      course_price: '$99',
      language: 'English',
      start_date: '2024-01-01',
    };

    vi.mocked(useCourseDetailContext).mockReturnValue({
      handleFetchCourseEligibilityInfo: mockHandleFetchCourseEligibilityInfo,
      handleFetchCourseInfo: mockHandleFetchCourseInfo,
      handleFetchCourseSyllabus: mockHandleFetchCourseSyllabus,
      handleOpenLesson: mockHandleOpenLesson,
      course: mockCourse,
      courseOutline: null,
      courseEligibility: { btn_label: 'Enroll', btn_action: vi.fn(), disabled: false },
      courseOutlineLoading: false,
      courseEligibilityLoading: false,
      courseButtonActionLoading: false,
      courseInfoLoadingState: 'successful',
    } as any);

    render(<CourseDetailsPage />);

    expect(screen.getByTestId('about-tab')).toBeInTheDocument();
  });

  it('switches to syllabus tab when clicked', () => {
    const mockCourse = {
      display_name: 'Test Course',
      course_image_asset_path: '/course-image.jpg',
      course_price: '$99',
      language: 'English',
      start_date: '2024-01-01',
    };

    vi.mocked(useCourseDetailContext).mockReturnValue({
      handleFetchCourseEligibilityInfo: mockHandleFetchCourseEligibilityInfo,
      handleFetchCourseInfo: mockHandleFetchCourseInfo,
      handleFetchCourseSyllabus: mockHandleFetchCourseSyllabus,
      handleOpenLesson: mockHandleOpenLesson,
      course: mockCourse,
      courseOutline: null,
      courseEligibility: { btn_label: 'Enroll', btn_action: vi.fn(), disabled: false },
      courseOutlineLoading: false,
      courseEligibilityLoading: false,
      courseButtonActionLoading: false,
      courseInfoLoadingState: 'successful',
    } as any);

    render(<CourseDetailsPage />);

    fireEvent.click(screen.getByText('Syllabus'));

    expect(screen.getByTestId('syllabus-tab')).toBeInTheDocument();
  });

  it('shows skeleton button when loading eligibility', () => {
    const mockCourse = {
      display_name: 'Test Course',
      course_image_asset_path: '/course-image.jpg',
      course_price: '$99',
      language: 'English',
      start_date: '2024-01-01',
    };

    vi.mocked(useCourseDetailContext).mockReturnValue({
      handleFetchCourseEligibilityInfo: mockHandleFetchCourseEligibilityInfo,
      handleFetchCourseInfo: mockHandleFetchCourseInfo,
      handleFetchCourseSyllabus: mockHandleFetchCourseSyllabus,
      handleOpenLesson: mockHandleOpenLesson,
      course: mockCourse,
      courseOutline: null,
      courseEligibility: { btn_label: 'Enroll', btn_action: vi.fn(), disabled: false },
      courseOutlineLoading: false,
      courseEligibilityLoading: true,
      courseButtonActionLoading: false,
      courseInfoLoadingState: 'successful',
    } as any);

    render(<CourseDetailsPage />);

    expect(screen.getByTestId('skeleton-btn')).toBeInTheDocument();
  });

  it('renders enroll button with correct label', () => {
    const mockBtnAction = vi.fn();
    const mockCourse = {
      display_name: 'Test Course',
      course_image_asset_path: '/course-image.jpg',
      course_price: '$99',
      language: 'English',
      start_date: '2024-01-01',
    };

    vi.mocked(useCourseDetailContext).mockReturnValue({
      handleFetchCourseEligibilityInfo: mockHandleFetchCourseEligibilityInfo,
      handleFetchCourseInfo: mockHandleFetchCourseInfo,
      handleFetchCourseSyllabus: mockHandleFetchCourseSyllabus,
      handleOpenLesson: mockHandleOpenLesson,
      course: mockCourse,
      courseOutline: null,
      courseEligibility: {
        btn_label: 'Start Learning',
        btn_action: mockBtnAction,
        disabled: false,
      },
      courseOutlineLoading: false,
      courseEligibilityLoading: false,
      courseButtonActionLoading: false,
      courseInfoLoadingState: 'successful',
    } as any);

    render(<CourseDetailsPage />);

    const enrollButton = screen.getByText('Start Learning');
    expect(enrollButton).toBeInTheDocument();

    fireEvent.click(enrollButton);
    expect(mockBtnAction).toHaveBeenCalled();
  });

  it('disables enroll button when eligibility is disabled', () => {
    const mockCourse = {
      display_name: 'Test Course',
      course_image_asset_path: '/course-image.jpg',
      course_price: '$99',
      language: 'English',
      start_date: '2024-01-01',
    };

    vi.mocked(useCourseDetailContext).mockReturnValue({
      handleFetchCourseEligibilityInfo: mockHandleFetchCourseEligibilityInfo,
      handleFetchCourseInfo: mockHandleFetchCourseInfo,
      handleFetchCourseSyllabus: mockHandleFetchCourseSyllabus,
      handleOpenLesson: mockHandleOpenLesson,
      course: mockCourse,
      courseOutline: null,
      courseEligibility: { btn_label: 'Not Available', btn_action: vi.fn(), disabled: true },
      courseOutlineLoading: false,
      courseEligibilityLoading: false,
      courseButtonActionLoading: false,
      courseInfoLoadingState: 'successful',
    } as any);

    render(<CourseDetailsPage />);

    const enrollButton = screen.getByText('Not Available');
    expect(enrollButton).toBeDisabled();
  });

  it('handles image error with fallback', () => {
    const mockCourse = {
      display_name: 'Test Course',
      course_image_asset_path: '/broken-image.jpg',
      course_price: '$99',
      language: 'English',
      start_date: '2024-01-01',
    };

    vi.mocked(useCourseDetailContext).mockReturnValue({
      handleFetchCourseEligibilityInfo: mockHandleFetchCourseEligibilityInfo,
      handleFetchCourseInfo: mockHandleFetchCourseInfo,
      handleFetchCourseSyllabus: mockHandleFetchCourseSyllabus,
      handleOpenLesson: mockHandleOpenLesson,
      course: mockCourse,
      courseOutline: null,
      courseEligibility: { btn_label: 'Enroll', btn_action: vi.fn(), disabled: false },
      courseOutlineLoading: false,
      courseEligibilityLoading: false,
      courseButtonActionLoading: false,
      courseInfoLoadingState: 'successful',
    } as any);

    render(<CourseDetailsPage />);

    const image = screen.getByTestId('course-image');
    fireEvent.error(image);

    expect(image).toHaveAttribute('src', '/random-course-image.jpg');
  });

  it('shows loading spinner when state is not-started', () => {
    vi.mocked(useCourseDetailContext).mockReturnValue({
      handleFetchCourseEligibilityInfo: mockHandleFetchCourseEligibilityInfo,
      handleFetchCourseInfo: mockHandleFetchCourseInfo,
      handleFetchCourseSyllabus: mockHandleFetchCourseSyllabus,
      handleOpenLesson: mockHandleOpenLesson,
      course: null,
      courseOutline: null,
      courseEligibility: { btn_label: 'Enroll', btn_action: vi.fn(), disabled: false },
      courseOutlineLoading: false,
      courseEligibilityLoading: false,
      courseButtonActionLoading: false,
      courseInfoLoadingState: 'not-started',
    } as any);

    render(<CourseDetailsPage />);

    expect(document.querySelector('.animate-spin')).toBeInTheDocument();
  });

  it('shows skeleton button when courseButtonActionLoading is true', () => {
    const mockCourse = {
      display_name: 'Test Course',
      course_image_asset_path: '/course-image.jpg',
      course_price: '$99',
      language: 'English',
      start_date: '2024-01-01',
    };

    vi.mocked(useCourseDetailContext).mockReturnValue({
      handleFetchCourseEligibilityInfo: mockHandleFetchCourseEligibilityInfo,
      handleFetchCourseInfo: mockHandleFetchCourseInfo,
      handleFetchCourseSyllabus: mockHandleFetchCourseSyllabus,
      handleOpenLesson: mockHandleOpenLesson,
      course: mockCourse,
      courseOutline: null,
      courseEligibility: { btn_label: 'Enroll', btn_action: vi.fn(), disabled: false },
      courseOutlineLoading: false,
      courseEligibilityLoading: false,
      courseButtonActionLoading: true,
      courseInfoLoadingState: 'successful',
    } as any);

    render(<CourseDetailsPage />);

    expect(screen.getByTestId('skeleton-btn')).toBeInTheDocument();
  });

  it('sets mentor when course has no mentor_hidden flag', () => {
    const mockSetCourseMentor = vi.fn();
    const mockSetMentorSidebarHidden = vi.fn();

    vi.mocked(useChatState).mockReturnValue({
      isOpen: false,
      setIsOpen: vi.fn(),
      courseMentor: null,
      setCourseMentor: mockSetCourseMentor,
      mentorSidebarHidden: false,
      setMentorSidebarHidden: mockSetMentorSidebarHidden,
    });

    const mockCourse = {
      display_name: 'Test Course',
      course_image_asset_path: '/course-image.jpg',
      course_price: '$99',
      language: 'English',
      start_date: '2024-01-01',
      mentor_uuid: 'mentor-123',
      mentor_hidden: false,
    };

    vi.mocked(useCourseDetailContext).mockReturnValue({
      handleFetchCourseEligibilityInfo: mockHandleFetchCourseEligibilityInfo,
      handleFetchCourseInfo: mockHandleFetchCourseInfo,
      handleFetchCourseSyllabus: mockHandleFetchCourseSyllabus,
      handleOpenLesson: mockHandleOpenLesson,
      course: mockCourse,
      courseOutline: null,
      courseEligibility: { btn_label: 'Enroll', btn_action: vi.fn(), disabled: false },
      courseOutlineLoading: false,
      courseEligibilityLoading: false,
      courseButtonActionLoading: false,
      courseInfoLoadingState: 'successful',
    } as any);

    render(<CourseDetailsPage />);

    expect(mockSetCourseMentor).toHaveBeenCalledWith('mentor-123');
  });

  it('hides mentor sidebar when course has mentor_hidden', () => {
    const mockSetCourseMentor = vi.fn();
    const mockSetMentorSidebarHidden = vi.fn();

    vi.mocked(useChatState).mockReturnValue({
      isOpen: false,
      setIsOpen: vi.fn(),
      courseMentor: null,
      setCourseMentor: mockSetCourseMentor,
      mentorSidebarHidden: false,
      setMentorSidebarHidden: mockSetMentorSidebarHidden,
    });

    const mockCourse = {
      display_name: 'Test Course',
      course_image_asset_path: '/course-image.jpg',
      course_price: '$99',
      language: 'English',
      start_date: '2024-01-01',
      mentor_hidden: true,
    };

    vi.mocked(useCourseDetailContext).mockReturnValue({
      handleFetchCourseEligibilityInfo: mockHandleFetchCourseEligibilityInfo,
      handleFetchCourseInfo: mockHandleFetchCourseInfo,
      handleFetchCourseSyllabus: mockHandleFetchCourseSyllabus,
      handleOpenLesson: mockHandleOpenLesson,
      course: mockCourse,
      courseOutline: null,
      courseEligibility: { btn_label: 'Enroll', btn_action: vi.fn(), disabled: false },
      courseOutlineLoading: false,
      courseEligibilityLoading: false,
      courseButtonActionLoading: false,
      courseInfoLoadingState: 'successful',
    } as any);

    render(<CourseDetailsPage />);

    expect(mockSetMentorSidebarHidden).toHaveBeenCalledWith(true);
  });

  it('does not show empty state when loading state is successful with course', () => {
    const mockCourse = {
      display_name: 'Test Course',
      course_image_asset_path: '/course-image.jpg',
      course_price: '$99',
      language: 'English',
      start_date: '2024-01-01',
    };

    vi.mocked(useCourseDetailContext).mockReturnValue({
      handleFetchCourseEligibilityInfo: mockHandleFetchCourseEligibilityInfo,
      handleFetchCourseInfo: mockHandleFetchCourseInfo,
      handleFetchCourseSyllabus: mockHandleFetchCourseSyllabus,
      handleOpenLesson: mockHandleOpenLesson,
      course: mockCourse,
      courseOutline: null,
      courseEligibility: { btn_label: 'Enroll', btn_action: vi.fn(), disabled: false },
      courseOutlineLoading: false,
      courseEligibilityLoading: false,
      courseButtonActionLoading: false,
      courseInfoLoadingState: 'successful',
    } as any);

    render(<CourseDetailsPage />);

    expect(screen.queryByTestId('empty-box')).not.toBeInTheDocument();
    expect(document.querySelector('.animate-spin')).not.toBeInTheDocument();
  });

  it('hides duration when not provided', () => {
    const mockCourse = {
      display_name: 'Test Course',
      course_image_asset_path: '/course-image.jpg',
      course_price: '$99',
      language: 'English',
      start_date: '2024-01-01',
      duration: undefined,
    };

    vi.mocked(useCourseDetailContext).mockReturnValue({
      handleFetchCourseEligibilityInfo: mockHandleFetchCourseEligibilityInfo,
      handleFetchCourseInfo: mockHandleFetchCourseInfo,
      handleFetchCourseSyllabus: mockHandleFetchCourseSyllabus,
      handleOpenLesson: mockHandleOpenLesson,
      course: mockCourse,
      courseOutline: null,
      courseEligibility: { btn_label: 'Enroll', btn_action: vi.fn(), disabled: false },
      courseOutlineLoading: false,
      courseEligibilityLoading: false,
      courseButtonActionLoading: false,
      courseInfoLoadingState: 'successful',
    } as any);

    render(<CourseDetailsPage />);

    // Duration row should not be rendered
    expect(screen.queryByText('4 weeks')).not.toBeInTheDocument();
  });
});

const renderWithCourse = (
  course: Record<string, unknown>,
  overrides: Record<string, unknown> = {},
) => {
  vi.mocked(useCourseDetailContext).mockReturnValue({
    handleFetchCourseEligibilityInfo: mockHandleFetchCourseEligibilityInfo,
    handleFetchCourseInfo: mockHandleFetchCourseInfo,
    handleFetchCourseSyllabus: mockHandleFetchCourseSyllabus,
    handleOpenLesson: mockHandleOpenLesson,
    course,
    courseOutline: null,
    courseEligibility: { btn_label: 'Enroll Now', btn_action: vi.fn(), disabled: false },
    courseOutlineLoading: false,
    courseEligibilityLoading: false,
    courseButtonActionLoading: false,
    courseInfoLoadingState: 'successful',
    ...overrides,
  } as any);
  return render(<CourseDetailsPage />);
};

describe('CourseDetailsPage hero', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('heads the page with the subject, title, short description and the access button', () => {
    const btn_action = vi.fn();
    renderWithCourse(
      {
        title: 'Data Science 101',
        subject: 'Analytics',
        short_description: 'Learn the basics.',
        course_image_asset_path: '/img.jpg',
      },
      { courseEligibility: { btn_label: 'Enroll Now', btn_action, disabled: false } },
    );
    const hero = screen.getByTestId('course-hero');
    expect(hero).toHaveTextContent('Course · Analytics');
    expect(screen.getByTestId('course-hero-title')).toHaveTextContent('Data Science 101');
    expect(hero).toHaveTextContent('Learn the basics.');
    fireEvent.click(screen.getByTestId('course-page-cta'));
    expect(btn_action).toHaveBeenCalled();
  });

  it('falls back to the subtitle when there is no short description', () => {
    renderWithCourse({ title: 'T', subtitle: 'A subtitle', course_image_asset_path: '/i.jpg' });
    expect(screen.getByTestId('course-hero')).toHaveTextContent('A subtitle');
  });

  it('lists each filled-in fact with its label and skips the empty ones', () => {
    renderWithCourse({
      title: 'T',
      course_image_asset_path: '/i.jpg',
      self_paced: true,
      course_price: '$99',
      level: 'Beginner',
      language: 'English',
      duration: '4 weeks',
      effort: '3h/week',
      start_date: '2024-01-01',
      end_date: '2024-06-01',
      enrollment_end: '2024-02-01',
      credential: 'Certificate',
    });
    const facts = screen.getByTestId('course-page-facts');
    for (const [label, value] of [
      ['Pacing', 'Self-paced'],
      ['Price', '$99'],
      ['Level', 'Beginner'],
      ['Language', 'English'],
      ['Duration', '4 weeks'],
      ['Effort', '3h/week'],
      ['Starts', 'Jan 1, 2024'],
      ['Ends', 'Jan 1, 2024'],
      ['Enroll by', 'Jan 1, 2024'],
      ['Credential', 'Certificate'],
    ]) {
      expect(facts).toHaveTextContent(`${label}${value}`);
    }
  });

  it('calls instructor-led courses instructor-paced and hides the strip without facts', () => {
    const { unmount } = renderWithCourse({
      title: 'T',
      course_image_asset_path: '/i.jpg',
      self_paced: false,
    });
    expect(screen.getByTestId('course-page-facts')).toHaveTextContent('PacingInstructor-paced');
    unmount();

    renderWithCourse({ title: 'T', course_image_asset_path: '/i.jpg' });
    expect(screen.queryByTestId('course-page-facts')).not.toBeInTheDocument();
  });

  it('notes an upcoming enrollment deadline, else an upcoming start, beside the button', () => {
    const future = new Date(Date.now() + 7 * 864e5).toISOString();
    const past = new Date(Date.now() - 7 * 864e5).toISOString();

    const { unmount } = renderWithCourse({
      title: 'T',
      course_image_asset_path: '/i.jpg',
      enrollment_end: future,
      start_date: future,
    });
    expect(screen.getByTestId('course-hero')).toHaveTextContent('Enroll by Jan 1, 2024');
    unmount();

    const second = renderWithCourse({
      title: 'T',
      course_image_asset_path: '/i.jpg',
      enrollment_end: past,
      start_date: future,
    });
    expect(screen.getByTestId('course-hero')).toHaveTextContent('Starts Jan 1, 2024');
    second.unmount();

    renderWithCourse({ title: 'T', course_image_asset_path: '/i.jpg', start_date: past });
    expect(screen.getByTestId('course-hero')).not.toHaveTextContent('Starts Jan 1, 2024');
  });

  it('lays the banner behind the hero and drops it when it fails to load', () => {
    renderWithCourse({
      title: 'T',
      course_image_asset_path: '/i.jpg',
      banner_image_asset_path: '/banner.jpg',
    });
    const hero = screen.getByTestId('course-hero');
    expect(hero).toHaveAttribute('data-banner', 'true');
    const background = screen
      .getAllByTestId('course-image')
      .find((image) => image.getAttribute('src') === 'https://lms.example.com/banner.jpg');
    expect(background).toBeDefined();
    fireEvent.error(background!);
    expect(hero).not.toHaveAttribute('data-banner');
  });

  it('keeps the light hero without a banner', () => {
    renderWithCourse({ title: 'T', course_image_asset_path: '/i.jpg' });
    expect(screen.getByTestId('course-hero')).not.toHaveAttribute('data-banner');
  });

  it('marks the active tab', () => {
    renderWithCourse({ title: 'T', course_image_asset_path: '/i.jpg' });
    expect(screen.getByRole('button', { name: 'About' })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Syllabus' }));
    expect(screen.getByRole('button', { name: 'Syllabus' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByRole('button', { name: 'About' })).toHaveAttribute('aria-pressed', 'false');
  });
});
