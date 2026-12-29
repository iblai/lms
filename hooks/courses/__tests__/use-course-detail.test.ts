import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import '@testing-library/jest-dom';

vi.mock('@/utils/helpers', () => ({
  getTenant: vi.fn(() => 'test-tenant'),
  getUserName: vi.fn(() => 'test-user'),
  inIframe: vi.fn(() => false),
  handleNotLoggedInAction: vi.fn(),
}));

vi.mock('@/lib/config', () => ({
  config: {
    urls: {
      dm: vi.fn(() => 'http://dm.example.com'),
    },
    settings: {
      courseEligibilityEnabled: vi.fn(() => false),
    },
  },
}));

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

const mockPush = vi.fn();
vi.mock('next/navigation', () => ({
  useParams: () => ({ tenant: 'test-tenant' }),
  useRouter: vi.fn(() => ({ push: mockPush })),
}));

const mockCreateCourseEnrollment = vi.fn();
const mockCreateStripeCheckoutSession = vi.fn();
const mockGetCourseProgress = vi.fn();
const mockGetCourseCompletion = vi.fn();

vi.mock('@/services/course-metadata', () => ({
  useCreateCourseEnrollmentMutation: vi.fn(() => [mockCreateCourseEnrollment, { isError: false }]),
  useLazyGetCourseProgressQuery: vi.fn(() => [
    mockGetCourseProgress,
    { isLoading: false, isError: false },
  ]),
  useLazyGetCourseCompletionQuery: vi.fn(() => [
    mockGetCourseCompletion,
    { isLoading: false, isError: false },
  ]),
}));

const mockCheckAccess = vi.fn();
vi.mock('@iblai/iblai-js/data-layer', () => ({
  useCreateStripeCheckoutSessionMutation: vi.fn(() => [mockCreateStripeCheckoutSession]),
  useLazyCheckAccessQuery: vi.fn(() => [mockCheckAccess]),
}));

vi.mock('@iblai/iblai-js/web-utils', () => ({
  setAccessCheckResponse: vi.fn((payload) => ({ type: 'setAccessCheckResponse', payload })),
  setDisplayMonetizationCheckoutModal: vi.fn((payload) => ({
    type: 'setDisplayMonetizationCheckoutModal',
    payload,
  })),
  isLoggedIn: vi.fn(() => true),
  useUserTenants: vi.fn(() => ({ userTenants: [] })),
}));

const mockDispatch = vi.fn();
vi.mock('react-redux', () => ({
  useDispatch: vi.fn(() => mockDispatch),
}));

const mockHandleFetchCourseMetaData = vi.fn();
const mockHandleFetchCourseCompletionOutlines = vi.fn();
const mockHandleFetchCourseEligibility = vi.fn();

vi.mock('@/hooks/courses/use-course-metadata', () => ({
  useCourseMetadata: vi.fn(() => ({
    handleFetchCourseMetaData: mockHandleFetchCourseMetaData,
    handleFetchCourseCompletionOutlines: mockHandleFetchCourseCompletionOutlines,
    handleFetchCourseEligibility: mockHandleFetchCourseEligibility,
  })),
}));

import { useCourseDetail } from '../use-course-detail';
import { getTenant, handleNotLoggedInAction, inIframe } from '@/utils/helpers';
import { toast } from 'sonner';
import { config } from '@/lib/config';
import { isLoggedIn, useUserTenants } from '@iblai/iblai-js/web-utils';

describe('useCourseDetail', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // clearAllMocks keeps mockReturnValue, so restore the default explicitly
    // or an iframe test leaks `true` into every test that follows.
    (inIframe as ReturnType<typeof vi.fn>).mockReturnValue(false);
    mockHandleFetchCourseMetaData.mockResolvedValue(null);
    mockHandleFetchCourseCompletionOutlines.mockResolvedValue({});
    mockHandleFetchCourseEligibility.mockResolvedValue({});
    mockCreateCourseEnrollment.mockResolvedValue({ data: { created: true } });
    mockCreateStripeCheckoutSession.mockResolvedValue({
      unwrap: () => Promise.resolve({ redirect_to: 'http://checkout.example.com' }),
    });
    mockGetCourseProgress.mockResolvedValue({ data: null });
    mockGetCourseCompletion.mockResolvedValue({ data: null });
    mockCheckAccess.mockResolvedValue({ data: { has_access: true } });
  });

  it('returns expected shape', () => {
    const { result } = renderHook(() => useCourseDetail('course-123'));
    expect(result.current).toHaveProperty('handleRequestAccess');
    expect(result.current).toHaveProperty('handleSelfEnrollToCourse');
    expect(result.current).toHaveProperty('handleAccessCourse');
    expect(result.current).toHaveProperty('handleCreateCheckoutSession');
    expect(result.current).toHaveProperty('handleEnrollToCourse');
    expect(result.current).toHaveProperty('handleFetchCourseEligibilityInfo');
    expect(result.current).toHaveProperty('handleFetchCourseInfo');
    expect(result.current).toHaveProperty('handleFetchCourseSyllabus');
    expect(result.current).toHaveProperty('handleOpenLesson');
    expect(result.current).toHaveProperty('handleFetchCourseProgress');
    expect(result.current).toHaveProperty('handleFetchCourseCompletion');
    expect(result.current).toHaveProperty('course');
    expect(result.current).toHaveProperty('courseOutline');
    expect(result.current).toHaveProperty('courseEligibility');
  });

  it('initializes with expected defaults', () => {
    const { result } = renderHook(() => useCourseDetail('course-123'));
    expect(result.current.course).toBeNull();
    expect(result.current.courseOutline).toEqual({});
    expect(result.current.courseInfoLoadingState).toBe('not-started');
    expect(result.current.courseOutlineLoading).toBe(false);
    expect(result.current.courseEligibilityLoading).toBe(false);
    expect(result.current.courseButtonActionLoading).toBe(false);
    expect(result.current.courseProgress).toBeNull();
    expect(result.current.courseCompletion).toBeNull();
    expect(result.current.courseGradingPolicyActive).toBe(false);
  });

  it('exposes label constants', () => {
    const { result } = renderHook(() => useCourseDetail('course-123'));
    expect(result.current.ACCESS_COURSE_LABEL).toBe('Access Course');
    expect(result.current.ENROLL_NOW_LABEL).toBe('Enroll Now');
    expect(result.current.REQUEST_ACCESS_LABEL).toBe('Request Access');
    expect(result.current.INVITATION_ONLY_LABEL).toBe('Invitation Only');
    expect(result.current.BUY_NOW_LABEL).toBe('Buy Now');
  });

  describe('handleRequestAccess', () => {
    it('can be called without error', () => {
      const { result } = renderHook(() => useCourseDetail('course-123'));
      expect(() => result.current.handleRequestAccess()).not.toThrow();
    });
  });

  describe('handleSelfEnrollToCourse', () => {
    it('can be called without error', () => {
      const { result } = renderHook(() => useCourseDetail('course-123'));
      expect(() => result.current.handleSelfEnrollToCourse()).not.toThrow();
    });
  });

  describe('handleAccessCourse', () => {
    it('routes to /course by default when course data is unavailable', () => {
      (inIframe as ReturnType<typeof vi.fn>).mockReturnValue(false);
      const { result } = renderHook(() => useCourseDetail('course-123'));
      act(() => {
        result.current.handleAccessCourse();
      });
      expect(mockPush).toHaveBeenCalledWith(
        '/platform/test-tenant/course-content/course-123/course',
      );
    });

    it('opens /course in new tab when in iframe and course is default', () => {
      (inIframe as ReturnType<typeof vi.fn>).mockReturnValue(true);
      const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
      const { result } = renderHook(() => useCourseDetail('course-123'));
      act(() => {
        result.current.handleAccessCourse();
      });
      expect(openSpy).toHaveBeenCalledWith(
        '/platform/test-tenant/course-content/course-123/course',
        '_blank',
      );
      openSpy.mockRestore();
    });

    it('routes to /agent when agent_content_mode is true', async () => {
      (inIframe as ReturnType<typeof vi.fn>).mockReturnValue(false);
      mockHandleFetchCourseMetaData.mockResolvedValue({
        display_name: 'Test',
        agent_content_mode: true,
        course_content_mode: true,
      });
      const { result } = renderHook(() => useCourseDetail('course-123'));
      await act(async () => {
        await result.current.handleFetchCourseInfo();
      });
      act(() => {
        result.current.handleAccessCourse();
      });
      expect(mockPush).toHaveBeenCalledWith(
        '/platform/test-tenant/course-content/course-123/agent',
      );
    });

    it('routes to /course when agent_content_mode is null', async () => {
      (inIframe as ReturnType<typeof vi.fn>).mockReturnValue(false);
      mockHandleFetchCourseMetaData.mockResolvedValue({
        display_name: 'Test',
        agent_content_mode: null,
        course_content_mode: true,
      });
      const { result } = renderHook(() => useCourseDetail('course-123'));
      await act(async () => {
        await result.current.handleFetchCourseInfo();
      });
      act(() => {
        result.current.handleAccessCourse();
      });
      expect(mockPush).toHaveBeenCalledWith(
        '/platform/test-tenant/course-content/course-123/course',
      );
    });
  });

  describe('handleFetchCourseInfo', () => {
    it('sets course data on success', async () => {
      const mockCourseData = { id: 'course-123', name: 'Test Course' };
      mockHandleFetchCourseMetaData.mockResolvedValue(mockCourseData);

      const { result } = renderHook(() => useCourseDetail('course-123'));
      await act(async () => {
        await result.current.handleFetchCourseInfo();
      });

      expect(result.current.course).toEqual(mockCourseData);
      expect(result.current.courseInfoLoadingState).toBe('successful');
    });

    it('sets course to null when empty data returned', async () => {
      mockHandleFetchCourseMetaData.mockResolvedValue({});

      const { result } = renderHook(() => useCourseDetail('course-123'));
      await act(async () => {
        await result.current.handleFetchCourseInfo();
      });

      expect(result.current.course).toBeNull();
      expect(result.current.courseInfoLoadingState).toBe('failure');
    });
  });

  describe('handleFetchCourseSyllabus', () => {
    it('sets courseOutline data on success', async () => {
      const mockOutlineData = { children: [{ id: 'section-1', name: 'Section 1' }] };
      mockHandleFetchCourseCompletionOutlines.mockResolvedValue(mockOutlineData);

      const { result } = renderHook(() => useCourseDetail('course-123'));
      await act(async () => {
        await result.current.handleFetchCourseSyllabus();
      });

      expect(result.current.courseOutline).toEqual(mockOutlineData);
      expect(result.current.courseOutlineLoading).toBe(false);
    });

    it('sets empty outline when empty data returned', async () => {
      mockHandleFetchCourseCompletionOutlines.mockResolvedValue({});

      const { result } = renderHook(() => useCourseDetail('course-123'));
      await act(async () => {
        await result.current.handleFetchCourseSyllabus();
      });

      expect(result.current.courseOutline).toEqual({});
    });

    it('stores outline even when no children in response', async () => {
      mockHandleFetchCourseCompletionOutlines.mockResolvedValue({ name: 'Outline' });

      const { result } = renderHook(() => useCourseDetail('course-123'));
      await act(async () => {
        await result.current.handleFetchCourseSyllabus();
      });

      expect(result.current.courseOutline).toEqual({ name: 'Outline' });
      expect(result.current.courseOutline.children).toBeUndefined();
    });
  });

  describe('handleFetchCourseProgress', () => {
    it('sets course progress data on success', async () => {
      const mockProgressData = {
        completion: 50,
        grading_policy: { assignment_policies: [{ type: 'Homework' }] },
      };
      mockGetCourseProgress.mockResolvedValue({ data: mockProgressData });

      const { result } = renderHook(() => useCourseDetail('course-123'));
      await act(async () => {
        await result.current.handleFetchCourseProgress();
      });

      expect(result.current.courseProgress).toEqual(mockProgressData);
      expect(result.current.courseGradingPolicyActive).toBe(true);
    });

    it('sets null progress when no data', async () => {
      mockGetCourseProgress.mockResolvedValue({ data: null });

      const { result } = renderHook(() => useCourseDetail('course-123'));
      await act(async () => {
        await result.current.handleFetchCourseProgress();
      });

      expect(result.current.courseProgress).toBeNull();
    });

    it('handles error and sets null progress', async () => {
      mockGetCourseProgress.mockRejectedValue(new Error('Network error'));

      const { result } = renderHook(() => useCourseDetail('course-123'));
      await act(async () => {
        await result.current.handleFetchCourseProgress();
      });

      expect(result.current.courseProgress).toBeNull();
    });
  });

  describe('handleFetchCourseCompletion', () => {
    it('sets course completion data on success', async () => {
      const mockCompletionData = { completion: 100, grade: 'A' };
      mockGetCourseCompletion.mockResolvedValue({ data: mockCompletionData });

      const { result } = renderHook(() => useCourseDetail('course-123'));
      await act(async () => {
        await result.current.handleFetchCourseCompletion(42);
      });

      expect(result.current.courseCompletion).toEqual(mockCompletionData);
    });

    it('handles error and sets null completion', async () => {
      mockGetCourseCompletion.mockRejectedValue(new Error('Network error'));

      const { result } = renderHook(() => useCourseDetail('course-123'));
      await act(async () => {
        await result.current.handleFetchCourseCompletion(42);
      });

      expect(result.current.courseCompletion).toBeNull();
    });
  });

  describe('handleOpenLesson', () => {
    it('navigates to lesson URL when lessonId is provided', () => {
      (inIframe as ReturnType<typeof vi.fn>).mockReturnValue(false);
      const { result } = renderHook(() => useCourseDetail('course-123'));
      act(() => {
        result.current.handleOpenLesson('lesson-1');
      });
      expect(mockPush).toHaveBeenCalledWith(
        '/platform/test-tenant/course-content/course-123/course?unit_id=lesson-1',
      );
    });

    it('does not navigate when lessonId is null', () => {
      const { result } = renderHook(() => useCourseDetail('course-123'));
      act(() => {
        result.current.handleOpenLesson(null);
      });
      expect(mockPush).not.toHaveBeenCalled();
    });

    it('opens in new tab when in iframe', () => {
      (inIframe as ReturnType<typeof vi.fn>).mockReturnValue(true);
      const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
      const { result } = renderHook(() => useCourseDetail('course-123'));
      act(() => {
        result.current.handleOpenLesson('lesson-1');
      });
      expect(openSpy).toHaveBeenCalledWith(
        '/platform/test-tenant/course-content/course-123/course?unit_id=lesson-1',
        '_blank',
      );
      openSpy.mockRestore();
    });

    it('does not navigate when checkEligibility is true and label is not Access Course', () => {
      const { result } = renderHook(() => useCourseDetail('course-123'));
      // Default label is 'Enroll Now', not 'Access Course'
      act(() => {
        result.current.handleOpenLesson('lesson-1', true);
      });
      expect(mockPush).not.toHaveBeenCalled();
    });
  });

  describe('handleEnrollToCourse', () => {
    it('enrolls and shows success toast', async () => {
      mockCreateCourseEnrollment.mockResolvedValue({ data: { created: true } });

      const { result } = renderHook(() => useCourseDetail('course-123'));
      await act(async () => {
        await result.current.handleEnrollToCourse();
      });

      expect(toast.success).toHaveBeenCalledWith('Enrolled in course successfully');
    });

    it('shows error toast when enrollment fails', async () => {
      mockCreateCourseEnrollment.mockResolvedValue({ data: null });

      const { result } = renderHook(() => useCourseDetail('course-123'));
      await act(async () => {
        await result.current.handleEnrollToCourse();
      });

      expect(toast.error).toHaveBeenCalledWith('Failed to enroll in course.');
    });

    it('shows error toast on exception', async () => {
      mockCreateCourseEnrollment.mockRejectedValue(new Error('Network error'));

      const { result } = renderHook(() => useCourseDetail('course-123'));
      await act(async () => {
        await result.current.handleEnrollToCourse();
      });

      expect(toast.error).toHaveBeenCalledWith('Failed to enroll in course.');
    });
  });

  describe('handleCreateCheckoutSession', () => {
    it('redirects to checkout on success', async () => {
      const redirectUrl = 'http://stripe.checkout.com';
      mockCreateStripeCheckoutSession.mockReturnValue({
        unwrap: () => Promise.resolve({ redirect_to: redirectUrl }),
      });
      Object.defineProperty(window, 'location', {
        value: { href: 'http://current.com' },
        writable: true,
      });

      const { result } = renderHook(() => useCourseDetail('course-123'));
      await act(async () => {
        await result.current.handleCreateCheckoutSession();
      });

      expect(toast.success).toHaveBeenCalledWith('Redirecting to checkout page...');
      expect(window.location.href).toBe(redirectUrl);
    });

    it('shows error when no redirect_to in response', async () => {
      mockCreateStripeCheckoutSession.mockReturnValue({
        unwrap: () => Promise.resolve({ redirect_to: null }),
      });

      const { result } = renderHook(() => useCourseDetail('course-123'));
      await act(async () => {
        await result.current.handleCreateCheckoutSession();
      });

      expect(toast.error).toHaveBeenCalledWith('Failed to create checkout session');
    });

    it('shows error on exception', async () => {
      mockCreateStripeCheckoutSession.mockReturnValue({
        unwrap: () => Promise.reject(new Error('Stripe error')),
      });

      const { result } = renderHook(() => useCourseDetail('course-123'));
      await act(async () => {
        await result.current.handleCreateCheckoutSession();
      });

      expect(toast.error).toHaveBeenCalledWith('Failed to create checkout session');
    });
  });

  describe('handleFetchCourseEligibilityInfo - courseEligibilityEnabled=false', () => {
    beforeEach(() => {
      (config.settings.courseEligibilityEnabled as ReturnType<typeof vi.fn>).mockReturnValue(false);
    });

    it('sets ACCESS_COURSE_LABEL when enrolled', async () => {
      mockHandleFetchCourseEligibility.mockResolvedValue({
        is_enrolled: true,
        can_enroll: false,
        is_eligible: false,
        invitation_only: false,
      });

      const { result } = renderHook(() => useCourseDetail('course-123'));
      await act(async () => {
        await result.current.handleFetchCourseEligibilityInfo();
      });

      expect(result.current.courseEligibility.btn_label).toBe('Access Course');
    });

    it('sets INVITATION_ONLY_LABEL and disabled when invitation_only', async () => {
      mockHandleFetchCourseEligibility.mockResolvedValue({
        is_enrolled: false,
        can_enroll: false,
        is_eligible: false,
        invitation_only: true,
      });

      const { result } = renderHook(() => useCourseDetail('course-123'));
      await act(async () => {
        await result.current.handleFetchCourseEligibilityInfo();
      });

      expect(result.current.courseEligibility.btn_label).toBe('Invitation Only');
      expect(result.current.courseEligibility.disabled).toBe(true);
    });

    it('sets BUY_NOW_LABEL when course has price', async () => {
      mockHandleFetchCourseEligibility.mockResolvedValue({
        is_enrolled: false,
        can_enroll: true,
        is_eligible: false,
        invitation_only: false,
      });
      mockHandleFetchCourseMetaData.mockResolvedValue({ course_price: '99' });

      const { result } = renderHook(() => useCourseDetail('course-123'));
      await act(async () => {
        await result.current.handleFetchCourseInfo();
      });
      await act(async () => {
        await result.current.handleFetchCourseEligibilityInfo();
      });

      expect(result.current.courseEligibility.btn_label).toBe('Buy Now');
    });

    it('sets ENROLL_NOW_LABEL when course is free', async () => {
      mockHandleFetchCourseEligibility.mockResolvedValue({
        is_enrolled: false,
        can_enroll: true,
        is_eligible: true,
        invitation_only: false,
      });

      const { result } = renderHook(() => useCourseDetail('course-123'));
      await act(async () => {
        await result.current.handleFetchCourseEligibilityInfo();
      });

      expect(result.current.courseEligibility.btn_label).toBe('Enroll Now');
    });

    it('sets ENROLL_NOW_LABEL when eligibility returns empty', async () => {
      mockHandleFetchCourseEligibility.mockResolvedValue({});

      const { result } = renderHook(() => useCourseDetail('course-123'));
      await act(async () => {
        await result.current.handleFetchCourseEligibilityInfo();
      });

      expect(result.current.courseEligibility.btn_label).toBe('Enroll Now');
      expect(result.current.courseEligibilityLoading).toBe(false);
    });
  });

  describe('a course a tenant sells', () => {
    const forSale = {
      has_access: false,
      reason: 'no_subscription',
      pricing: {
        item_name: 'Course',
        prices: [{ id: 'p1', amount: '49.00', currency: 'usd', interval: 'one_time' }],
      },
    };

    beforeEach(() => {
      localStorage.setItem(
        'current_tenant',
        JSON.stringify({ key: 'test-tenant', enable_monetization: true }),
      );
    });

    afterEach(() => {
      localStorage.removeItem('current_tenant');
    });

    const resolveEligibility = async () => {
      const { result } = renderHook(() => useCourseDetail('course-123'));
      await act(async () => {
        await result.current.handleFetchCourseEligibilityInfo();
      });
      return result;
    };

    it('offers Purchase Now, which opens the plans, to someone without access', async () => {
      mockCheckAccess.mockResolvedValue({ data: forSale });
      const result = await resolveEligibility();

      expect(mockCheckAccess).toHaveBeenCalledWith({
        item_type: 'course',
        item_id: 'course-123',
        platform_key: 'test-tenant',
      });
      expect(result.current.courseEligibility.btn_label).toBe('Purchase Now');
      expect(result.current.monetizationEnabled).toBe(true);
      expect(result.current.monetizationAccess).toEqual(forSale);

      act(() => result.current.courseEligibility.btn_action());
      expect(mockDispatch).toHaveBeenCalledWith({
        type: 'setDisplayMonetizationCheckoutModal',
        payload: true,
      });
      expect(toast.error).not.toHaveBeenCalled();
    });

    it('says the course cannot be bought when the check has no plan, instead of a dead click', async () => {
      mockCheckAccess.mockResolvedValue({
        data: { has_access: false, reason: 'no_subscription', pricing: null },
      });
      const result = await resolveEligibility();

      expect(result.current.courseEligibility.btn_label).toBe('Purchase Now');
      act(() => result.current.courseEligibility.btn_action());
      expect(toast.error).toHaveBeenCalledWith("This isn't available to buy right now.");
      expect(mockDispatch).not.toHaveBeenCalledWith({
        type: 'setDisplayMonetizationCheckoutModal',
        payload: true,
      });
    });

    describe('with sale_prices in the course metadata', () => {
      const notEnrolled = {
        is_enrolled: false,
        can_enroll: true,
        is_eligible: true,
        invitation_only: false,
      };

      beforeEach(() => {
        mockCheckAccess.mockResolvedValue({
          data: { has_access: true, reason: 'creator', pricing: null },
        });
        mockHandleFetchCourseEligibility.mockResolvedValue(notEnrolled);
        mockHandleFetchCourseMetaData.mockResolvedValue({
          course_price: '$49.00',
          sale_prices: [{ amount: '49.00', currency: 'usd', interval: 'one_time' }],
        });
      });

      const resolveCourseOnSale = async () => {
        const { result } = renderHook(() => useCourseDetail('course-123'));
        await act(async () => {
          await result.current.handleFetchCourseInfo();
        });
        await act(async () => {
          await result.current.handleFetchCourseEligibilityInfo();
        });
        return result;
      };

      it('says Enroll Now to someone the check lets in, and enrolls them without the edX checkout', async () => {
        const result = await resolveCourseOnSale();
        expect(result.current.courseEligibility.btn_label).toBe('Enroll Now');

        await act(async () => {
          await result.current.courseEligibility.btn_action();
        });
        expect(mockCreateCourseEnrollment).toHaveBeenCalledWith({
          course_details: { course_id: 'course-123' },
        });
        expect(mockCreateStripeCheckoutSession).not.toHaveBeenCalled();
      });

      it.each([
        ['no eligibility', null],
        ['an eligibility answer', notEnrolled],
      ])(
        'says Purchase Now to an anonymous visitor with %s, and sends them to sign in',
        async (_, eligibility) => {
          localStorage.removeItem('current_tenant');
          vi.mocked(isLoggedIn).mockReturnValue(false);
          mockHandleFetchCourseEligibility.mockResolvedValue(eligibility);
          try {
            const result = await resolveCourseOnSale();
            expect(mockCheckAccess).not.toHaveBeenCalled();
            expect(result.current.courseEligibility.btn_label).toBe('Purchase Now');

            act(() => result.current.courseEligibility.btn_action());
            expect(handleNotLoggedInAction).toHaveBeenCalled();
            expect(mockCreateCourseEnrollment).not.toHaveBeenCalled();
          } finally {
            vi.mocked(isLoggedIn).mockReturnValue(true);
          }
        },
      );

      it("keeps the edX Buy Now for another tenant's course on a tenant that does not sell", async () => {
        localStorage.setItem(
          'current_tenant',
          JSON.stringify({ key: 'test-tenant', enable_monetization: false }),
        );
        mockHandleFetchCourseMetaData.mockResolvedValue({
          platform_key: 'other-tenant',
          course_price: '$49.00',
          sale_prices: [{ amount: '49.00', currency: 'usd', interval: 'one_time' }],
        });
        const result = await resolveCourseOnSale();
        expect(mockCheckAccess).not.toHaveBeenCalled();
        expect(result.current.courseEligibility.btn_label).toBe('Buy Now');

        await act(async () => {
          await result.current.courseEligibility.btn_action();
        });
        expect(mockCreateStripeCheckoutSession).toHaveBeenCalled();
        expect(mockCreateCourseEnrollment).not.toHaveBeenCalled();
      });

      it.each([
        [
          'says it does not sell',
          JSON.stringify({ key: 'test-tenant', enable_monetization: false }),
        ],
        ['is missing', null],
      ])(
        'checks access before settling when the stored tenant %s but its own course is on sale',
        async (_, storedTenant) => {
          if (storedTenant) localStorage.setItem('current_tenant', storedTenant);
          else localStorage.removeItem('current_tenant');
          mockCheckAccess.mockResolvedValue({ data: forSale });
          mockHandleFetchCourseMetaData.mockResolvedValue({
            course_key: 'course-123',
            platform_key: 'test-tenant',
            course_price: '$49.00',
            sale_prices: [{ amount: '49.00', currency: 'usd', interval: 'one_time' }],
          });
          const settled: { label: string; access: unknown }[] = [];
          const { result } = renderHook(() => {
            const detail = useCourseDetail('course-123');
            if (detail.courseEligibilityFetched) {
              settled.push({
                label: detail.courseEligibility.btn_label,
                access: detail.monetizationAccess,
              });
            }
            return detail;
          });
          await act(async () => {
            await result.current.handleFetchCourseInfo();
          });

          expect(mockCheckAccess).toHaveBeenCalledTimes(1);
          expect(result.current.monetizationEnabled).toBe(true);
          expect(settled.length).toBeGreaterThan(0);
          settled.forEach((state) =>
            expect(state).toEqual({ label: 'Purchase Now', access: forSale }),
          );
        },
      );

      it('never enrolls from Purchase Now when the access check fails to answer', async () => {
        const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
        mockCheckAccess.mockRejectedValue(new Error('billing down'));
        try {
          const result = await resolveCourseOnSale();
          expect(result.current.courseEligibility.btn_label).toBe('Purchase Now');

          act(() => result.current.courseEligibility.btn_action());
          expect(toast.error).toHaveBeenCalledWith("This isn't available to buy right now.");
          expect(mockCreateCourseEnrollment).not.toHaveBeenCalled();
        } finally {
          errorSpy.mockRestore();
        }
      });

      it('checks access once the tenant turns out to sell, ignoring the older answer', async () => {
        localStorage.setItem(
          'current_tenant',
          JSON.stringify({ key: 'test-tenant', enable_monetization: false }),
        );
        let answerOlderRun: (value: unknown) => void = () => {};
        mockHandleFetchCourseEligibility.mockReturnValueOnce(
          new Promise((resolve) => {
            answerOlderRun = resolve;
          }),
        );
        mockCheckAccess.mockResolvedValue({ data: forSale });
        mockHandleFetchCourseMetaData.mockResolvedValue({
          course_key: 'course-123',
          course_price: '$49.00',
          sale_prices: [{ amount: '49.00', currency: 'usd', interval: 'one_time' }],
        });
        const { result } = renderHook(() => useCourseDetail('course-123'));
        await act(async () => {
          await result.current.handleFetchCourseInfo();
        });
        expect(mockCheckAccess).not.toHaveBeenCalled();
        expect(result.current.courseEligibilityFetched).toBe(false);

        await act(async () => {
          localStorage.setItem(
            'current_tenant',
            JSON.stringify({ key: 'test-tenant', enable_monetization: true }),
          );
          window.dispatchEvent(new StorageEvent('local-storage', { key: 'current_tenant' }));
        });
        expect(result.current.courseEligibility.btn_label).toBe('Purchase Now');

        await act(async () => answerOlderRun(notEnrolled));
        expect(result.current.courseEligibility.btn_label).toBe('Purchase Now');
        expect(result.current.courseEligibilityFetched).toBe(true);
      });

      it('opens the plans for someone without access', async () => {
        mockCheckAccess.mockResolvedValue({ data: forSale });
        const result = await resolveCourseOnSale();
        expect(result.current.courseEligibility.btn_label).toBe('Purchase Now');

        act(() => result.current.courseEligibility.btn_action());
        expect(mockDispatch).toHaveBeenCalledWith({
          type: 'setDisplayMonetizationCheckoutModal',
          payload: true,
        });
        expect(mockCreateCourseEnrollment).not.toHaveBeenCalled();
      });

      it('keeps Access Course for someone enrolled', async () => {
        mockHandleFetchCourseEligibility.mockResolvedValue({ ...notEnrolled, is_enrolled: true });
        const result = await resolveCourseOnSale();
        expect(result.current.courseEligibility.btn_label).toBe('Access Course');
      });

      it('keeps Invitation Only disabled', async () => {
        mockHandleFetchCourseEligibility.mockResolvedValue({
          ...notEnrolled,
          invitation_only: true,
        });
        const result = await resolveCourseOnSale();
        expect(result.current.courseEligibility.btn_label).toBe('Invitation Only');
        expect(result.current.courseEligibility.disabled).toBe(true);
      });

      it.each([
        [
          'main',
          undefined,
          'Enroll Now - Course Starting Soon',
          'Purchase Now - Course Starting Soon',
        ],
        ['test-tenant', '2999-01-01', 'Enroll Now', 'Purchase Now'],
      ])(
        'applies the same labels under the eligibility rules on %s',
        async (tenantKey, enrollment_start, enrollLabel, purchaseLabel) => {
          vi.mocked(config.settings.courseEligibilityEnabled).mockReturnValue(true);
          vi.mocked(getTenant).mockReturnValue(tenantKey);
          mockHandleFetchCourseMetaData.mockResolvedValue({
            enrollment_start,
            sale_prices: [{ amount: '49.00', currency: 'usd', interval: 'one_time' }],
          });
          try {
            const admitted = await resolveCourseOnSale();
            expect(admitted.current.courseEligibility.btn_label).toBe(enrollLabel);

            localStorage.removeItem('current_tenant');
            vi.mocked(isLoggedIn).mockReturnValue(false);
            const anonymous = await resolveCourseOnSale();
            expect(anonymous.current.courseEligibility.btn_label).toBe(purchaseLabel);
            act(() => anonymous.current.courseEligibility.btn_action());
            expect(handleNotLoggedInAction).toHaveBeenCalled();
          } finally {
            vi.mocked(isLoggedIn).mockReturnValue(true);
            vi.mocked(config.settings.courseEligibilityEnabled).mockReturnValue(false);
            vi.mocked(getTenant).mockReturnValue('test-tenant');
          }
        },
      );

      it('falls back to the access check when sale_prices is empty', async () => {
        mockHandleFetchCourseMetaData.mockResolvedValue({ course_price: 'Free', sale_prices: [] });
        expect((await resolveCourseOnSale()).current.courseEligibility.btn_label).toBe(
          'Enroll Now',
        );

        mockCheckAccess.mockResolvedValue({ data: forSale });
        expect((await resolveCourseOnSale()).current.courseEligibility.btn_label).toBe(
          'Purchase Now',
        );
      });
    });

    it('forgets the access answer when the tenant stops selling, even one still on its way', async () => {
      const setSelling = (enable_monetization: boolean) =>
        act(async () => {
          localStorage.setItem(
            'current_tenant',
            JSON.stringify({ key: 'test-tenant', enable_monetization }),
          );
          window.dispatchEvent(new StorageEvent('local-storage', { key: 'current_tenant' }));
        });
      mockHandleFetchCourseMetaData.mockResolvedValue({ course_key: 'course-123' });
      mockCheckAccess.mockResolvedValue({ data: forSale });
      const { result } = renderHook(() => useCourseDetail('course-123'));
      await act(async () => {
        await result.current.handleFetchCourseInfo();
      });
      expect(result.current.monetizationAccess).toEqual(forSale);

      await setSelling(false);
      expect(result.current.monetizationAccess).toBeNull();
      expect(result.current.courseEligibility.btn_label).toBe('Enroll Now');

      let answerCheck: (value: unknown) => void = () => {};
      mockCheckAccess.mockReturnValueOnce(
        new Promise((resolve) => {
          answerCheck = resolve;
        }),
      );
      await setSelling(true);
      await setSelling(false);
      await act(async () => answerCheck({ data: forSale }));
      expect(result.current.monetizationAccess).toBeNull();
      expect(result.current.courseEligibility.btn_label).toBe('Enroll Now');
    });

    it('forgets the access answer when a later check fails', async () => {
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      mockCheckAccess.mockResolvedValue({ data: forSale });
      try {
        const result = await resolveEligibility();
        expect(result.current.monetizationAccess).toEqual(forSale);

        mockCheckAccess.mockRejectedValue(new Error('billing down'));
        await act(async () => {
          await result.current.handleFetchCourseEligibilityInfo();
        });
        expect(result.current.monetizationAccess).toBeNull();
      } finally {
        errorSpy.mockRestore();
      }
    });

    it('reports access once the check grants it', async () => {
      const subscribed = { has_access: true, reason: 'active', pricing: null };
      mockCheckAccess.mockResolvedValue({ data: subscribed });
      const result = await resolveEligibility();

      expect(result.current.monetizationAccess).toEqual(subscribed);
      expect(result.current.courseEligibilityFetched).toBe(true);
      expect(result.current.courseEligibility.btn_label).toBe('Enroll Now');
    });
  });

  it('leaves access granted and the paywall unknown when the tenant does not sell', async () => {
    const { result } = renderHook(() => useCourseDetail('course-123'));
    await act(async () => {
      await result.current.handleFetchCourseEligibilityInfo();
    });
    expect(mockCheckAccess).not.toHaveBeenCalled();
    expect(result.current.monetizationEnabled).toBe(false);
    expect(result.current.monetizationAccess).toBeNull();
    expect(result.current.courseEligibility.btn_label).toBe('Enroll Now');
  });

  it('checks nothing, rather than failing, when there is no current tenant to look up', async () => {
    // A listed tenant that sells does not stand in for the missing current one.
    vi.mocked(useUserTenants).mockReturnValue({
      userTenants: [{ key: 'test-tenant', enable_monetization: true }],
    } as any);
    try {
      const { result } = renderHook(() => useCourseDetail('course-123'));
      await act(async () => {
        await result.current.handleFetchCourseEligibilityInfo();
      });
      expect(result.current.monetizationEnabled).toBe(false);
      expect(mockCheckAccess).not.toHaveBeenCalled();
      expect(result.current.courseEligibilityFetched).toBe(true);
      expect(result.current.courseEligibility.btn_label).toBe('Enroll Now');
    } finally {
      vi.mocked(useUserTenants).mockReturnValue({ userTenants: [] } as any);
    }
  });

  describe('error reporting', () => {
    let errorSpy: ReturnType<typeof vi.spyOn>;

    beforeEach(() => {
      errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    });

    afterEach(() => {
      errorSpy.mockRestore();
    });

    it('reports a failed checkout session alongside the toast', async () => {
      mockCreateStripeCheckoutSession.mockReturnValue({
        unwrap: () => Promise.reject(new Error('stripe down')),
      });
      const { result } = renderHook(() => useCourseDetail('course-123'));

      await act(async () => {
        await result.current.handleCreateCheckoutSession();
      });

      expect(errorSpy).toHaveBeenCalledWith(
        'Failed to create course checkout session:',
        expect.any(Error),
      );
    });

    it('reports a failed enrollment alongside the toast', async () => {
      mockCreateCourseEnrollment.mockRejectedValue(new Error('enrollment down'));
      const { result } = renderHook(() => useCourseDetail('course-123'));

      await act(async () => {
        await result.current.handleEnrollToCourse();
      });

      expect(errorSpy).toHaveBeenCalledWith('Failed to enroll in course:', expect.any(Error));
    });

    it('reports a failed course-info fetch', async () => {
      mockHandleFetchCourseMetaData.mockRejectedValue(new Error('metadata down'));
      const { result } = renderHook(() => useCourseDetail('course-123'));

      await act(async () => {
        await result.current.handleFetchCourseInfo();
      });

      expect(errorSpy).toHaveBeenCalledWith('Failed to fetch course info:', expect.any(Error));
      expect(result.current.courseInfoLoadingState).toBe('failure');
    });
  });
});
