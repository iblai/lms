import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act, within } from '@testing-library/react';
import '@testing-library/jest-dom';
import type { ItemMonetizationProps } from '@iblai/iblai-js/web-containers';

const mockLearnerMode = vi.hoisted(() => ({ isInstructorMode: true, toggleLearnerMode: vi.fn() }));
vi.mock('@/hooks/use-learner-mode', () => ({ useLearnerMode: () => mockLearnerMode }));

vi.mock('next/image', () => ({
  default: ({ src, alt, onError, ...props }: any) => (
    <img src={typeof src === 'string' ? src : ''} alt={alt} onError={onError} {...props} />
  ),
}));

const mockPush = vi.fn();
const mockReplace = vi.fn();
const mockParams = vi.hoisted(() => ({ program_id: 'prog-1' }));
const searchParamsState = vi.hoisted(() => ({
  triggerCta: null as string | null,
  subscriptionId: null as string | null,
}));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace }),
  useParams: () => mockParams,
  useSearchParams: () => ({
    get: (key: string) =>
      key === 'trigger_cta'
        ? searchParamsState.triggerCta
        : key === 'subscription_id'
          ? searchParamsState.subscriptionId
          : null,
  }),
}));

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

const mockDispatch = vi.fn();
vi.mock('react-redux', () => ({
  useDispatch: () => mockDispatch,
}));

vi.mock('@iblai/iblai-js/web-utils', () => ({
  isLoggedIn: vi.fn(() => true),
  setAccessCheckResponse: vi.fn((payload) => ({ type: 'setAccessCheckResponse', payload })),
  setDisplayMonetizationCheckoutModal: vi.fn((payload) => ({
    type: 'setDisplayMonetizationCheckoutModal',
    payload,
  })),
}));

const mockCheckAccess = vi.fn();
const mockCreateCatalogProgramSelfEnrollment = vi.fn();
const mockGetUserEnrolledPrograms = vi.fn();
const mockGetProgramCompletion = vi.fn();

const enrollmentMutationState = vi.hoisted(() => ({ isError: false, isSuccess: false }));

vi.mock('@iblai/iblai-js/data-layer', () => ({
  useCreateCatalogProgramSelfEnrollmentMutation: () => [
    mockCreateCatalogProgramSelfEnrollment,
    enrollmentMutationState,
  ],
  useLazyCheckAccessQuery: () => [mockCheckAccess],
  useLazyGetProgramCompletionQuery: () => [mockGetProgramCompletion],
  useLazyGetUserEnrolledProgramsQuery: () => [mockGetUserEnrolledPrograms, { isLoading: false }],
}));

vi.mock('@/utils/helpers', () => ({
  getErrorPageUrl: (code: string | number, tenant?: string) =>
    tenant ? `/error/${code}?tenant=${encodeURIComponent(tenant)}` : `/error/${code}`,
  getRandomCourseImage: vi.fn(() => '/random.png'),
  getTenant: vi.fn(() => 'test-tenant'),
  resolveLmsAssetUrl: (path?: string | null) =>
    !path ? '' : String(path).startsWith('http') ? String(path) : `https://lms.example.com${path}`,
  getUserName: vi.fn(() => 'test-user'),
  handleNotLoggedInAction: vi.fn(),
}));

vi.mock('@/lib/config', () => ({
  config: {
    urls: {
      lms: vi.fn(() => 'https://lms.example.com'),
      auth: vi.fn(() => 'https://auth.example.com'),
    },
  },
}));

const canSellItemsState = vi.hoisted(() => ({ value: true }));
vi.mock('@/hooks/use-can-sell-items', () => ({ useCanSellItems: () => canSellItemsState.value }));

const stripeReturnState = vi.hoisted(() => ({ value: false }));
vi.mock('@iblai/iblai-js/web-containers', () => ({
  WorkspaceLoader: () => <div role="status" data-testid="workspace-loader" />,
  ItemMonetization: ({
    platformKey,
    authURL,
    itemType,
    itemId,
    itemName,
  }: ItemMonetizationProps) => (
    <div data-testid="item-monetization">
      {`${platformKey}|${authURL}|${itemType}|${itemId}|${itemName}`}
    </div>
  ),
  isStripeConnectReturn: () => stripeReturnState.value,
}));

const isAdminState = vi.hoisted(() => ({ value: true }));
const currentTenantState = vi.hoisted(() => ({
  value: { key: 'main', enable_monetization: true } as any,
}));
const canMonetizeState = vi.hoisted(() => ({ value: true, throws: false }));
vi.mock('@/utils/localstorage', () => ({
  useIsAdmin: () => isAdminState.value,
  useCurrentTenant: () => ({ currentTenant: currentTenantState.value }),
  useUserTenants: () => ({ userTenants: [{ key: 'main' }] }),
  canMonetize: vi.fn(() => {
    if (canMonetizeState.throws) {
      // Stands in for anything unexpected going wrong inside the check.
      throw new TypeError("Cannot read properties of null (reading 'key')");
    }
    return canMonetizeState.value;
  }),
}));

const mockHandleSearch = vi.fn();
vi.mock('@/hooks/search/use-personnalized-catalog', () => ({
  usePersonnalizedCatalog: () => ({ handleSearch: mockHandleSearch }),
}));

const programMetadataState = vi.hoisted(() => ({
  data: undefined as any,
  isLoading: false,
  refetch: vi.fn(),
}));
const mockUpdateProgramMetadata = vi.fn();
const updateMutationState = vi.hoisted(() => ({ isLoading: false }));

const studioProgramState = vi.hoisted(() => ({
  data: undefined as { course_list: string[] } | undefined,
  isLoading: false,
}));

vi.mock('@/services/studio', () => ({
  useGetProgramMetadataQuery: vi.fn(() => programMetadataState),
  useGetStudioProgramQuery: vi.fn(() => studioProgramState),
  useUpdateProgramMetadataMutation: () => [mockUpdateProgramMetadata, updateMutationState],
}));

const mockCourseCardImage = vi.fn((_courseId?: string) => ({ image: '', isPending: false }));
vi.mock('@/hooks/courses/use-course-card-image', () => ({
  useCourseCardImage: (courseId?: string) => mockCourseCardImage(courseId),
}));

vi.mock('../_components/program-courses-editor', () => ({
  ProgramCoursesEditor: ({ programId, org, onSaved }: any) => (
    <div data-testid="program-courses-editor" data-program={programId} data-org={org}>
      <button type="button" onClick={onSaved}>
        Simulate courses saved
      </button>
    </div>
  ),
}));

vi.mock('@/components/default-empty-box', () => ({
  DefaultEmptyBox: ({ message }: any) => <div data-testid="empty-box">{message}</div>,
}));

vi.mock('@/components/ui/select', () => ({
  Select: ({ value, onValueChange, children }: any) => (
    <div data-testid="select">
      <select value={value} onChange={(e) => onValueChange(e.target.value)}>
        {children}
      </select>
    </div>
  ),
  SelectTrigger: ({ children }: any) => <>{children}</>,
  SelectContent: ({ children }: any) => <>{children}</>,
  SelectItem: ({ value, children }: any) => <option value={value}>{children}</option>,
  SelectValue: () => null,
}));

vi.mock('@/components/ui/switch', () => ({
  Switch: ({ checked, onCheckedChange }: any) => (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onCheckedChange(!checked)}
      data-testid="invitation-only-switch"
    />
  ),
}));

vi.mock('@/components/ui/tabs', () => ({
  Tabs: ({ children, value, 'data-testid': testId }: any) => (
    <div data-testid={testId} data-active={value}>
      {children}
    </div>
  ),
  TabsList: ({ children, ...rest }: any) => <div {...rest}>{children}</div>,
  TabsTrigger: ({ value, children, ...rest }: any) => (
    <button data-value={value} {...rest}>
      {children}
    </button>
  ),
  TabsContent: ({ value, children, ...rest }: any) => (
    <div data-value={value} {...rest}>
      {children}
    </div>
  ),
}));

vi.mock('lucide-react', () => {
  const stub = (name: string) => {
    const Icon = (props: any) => <span data-testid={`icon-${name}`} {...props} />;
    Icon.displayName = `Icon(${name})`;
    return Icon;
  };
  return {
    Award: stub('award'),
    BarChart3: stub('bar-chart'),
    BookOpen: stub('book-open'),
    Calendar: stub('calendar'),
    CalendarCheck: stub('calendar-check'),
    CalendarClock: stub('calendar-clock'),
    ChevronRight: stub('chevron-right'),
    Clock: stub('clock'),
    DollarSign: stub('dollar'),
    Globe: stub('globe'),
    ImageIcon: stub('image'),
    Loader2: stub('loader'),
    Plus: stub('plus'),
    Save: stub('save'),
    X: stub('x'),
  };
});

vi.mock('lodash/isEmpty', () => ({
  default: (val: any) =>
    val == null ||
    (Array.isArray(val) && val.length === 0) ||
    (typeof val === 'object' && Object.keys(val).length === 0),
}));

vi.mock('dayjs', () => {
  const fn = (_d?: any) => ({ format: () => 'Jan 1, 2026' });
  return { default: fn };
});

import ProgramDetailPage from '../page';
import { toast } from 'sonner';
import { useGetProgramMetadataQuery, useGetStudioProgramQuery } from '@/services/studio';
import { canMonetize } from '@/utils/localstorage';

const programFixture = {
  program_id: 'prog-1',
  program_key: 'prog-key',
  name: 'Sample Program',
  platform_key: 'test-tenant',
  org: 'test-tenant',
  program_metadata: {
    card_image: 'https://cdn.example.com/card.png',
    display_price: '$99',
    language: 'English',
    start_date: '2026-01-01',
    credential: 'Cert',
  },
};

const setSearchToReturnProgram = (extras: Partial<typeof programFixture> = {}) => {
  mockHandleSearch.mockReset();
  mockHandleSearch.mockImplementation(async (args: any) => {
    if (args?.returnItems && !args?.programId?.includes?.('detail-only')) {
      return {
        data: {
          results: [
            {
              ...programFixture,
              ...extras,
              courses: [
                {
                  course: {
                    id: 'c1',
                    course_id: 'cid-1',
                    name: 'Course A',
                    edx_data: { course_image_asset_path: '/img-a.png' },
                  },
                },
              ],
            },
          ],
        },
      };
    }
    return { data: { results: [] } };
  });
};

const renderPage = async () => {
  const utils = render(<ProgramDetailPage />);
  await waitFor(() => {
    expect(screen.queryByTestId('program-page-loading')).not.toBeInTheDocument();
  });
  return utils;
};

describe('ProgramDetailPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockCourseCardImage.mockImplementation(() => ({ image: '', isPending: false }));
    enrollmentMutationState.isError = false;
    enrollmentMutationState.isSuccess = false;
    updateMutationState.isLoading = false;
    isAdminState.value = true;
    currentTenantState.value = { key: 'main', enable_monetization: true };
    canMonetizeState.value = true;
    canMonetizeState.throws = false;
    canSellItemsState.value = true;
    stripeReturnState.value = false;
    mockLearnerMode.isInstructorMode = true;
    mockParams.program_id = 'prog-1';
    searchParamsState.triggerCta = null;
    searchParamsState.subscriptionId = null;
    programMetadataState.data = undefined;
    programMetadataState.isLoading = false;
    programMetadataState.refetch = vi.fn();
    studioProgramState.data = undefined;
    studioProgramState.isLoading = false;
    setSearchToReturnProgram();
    mockCheckAccess.mockResolvedValue({ data: { has_access: true } });
    mockCreateCatalogProgramSelfEnrollment.mockResolvedValue({});
    mockGetUserEnrolledPrograms.mockResolvedValue({ data: [] });
    mockGetProgramCompletion.mockResolvedValue({
      // Decimal on purpose — the page shows the rounded value ("42%").
      data: { completion_percentage: 41.665 },
    });
    mockUpdateProgramMetadata.mockReturnValue({ unwrap: () => Promise.resolve({}) });
  });

  it('shows the loading spinner while program data is being fetched', () => {
    mockHandleSearch.mockImplementation(() => new Promise(() => {})); // never resolves
    render(<ProgramDetailPage />);
    expect(screen.getByTestId('program-page-loading')).toBeInTheDocument();
  });

  it('redirects to /error/403 when no program data is returned', async () => {
    mockHandleSearch.mockResolvedValue({ data: { results: [] } });
    render(<ProgramDetailPage />);
    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/error/403?tenant=test-tenant');
    });
  });

  it('redirects to /error/403 when handleSearch throws', async () => {
    mockHandleSearch.mockRejectedValue(new Error('boom'));
    render(<ProgramDetailPage />);
    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/error/403?tenant=test-tenant');
    });
  });

  it('does not render an in-page program title (it lives in the navbar)', async () => {
    await renderPage();
    expect(screen.queryByTestId('program-page-name')).not.toBeInTheDocument();
  });

  it('renders the admin tabs when admin user is on their tenant', async () => {
    await renderPage();
    expect(screen.getByTestId('program-tabs')).toBeInTheDocument();
    expect(screen.getByTestId('settings-tab')).toBeInTheDocument();
  });

  it('gives everyone the About and Courses tabs but keeps Settings for admins', async () => {
    isAdminState.value = false;
    await renderPage();
    expect(screen.getByTestId('about-tab')).toBeInTheDocument();
    expect(screen.getByTestId('courses-tab')).toBeInTheDocument();
    expect(screen.queryByTestId('settings-tab')).not.toBeInTheDocument();
    expect(screen.queryByTestId('settings-tab-content')).not.toBeInTheDocument();
  });

  describe('Monetization tab', () => {
    it('lets sellers monetize this program by its key, after Settings', async () => {
      await renderPage();
      const tabs = within(screen.getByTestId('program-tabs-list')).getAllByRole('button');
      expect(tabs.map((tab) => tab.textContent)).toEqual([
        'About',
        'Courses',
        'Settings',
        'Monetization',
      ]);
      expect(screen.getByTestId('item-monetization')).toHaveTextContent(
        'test-tenant|https://auth.example.com|program|prog-key|Sample Program',
      );
    });

    it('is kept from admins who may not sell', async () => {
      canSellItemsState.value = false;
      await renderPage();
      expect(screen.getByTestId('settings-tab')).toBeInTheDocument();
      expect(screen.queryByTestId('monetization-tab')).not.toBeInTheDocument();
      expect(screen.queryByTestId('item-monetization')).not.toBeInTheDocument();
    });

    it('is kept from learners and from admins in learner mode', async () => {
      isAdminState.value = false;
      const { unmount } = await renderPage();
      expect(screen.queryByTestId('monetization-tab')).not.toBeInTheDocument();
      unmount();

      isAdminState.value = true;
      mockLearnerMode.isInstructorMode = false;
      await renderPage();
      expect(screen.queryByTestId('monetization-tab')).not.toBeInTheDocument();
    });

    it('is kept from programs of another tenant and programs without a key', async () => {
      setSearchToReturnProgram({ platform_key: 'other-tenant' });
      const { unmount } = await renderPage();
      expect(screen.queryByTestId('monetization-tab')).not.toBeInTheDocument();
      unmount();

      setSearchToReturnProgram({ program_key: undefined });
      await renderPage();
      expect(screen.getByTestId('settings-tab')).toBeInTheDocument();
      expect(screen.queryByTestId('monetization-tab')).not.toBeInTheDocument();
    });

    it('opens on Monetization when Stripe brings the seller back from its setup', async () => {
      stripeReturnState.value = true;
      await renderPage();
      await waitFor(() =>
        expect(screen.getByTestId('program-tabs')).toHaveAttribute('data-active', 'monetization'),
      );
    });

    it('stays on About after a Stripe return for viewers without the tab', async () => {
      stripeReturnState.value = true;
      canSellItemsState.value = false;
      await renderPage();
      expect(screen.getByTestId('program-tabs')).toHaveAttribute('data-active', 'about');
    });
  });

  it('shows the About section to learners above the course list', async () => {
    isAdminState.value = false;
    setSearchToReturnProgram({
      program_metadata: { ...programFixture.program_metadata, description: 'Learn it all' } as any,
    });
    await renderPage();
    expect(screen.getByTestId('program-about')).toHaveTextContent('Learn it all');
    await waitFor(() => expect(screen.getByTestId('course-card-0')).toBeInTheDocument());
  });

  it('shows the About tab from the editable metadata once it loads', async () => {
    programMetadataState.data = { formData: { description: 'Fresh copy' } };
    await renderPage();
    expect(
      within(screen.getByTestId('about-tab-content')).getByTestId('program-about'),
    ).toHaveTextContent('Fresh copy');
  });

  it('lists level, end date, enrollment deadline and course count in the hero facts', async () => {
    setSearchToReturnProgram({
      program_metadata: {
        ...programFixture.program_metadata,
        level: 'Beginner',
        end_date: '2026-02-01',
        enrollment_end: '2026-01-15',
      } as any,
    });
    await renderPage();
    const facts = screen.getByTestId('program-page-facts');
    expect(within(facts).getByText('Beginner')).toBeInTheDocument();
    expect(within(facts).getByText('Level')).toBeInTheDocument();
    expect(within(facts).getByText('Ends')).toBeInTheDocument();
    expect(within(facts).getByText('Enroll by')).toBeInTheDocument();
    expect(facts).toHaveTextContent('Jan 1, 2026');
    await waitFor(() => expect(within(facts).getByText('1 course')).toBeInTheDocument());
    expect(within(facts).getByText('Course series')).toBeInTheDocument();
  });

  it('heads the page with the program name, subject and an enrollment deadline by the CTA', async () => {
    setSearchToReturnProgram({
      program_metadata: {
        ...programFixture.program_metadata,
        subject: 'Data Science',
        enrollment_end: '2026-01-15',
      } as any,
    });
    await renderPage();
    const hero = screen.getByTestId('program-hero');
    expect(within(hero).getByTestId('program-hero-title')).toHaveTextContent('Sample Program');
    expect(hero).toHaveTextContent('Program · Data Science');
    expect(await within(hero).findByTestId('program-page-cta')).toBeInTheDocument();
    expect(hero).toHaveTextContent('Enroll by Jan 1, 2026');
  });

  it('lists the program courses in the About overview, linking to each course', async () => {
    isAdminState.value = false;
    await renderPage();
    const series = within(screen.getByTestId('about-tab-content')).getByTestId(
      'program-course-series',
    );
    await waitFor(() => expect(series).toHaveTextContent('Course A'));
    expect(within(series).getByRole('link', { name: /Course A/ })).toHaveAttribute(
      'href',
      '/platform/test-tenant/courses/cid-1',
    );
  });

  it("gives admins the About course list from the editor's Studio program", async () => {
    setSearchToReturnProgram({ platform_org: '4242' } as any);
    studioProgramState.data = { course_list: ['cid-1', 'course-v1:4242+NEW+1'] };
    await renderPage();
    expect(vi.mocked(useGetStudioProgramQuery)).toHaveBeenLastCalledWith(
      { programId: 'prog-1', org: '4242' },
      { skip: false },
    );
    const series = within(screen.getByTestId('about-tab-content')).getByTestId(
      'program-course-series',
    );
    await waitFor(() => expect(series).toHaveTextContent('There are 2 courses in this program'));
    expect(within(series).getByRole('link', { name: /Course A/ })).toHaveAttribute(
      'href',
      '/platform/test-tenant/courses/cid-1',
    );
    expect(within(series).getByRole('link', { name: /course-v1:4242\+NEW\+1/ })).toHaveAttribute(
      'href',
      '/platform/test-tenant/courses/course-v1:4242+NEW+1',
    );
    expect(screen.getByTestId('program-hero')).toHaveTextContent('2 courses');
  });

  it('waits for the Studio program before listing admin courses', async () => {
    studioProgramState.isLoading = true;
    await renderPage();
    await waitFor(() => expect(mockHandleSearch).toHaveBeenCalledTimes(2));
    const series = within(screen.getByTestId('about-tab-content')).getByTestId(
      'program-course-series',
    );
    expect(within(series).getByLabelText('Loading courses')).toBeInTheDocument();
  });

  it('falls back to the search list when the Studio program is unavailable', async () => {
    await renderPage();
    const series = within(screen.getByTestId('about-tab-content')).getByTestId(
      'program-course-series',
    );
    await waitFor(() => expect(series).toHaveTextContent('Course A'));
  });

  it('keeps learners off the Studio program', async () => {
    isAdminState.value = false;
    await renderPage();
    expect(vi.mocked(useGetStudioProgramQuery)).toHaveBeenLastCalledWith(expect.anything(), {
      skip: true,
    });
  });

  it('hides the sidebar facts when the metadata has none', async () => {
    mockHandleSearch.mockReset();
    mockHandleSearch.mockImplementation(async () => ({
      data: { results: [{ ...programFixture, program_metadata: undefined }] },
    }));
    await renderPage();
    expect(screen.queryByTestId('program-page-facts')).not.toBeInTheDocument();
  });

  it('shows the Settings tab when the search names the tenant as `platform`', async () => {
    setSearchToReturnProgram({ platform_key: undefined, platform: 'test-tenant' } as any);
    await renderPage();
    expect(screen.getByTestId('settings-tab')).toBeInTheDocument();
  });

  it('keys the metadata by the edX org rather than the tenant', async () => {
    setSearchToReturnProgram({ platform_org: '4242' } as any);
    await renderPage();
    expect(vi.mocked(useGetProgramMetadataQuery)).toHaveBeenLastCalledWith(
      { programId: 'prog-1', org: '4242' },
      expect.anything(),
    );
  });

  it('waits for the program before asking for its metadata', async () => {
    setSearchToReturnProgram({ platform_org: '4242' } as any);
    await renderPage();
    const calls = vi.mocked(useGetProgramMetadataQuery).mock.calls;
    expect(calls[0][1]).toEqual({ skip: true });
    for (const [args, options] of calls) {
      if (!(options as { skip: boolean }).skip) {
        expect((args as { org: string }).org).toBe('4242');
      }
    }
  });

  it('reads the edX org off the program key when nothing names it', async () => {
    setSearchToReturnProgram({ program_key: 'program-v1:7777+prog-1', org: undefined } as any);
    await renderPage();
    expect(vi.mocked(useGetProgramMetadataQuery)).toHaveBeenLastCalledWith(
      { programId: 'prog-1', org: '7777' },
      expect.anything(),
    );
  });

  it('lets admins edit the program courses, keyed by the edX org', async () => {
    setSearchToReturnProgram({ platform_org: '4242' } as any);
    await renderPage();
    const editor = screen.getByTestId('program-courses-editor');
    expect(editor).toHaveAttribute('data-program', 'prog-1');
    expect(editor).toHaveAttribute('data-org', '4242');
    expect(screen.queryByTestId('course-card-0')).not.toBeInTheDocument();
  });

  it('reloads the learner-facing course list after the admin saves the courses', async () => {
    await renderPage();
    await waitFor(() => expect(mockHandleSearch).toHaveBeenCalledTimes(2));
    fireEvent.click(screen.getByRole('button', { name: 'Simulate courses saved' }));
    await waitFor(() => expect(mockHandleSearch).toHaveBeenCalledTimes(3));
    expect(mockHandleSearch).toHaveBeenLastCalledWith(
      expect.objectContaining({ programId: 'prog-1', returnItems: true }),
    );
  });

  it('keeps the course editor from learners', async () => {
    isAdminState.value = false;
    await renderPage();
    expect(screen.queryByTestId('program-courses-editor')).not.toBeInTheDocument();
  });

  it('renders the courses as catalog-style content cards when programDetail loads', async () => {
    isAdminState.value = false;
    await renderPage();
    await waitFor(() => {
      expect(screen.getByTestId('course-card-0')).toBeInTheDocument();
    });
    expect(screen.getByTestId('course-card-0')).toHaveTextContent('Course A');
    expect(
      within(screen.getByTestId('course-card-0')).getByTestId('discover-content-card'),
    ).toBeInTheDocument();
  });

  it('navigates to a course when a course card is clicked', async () => {
    isAdminState.value = false;
    await renderPage();
    await waitFor(() => expect(screen.getByTestId('course-card-0')).toBeInTheDocument());
    fireEvent.click(
      within(screen.getByTestId('course-card-0')).getByTestId('discover-content-card'),
    );
    expect(mockPush).toHaveBeenCalledWith('/platform/test-tenant/courses/cid-1');
  });

  it('keeps course cards clickable even without monetization access', async () => {
    mockCheckAccess.mockResolvedValue({ data: { has_access: false } });
    isAdminState.value = false;
    await renderPage();
    await waitFor(() => expect(screen.getByTestId('course-card-0')).toBeInTheDocument());
    fireEvent.click(
      within(screen.getByTestId('course-card-0')).getByTestId('discover-content-card'),
    );
    expect(mockPush).toHaveBeenCalledWith('/platform/test-tenant/courses/cid-1');
  });

  it('shows the empty box when programDetail has no courses', async () => {
    mockHandleSearch.mockReset();
    mockHandleSearch.mockImplementation(async (args: any) => {
      if (args?.returnItems) {
        return { data: { results: [{ ...programFixture, courses: [] }] } };
      }
      return { data: { results: [] } };
    });
    isAdminState.value = false;
    await renderPage();
    await waitFor(() => expect(screen.getByTestId('empty-box')).toBeInTheDocument());
  });

  it('renders the courses-loading spinner during programDetail fetch', async () => {
    let resolveDetail: (v: any) => void = () => {};
    let firstCall = true;
    mockHandleSearch.mockImplementation(() => {
      if (firstCall) {
        firstCall = false;
        return Promise.resolve({
          data: {
            results: [{ ...programFixture, courses: [{ course: { id: 'c', course_id: 'c' } }] }],
          },
        });
      }
      return new Promise((resolve) => {
        resolveDetail = resolve;
      });
    });
    isAdminState.value = false;
    render(<ProgramDetailPage />);
    await waitFor(() => {
      expect(screen.getByTestId('courses-loading')).toBeInTheDocument();
    });
    act(() => resolveDetail({ data: { results: [] } }));
  });

  it('shows "Enroll Now" CTA when user has access and is not enrolled', async () => {
    await renderPage();
    const cta = await screen.findByTestId('program-page-cta');
    expect(cta).toHaveTextContent('Enroll Now');
  });

  it('hides the CTA when the user is already enrolled', async () => {
    mockGetUserEnrolledPrograms.mockResolvedValue({
      data: [{ program_id: 'prog-1', active: true }],
    });
    await renderPage();
    await waitFor(() => {
      expect(screen.queryByTestId('program-page-cta')).not.toBeInTheDocument();
    });
  });

  it('falls back to enrollmentStatus=false when getUserEnrolledPrograms rejects', async () => {
    mockGetUserEnrolledPrograms.mockRejectedValue(new Error('fail'));
    await renderPage();
    const cta = await screen.findByTestId('program-page-cta');
    expect(cta).toBeInTheDocument();
  });

  it('shows "Purchase Now" CTA when monetization access is denied', async () => {
    mockCheckAccess.mockResolvedValue({ data: { has_access: false } });
    await renderPage();
    const cta = await screen.findByTestId('program-page-cta');
    await waitFor(() => expect(cta).toHaveTextContent('Purchase Now'));
  });

  it('dispatches setDisplayMonetizationCheckoutModal when Purchase Now is clicked', async () => {
    mockCheckAccess.mockResolvedValue({
      data: {
        has_access: false,
        pricing: {
          item_name: 'Sample Program',
          prices: [{ id: 'p1', amount: '99', currency: 'usd', interval: 'one_time' }],
        },
      },
    });
    await renderPage();
    const cta = await screen.findByTestId('program-page-cta');
    // Wait for the async access check to resolve the CTA into the paywall action
    // (hasMonetizationAccess starts true → "Enroll Now"); clicking before it
    // flips to "Purchase Now" invokes enrollment instead of the paywall.
    await waitFor(() => expect(cta).toHaveTextContent('Purchase Now'));
    fireEvent.click(cta);
    await waitFor(() => {
      expect(mockDispatch).toHaveBeenCalledWith({
        type: 'setDisplayMonetizationCheckoutModal',
        payload: true,
      });
    });
  });

  it('reads access data from error payload when checkAccess returns error', async () => {
    mockCheckAccess.mockResolvedValue({ error: { data: { has_access: false } } });
    await renderPage();
    const cta = await screen.findByTestId('program-page-cta');
    await waitFor(() => expect(cta).toHaveTextContent('Purchase Now'));
  });

  it('handles checkAccess exception without crashing', async () => {
    mockCheckAccess.mockRejectedValue(new Error('access error'));
    await renderPage();
    expect(await screen.findByTestId('program-page-cta')).toBeInTheDocument();
  });

  it('says the program cannot be bought when the access check has no plan', async () => {
    mockCheckAccess.mockResolvedValue({ data: { has_access: false, pricing: null } });
    await renderPage();
    const cta = await screen.findByTestId('program-page-cta');
    await waitFor(() => expect(cta).toHaveTextContent('Purchase Now'));
    fireEvent.click(cta);
    expect(toast.error).toHaveBeenCalledWith("This isn't available to buy right now.");
    expect(mockDispatch).not.toHaveBeenCalledWith({
      type: 'setDisplayMonetizationCheckoutModal',
      payload: true,
    });
  });

  it('offers no Enroll before the access check answers, so a paid program is never free', async () => {
    let answerAccess: (value: unknown) => void = () => {};
    mockCheckAccess.mockImplementation(
      () =>
        new Promise((resolve) => {
          answerAccess = resolve;
        }),
    );
    await renderPage();
    await waitFor(() => expect(mockCheckAccess).toHaveBeenCalled());
    await waitFor(() => expect(mockGetUserEnrolledPrograms).toHaveBeenCalled());
    expect(screen.queryByTestId('program-page-cta')).not.toBeInTheDocument();
    // The course page's skeleton holds the button's place, so nothing pops in.
    expect(
      within(screen.getByTestId('program-hero')).getByTestId('program-page-cta-loading'),
    ).toBeInTheDocument();

    await act(async () => answerAccess({ data: { has_access: false } }));
    expect(screen.getByTestId('program-page-cta')).toHaveTextContent('Purchase Now');
    expect(screen.queryByTestId('program-page-cta-loading')).not.toBeInTheDocument();
  });

  it('keeps holding the place while the enrollment status is still loading, so Enroll never pops in', async () => {
    let answerAccess: (value: unknown) => void = () => {};
    mockCheckAccess.mockImplementation(
      () =>
        new Promise((resolve) => {
          answerAccess = resolve;
        }),
    );
    let answerEnrollment: (value: unknown) => void = () => {};
    mockGetUserEnrolledPrograms.mockImplementation(
      () =>
        new Promise((resolve) => {
          answerEnrollment = resolve;
        }),
    );
    await renderPage();
    await waitFor(() => expect(mockCheckAccess).toHaveBeenCalled());

    // Enroll is allowed, but whether the learner is enrolled already is not known yet.
    await act(async () => answerAccess({ data: { has_access: true } }));
    expect(screen.queryByTestId('program-page-cta')).not.toBeInTheDocument();
    expect(
      within(screen.getByTestId('program-hero')).getByTestId('program-page-cta-loading'),
    ).toBeInTheDocument();

    await act(async () => answerEnrollment({ data: [] }));
    expect(screen.getByTestId('program-page-cta')).toHaveTextContent('Enroll Now');
    expect(screen.queryByTestId('program-page-cta-loading')).not.toBeInTheDocument();
  });

  it('never flashes Enroll for an enrolled learner back within the cache window', async () => {
    // A return visit: RTK refetches the enrollments it holds without reporting
    // loading (the mocked query state says isLoading: false).
    let answerEnrollment: (value: unknown) => void = () => {};
    mockGetUserEnrolledPrograms.mockImplementation(
      () =>
        new Promise((resolve) => {
          answerEnrollment = resolve;
        }),
    );
    await renderPage();
    await waitFor(() => expect(mockCheckAccess).toHaveBeenCalled());
    await waitFor(() => expect(mockGetUserEnrolledPrograms).toHaveBeenCalled());

    expect(screen.queryByTestId('program-page-cta')).not.toBeInTheDocument();
    expect(
      within(screen.getByTestId('program-hero')).getByTestId('program-page-cta-loading'),
    ).toBeInTheDocument();

    await act(async () => answerEnrollment({ data: [{ program_id: 'prog-1', active: true }] }));
    expect(screen.queryByTestId('program-page-cta')).not.toBeInTheDocument();
    expect(screen.queryByTestId('program-page-cta-loading')).not.toBeInTheDocument();
    expect(
      within(screen.getByTestId('program-hero')).getByText("You're enrolled"),
    ).toBeInTheDocument();
  });

  it('still offers Enroll when the enrollment status request fails', async () => {
    mockGetUserEnrolledPrograms.mockResolvedValue({ error: { status: 500 } });
    await renderPage();
    expect(await screen.findByTestId('program-page-cta')).toHaveTextContent('Enroll Now');
    expect(screen.queryByTestId('program-page-cta-loading')).not.toBeInTheDocument();
  });

  it('offers Purchase Now without waiting for the enrollment status', async () => {
    mockCheckAccess.mockResolvedValue({ data: { has_access: false } });
    mockGetUserEnrolledPrograms.mockImplementation(() => new Promise(() => {}));
    await renderPage();
    expect(await screen.findByTestId('program-page-cta')).toHaveTextContent('Purchase Now');
  });

  it('holds the place for a program with no key to check only until the enrollment status answers', async () => {
    setSearchToReturnProgram({ program_key: undefined });
    let answerEnrollment: (value: unknown) => void = () => {};
    mockGetUserEnrolledPrograms.mockImplementation(
      () =>
        new Promise((resolve) => {
          answerEnrollment = resolve;
        }),
    );
    await renderPage();
    await waitFor(() => expect(mockGetUserEnrolledPrograms).toHaveBeenCalled());
    expect(mockCheckAccess).not.toHaveBeenCalled();
    expect(screen.queryByTestId('program-page-cta')).not.toBeInTheDocument();
    expect(
      within(screen.getByTestId('program-hero')).getByTestId('program-page-cta-loading'),
    ).toBeInTheDocument();

    await act(async () => answerEnrollment({ data: [] }));
    expect(screen.getByTestId('program-page-cta')).toHaveTextContent('Enroll Now');
    expect(screen.queryByTestId('program-page-cta-loading')).not.toBeInTheDocument();
  });

  describe('when Stripe returns a buyer', () => {
    it('opens the program from its billing key on its own URL, keeping the checkout params', async () => {
      mockParams.program_id = encodeURIComponent('program-v1:1718796901+P1');
      window.history.replaceState(
        null,
        '',
        '/platform/test-tenant/programs/program-v1:1718796901+P1?subscription_id=sub-1#top',
      );
      render(<ProgramDetailPage />);
      await waitFor(() =>
        expect(mockReplace).toHaveBeenCalledWith(
          '/platform/test-tenant/programs/P1?subscription_id=sub-1#top',
        ),
      );
      expect(mockHandleSearch).not.toHaveBeenCalled();
      expect(mockPush).not.toHaveBeenCalled();
      expect(screen.getByTestId('program-page-loading')).toBeInTheDocument();
    });

    it('reads the key when its + arrives as a space', async () => {
      mockParams.program_id = 'program-v1:1718796901 P1';
      window.history.replaceState(null, '', '/platform/test-tenant/programs/x');
      render(<ProgramDetailPage />);
      await waitFor(() =>
        expect(mockReplace).toHaveBeenCalledWith('/platform/test-tenant/programs/P1'),
      );
    });

    it('keeps a plain program id where it is', async () => {
      await renderPage();
      expect(mockReplace).not.toHaveBeenCalled();
      expect(mockHandleSearch).toHaveBeenCalledWith(
        expect.objectContaining({ programId: 'prog-1' }),
      );
    });

    it('confirms the purchase once access is confirmed and clears the checkout params', async () => {
      searchParamsState.subscriptionId = 'sub-1';
      window.history.replaceState(
        null,
        '',
        '/platform/test-tenant/programs/prog-1?email=buyer%40example.com&platform_key=test-tenant&subscription_id=sub-1',
      );
      await renderPage();
      await waitFor(() =>
        expect(toast.success).toHaveBeenCalledWith('You now have access to Sample Program.'),
      );
      expect(toast.success).toHaveBeenCalledTimes(1);
      expect(window.location.pathname).toBe('/platform/test-tenant/programs/prog-1');
      expect(window.location.search).toBe('');
    });

    const landWithCheckoutParams = () => {
      searchParamsState.subscriptionId = 'sub-1';
      window.history.replaceState(
        null,
        '',
        '/platform/test-tenant/programs/prog-1?email=buyer%40example.com&platform_key=test-tenant&subscription_id=sub-1',
      );
    };

    it('confirms nothing when no access check answered, yet clears the checkout params', async () => {
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      // The tenant does not sell, so the page assumes access without asking.
      canMonetizeState.value = false;
      landWithCheckoutParams();
      const { unmount } = await renderPage();
      await waitFor(() => expect(window.location.search).toBe(''));
      expect(mockCheckAccess).not.toHaveBeenCalled();
      unmount();

      // The check fails, which leaves the default access in place.
      canMonetizeState.value = true;
      mockCheckAccess.mockRejectedValue(new Error('access error'));
      landWithCheckoutParams();
      await renderPage();
      await waitFor(() => expect(window.location.search).toBe(''));
      expect(await screen.findByTestId('program-page-cta')).toHaveTextContent('Enroll Now');
      expect(toast.success).not.toHaveBeenCalled();
      errorSpy.mockRestore();
    });

    it('clears the checkout params on a program with no key to check', async () => {
      setSearchToReturnProgram({ program_key: undefined });
      landWithCheckoutParams();
      await renderPage();
      await waitFor(() => expect(window.location.search).toBe(''));
      expect(toast.success).not.toHaveBeenCalled();
    });
  });

  it('calls createCatalogProgramSelfEnrollment when Enroll Now is clicked', async () => {
    await renderPage();
    const cta = await screen.findByTestId('program-page-cta');
    fireEvent.click(cta);
    await waitFor(() => {
      expect(mockCreateCatalogProgramSelfEnrollment).toHaveBeenCalled();
    });
    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith('Enrolled into program successfully');
    });
  });

  it('shows error toast when enrollment mutation throws', async () => {
    mockCreateCatalogProgramSelfEnrollment.mockRejectedValue(new Error('fail'));
    await renderPage();
    const cta = await screen.findByTestId('program-page-cta');
    fireEvent.click(cta);
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Failed to enroll into program');
    });
  });

  it('shows error toast when enrollment mutation returns isError', async () => {
    enrollmentMutationState.isError = true;
    await renderPage();
    const cta = await screen.findByTestId('program-page-cta');
    fireEvent.click(cta);
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Failed to enroll into program');
    });
  });

  it('shows program completion progress when present', async () => {
    await renderPage();
    await waitFor(() => {
      expect(screen.getByText('42%')).toBeInTheDocument();
    });
  });

  it('handles program completion fetch failure', async () => {
    mockGetProgramCompletion.mockRejectedValue(new Error('boom'));
    await renderPage();
    expect(screen.queryByText('42%')).not.toBeInTheDocument();
  });

  it('renders metadata sidebar when display_price/language/start_date/credential is set', async () => {
    await renderPage();
    expect(screen.getByText('$99')).toBeInTheDocument();
    expect(screen.getByText('English')).toBeInTheDocument();
    expect(screen.getByText('Jan 1, 2026')).toBeInTheDocument();
    expect(screen.getByText('Cert')).toBeInTheDocument();
  });

  it('shows the paywall sale price over the typed display price, to anyone', async () => {
    programMetadataState.data = {
      formData: {
        display_price: '$10',
        sale_prices: [{ amount: '49.00', currency: 'usd', interval: 'month' }],
      },
    };
    await renderPage();
    expect(screen.getByText('$49/month')).toBeInTheDocument();
    expect(screen.queryByText('$10')).not.toBeInTheDocument();
  });

  it('shows no price until the metadata says whether the program is sold', async () => {
    setSearchToReturnProgram({ program_metadata: { display_price: '$10' } as any });
    programMetadataState.isLoading = true;
    const { rerender } = await renderPage();
    expect(screen.queryByText('$10')).not.toBeInTheDocument();

    programMetadataState.isLoading = false;
    await act(async () => {
      rerender(<ProgramDetailPage />);
    });
    expect(screen.getByText('$10')).toBeInTheDocument();
  });

  it('keeps the typed display price when the program is not sold', async () => {
    programMetadataState.data = { formData: { display_price: '$10', sale_prices: [] } };
    await renderPage();
    expect(screen.getByText('$10')).toBeInTheDocument();
  });

  it('falls back to randomImage when card_image is missing', async () => {
    setSearchToReturnProgram({ program_metadata: undefined as any });
    await renderPage();
    const img = screen.getByTestId('program-page-card-image');
    expect(img).toHaveAttribute('src', '/random.png');
  });

  it('uses card_image directly when it is an absolute URL', async () => {
    await renderPage();
    const img = screen.getByTestId('program-page-card-image');
    expect(img).toHaveAttribute('src', 'https://cdn.example.com/card.png');
  });

  it('prepends LMS URL when card_image is a relative path', async () => {
    setSearchToReturnProgram({
      program_metadata: { card_image: '/img.png' } as any,
    });
    await renderPage();
    const img = screen.getByTestId('program-page-card-image');
    expect(img).toHaveAttribute('src', 'https://lms.example.com/img.png');
  });

  it("shows the card image saved in the program's metadata over the catalog's", async () => {
    programMetadataState.data = { formData: { card_image: 'https://cdn.example.com/saved.png' } };
    await renderPage();
    expect(screen.getByTestId('program-page-card-image')).toHaveAttribute(
      'src',
      'https://cdn.example.com/saved.png',
    );
  });

  it('lays the saved banner behind the hero, or the catalog one when it is emptied', async () => {
    setSearchToReturnProgram({
      program_metadata: {
        ...programFixture.program_metadata,
        banner_image: 'https://cdn.example.com/catalog-banner.png',
      } as any,
    });
    programMetadataState.data = { formData: { banner_image: '' } };
    const { unmount } = await renderPage();
    expect(screen.getByTestId('program-hero-background')).toHaveAttribute(
      'src',
      'https://cdn.example.com/catalog-banner.png',
    );
    expect(screen.queryByTestId('program-about-banner')).not.toBeInTheDocument();
    unmount();

    programMetadataState.data = { formData: { banner_image: 'https://cdn.example.com/saved.png' } };
    await renderPage();
    expect(screen.getByTestId('program-hero-background')).toHaveAttribute(
      'src',
      'https://cdn.example.com/saved.png',
    );
  });

  it('keeps the catalog card image when the saved one is empty', async () => {
    programMetadataState.data = { formData: { card_image: '' } };
    await renderPage();
    expect(screen.getByTestId('program-page-card-image')).toHaveAttribute(
      'src',
      'https://cdn.example.com/card.png',
    );
  });

  it('falls back to randomImage when card image fails to load', async () => {
    await renderPage();
    const img = screen.getByTestId('program-page-card-image');
    fireEvent.error(img);
    expect((img as HTMLImageElement).src).toContain('/random.png');
  });

  it('takes the course card artwork from the course metadata, with the random image as fallback', async () => {
    isAdminState.value = false;
    mockCourseCardImage.mockImplementation((courseId?: string) => ({
      image: courseId === 'cid-1' ? 'https://cdn.example.com/course-a.png' : '',
      isPending: false,
    }));
    await renderPage();
    const cardImage = await screen.findByAltText('Course A');
    expect((cardImage as HTMLImageElement).src).toBe('https://cdn.example.com/course-a.png');
    fireEvent.error(cardImage);
    expect((cardImage as HTMLImageElement).src).toContain('/random.png');
    expect(mockCourseCardImage).toHaveBeenCalledWith('cid-1');
  });

  it('populates settings form when metadata loads', async () => {
    programMetadataState.data = {
      formData: {
        subject: 'CS',
        slug: 'cs-101',
        tags: ['ai'],
        level: 'Beginner',
        topics: ['ml'],
        description: 'Hello',
        display_price: '$10',
        start_date: '2026-01-01T00:00:00Z',
        end_date: '2026-12-31T00:00:00Z',
        enrollment_start: '2026-01-01T00:00:00Z',
        enrollment_end: '2026-01-15T00:00:00Z',
        language: 'en',
        credential: 'Cert',
        catalog_visibility: 'about',
        invitation_only: true,
        banner_image: 'https://cdn.example.com/banner.png',
        card_image: 'https://cdn.example.com/card.png',
        promotion: 'promo',
        social_team: 'team',
        social_channels: ['a', 'b'],
      },
    };
    await renderPage();
    expect((screen.getByDisplayValue('CS') as HTMLInputElement).value).toBe('CS');
    expect((screen.getByDisplayValue('cs-101') as HTMLInputElement).value).toBe('cs-101');
    expect((screen.getByDisplayValue('Beginner') as HTMLInputElement).value).toBe('Beginner');
    expect((screen.getByDisplayValue('Hello') as HTMLTextAreaElement).value).toBe('Hello');
    expect((screen.getByDisplayValue('a, b') as HTMLInputElement).value).toBe('a, b');
  });

  it('handles non-array tags/topics and non-string promotion/social_channels safely', async () => {
    programMetadataState.data = {
      formData: {
        tags: 'not-array',
        topics: null,
        promotion: { complex: true },
        social_channels: undefined,
      },
    };
    await renderPage();
    expect(screen.getByTestId('basic-information-section')).toBeInTheDocument();
  });

  it('shows the settings loader when metadata is loading', async () => {
    programMetadataState.isLoading = true;
    await renderPage();
    expect(screen.getByTestId('settings-loading')).toBeInTheDocument();
  });

  it('saves settings successfully', async () => {
    programMetadataState.data = { formData: { subject: 'CS', tags: [], topics: [] } };
    await renderPage();
    fireEvent.click(screen.getByTestId('save-settings-button'));
    await waitFor(() => {
      expect(mockUpdateProgramMetadata).toHaveBeenCalled();
    });
    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith('Program settings saved successfully');
    });
  });

  it('rejects save when end_date is before start_date', async () => {
    programMetadataState.data = {
      formData: {
        subject: '',
        tags: [],
        topics: [],
        start_date: '2026-12-01T00:00:00Z',
        end_date: '2026-01-01T00:00:00Z',
      },
    };
    await renderPage();
    fireEvent.click(screen.getByTestId('save-settings-button'));
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('End date must be after start date');
    });
    expect(mockUpdateProgramMetadata).not.toHaveBeenCalled();
  });

  it('rejects save when enrollment_end is before enrollment_start', async () => {
    programMetadataState.data = {
      formData: {
        tags: [],
        topics: [],
        enrollment_start: '2026-12-01T00:00:00Z',
        enrollment_end: '2026-01-01T00:00:00Z',
      },
    };
    await renderPage();
    fireEvent.click(screen.getByTestId('save-settings-button'));
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith(
        'Enrollment end date must be after enrollment start date',
      );
    });
  });

  it('shows error toast when updateProgramMetadata rejects', async () => {
    mockUpdateProgramMetadata.mockReturnValue({ unwrap: () => Promise.reject(new Error('fail')) });
    programMetadataState.data = { formData: { tags: [], topics: [] } };
    await renderPage();
    fireEvent.click(screen.getByTestId('save-settings-button'));
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Failed to save program settings');
    });
  });

  it('updates form fields via the Subject input', async () => {
    programMetadataState.data = { formData: { subject: '', tags: [], topics: [] } };
    await renderPage();
    const subject = screen.getByPlaceholderText('e.g., Computer Science') as HTMLInputElement;
    fireEvent.change(subject, { target: { value: 'New Subject' } });
    expect(subject.value).toBe('New Subject');
  });

  it('toggles invitation_only switch', async () => {
    programMetadataState.data = { formData: { tags: [], topics: [], invitation_only: false } };
    await renderPage();
    const sw = screen.getByTestId('invitation-only-switch');
    expect(sw).toHaveAttribute('aria-checked', 'false');
    fireEvent.click(sw);
    expect(screen.getByTestId('invitation-only-switch')).toHaveAttribute('aria-checked', 'true');
  });

  it('changes catalog_visibility via the Select', async () => {
    programMetadataState.data = {
      formData: { tags: [], topics: [], catalog_visibility: 'both' },
    };
    await renderPage();
    const select = screen.getByTestId('select').querySelector('select')!;
    fireEvent.change(select, { target: { value: 'about' } });
    expect((select as HTMLSelectElement).value).toBe('about');
  });

  it('shows the saving spinner when isSavingSettings=true', async () => {
    updateMutationState.isLoading = true;
    programMetadataState.data = { formData: { tags: [], topics: [] } };
    await renderPage();
    expect(screen.getByLabelText('Saving')).toBeInTheDocument();
  });

  it('adds a tag via MultiValueInput', async () => {
    programMetadataState.data = { formData: { tags: [], topics: [] } };
    await renderPage();
    const tagInput = screen.getByPlaceholderText('Type a tag and press Enter') as HTMLInputElement;
    fireEvent.change(tagInput, { target: { value: 'ai' } });
    fireEvent.keyDown(tagInput, { key: 'Enter' });
    expect(screen.getByLabelText('Remove ai')).toBeInTheDocument();
  });

  it('does not add a duplicate tag', async () => {
    programMetadataState.data = { formData: { tags: ['ai'], topics: [] } };
    await renderPage();
    const tagInput = screen.getByPlaceholderText('Type a tag and press Enter') as HTMLInputElement;
    fireEvent.change(tagInput, { target: { value: 'ai' } });
    fireEvent.keyDown(tagInput, { key: 'Enter' });
    const removeButtons = screen.getAllByLabelText('Remove ai');
    expect(removeButtons.length).toBe(1);
  });

  it('does not add an empty tag', async () => {
    programMetadataState.data = { formData: { tags: [], topics: [] } };
    await renderPage();
    const tagInput = screen.getByPlaceholderText('Type a tag and press Enter') as HTMLInputElement;
    fireEvent.keyDown(tagInput, { key: 'Enter' });
    expect(screen.queryByLabelText(/Remove /)).not.toBeInTheDocument();
  });

  it('adds a tag via the plus button', async () => {
    programMetadataState.data = { formData: { tags: [], topics: [] } };
    await renderPage();
    const tagInput = screen.getByPlaceholderText('Type a tag and press Enter') as HTMLInputElement;
    fireEvent.change(tagInput, { target: { value: 'ml' } });
    fireEvent.click(screen.getByLabelText('Add tags'));
    expect(screen.getByLabelText('Remove ml')).toBeInTheDocument();
  });

  it('plus button does nothing for duplicate value', async () => {
    programMetadataState.data = { formData: { tags: ['ml'], topics: [] } };
    await renderPage();
    const tagInput = screen.getByPlaceholderText('Type a tag and press Enter') as HTMLInputElement;
    fireEvent.change(tagInput, { target: { value: 'ml' } });
    fireEvent.click(screen.getByLabelText('Add tags'));
    expect(screen.getAllByLabelText('Remove ml').length).toBe(1);
  });

  it('removes a tag when the remove button is clicked', async () => {
    programMetadataState.data = { formData: { tags: ['ai', 'ml'], topics: [] } };
    await renderPage();
    fireEvent.click(screen.getByLabelText('Remove ai'));
    expect(screen.queryByLabelText('Remove ai')).not.toBeInTheDocument();
  });

  it('shows ImageUrlInput preview when banner_image is provided', async () => {
    programMetadataState.data = {
      formData: { tags: [], topics: [], banner_image: 'https://cdn.example.com/b.png' },
    };
    await renderPage();
    expect(screen.getByAltText('Banner Image URL preview')).toBeInTheDocument();
  });

  it('falls back to "Invalid image URL" when banner image errors', async () => {
    programMetadataState.data = {
      formData: { tags: [], topics: [], banner_image: 'https://cdn.example.com/bad.png' },
    };
    await renderPage();
    const img = screen.getByAltText('Banner Image URL preview') as HTMLImageElement;
    fireEvent.error(img);
    expect(screen.getByText('Invalid image URL')).toBeInTheDocument();
  });

  it('updates the banner_image input field', async () => {
    programMetadataState.data = { formData: { tags: [], topics: [], banner_image: '' } };
    await renderPage();
    const url = screen.getByPlaceholderText('https://example.com/banner.jpg') as HTMLInputElement;
    fireEvent.change(url, { target: { value: 'https://cdn.example.com/new.png' } });
    expect(url.value).toBe('https://cdn.example.com/new.png');
  });

  it('updates each remaining settings text field via its onChange handler', async () => {
    programMetadataState.data = { formData: { tags: [], topics: [] } };
    await renderPage();

    const fields: Array<[string, string]> = [
      ['e.g., my-program', 'my-prog'],
      ['e.g., Beginner, Intermediate, Advanced', 'Advanced'],
      ['e.g., en', 'fr'],
      ['Program description...', 'desc'],
      ['e.g., $99.00', '$10'],
      ['Credential information', 'Cert'],
      ['Promotion data', 'PR'],
      ['Social team info', 'Team A'],
      ['Social channels', 'a, b'],
    ];

    for (const [placeholder, value] of fields) {
      const input = screen.getByPlaceholderText(placeholder) as HTMLInputElement;
      fireEvent.change(input, { target: { value } });
      expect(input.value).toBe(value);
    }
  });

  it('updates each settings date field via its onChange handler', async () => {
    programMetadataState.data = { formData: { tags: [], topics: [] } };
    await renderPage();
    const dates = document.querySelectorAll('input[type="date"]');
    expect(dates.length).toBe(4);
    dates.forEach((el, idx) => {
      const newValue = `2026-0${idx + 1}-01`;
      fireEvent.change(el, { target: { value: newValue } });
      expect((el as HTMLInputElement).value).toBe(newValue);
    });
  });

  it('updates the card_image (second ImageUrlInput) via its onChange handler', async () => {
    programMetadataState.data = { formData: { tags: [], topics: [], card_image: '' } };
    await renderPage();
    const url = screen.getByPlaceholderText('https://example.com/card.jpg') as HTMLInputElement;
    fireEvent.change(url, { target: { value: 'https://cdn.example.com/card-new.png' } });
    expect(url.value).toBe('https://cdn.example.com/card-new.png');
  });

  it('updates topic via the Topics MultiValueInput onChange handler', async () => {
    programMetadataState.data = { formData: { tags: [], topics: [] } };
    await renderPage();
    const topicInput = screen.getByPlaceholderText(
      'Type a topic and press Enter',
    ) as HTMLInputElement;
    fireEvent.change(topicInput, { target: { value: 'ml' } });
    fireEvent.keyDown(topicInput, { key: 'Enter' });
    expect(screen.getByLabelText('Remove ml')).toBeInTheDocument();
  });

  it('shows error toast when handleProgramDetailFetch throws', async () => {
    let callCount = 0;
    mockHandleSearch.mockImplementation(async () => {
      callCount += 1;
      if (callCount === 1) {
        return { data: { results: [programFixture] } };
      }
      throw new Error('detail fetch failed');
    });
    isAdminState.value = false;
    await renderPage();
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Error fetching program details');
    });
  });

  it('deduplicates courses across results and surfaces them from multiple program entries', async () => {
    mockHandleSearch.mockReset();
    let callCount = 0;
    mockHandleSearch.mockImplementation(async () => {
      callCount += 1;
      if (callCount === 1) {
        return {
          data: {
            results: [
              {
                ...programFixture,
                courses: [
                  {
                    course: {
                      id: 'a',
                      course_id: 'dup',
                      name: 'Dup',
                      edx_data: { course_image_asset_path: null },
                    },
                  },
                ],
              },
            ],
          },
        };
      }
      // detail fetch: two program-shaped results with overlapping courses
      return {
        data: {
          results: [
            {
              courses: [
                {
                  course: {
                    id: 'a',
                    course_id: 'cid-shared',
                    name: 'Shared',
                    edx_data: { course_image_asset_path: '/shared.png' },
                  },
                },
              ],
            },
            {
              courses: [
                {
                  course: {
                    id: 'a',
                    course_id: 'cid-shared',
                    name: 'Shared',
                    edx_data: { course_image_asset_path: '/shared.png' },
                  },
                },
                {
                  course: {
                    id: 'b',
                    course_id: 'cid-extra',
                    name: 'Extra',
                    edx_data: {},
                  },
                },
              ],
            },
            {
              /* no courses array at all — should be ignored by the reduce */
            },
          ],
        },
      };
    });
    isAdminState.value = false;
    await renderPage();
    await waitFor(() => {
      expect(screen.getByTestId('course-card-0')).toBeInTheDocument();
      expect(screen.getByTestId('course-card-1')).toBeInTheDocument();
    });
    // No third card — the dup is deduplicated, the empty result contributes nothing
    expect(screen.queryByTestId('course-card-2')).not.toBeInTheDocument();
  });

  it('does not enroll a second time while a submission is in flight', async () => {
    let resolveEnroll: (v: any) => void = () => {};
    mockCreateCatalogProgramSelfEnrollment.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveEnroll = resolve;
        }),
    );
    await renderPage();
    const cta = await screen.findByTestId('program-page-cta');
    fireEvent.click(cta);
    fireEvent.click(cta);
    expect(mockCreateCatalogProgramSelfEnrollment).toHaveBeenCalledTimes(1);
    act(() => resolveEnroll({}));
    await waitFor(() => {
      expect(toast.success).toHaveBeenCalled();
    });
  });

  it('leaves no timer running when the page unmounts right after an enrollment', async () => {
    const { unmount } = await renderPage();
    const cta = await screen.findByTestId('program-page-cta');
    vi.useFakeTimers();
    try {
      await act(async () => {
        fireEvent.click(cta);
      });
      expect(toast.success).toHaveBeenCalledWith('Enrolled into program successfully');
      // The page's 500 ms timer that resets isEnrollmentSubmitting.
      expect(vi.getTimerCount()).toBe(1);

      unmount();

      expect(vi.getTimerCount()).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  });

  it('grants monetization access without calling checkAccess when canMonetize is false', async () => {
    canMonetizeState.value = false;
    await renderPage();
    const cta = await screen.findByTestId('program-page-cta');
    // Access is granted locally, so the enroll path is shown (not Purchase Now).
    expect(cta).toHaveTextContent('Enroll Now');
    expect(mockCheckAccess).not.toHaveBeenCalled();
  });

  it('auto-fires the CTA and strips the param when ?trigger_cta=1', async () => {
    searchParamsState.triggerCta = '1';
    const replaceStateSpy = vi.spyOn(window.history, 'replaceState');
    await renderPage();
    await waitFor(() => {
      expect(mockCreateCatalogProgramSelfEnrollment).toHaveBeenCalled();
    });
    expect(replaceStateSpy).toHaveBeenCalled();
    replaceStateSpy.mockRestore();
  });

  describe('error reporting', () => {
    let errorSpy: ReturnType<typeof vi.spyOn>;

    beforeEach(() => {
      errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    });

    afterEach(() => {
      errorSpy.mockRestore();
    });

    // The page redirects to /error/403 for both "no such program" and "search
    // is down"; only the report tells the two apart.
    it('reports a failed program lookup', async () => {
      mockHandleSearch.mockRejectedValue(new Error('boom'));

      render(<ProgramDetailPage />);

      await waitFor(() => {
        expect(errorSpy).toHaveBeenCalledWith('Failed to fetch program:', expect.any(Error));
      });
    });

    it('reports a monetization check that throws before asking, and still offers the CTA', async () => {
      canMonetizeState.throws = true;

      await renderPage();

      expect(await screen.findByTestId('program-page-cta')).toHaveTextContent('Enroll Now');
      expect(screen.queryByTestId('program-page-cta-loading')).not.toBeInTheDocument();
      expect(mockCheckAccess).not.toHaveBeenCalled();
      expect(errorSpy).toHaveBeenCalledWith('Error checking access:', expect.any(TypeError));
    });

    it('reports nothing with no current tenant, offering Enroll without a check as the course page does', async () => {
      currentTenantState.value = null;

      await renderPage();

      expect(await screen.findByTestId('program-page-cta')).toHaveTextContent('Enroll Now');
      expect(canMonetize).not.toHaveBeenCalled();
      expect(mockCheckAccess).not.toHaveBeenCalled();
      expect(errorSpy).not.toHaveBeenCalledWith('Error checking access:', expect.anything());
    });

    it('reports a failed enrollment-status fetch', async () => {
      mockGetUserEnrolledPrograms.mockRejectedValue(new Error('fail'));

      await renderPage();

      await waitFor(() => {
        expect(errorSpy).toHaveBeenCalledWith(
          'Failed to fetch program enrollment status:',
          expect.any(Error),
        );
      });
    });

    it('reports a failed completion fetch', async () => {
      mockGetProgramCompletion.mockRejectedValue(new Error('completion error'));

      await renderPage();

      await waitFor(() => {
        expect(errorSpy).toHaveBeenCalledWith(
          'Failed to fetch program completion:',
          expect.any(Error),
        );
      });
    });

    it('reports a failed enrollment alongside the toast', async () => {
      mockCreateCatalogProgramSelfEnrollment.mockRejectedValue(new Error('network error'));
      await renderPage();

      fireEvent.click(await screen.findByTestId('program-page-cta'));

      await waitFor(() => {
        expect(errorSpy).toHaveBeenCalledWith('Failed to enroll into program:', expect.any(Error));
      });
    });

    it('reports a failed program-details fetch alongside the toast', async () => {
      // The first lookup resolves the program; the follow-up detail fetch fails.
      setSearchToReturnProgram();
      const resolveOnce = mockHandleSearch.getMockImplementation()!;
      let firstCall = true;
      mockHandleSearch.mockImplementation(async (args: any) => {
        if (firstCall) {
          firstCall = false;
          return resolveOnce(args);
        }
        throw new Error('detail fetch failed');
      });

      render(<ProgramDetailPage />);

      await waitFor(() => {
        expect(errorSpy).toHaveBeenCalledWith(
          'Failed to fetch program details:',
          expect.any(Error),
        );
      });
    });
  });
});
