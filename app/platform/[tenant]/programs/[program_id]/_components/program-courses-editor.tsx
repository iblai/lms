'use client';

import { useEffect, useMemo, useState } from 'react';
import { Loader2, Plus, RotateCcw, Save, Search, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { DefaultEmptyBox } from '@/components/default-empty-box';
import { DiscoverContentCard } from '@/components/discover-content-card';
import { useDebounce } from 'use-debounce';
import { useTenantMetadata } from '@iblai/iblai-js/web-utils';
import { useGetStudioProgramQuery, useUpdateStudioProgramMutation } from '@/services/studio';
import { useGlobalCatalogQuery } from '@/hooks/search/use-global-catalog';
import { useTenantParam } from '@/hooks/use-tenant-param';
import { AppLoader } from '@/components/app-loader';

const COURSE_KEY_PATTERN = /^course-v1:[^+\s]+\+[^+\s]+\+[^+\s]+$/;
const SEARCH_LIMIT = 20;

interface CourseOption {
  key: string;
  name: string;
}

interface ProgramCoursesEditorProps {
  programId: string;
  org: string;
  /** Names of the saved courses, from the program's search payload. */
  knownCourses?: { id: string; title: string }[];
  /** Runs after a save so the page can reload what learners see. */
  onSaved?: () => void;
}

function useCourseSearch(query: string, skip: boolean) {
  const tenant = useTenantParam();
  const { metadata, isLoading: metadataLoading } = useTenantMetadata({ org: tenant });
  const [debouncedQuery] = useDebounce(query.trim(), 300);
  // Same scope as the Discover catalog.
  const tenantScoped = !metadata?.skills_include_community_courses;

  const params = useMemo(
    () => ({
      content: ['courses'],
      limit: SEARCH_LIMIT,
      ...(tenantScoped && { tenant }),
      ...(debouncedQuery && { query: debouncedQuery }),
    }),
    [tenantScoped, tenant, debouncedQuery],
  );
  const { data, isLoading, isFetching } = useGlobalCatalogQuery({
    params,
    skip: skip || metadataLoading,
  });

  const courses = useMemo<CourseOption[]>(
    () =>
      ((data?.results ?? []) as unknown as { data?: { course_id?: string; name?: string } }[])
        .map((result) => result?.data)
        .filter((course): course is { course_id: string; name?: string } => !!course?.course_id)
        .map((course) => ({ key: course.course_id, name: course.name || course.course_id })),
    [data],
  );

  const settled = query.trim() === debouncedQuery && !isFetching;
  return { courses, loading: isLoading || !settled };
}

function AddCoursePicker({
  exclude,
  onAdd,
}: {
  exclude: string[];
  onAdd: (course: CourseOption) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const { courses, loading } = useCourseSearch(query, !open);
  const matches = courses.filter((course) => !exclude.includes(course.key));
  // Studio takes any course ID, including courses the search index does not list yet.
  const typedKey =
    COURSE_KEY_PATTERN.test(query.trim()) &&
    !exclude.includes(query.trim()) &&
    !courses.some((course) => course.key === query.trim())
      ? query.trim()
      : null;

  const add = (course: CourseOption) => {
    onAdd(course);
    setQuery('');
    setOpen(false);
  };

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setQuery('');
      }}
    >
      <PopoverTrigger asChild>
        <Button
          type="button"
          size="sm"
          className="bg-gradient-to-r from-[var(--button-primary-gradient-from)] to-[var(--button-primary-gradient-to)] text-[var(--button-primary-text)] transition-opacity hover:opacity-[var(--button-primary-hover-opacity)]"
        >
          <Plus className="mr-1 h-4 w-4" aria-hidden />
          Add Course
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        collisionPadding={16}
        className="w-[22rem] max-w-[calc(100vw-2rem)] bg-white p-0"
      >
        <div className="flex items-center gap-2 border-b border-gray-200 px-3">
          <Search className="h-4 w-4 shrink-0 text-gray-400" aria-hidden />
          <input
            autoFocus
            aria-label="Search courses to add"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== 'Enter') return;
              event.preventDefault();
              if (typedKey) add({ key: typedKey, name: typedKey });
              else if (!loading && matches.length === 1) add(matches[0]);
            }}
            placeholder="Search by name or course ID"
            className="h-10 w-full bg-transparent text-sm outline-none placeholder:text-gray-400"
          />
        </div>
        <ul className="max-h-72 overflow-y-auto p-1" role="listbox" aria-label="Courses to add">
          {typedKey && (
            <li>
              <button
                type="button"
                role="option"
                aria-selected={false}
                onClick={() => add({ key: typedKey, name: typedKey })}
                className="flex w-full flex-col rounded px-2 py-2 text-left text-sm hover:bg-gray-100"
              >
                <span className="text-gray-800">Add this course ID</span>
                <span className="truncate font-mono text-xs text-gray-500">{typedKey}</span>
              </button>
            </li>
          )}
          {matches.map((course) => (
            <li key={course.key}>
              <button
                type="button"
                role="option"
                aria-selected={false}
                onClick={() => add(course)}
                className="flex w-full flex-col rounded px-2 py-2 text-left text-sm hover:bg-gray-100"
              >
                <span className="truncate text-gray-800">{course.name}</span>
                <span className="truncate font-mono text-xs text-gray-500">{course.key}</span>
              </button>
            </li>
          ))}
          {!typedKey && loading && matches.length === 0 && (
            <li className="flex justify-center px-2 py-6" data-testid="course-search-loading">
              <Loader2
                className="h-5 w-5 animate-spin text-gray-400"
                aria-label="Searching courses"
              />
            </li>
          )}
          {!typedKey && !loading && matches.length === 0 && (
            <li className="px-2 py-6 text-center text-sm text-gray-500">
              No courses match. Paste a full course ID (course-v1:ORG+NUM+RUN) to add it.
            </li>
          )}
        </ul>
      </PopoverContent>
    </Popover>
  );
}

/**
 * Studio's "Courses" box for a program: the course IDs it bundles, edited and
 * saved together the way Studio's program page does.
 */
export function ProgramCoursesEditor({
  programId,
  org,
  knownCourses,
  onSaved,
}: ProgramCoursesEditorProps) {
  const {
    data: program,
    isLoading,
    isError,
  } = useGetStudioProgramQuery({ programId, org }, { skip: !programId || !org });
  const [updateProgram, { isLoading: saving }] = useUpdateStudioProgramMutation();
  const [courseList, setCourseList] = useState<string[]>([]);

  const savedList = useMemo(() => program?.course_list ?? [], [program]);
  useEffect(() => setCourseList(savedList), [savedList]);

  const [pickedNames, setPickedNames] = useState<Record<string, string>>({});
  const nameOf = (courseKey: string) =>
    pickedNames[courseKey] ?? knownCourses?.find((course) => course.id === courseKey)?.title;

  const dirty =
    courseList.length !== savedList.length ||
    courseList.some((courseKey, index) => courseKey !== savedList[index]);

  const handleSave = async () => {
    if (!program || saving) return;
    try {
      await updateProgram({ ...program, course_list: courseList }).unwrap();
      toast.success('Program courses saved.');
      onSaved?.();
    } catch (error) {
      console.error('Failed to save the program courses:', error);
      toast.error('Could not save the program courses. Please try again.');
    }
  };

  if (isLoading) {
    return (
      <div
        className="flex items-center justify-center rounded-lg border border-gray-200 bg-white py-12"
        data-testid="program-courses-editor-loading"
        role="status"
        aria-label="Loading courses"
      >
        <div aria-hidden="true">
          <AppLoader className="h-auto" />
        </div>
      </div>
    );
  }

  if (isError || !program) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white p-6">
        <DefaultEmptyBox
          message="We couldn't load this program's courses. Please reload the page to try again."
          className="w-full"
        />
      </div>
    );
  }

  return (
    <div
      className="rounded-xl border border-gray-200 bg-white p-6"
      data-testid="program-courses-editor"
    >
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-gray-900">Courses</h2>
          <p className="text-sm text-gray-500">Choose the courses learners take in this program.</p>
        </div>
        <AddCoursePicker
          exclude={courseList}
          onAdd={(course) => {
            if (course.name !== course.key) {
              setPickedNames((previous) => ({ ...previous, [course.key]: course.name }));
            }
            setCourseList((previous) => [...previous, course.key]);
          }}
        />
      </div>

      {courseList.length === 0 ? (
        <DefaultEmptyBox message="No courses in this program yet." className="w-full" />
      ) : (
        <ol
          className="grid grid-cols-1 gap-4 min-[450px]:grid-cols-2 lg:grid-cols-3"
          aria-label="Program courses"
        >
          {courseList.map((courseKey) => {
            const name = nameOf(courseKey) ?? courseKey;
            return (
              <li key={courseKey} className="relative">
                <DiscoverContentCard
                  content={{
                    id: courseKey,
                    title: name,
                    contentType: 'course',
                    image: '',
                    imageCourseId: courseKey,
                    url: '',
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label={`Remove ${name}`}
                  title="Remove from program"
                  onClick={() =>
                    setCourseList((previous) => previous.filter((entry) => entry !== courseKey))
                  }
                  className="absolute top-2 right-2 z-10 h-8 w-8 rounded-full border-gray-200 bg-white text-gray-600 shadow-sm hover:bg-gray-50 hover:text-red-600"
                >
                  <X className="h-4 w-4" />
                </Button>
              </li>
            );
          })}
        </ol>
      )}

      {dirty && (
        <div className="mt-6 flex flex-wrap items-center justify-end gap-2 border-t border-gray-200 pt-4">
          <p className="mr-auto text-sm text-gray-500">
            Your changes take effect once you save them.
          </p>
          <Button
            type="button"
            variant="outline"
            onClick={() => setCourseList(savedList)}
            disabled={saving}
          >
            <RotateCcw className="mr-2 h-4 w-4" />
            Discard Changes
          </Button>
          <Button
            type="button"
            onClick={() => void handleSave()}
            disabled={saving}
            className="bg-gradient-to-r from-[var(--button-primary-gradient-from)] to-[var(--button-primary-gradient-to)] text-[var(--button-primary-text)] transition-opacity hover:opacity-[var(--button-primary-hover-opacity)]"
          >
            {saving ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Save className="mr-2 h-4 w-4" />
            )}
            Save Changes
          </Button>
        </div>
      )}
    </div>
  );
}
