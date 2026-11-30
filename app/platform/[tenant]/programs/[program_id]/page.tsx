'use client';

import { KeyboardEvent, useEffect, useRef, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import Image from 'next/image';
import {
  Award,
  BarChart3,
  BookOpen,
  Calendar,
  CalendarCheck,
  CalendarClock,
  DollarSign,
  Globe,
  ImageIcon,
  Loader2,
  Plus,
  Save,
  X,
} from 'lucide-react';
import isEmpty from 'lodash/isEmpty';
import dayjs from 'dayjs';
import { toast } from 'sonner';
import { useDispatch } from 'react-redux';

import { ProgramCompletionResponse } from '@iblai/iblai-api';
import {
  // @ts-ignore
  AccessCheckResponse,
  // @ts-ignore
  useCreateCatalogProgramSelfEnrollmentMutation,
  // @ts-ignore
  useLazyCheckAccessQuery,
  // @ts-ignore
  useLazyGetProgramCompletionQuery,
  // @ts-ignore
  useLazyGetUserEnrolledProgramsQuery,
} from '@iblai/iblai-js/data-layer';
import {
  isLoggedIn,
  setAccessCheckResponse,
  setDisplayMonetizationCheckoutModal,
  Tenant,
} from '@iblai/iblai-js/web-utils';

import { DefaultEmptyBox } from '@/components/default-empty-box';
import { DiscoverContentCard } from '@/components/discover-content-card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { config } from '@/lib/config';
import { usePersonnalizedCatalog } from '@/hooks/search/use-personnalized-catalog';
import { useGetProgramMetadataQuery, useUpdateProgramMetadataMutation } from '@/services/studio';
import { CustomProgramEnrollmentPlus } from '@/types/program';
import {
  getErrorPageUrl,
  getRandomCourseImage,
  getUserName,
  handleNotLoggedInAction,
} from '@/utils/helpers';
import { useTenantParam } from '@/hooks/use-tenant-param';
import { canMonetize, useCurrentTenant, useIsAdmin, useUserTenants } from '@/utils/localstorage';
import { useLearnerMode } from '@/hooks/use-learner-mode';
import { ProgramAbout } from './_components/program-about';

interface ProgramSettingsForm {
  subject: string;
  slug: string;
  tags: string[];
  level: string;
  topics: string[];
  description: string;
  display_price: string;
  start_date: string;
  end_date: string;
  enrollment_start: string;
  enrollment_end: string;
  language: string;
  credential: string;
  catalog_visibility: string;
  invitation_only: boolean;
  banner_image: string;
  card_image: string;
  promotion: string;
  social_team: string;
  social_channels: string;
}

function MultiValueInput({
  label,
  values,
  onChange,
  placeholder,
}: {
  label: string;
  values: string[];
  onChange: (values: string[]) => void;
  placeholder?: string;
}) {
  const [inputValue, setInputValue] = useState('');

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && inputValue.trim()) {
      e.preventDefault();
      if (!values.includes(inputValue.trim())) {
        onChange([...values, inputValue.trim()]);
      }
      setInputValue('');
    }
  };

  const handleRemove = (index: number) => {
    onChange(values.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-2">
      <label className="text-sm font-medium text-gray-700">{label}</label>
      <div className="mb-2 flex flex-wrap gap-2">
        {values.map((value, index) => (
          <span
            key={index}
            className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-2 py-1 text-sm text-amber-800"
          >
            {value}
            <button
              type="button"
              onClick={() => handleRemove(index)}
              className="text-amber-600 hover:text-amber-800"
              aria-label={`Remove ${value}`}
            >
              <X className="h-3 w-3" />
            </button>
          </span>
        ))}
      </div>
      <div className="flex gap-2">
        <input
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder || `Type and press Enter to add`}
          className="flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-transparent focus:ring-2 focus:ring-amber-500 focus:outline-none"
        />
        <button
          type="button"
          onClick={() => {
            if (inputValue.trim() && !values.includes(inputValue.trim())) {
              onChange([...values, inputValue.trim()]);
              setInputValue('');
            }
          }}
          className="rounded-md bg-amber-500 px-3 py-2 text-white transition-colors hover:bg-amber-600"
          aria-label={`Add ${label.toLowerCase()}`}
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

function ImageUrlInput({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  const [previewError, setPreviewError] = useState(false);

  // Reset during render (not in an effect) when the URL actually changes.
  // An effect would also fire on mount, and `error` can land before React
  // flushes passive effects — clobbering the fallback for an image that
  // fails immediately (cached 404, bad data URI).
  const [lastValue, setLastValue] = useState(value);
  if (value !== lastValue) {
    setLastValue(value);
    setPreviewError(false);
  }

  return (
    <div className="space-y-2">
      <label className="text-sm font-medium text-gray-700">{label}</label>
      <input
        type="url"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder || 'https://example.com/image.jpg'}
        className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-transparent focus:ring-2 focus:ring-amber-500 focus:outline-none"
      />
      {value && (
        <div className="relative mt-2 h-32 w-full overflow-hidden rounded-lg border border-gray-200 bg-gray-100">
          {!previewError ? (
            <Image
              src={value}
              alt={`${label} preview`}
              fill
              className="object-cover"
              onError={() => setPreviewError(true)}
            />
          ) : (
            <div className="flex h-full items-center justify-center text-gray-400">
              <div className="text-center">
                <ImageIcon className="mx-auto mb-1 h-8 w-8" />
                <span className="text-xs">Invalid image URL</span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// Same look as the course about page's About / Syllabus tabs.
const TAB_CLASS =
  'shrink-0 rounded-none border-b-2 border-transparent bg-transparent px-1 py-3 text-gray-500 shadow-none hover:border-gray-300 hover:text-gray-700 data-[state=active]:border-amber-500 data-[state=active]:bg-transparent data-[state=active]:text-amber-500 data-[state=active]:shadow-none';

const baseInputClasses =
  'w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent';

export default function ProgramDetailPage() {
  const router = useRouter();
  const params = useParams();
  const programId = decodeURIComponent(params.program_id as string);
  const tenant = useTenantParam();
  const dispatch = useDispatch();
  const isAdmin = useIsAdmin();
  const { isInstructorMode } = useLearnerMode();
  const { currentTenant } = useCurrentTenant();
  const { userTenants } = useUserTenants();
  const userIsLoggedIn = isLoggedIn();

  const { handleSearch } = usePersonnalizedCatalog({ isLoggedIn: userIsLoggedIn });
  const [getUserEnrolledPrograms, { isLoading: isEnrollmentLoading }] =
    useLazyGetUserEnrolledProgramsQuery();
  const [getProgramCompletion] = useLazyGetProgramCompletionQuery();
  const [
    createCatalogProgramSelfEnrollment,
    { isError: isEnrollmentError, isSuccess: isEnrollmentSuccess },
  ] = useCreateCatalogProgramSelfEnrollmentMutation();
  const [checkAccess] = useLazyCheckAccessQuery();
  const [updateProgramMetadata, { isLoading: isSavingSettings }] =
    useUpdateProgramMetadataMutation();

  const [program, setProgram] = useState<CustomProgramEnrollmentPlus | null>(null);
  const [loadingState, setLoadingState] = useState<'loading' | 'success' | 'failure'>('loading');
  const [enrollmentStatus, setEnrollmentStatus] = useState<boolean>(false);
  const [programCompletion, setProgramCompletion] = useState<ProgramCompletionResponse | null>(
    null,
  );
  const [hasMonetizationAccess, setHasMonetizationAccess] = useState<boolean>(true);
  // Tracks whether the monetization access check has settled, so the
  // `trigger_cta` auto-click effect waits for the correct CTA target before
  // firing (Enroll vs. Paywall depends on this).
  const [monetizationChecked, setMonetizationChecked] = useState<boolean>(false);
  const [accessCheckData, setAccessCheckData] = useState<AccessCheckResponse | null>(null);
  const [isEnrollmentSubmitting, setIsEnrollmentSubmitting] = useState(false);
  const [randomImage] = useState(() => getRandomCourseImage());
  const [programDetail, setProgramDetail] = useState<Record<string, any> | null>(null);
  const [programDetailLoading, setProgramDetailLoading] = useState<boolean>(false);

  const [settingsForm, setSettingsForm] = useState<ProgramSettingsForm>({
    subject: '',
    slug: '',
    tags: [],
    level: '',
    topics: [],
    description: '',
    display_price: '',
    start_date: '',
    end_date: '',
    enrollment_start: '',
    enrollment_end: '',
    language: '',
    credential: '',
    catalog_visibility: 'both',
    invitation_only: false,
    banner_image: '',
    card_image: '',
    promotion: '',
    social_team: '',
    social_channels: '',
  });

  // The catalog search names the tenant `platform`; the enrollment payloads
  // call it `platform_key`.
  const programTenant = program?.platform_key || (program as any)?.platform;
  // The metadata endpoints key programs by the edX org (`program-v1:<org>+<id>`),
  // not the tenant key.
  const programOrg =
    (program as any)?.platform_org ||
    program?.program_key?.match(/^program-v1:([^+]+)\+/)?.[1] ||
    (program as any)?.org ||
    programTenant ||
    tenant;
  const showSettings = !!program && programTenant === tenant && isAdmin && isInstructorMode;

  const {
    data: programMetadata,
    isLoading: isLoadingMetadata,
    refetch: refetchMetadata,
  } = useGetProgramMetadataQuery({ programId, org: programOrg }, { skip: !programId });

  useEffect(() => {
    if (programMetadata) {
      const metadata = programMetadata?.formData;
      setSettingsForm({
        subject: metadata.subject || '',
        slug: metadata.slug || '',
        tags: Array.isArray(metadata.tags) ? metadata.tags : [],
        level: metadata.level || '',
        topics: Array.isArray(metadata.topics) ? metadata.topics : [],
        description: metadata.description || '',
        display_price: metadata.display_price || '',
        start_date: metadata.start_date ? String(metadata.start_date).split('T')[0] : '',
        end_date: metadata.end_date ? String(metadata.end_date).split('T')[0] : '',
        enrollment_start: metadata.enrollment_start
          ? String(metadata.enrollment_start).split('T')[0]
          : '',
        enrollment_end: metadata.enrollment_end
          ? String(metadata.enrollment_end).split('T')[0]
          : '',
        language: metadata.language || '',
        credential: metadata.credential || '',
        catalog_visibility: metadata.catalog_visibility || 'both',
        invitation_only: metadata.invitation_only || false,
        banner_image: metadata.banner_image || '',
        card_image: metadata.card_image || '',
        promotion: typeof metadata.promotion === 'string' ? metadata.promotion : '',
        social_team: metadata.social_team || '',
        social_channels: Array.isArray(metadata.social_channels)
          ? metadata.social_channels.join(', ')
          : metadata.social_channels || '',
      });
    }
  }, [programMetadata]);

  const handleSettingsChange = (field: keyof ProgramSettingsForm, value: any) => {
    setSettingsForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSaveSettings = async () => {
    if (settingsForm.start_date && settingsForm.end_date) {
      if (new Date(settingsForm.end_date) < new Date(settingsForm.start_date)) {
        toast.error('End date must be after start date');
        return;
      }
    }
    if (settingsForm.enrollment_start && settingsForm.enrollment_end) {
      if (new Date(settingsForm.enrollment_end) < new Date(settingsForm.enrollment_start)) {
        toast.error('Enrollment end date must be after enrollment start date');
        return;
      }
    }

    try {
      const settings = {
        slug: settingsForm.slug || null,
        subject: settingsForm.subject || null,
        tags: settingsForm.tags.length > 0 ? settingsForm.tags : null,
        level: settingsForm.level || null,
        topics: settingsForm.topics.length > 0 ? settingsForm.topics : null,
        promotion: settingsForm.promotion || null,
        social_team: settingsForm.social_team || null,
        social_channels: settingsForm.social_channels || null,
        description: settingsForm.description || null,
        display_price: settingsForm.display_price || null,
        start_date: settingsForm.start_date || null,
        end_date: settingsForm.end_date || null,
        enrollment_start: settingsForm.enrollment_start || null,
        enrollment_end: settingsForm.enrollment_end || null,
        language: settingsForm.language || null,
        credential: settingsForm.credential || null,
        catalog_visibility: settingsForm.catalog_visibility || null,
        invitation_only: settingsForm.invitation_only,
        banner_image: settingsForm.banner_image || null,
        card_image: settingsForm.card_image || null,
        platform_key: programOrg,
      };

      await updateProgramMetadata({ programId, org: programOrg, settings }).unwrap();
      refetchMetadata();
      toast.success('Program settings saved successfully');
    } catch (error) {
      console.error('Error saving program settings:', error);
      toast.error('Failed to save program settings');
    }
  };

  const triggerNotLoggedInAction = () => handleNotLoggedInAction(tenant);

  const dispatchPaywall = () => {
    dispatch(setDisplayMonetizationCheckoutModal(true));
    /* dispatch(
        setAdvancedDisplayMonetizationCheckoutModal({
          showModal: true,
          paywallClosable: true,
          onClosePayload: MONETIZATION_CLOSE_PAYLOAD.redirect_402,
        }),
      ); */
  };

  const handleOpenMonetizationCheckoutModal = () => {
    if (accessCheckData) {
      dispatchPaywall();
    }
  };

  const handleCheckMonetizationAccess = async (programKey: string) => {
    if (!canMonetize(currentTenant as Tenant, userTenants as Tenant[])) {
      setHasMonetizationAccess(true);
      setMonetizationChecked(true);
      return;
    }
    try {
      const result = await checkAccess({
        item_type: 'program',
        item_id: programKey,
        platform_key: tenant,
      });
      const data = (result?.data ?? (result as any)?.error?.data) as
        | AccessCheckResponse
        | undefined;
      const accessGranted = !!data?.has_access;
      setHasMonetizationAccess(accessGranted);
      dispatch(setAccessCheckResponse(data));
      setAccessCheckData(data ?? null);
    } catch (error) {
      console.error('Error checking access:', error);
    } finally {
      setMonetizationChecked(true);
    }
  };

  const handleEnrollIntoProgram = async () => {
    if (isEnrollmentSubmitting || !program) return;
    try {
      setIsEnrollmentSubmitting(true);
      await createCatalogProgramSelfEnrollment([
        {
          requestBody: {
            program_key: program.program_key || '',
            username: getUserName(),
            active: true,
            ended: null,
          },
        },
      ]);
      if (isEnrollmentError) {
        throw new Error('Failed to enroll into program');
      }
      toast.success('Enrolled into program successfully');
      setEnrollmentStatus(true);
      setTimeout(() => setIsEnrollmentSubmitting(false), 500);
    } catch (error) {
      console.error('Failed to enroll into program:', error);
      toast.error('Failed to enroll into program');
      setIsEnrollmentSubmitting(false);
    }
  };

  const handleFetchEnrollmentStatus = async () => {
    try {
      const response = await getUserEnrolledPrograms([{ username: getUserName(), programId }]);
      setEnrollmentStatus(
        Array.isArray(response.data) &&
          response.data.findIndex((pre: any) => pre.active && pre?.program_id === programId) !== -1,
      );
    } catch (error) {
      console.error('Failed to fetch program enrollment status:', error);
      setEnrollmentStatus(false);
    }
  };

  const handleFetchCompletion = async (programKey: string) => {
    try {
      const response = await getProgramCompletion([{ programKey, username: getUserName() }]);
      setProgramCompletion(response.data as ProgramCompletionResponse);
    } catch (error) {
      console.error('Failed to fetch program completion:', error);
      setProgramCompletion(null);
    }
  };

  const handleProgramDetailFetch = async (programInfo: CustomProgramEnrollmentPlus) => {
    try {
      setProgramDetailLoading(true);
      setProgramDetail(null);
      const response = await handleSearch({
        username: getUserName(),
        content: ['programs'],
        programId: programInfo.program_id,
        returnItems: true,
        tenant: (programInfo as any)?.platform || programInfo?.platform_key || tenant,
      });
      if (
        response?.data?.results &&
        Array.isArray(response.data.results) &&
        response.data.results.length > 0
      ) {
        // The catalog-search endpoint wraps each result as `{ type, data }`,
        // while the personalized-search endpoint returns the program flat —
        // unwrap when needed so we always read from the program payload.
        const allCourses = response.data.results.reduce((acc: any[], p: any) => {
          const programPayload = p?.type && p?.data ? p.data : p;
          if (programPayload?.courses && Array.isArray(programPayload.courses)) {
            return [...acc, ...programPayload.courses];
          }
          return acc;
        }, []);

        const uniqueCourses = allCourses.filter(
          (course: any, index: number, self: any) =>
            index === self.findIndex((c: any) => c.course?.course_id === course.course?.course_id),
        );

        const programCourses = uniqueCourses.map((course: any) => ({
          ...course,
          course: {
            ...course?.course,
            edx_data: {
              ...course?.course?.edx_data,
              course_image_asset_path: course?.course?.edx_data?.course_image_asset_path
                ? config.urls.lms() + course?.course?.edx_data?.course_image_asset_path
                : getRandomCourseImage(),
            },
          },
        }));

        setProgramDetail({ ...programInfo, courses: programCourses });
      }
    } catch (error) {
      console.error('Failed to fetch program details:', error);
      toast.error('Error fetching program details');
    } finally {
      setProgramDetailLoading(false);
    }
  };

  useEffect(() => {
    if (!programId) return;
    let cancelled = false;
    const fetchProgram = async () => {
      setLoadingState('loading');
      try {
        const response = await handleSearch({
          username: getUserName(),
          content: ['programs'],
          programId,
          returnItems: true,
          tenant,
        });
        const rawResult = response?.data?.results?.[0];
        // Catalog search wraps the program in `{ type, data: { ..., data: <metadata> } }`,
        // so unwrap to the program payload and surface the nested metadata via the
        // `program_metadata` key the page expects.
        const normalized =
          rawResult?.type && rawResult?.data
            ? {
                ...rawResult.data,
                program_metadata: rawResult.data.program_metadata ?? rawResult.data.data,
              }
            : rawResult;
        if (cancelled) return;
        if (normalized) {
          setProgram(normalized as CustomProgramEnrollmentPlus);
          setLoadingState('success');
        } else {
          setLoadingState('failure');
          router.push(getErrorPageUrl(403, tenant));
        }
      } catch (error) {
        console.error('Failed to fetch program:', error);
        if (cancelled) return;
        setLoadingState('failure');
        router.push(getErrorPageUrl(403, tenant));
      }
    };
    fetchProgram();
    return () => {
      cancelled = true;
    };
  }, [programId]);

  useEffect(() => {
    if (program) {
      handleFetchEnrollmentStatus();
      handleProgramDetailFetch(program);
      if (program.program_key) {
        handleCheckMonetizationAccess(program.program_key);
        handleFetchCompletion(program.program_key);
      }
    }
  }, [program?.program_id]);

  const cardImage = program?.program_metadata?.card_image
    ? String(program.program_metadata.card_image).startsWith('http')
      ? program.program_metadata.card_image
      : config.urls.lms() + program.program_metadata.card_image
    : randomImage;

  const showCta =
    !hasMonetizationAccess || (!enrollmentStatus && !isEnrollmentSuccess && !isEnrollmentLoading);
  const ctaLabel = !hasMonetizationAccess
    ? 'Purchase Now'
    : isEnrollmentSubmitting
      ? 'Enrolling...'
      : 'Enroll Now';
  const ctaAction = !userIsLoggedIn
    ? triggerNotLoggedInAction
    : hasMonetizationAccess
      ? handleEnrollIntoProgram
      : handleOpenMonetizationCheckoutModal;

  // Auto-fire the CTA when the user returns from auth with `?trigger_cta=1`.
  // Waits for the program payload AND the monetization check so the resolved
  // `ctaAction` is correct (Enroll vs. Paywall). Strips the param afterwards
  // so a refresh doesn't re-trigger.
  const searchParams = useSearchParams();
  const ctaAutoTriggeredRef = useRef(false);

  useEffect(() => {
    if (ctaAutoTriggeredRef.current) return;
    if (searchParams.get('trigger_cta') !== '1') return;
    if (!userIsLoggedIn) return;
    if (loadingState !== 'success') return;
    if (!monetizationChecked) return;
    if (!showCta || isEnrollmentSubmitting) return;

    ctaAutoTriggeredRef.current = true;
    const url = new URL(window.location.href);
    url.searchParams.delete('trigger_cta');
    window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
    ctaAction();
  }, [
    searchParams,
    userIsLoggedIn,
    loadingState,
    monetizationChecked,
    showCta,
    isEnrollmentSubmitting,
    ctaAction,
  ]);

  const metadata = program?.program_metadata as any;
  // Admins see the metadata they edit, fresh after a save; everyone else gets
  // what the catalog search carried.
  const details: Record<string, any> = {
    ...(metadata ?? {}),
    ...(programMetadata?.formData ?? {}),
  };
  const programCourseCount: number | undefined = programDetailLoading
    ? undefined
    : (programDetail?.courses?.length ?? 0);
  const sidebarFacts = [
    { key: 'price', icon: DollarSign, value: details.display_price },
    { key: 'language', icon: Globe, value: details.language },
    { key: 'level', icon: BarChart3, value: details.level },
    {
      key: 'start',
      icon: Calendar,
      value: details.start_date ? dayjs(details.start_date).format('MMM D, YYYY') : '',
    },
    {
      key: 'end',
      icon: CalendarCheck,
      value: details.end_date ? `Ends ${dayjs(details.end_date).format('MMM D, YYYY')}` : '',
    },
    {
      key: 'enroll-by',
      icon: CalendarClock,
      value: details.enrollment_end
        ? `Enroll by ${dayjs(details.enrollment_end).format('MMM D, YYYY')}`
        : '',
    },
    { key: 'credential', icon: Award, value: details.credential },
    {
      key: 'courses',
      icon: BookOpen,
      value: programCourseCount
        ? `${programCourseCount} ${programCourseCount === 1 ? 'course' : 'courses'}`
        : '',
    },
  ].filter((fact) => typeof fact.value === 'string' && fact.value);

  if (loadingState !== 'success' || !program) {
    return (
      <div className="flex flex-1 items-center justify-center" data-testid="program-page-loading">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-amber-500 border-t-transparent"></div>
      </div>
    );
  }

  // Courses render as catalog-style content boxes and are always
  // clickable — access gating (purchase etc.) applies to the program CTA,
  // never to browsing the course list.
  const renderCoursesList = () =>
    programDetailLoading ? (
      <div
        className="flex items-center justify-center rounded-lg border border-gray-200 bg-white py-12"
        data-testid="courses-loading"
      >
        <Loader2 className="h-8 w-8 animate-spin text-amber-500" aria-label="Loading courses" />
      </div>
    ) : (
      <div className="rounded-lg border border-gray-200 bg-white p-6">
        <h2 className="mb-4 text-lg font-medium text-gray-800">Courses</h2>
        {(!programDetail?.courses || programDetail?.courses?.length === 0) && (
          <DefaultEmptyBox message="No courses found under this program." className="w-full" />
        )}
        {programDetail?.courses?.length > 0 && (
          <div className="grid grid-cols-1 gap-4 min-[450px]:grid-cols-2 lg:grid-cols-3">
            {programDetail?.courses?.map((course: any, index: number) => (
              <div key={course?.course.id} data-testid={`course-card-${index}`}>
                <DiscoverContentCard
                  content={{
                    id: course?.course?.course_id,
                    title: course?.course?.name || '',
                    contentType: 'course',
                    image: course?.course?.edx_data?.course_image_asset_path || '',
                    url: '',
                  }}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    );

  return (
    <Tabs defaultValue="about" className="flex flex-1 overflow-hidden" data-testid="program-tabs">
      <div
        className="flex-1 overflow-y-auto"
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
      >
        <style jsx>{`
          div::-webkit-scrollbar {
            display: none;
          }
        `}</style>
        {/* The program title lives in the navbar's left cluster; the tab bar
            matches the course about page's. */}
        <div className="border-b border-gray-200">
          <div className="px-6">
            <TabsList
              className="h-auto w-full justify-start gap-8 overflow-x-auto rounded-none bg-transparent p-0 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              data-testid="program-tabs-list"
            >
              <TabsTrigger value="about" className={TAB_CLASS} data-testid="about-tab">
                About
              </TabsTrigger>
              <TabsTrigger value="courses" className={TAB_CLASS} data-testid="courses-tab">
                Courses
              </TabsTrigger>
              {showSettings && (
                <TabsTrigger value="settings" className={TAB_CLASS} data-testid="settings-tab">
                  Settings
                </TabsTrigger>
              )}
            </TabsList>
          </div>
        </div>

        <div className="w-full bg-amber-50 p-6" style={{ minHeight: 'calc(100% - 49px)' }}>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {/* Sidebar first in the DOM so mobile reading and tab order match the
                layout; md:order-* puts the content column left from tablet up. */}
            <div className="md:order-2 md:col-span-1">
              <div className="sticky top-0 space-y-6" data-testid="program-sidebar">
                <div className="relative flex aspect-video items-center justify-center overflow-hidden rounded-lg border border-gray-200 bg-white">
                  <Image
                    src={cardImage}
                    alt={program.name || ''}
                    fill
                    className="object-cover"
                    data-testid="program-page-card-image"
                    onError={(e) => {
                      e.currentTarget.src = randomImage;
                    }}
                  />
                </div>

                {showCta && (
                  <button
                    onClick={ctaAction}
                    disabled={isEnrollmentSubmitting}
                    className="w-full rounded-md bg-gradient-to-r from-[var(--button-primary-gradient-from)] to-[var(--button-primary-gradient-to)] py-3 font-medium text-[var(--button-primary-text)] transition-opacity hover:opacity-[var(--button-primary-hover-opacity)] disabled:opacity-50"
                    data-testid="program-page-cta"
                  >
                    {ctaLabel}
                  </button>
                )}

                {!isEmpty(programCompletion) && (
                  <div className="space-y-2 rounded-lg border border-gray-200 bg-white p-4">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Progress</span>
                      <span className="font-medium text-gray-800">
                        {Math.round(programCompletion.completion_percentage || 0)}%
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-gray-200">
                      <div
                        className="h-2 rounded-full bg-amber-500"
                        style={{
                          width: `${programCompletion.completion_percentage || 0}%`,
                        }}
                      />
                    </div>
                  </div>
                )}

                {sidebarFacts.length > 0 && (
                  <div
                    className="space-y-4 rounded-lg border border-gray-200 bg-white p-4"
                    data-testid="program-page-facts"
                  >
                    {sidebarFacts.map(({ key, icon: Icon, value }) => (
                      <div key={key} className="flex items-center text-gray-600">
                        <Icon className="mr-3 h-5 w-5 shrink-0 text-amber-500" aria-hidden />
                        <span className="min-w-0 truncate">{value}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <div className="md:order-1 md:col-span-2" data-testid="program-detail-content">
              <TabsContent value="about" className="mt-0" data-testid="about-tab-content">
                <ProgramAbout details={details} />
              </TabsContent>
              <TabsContent value="courses" className="mt-0" data-testid="courses-tab-content">
                {renderCoursesList()}
              </TabsContent>
              {showSettings && (
                <TabsContent
                  value="settings"
                  className="mt-0 rounded-lg border border-gray-200 bg-white p-6"
                  data-testid="settings-tab-content"
                >
                  {isLoadingMetadata ? (
                    <div
                      className="flex items-center justify-center py-8"
                      data-testid="settings-loading"
                    >
                      <Loader2
                        className="h-8 w-8 animate-spin text-amber-500"
                        aria-label="Loading settings"
                      />
                    </div>
                  ) : (
                    <div className="space-y-6">
                      <fieldset className="space-y-4" data-testid="basic-information-section">
                        <legend className="w-full border-b border-gray-200 pb-2 text-sm font-semibold text-gray-800">
                          Basic Information
                        </legend>

                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                          <div className="space-y-2">
                            <label className="text-sm font-medium text-gray-700">Subject</label>
                            <input
                              type="text"
                              value={settingsForm.subject}
                              onChange={(e) => handleSettingsChange('subject', e.target.value)}
                              placeholder="e.g., Computer Science"
                              className={baseInputClasses}
                            />
                          </div>

                          <div className="space-y-2">
                            <label className="text-sm font-medium text-gray-700">URL Slug</label>
                            <input
                              type="text"
                              value={settingsForm.slug}
                              onChange={(e) => handleSettingsChange('slug', e.target.value)}
                              placeholder="e.g., my-program"
                              className={baseInputClasses}
                            />
                          </div>

                          <div className="space-y-2">
                            <label className="text-sm font-medium text-gray-700">Level</label>
                            <input
                              type="text"
                              value={settingsForm.level}
                              onChange={(e) => handleSettingsChange('level', e.target.value)}
                              placeholder="e.g., Beginner, Intermediate, Advanced"
                              className={baseInputClasses}
                            />
                          </div>

                          <div className="space-y-2">
                            <label className="text-sm font-medium text-gray-700">Language</label>
                            <input
                              type="text"
                              value={settingsForm.language}
                              onChange={(e) => handleSettingsChange('language', e.target.value)}
                              placeholder="e.g., en"
                              className={baseInputClasses}
                            />
                          </div>
                        </div>

                        <div className="space-y-2">
                          <label className="text-sm font-medium text-gray-700">Description</label>
                          <textarea
                            value={settingsForm.description}
                            onChange={(e) => handleSettingsChange('description', e.target.value)}
                            placeholder="Program description..."
                            rows={3}
                            className={baseInputClasses}
                          />
                        </div>

                        <MultiValueInput
                          label="Tags"
                          values={settingsForm.tags}
                          onChange={(values) => handleSettingsChange('tags', values)}
                          placeholder="Type a tag and press Enter"
                        />

                        <MultiValueInput
                          label="Topics"
                          values={settingsForm.topics}
                          onChange={(values) => handleSettingsChange('topics', values)}
                          placeholder="Type a topic and press Enter"
                        />
                      </fieldset>

                      <fieldset className="space-y-4" data-testid="pricing-dates-section">
                        <legend className="w-full border-b border-gray-200 pb-2 text-sm font-semibold text-gray-800">
                          Pricing & Dates
                        </legend>

                        <div className="space-y-2">
                          <label className="text-sm font-medium text-gray-700">Display Price</label>
                          <input
                            type="text"
                            value={settingsForm.display_price}
                            onChange={(e) => handleSettingsChange('display_price', e.target.value)}
                            placeholder="e.g., $99.00"
                            className={baseInputClasses}
                          />
                        </div>

                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                          <div className="space-y-2">
                            <label className="text-sm font-medium text-gray-700">Start Date</label>
                            <input
                              type="date"
                              value={settingsForm.start_date}
                              onChange={(e) => handleSettingsChange('start_date', e.target.value)}
                              max={settingsForm.end_date || undefined}
                              className={baseInputClasses}
                            />
                          </div>

                          <div className="space-y-2">
                            <label className="text-sm font-medium text-gray-700">End Date</label>
                            <input
                              type="date"
                              value={settingsForm.end_date}
                              onChange={(e) => handleSettingsChange('end_date', e.target.value)}
                              min={settingsForm.start_date || undefined}
                              className={baseInputClasses}
                            />
                          </div>

                          <div className="space-y-2">
                            <label className="text-sm font-medium text-gray-700">
                              Enrollment Start
                            </label>
                            <input
                              type="date"
                              value={settingsForm.enrollment_start}
                              onChange={(e) =>
                                handleSettingsChange('enrollment_start', e.target.value)
                              }
                              max={settingsForm.enrollment_end || undefined}
                              className={baseInputClasses}
                            />
                          </div>

                          <div className="space-y-2">
                            <label className="text-sm font-medium text-gray-700">
                              Enrollment End
                            </label>
                            <input
                              type="date"
                              value={settingsForm.enrollment_end}
                              onChange={(e) =>
                                handleSettingsChange('enrollment_end', e.target.value)
                              }
                              min={settingsForm.enrollment_start || undefined}
                              className={baseInputClasses}
                            />
                          </div>
                        </div>
                      </fieldset>

                      <fieldset className="space-y-4" data-testid="visibility-access-section">
                        <legend className="w-full border-b border-gray-200 pb-2 text-sm font-semibold text-gray-800">
                          Visibility & Access
                        </legend>

                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                          <div className="space-y-2">
                            <label className="text-sm font-medium text-gray-700">
                              Catalog Visibility
                            </label>
                            <Select
                              value={settingsForm.catalog_visibility}
                              onValueChange={(value) =>
                                handleSettingsChange('catalog_visibility', value)
                              }
                            >
                              <SelectTrigger className="w-full">
                                <SelectValue placeholder="Select visibility" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="both">Both</SelectItem>
                                <SelectItem value="about">About</SelectItem>
                                <SelectItem value="none">None</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>

                          <div className="space-y-2">
                            <label className="text-sm font-medium text-gray-700">
                              Invitation Only
                            </label>
                            <div className="flex items-center gap-2 pt-2">
                              <Switch
                                checked={settingsForm.invitation_only}
                                onCheckedChange={(checked) =>
                                  handleSettingsChange('invitation_only', checked)
                                }
                                className="data-[state=checked]:bg-amber-500"
                              />
                              <span className="text-sm text-gray-600">
                                {settingsForm.invitation_only ? 'Yes' : 'No'}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <label className="text-sm font-medium text-gray-700">Credential</label>
                          <input
                            type="text"
                            value={settingsForm.credential}
                            onChange={(e) => handleSettingsChange('credential', e.target.value)}
                            placeholder="Credential information"
                            className={baseInputClasses}
                          />
                        </div>
                      </fieldset>

                      <fieldset className="space-y-4" data-testid="images-section">
                        <legend className="w-full border-b border-gray-200 pb-2 text-sm font-semibold text-gray-800">
                          Images
                        </legend>

                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                          <ImageUrlInput
                            label="Banner Image URL"
                            value={settingsForm.banner_image}
                            onChange={(value) => handleSettingsChange('banner_image', value)}
                            placeholder="https://example.com/banner.jpg"
                          />

                          <ImageUrlInput
                            label="Card Image URL"
                            value={settingsForm.card_image}
                            onChange={(value) => handleSettingsChange('card_image', value)}
                            placeholder="https://example.com/card.jpg"
                          />
                        </div>
                      </fieldset>

                      <fieldset className="space-y-4" data-testid="social-promotion-section">
                        <legend className="w-full border-b border-gray-200 pb-2 text-sm font-semibold text-gray-800">
                          Social & Promotion
                        </legend>

                        <div className="space-y-2">
                          <label className="text-sm font-medium text-gray-700">Promotion</label>
                          <input
                            type="text"
                            value={settingsForm.promotion}
                            onChange={(e) => handleSettingsChange('promotion', e.target.value)}
                            placeholder="Promotion data"
                            className={baseInputClasses}
                          />
                        </div>

                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                          <div className="space-y-2">
                            <label className="text-sm font-medium text-gray-700">Social Team</label>
                            <input
                              type="text"
                              value={settingsForm.social_team}
                              onChange={(e) => handleSettingsChange('social_team', e.target.value)}
                              placeholder="Social team info"
                              className={baseInputClasses}
                            />
                          </div>

                          <div className="space-y-2">
                            <label className="text-sm font-medium text-gray-700">
                              Social Channels
                            </label>
                            <input
                              type="text"
                              value={settingsForm.social_channels}
                              onChange={(e) =>
                                handleSettingsChange('social_channels', e.target.value)
                              }
                              placeholder="Social channels"
                              className={baseInputClasses}
                            />
                          </div>
                        </div>
                      </fieldset>

                      <div className="border-t border-gray-200 pt-4">
                        <button
                          onClick={handleSaveSettings}
                          disabled={isSavingSettings}
                          className="flex w-full items-center justify-center gap-2 rounded-md bg-gradient-to-r from-[var(--button-primary-gradient-from)] to-[var(--button-primary-gradient-to)] px-4 py-2 text-sm font-medium text-[var(--button-primary-text)] transition-opacity hover:opacity-[var(--button-primary-hover-opacity)] disabled:opacity-50"
                          data-testid="save-settings-button"
                        >
                          {isSavingSettings ? (
                            <Loader2 className="h-4 w-4 animate-spin" aria-label="Saving" />
                          ) : (
                            <Save className="h-4 w-4" />
                          )}
                          Save Settings
                        </button>
                      </div>
                    </div>
                  )}
                </TabsContent>
              )}
            </div>
          </div>
        </div>
      </div>
    </Tabs>
  );
}
