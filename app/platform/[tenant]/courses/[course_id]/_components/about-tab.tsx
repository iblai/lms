'use client';

import { useRef, useEffect, useState } from 'react';
import Image from 'next/image';
import { CheckCircle2, User } from 'lucide-react';
import { DEFAULT_OVERVIEW_PLACEHOLDER } from '@/utils/helpers';
import { config } from '@/lib/config';

const textList = (value: unknown) =>
  Array.isArray(value)
    ? value.filter((entry): entry is string => typeof entry === 'string' && !!entry.trim())
    : [];

const SECTION_CLASS = 'rounded-xl border border-gray-200 bg-white p-6';
const HEADING_CLASS = 'text-xl font-semibold text-gray-900';

const EMBEDDED_MEDIA_PATTERN = /<(img|video|audio|iframe|embed|object|svg)\b/i;

// Rich-text editors save a cleared field as markup like `<p>&nbsp;</p>`, which
// is non-empty as a string but shows nothing.
function hasVisibleContent(html: string): boolean {
  if (EMBEDDED_MEDIA_PATTERN.test(html)) return true;
  const text = html
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;|&#160;|&#xa0;/gi, ' ')
    .replace(/\u00a0/g, ' ');
  return text.trim() !== '';
}

interface AboutTabProps {
  course: any;
}

export function AboutTab({ course }: AboutTabProps) {
  const overviewRef = useRef<HTMLDivElement>(null);
  const outcomes = textList(course?.learning_info);
  const skills = textList(course?.topics);
  const tags = textList(course?.tags);
  const instructors: any[] = Array.isArray(course?.instructor_info?.instructors)
    ? course.instructor_info.instructors.filter((instructor: any) => instructor?.name)
    : [];

  // Handle image errors in Course Overview section
  useEffect(() => {
    if (overviewRef.current) {
      const handleImageError = (e: Event) => {
        const target = e.target as HTMLImageElement;
        if (target) {
          target.style.display = 'none';
        }
      };

      const processImages = () => {
        const images = overviewRef.current?.querySelectorAll('img');
        if (!images || images.length === 0) return;

        images.forEach((img) => {
          img.removeEventListener('error', handleImageError);

          if (img.complete && img.naturalHeight === 0) {
            img.style.display = 'none';
          } else {
            img.addEventListener('error', handleImageError);

            if (img.src && !img.complete) {
              img.onerror = () => {
                img.style.display = 'none';
              };
            }
          }
        });
      };

      requestAnimationFrame(() => {
        processImages();
      });

      const timeoutId1 = setTimeout(processImages, 0);
      const timeoutId2 = setTimeout(processImages, 50);
      const timeoutId3 = setTimeout(processImages, 100);
      const timeoutId4 = setTimeout(processImages, 300);
      const timeoutId5 = setTimeout(processImages, 500);

      const observer = new MutationObserver(() => {
        processImages();
      });

      if (overviewRef.current) {
        observer.observe(overviewRef.current, {
          childList: true,
          subtree: true,
        });
      }

      return () => {
        clearTimeout(timeoutId1);
        clearTimeout(timeoutId2);
        clearTimeout(timeoutId3);
        clearTimeout(timeoutId4);
        clearTimeout(timeoutId5);
        observer.disconnect();
        const images = overviewRef.current?.querySelectorAll('img');
        if (images) {
          images.forEach((img) => {
            img.removeEventListener('error', handleImageError);
            img.onerror = null;
          });
        }
      };
    }
  }, [course?.overview]);

  const isOverviewValid = (overview: string | undefined): boolean => {
    if (!overview || !hasVisibleContent(overview)) return false;
    const normalizedOverview = overview.replace(/\s+/g, ' ').trim();
    const normalizedPlaceholder = DEFAULT_OVERVIEW_PLACEHOLDER.replace(/\s+/g, ' ').trim();
    return normalizedOverview !== normalizedPlaceholder;
  };

  // Check if content appears to be HTML
  const isHtmlContent = (content: string): boolean => {
    return /<[a-z][\s\S]*>/i.test(content);
  };

  return (
    <div className="space-y-6" data-testid="course-about">
      {outcomes.length > 0 && (
        <section className={SECTION_CLASS}>
          <h2 className={HEADING_CLASS}>What you&apos;ll learn</h2>
          <ul
            className="mt-4 grid grid-cols-1 gap-x-6 gap-y-3 md:grid-cols-2"
            aria-label="Outcomes"
          >
            {outcomes.map((outcome, index) => (
              <li key={`${index}-${outcome}`} className="flex items-start gap-3 text-gray-700">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" aria-hidden />
                <span className="leading-relaxed">{outcome}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {(skills.length > 0 || tags.length > 0) && (
        <section className={SECTION_CLASS} data-testid="course-chips">
          {skills.length > 0 && (
            <>
              <h2 className={HEADING_CLASS}>Skills you&apos;ll gain</h2>
              <ul className="mt-4 flex flex-wrap gap-2" aria-label="Skills">
                {skills.map((skill) => (
                  <li
                    key={skill}
                    className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-sm text-amber-800"
                  >
                    {skill}
                  </li>
                ))}
              </ul>
            </>
          )}
          {tags.length > 0 && (
            <div className={skills.length > 0 ? 'mt-6' : ''}>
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

      {course?.description?.trim() && (
        <section className={SECTION_CLASS}>
          <h2 className={HEADING_CLASS}>Course Description</h2>
          <p className="mt-4 leading-relaxed text-gray-700">{course.description}</p>
        </section>
      )}

      {isOverviewValid(course?.overview) && (
        <section className={SECTION_CLASS}>
          <h2 className={`${HEADING_CLASS} mb-4`}>Course Overview</h2>
          {isHtmlContent(course.overview || '') ? (
            <div
              ref={overviewRef}
              className="prose prose-sm course-overview-content max-w-none text-gray-600 [&_a]:text-amber-600 [&_a]:hover:text-amber-700 [&_article]:mb-3 [&_h2]:mt-4 [&_h2]:mb-2 [&_h2]:text-base [&_h2]:font-medium [&_h2]:text-gray-800 [&_h3]:mt-3 [&_h3]:mb-1 [&_h3]:text-sm [&_h3]:font-medium [&_h3]:text-gray-700 [&_img]:my-2 [&_img]:rounded-lg [&_li]:mb-1 [&_ol]:mb-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:mb-2 [&_p]:text-gray-600 [&_section]:mb-4 [&_ul]:mb-2 [&_ul]:list-disc [&_ul]:pl-5"
              dangerouslySetInnerHTML={{ __html: course.overview || '' }}
            />
          ) : (
            <p className="text-gray-600">{course.overview || ''}</p>
          )}
        </section>
      )}

      {instructors.length > 0 && (
        <section className={SECTION_CLASS}>
          <h2 className={HEADING_CLASS}>
            {instructors.length === 1 ? 'Instructor' : 'Instructors'}
          </h2>
          <ul className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2" aria-label="Instructors">
            {instructors.map((instructor, index) => (
              <li
                key={`${index}-${instructor.name}`}
                className="flex items-start gap-4 rounded-lg border border-gray-200 p-4"
              >
                <InstructorAvatar name={instructor.name} image={instructor.image} />
                <div className="min-w-0">
                  <p className="font-medium text-gray-900">{instructor.name}</p>
                  {(instructor.title || instructor.organization) && (
                    <p className="text-sm text-gray-500">
                      {[instructor.title, instructor.organization].filter(Boolean).join(' · ')}
                    </p>
                  )}
                  {instructor.bio && (
                    <p className="mt-2 line-clamp-3 text-sm text-gray-600">{instructor.bio}</p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function InstructorAvatar({ name, image }: { name: string; image?: string }) {
  const [failed, setFailed] = useState(false);
  if (!image || failed) {
    return (
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-amber-100">
        <User className="h-6 w-6 text-amber-500" aria-hidden />
      </span>
    );
  }
  return (
    <Image
      src={image.startsWith('http') ? image : `${config.urls.studio()}${image}`}
      alt={name}
      width={48}
      height={48}
      unoptimized
      className="h-12 w-12 shrink-0 rounded-full object-cover"
      onError={() => setFailed(true)}
    />
  );
}
