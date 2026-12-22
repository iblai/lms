'use client';

import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Award,
  BarChart3,
  Calendar,
  CalendarCheck,
  CalendarClock,
  Clock,
  DollarSign,
  Gauge,
  Globe,
  Timer,
} from 'lucide-react';
import isEmpty from 'lodash/isEmpty';
import { DefaultEmptyBox } from '@/components/default-empty-box';
import { getRandomCourseImage, resolveLmsAssetUrl } from '@/utils/helpers';
import { config } from '@/lib/config';
import dayjs from 'dayjs';
import duration from 'dayjs/plugin/duration';
import { SkeletonCourseAccessBtn } from '@/components/skeleton-course-access-btn';
import { useCourseDetailContext } from '@/hooks/courses/course-detail-context';
import { ACCESS_COURSE_LABEL } from '@/hooks/courses/use-course-detail';
import { usePurchaseReturn } from '@/hooks/use-purchase-return';
import { paywallPrice } from '@/utils/monetization';
import { useChatState } from '@/components/chat-button';
import { AboutTab } from './_components/about-tab';
import { SyllabusTab } from './_components/syllabus-tab';
import { CoursePreviewMedia } from './_components/course-preview-media';
import { ContentHero, type ContentHeroFact } from '@/components/content-hero';
import { TOUR_TARGET } from '@/components/product-tour/tour-targets';

dayjs.extend(duration);

const TAB_CLASS = 'shrink-0 border-b-2 px-1 py-3 font-medium whitespace-nowrap';

const asText = (value: unknown) => (typeof value === 'string' ? value.trim() : '');
const formatDate = (value: unknown) =>
  asText(value) ? dayjs(value as string).format('MMM D, YYYY') : '';
const isUpcoming = (value: unknown) => {
  const time = asText(value) ? new Date(value as string).getTime() : NaN;
  return !Number.isNaN(time) && time > Date.now();
};

export default function CourseDetailsPage() {
  const { setCourseMentor, setMentorSidebarHidden } = useChatState();

  const {
    handleFetchCourseSyllabus,
    handleOpenLesson,
    course,
    courseOutline,
    courseEligibility,
    courseOutlineLoading,
    courseEligibilityLoading,
    courseEligibilityFetched,
    courseButtonActionLoading,
    courseInfoLoadingState,
    monetizationAccess,
    monetizationEnabled,
    userLoggedIn,
  } = useCourseDetailContext();

  const [randomCourseImage] = useState(() => getRandomCourseImage());

  usePurchaseReturn({
    itemName: course?.title || course?.display_name,
    accessChecked: courseEligibilityFetched,
    access: monetizationAccess,
  });

  // When the user is sent back from the auth SPA after clicking the CTA while
  // anonymous, `?trigger_cta=1` is appended to the URL. Once the page and
  // eligibility have loaded — and the user is actually authenticated — fire
  // the CTA action automatically, then strip the param so a refresh doesn't
  // re-trigger it.
  const searchParams = useSearchParams();
  const ctaAutoTriggeredRef = useRef(false);

  useEffect(() => {
    if (ctaAutoTriggeredRef.current) return;
    if (searchParams.get('trigger_cta') !== '1') return;
    if (!userLoggedIn) return;
    if (courseInfoLoadingState !== 'successful') return;
    // Wait until `handleFetchCourseEligibilityInfo` has actually settled —
    // `courseEligibilityLoading` is `false` both before and after the fetch,
    // so we need the positive `courseEligibilityFetched` signal to know the
    // resolved CTA reflects the real eligibility.
    if (!courseEligibilityFetched) return;
    if (courseEligibilityLoading || courseButtonActionLoading) return;
    if (!courseEligibility?.btn_action || courseEligibility.disabled) return;

    ctaAutoTriggeredRef.current = true;
    const url = new URL(window.location.href);
    url.searchParams.delete('trigger_cta');
    window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
    courseEligibility.btn_action();
  }, [
    searchParams,
    userLoggedIn,
    courseInfoLoadingState,
    courseEligibilityFetched,
    courseEligibilityLoading,
    courseButtonActionLoading,
    courseEligibility,
  ]);

  // Course info is fetched once by `CourseDetailProvider` in the layout; the
  // page only reacts to the resulting `course` to wire up the mentor + syllabus.
  useEffect(() => {
    if (!isEmpty(course)) {
      if (!course?.mentor_hidden) {
        setCourseMentor(course?.mentor_uuid || null);
      } else {
        setMentorSidebarHidden(true);
      }
      handleFetchCourseSyllabus();
      // Eligibility + monetization-access is now driven internally by
      // `useCourseDetail` once `course` arrives — no manual trigger needed.
    }
  }, [course]);

  const [activeTab, setActiveTab] = useState<'about' | 'syllabus'>('about');
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({});

  // Add a function to toggle section expansion
  const toggleSection = (index: number | string) => {
    setExpandedSections((prev) => ({
      ...prev,
      [index]: !prev[index],
    }));
  };

  const facts: ContentHeroFact[] = course
    ? (
        [
          {
            key: 'pacing',
            icon: Gauge,
            label: 'Pacing',
            value:
              typeof course.self_paced === 'boolean'
                ? course.self_paced
                  ? 'Self-paced'
                  : 'Instructor-paced'
                : '',
          },
          {
            key: 'price',
            icon: DollarSign,
            label: 'Price',
            // A course a tenant sells through its paywall is not sold at its edX price,
            // so on such a tenant the price waits for the access check to answer.
            value:
              monetizationEnabled && !courseEligibilityFetched
                ? ''
                : (paywallPrice(monetizationAccess) ?? asText(course.course_price)),
          },
          { key: 'level', icon: BarChart3, label: 'Level', value: asText((course as any).level) },
          { key: 'language', icon: Globe, label: 'Language', value: asText(course.language) },
          { key: 'duration', icon: Clock, label: 'Duration', value: asText(course.duration) },
          { key: 'effort', icon: Timer, label: 'Effort', value: asText(course.effort) },
          { key: 'start', icon: Calendar, label: 'Starts', value: formatDate(course.start_date) },
          { key: 'end', icon: CalendarCheck, label: 'Ends', value: formatDate(course.end_date) },
          {
            key: 'enroll-by',
            icon: CalendarClock,
            label: 'Enroll by',
            value: formatDate(course.enrollment_end),
          },
          {
            key: 'credential',
            icon: Award,
            label: 'Credential',
            value: asText((course as any).credential),
          },
        ] as ContentHeroFact[]
      ).filter((fact) => fact.value)
    : [];

  const actionNote = !course
    ? undefined
    : isUpcoming(course.enrollment_end)
      ? `Enroll by ${formatDate(course.enrollment_end)}`
      : isUpcoming(course.start_date)
        ? `Starts ${formatDate(course.start_date)}`
        : undefined;

  return (
    <>
      {(courseInfoLoadingState === 'not-started' || courseInfoLoadingState === 'loading') && (
        <div className="flex flex-1 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-amber-500 border-t-transparent"></div>
        </div>
      )}

      {courseInfoLoadingState === 'failure' && !course && (
        <DefaultEmptyBox message="No course data found." />
      )}

      {courseInfoLoadingState === 'successful' && course && (
        <div
          className="flex flex-1 overflow-hidden"
          data-tour-page={
            courseEligibilityFetched && !courseEligibilityLoading && !courseButtonActionLoading
              ? 'about'
              : undefined
          }
        >
          <div
            className="flex-1 overflow-y-auto bg-gray-50"
            style={{
              scrollbarWidth: 'none',
              msOverflowStyle: 'none',
            }}
          >
            <style jsx>{`
              div::-webkit-scrollbar {
                display: none;
              }
            `}</style>
            <ContentHero
              testIdPrefix="course"
              eyebrow={`Course${asText((course as any).subject) ? ` · ${asText((course as any).subject)}` : ''}`}
              title={course.title || course.display_name || ''}
              description={asText(course.short_description) || asText(course.subtitle)}
              media={
                <CoursePreviewMedia
                  title={course.title}
                  imageSrc={`${config.urls.lms()}${course.course_image_asset_path}`}
                  fallbackImageSrc={randomCourseImage}
                  introVideo={course.intro_video}
                />
              }
              action={
                courseEligibilityLoading || courseButtonActionLoading ? (
                  <div className="w-56">
                    <SkeletonCourseAccessBtn />
                  </div>
                ) : (
                  <button
                    onClick={courseEligibility.btn_action}
                    className="rounded-md bg-gradient-to-r from-[var(--button-primary-gradient-from)] to-[var(--button-primary-gradient-to)] px-8 py-3 font-medium text-[var(--button-primary-text)] shadow-sm transition-opacity hover:opacity-[var(--button-primary-hover-opacity)] disabled:opacity-50"
                    disabled={courseEligibility.disabled}
                    data-testid="course-page-cta"
                    data-tour={TOUR_TARGET.courseCta}
                    data-has-access={courseEligibility.btn_label === ACCESS_COURSE_LABEL}
                    data-enrolls={!!courseEligibility.enrolls}
                  >
                    {courseEligibility.btn_label}
                  </button>
                )
              }
              actionNote={actionNote}
              facts={facts}
              backgroundImage={
                asText(course.banner_image_asset_path)
                  ? resolveLmsAssetUrl(course.banner_image_asset_path)
                  : undefined
              }
            />

            <div className="sticky top-0 z-10 border-b border-gray-200 bg-white">
              <div className="flex gap-8 overflow-x-auto px-6 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {(['about', 'syllabus'] as const).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    aria-pressed={activeTab === tab}
                    data-tour={
                      tab === 'about' ? TOUR_TARGET.courseAbout : TOUR_TARGET.courseSyllabus
                    }
                    className={`${TAB_CLASS} ${
                      activeTab === tab
                        ? 'border-amber-500 text-amber-500'
                        : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700'
                    }`}
                  >
                    {tab === 'about' ? 'About' : 'Syllabus'}
                  </button>
                ))}
              </div>
            </div>

            <div className="w-full px-6 py-8">
              {activeTab === 'about' && <AboutTab course={course} />}

              {activeTab === 'syllabus' && (
                <SyllabusTab
                  courseOutline={courseOutline}
                  courseOutlineLoading={courseOutlineLoading}
                  expandedSections={expandedSections}
                  toggleSection={toggleSection}
                  handleOpenLesson={handleOpenLesson}
                />
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
