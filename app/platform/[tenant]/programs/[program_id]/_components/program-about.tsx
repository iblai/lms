'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { useCourseCardImage } from '@/hooks/courses/use-course-card-image';
import { AppLoader } from '@/components/app-loader';

const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '');
const list = (value: unknown) =>
  Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === 'string') : [];

export interface ProgramAboutCourse {
  id: string;
  title: string;
  href: string;
}

/** The course's catalog artwork, looked up the way the Discover cards do. */
function CourseThumbnail({ courseId, fallback }: { courseId: string; fallback: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const { image, isPending } = useCourseCardImage(courseId, ref);
  const [failed, setFailed] = useState(false);
  const src = !failed && image ? image : fallback;

  return (
    <span
      ref={ref}
      className="relative hidden aspect-video w-24 shrink-0 overflow-hidden rounded-md bg-gray-100 sm:block"
    >
      {isPending ? (
        <span className="absolute inset-0 animate-pulse bg-gray-200" />
      ) : (
        src && (
          <Image
            src={src}
            alt=""
            fill
            unoptimized
            className="object-cover"
            onError={() => setFailed(true)}
          />
        )
      )}
    </span>
  );
}

interface ProgramAboutProps {
  details: Record<string, unknown>;
  courses?: ProgramAboutCourse[];
  coursesLoading?: boolean;
  fallbackImage?: string;
  onViewCourses?: () => void;
}

/**
 * Everything a prospective learner reads about the program: its description,
 * the skills it covers and its course series. The banner and key facts sit in
 * the page hero.
 */
export function ProgramAbout({
  details,
  courses = [],
  coursesLoading = false,
  fallbackImage = '',
  onViewCourses,
}: ProgramAboutProps) {
  const description = text(details.description);
  const subject = text(details.subject);
  const topics = list(details.topics);
  const tags = list(details.tags);

  return (
    <div className="space-y-6" data-testid="program-about">
      <section className="rounded-xl border border-gray-200 bg-white p-6">
        <h2 className="text-xl font-semibold text-gray-900">About this program</h2>
        {subject && <p className="mt-1 text-sm font-medium text-amber-700">{subject}</p>}
        {description ? (
          <p className="mt-4 leading-relaxed whitespace-pre-line text-gray-700">{description}</p>
        ) : (
          <p className="mt-4 text-sm text-gray-500 italic">No description available.</p>
        )}
      </section>

      {(topics.length > 0 || tags.length > 0) && (
        <section
          className="rounded-xl border border-gray-200 bg-white p-6"
          data-testid="program-chips"
        >
          {topics.length > 0 && (
            <>
              <h2 className="text-xl font-semibold text-gray-900">Skills you&apos;ll gain</h2>
              <ul className="mt-4 flex flex-wrap gap-2" aria-label="Skills">
                {topics.map((topic) => (
                  <li
                    key={topic}
                    className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-sm text-amber-800"
                  >
                    {topic}
                  </li>
                ))}
              </ul>
            </>
          )}
          {tags.length > 0 && (
            <div className={topics.length > 0 ? 'mt-6' : ''}>
              <p className="mb-2 text-xs font-medium tracking-wide text-gray-500 uppercase">Tags</p>
              <ul className="flex flex-wrap gap-2" aria-label="Tags">
                {tags.map((tag) => (
                  <li
                    key={tag}
                    className="rounded-full bg-gray-100 px-3 py-1 text-sm text-gray-700"
                  >
                    {tag}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      <section
        className="rounded-xl border border-gray-200 bg-white p-6"
        data-testid="program-course-series"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-xl font-semibold text-gray-900">
            {coursesLoading || courses.length === 0
              ? 'Courses in this program'
              : `There ${courses.length === 1 ? 'is 1 course' : `are ${courses.length} courses`} in this program`}
          </h2>
          {onViewCourses && courses.length > 0 && (
            <button
              type="button"
              onClick={onViewCourses}
              className="text-sm font-medium text-amber-700 hover:underline"
            >
              View all courses
            </button>
          )}
        </div>

        {coursesLoading ? (
          <div className="flex justify-center py-8" role="status" aria-label="Loading courses">
            <div aria-hidden="true">
              <AppLoader className="h-auto" />
            </div>
          </div>
        ) : courses.length === 0 ? (
          <p className="mt-4 text-sm text-gray-500">No courses have been added yet.</p>
        ) : (
          <ol className="mt-4 divide-y divide-gray-200 rounded-lg border border-gray-200">
            {courses.map((course, index) => (
              <li key={course.id}>
                <Link
                  href={course.href}
                  className="group flex items-center gap-4 p-4 transition-colors hover:bg-amber-50"
                >
                  <CourseThumbnail courseId={course.id} fallback={fallbackImage} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-medium tracking-wide text-gray-500 uppercase">
                      Course {index + 1}
                    </span>
                    <span className="block truncate font-medium text-gray-900 group-hover:text-amber-700">
                      {course.title}
                    </span>
                  </span>
                  <ChevronRight className="h-5 w-5 shrink-0 text-gray-400" aria-hidden />
                </Link>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
