'use client';

import { useParams } from 'next/navigation';
import { useGetDiscussionsAvailableQuery } from '@/services/discussions';
import { CourseDiscussions } from './_components/course-discussions';

export default function DiscussionTab() {
  const params = useParams();
  const courseId = decodeURIComponent(params.course_id as string);
  const { data: available } = useGetDiscussionsAvailableQuery({ courseId });

  // Mounting the discussions UI before the check answers would show it, then
  // swap it for the notice below on courses without discussions.
  if (available === undefined) {
    return (
      <div
        className="flex justify-center p-8"
        role="status"
        aria-label="Loading discussions"
        data-testid="discussions-loading"
      >
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-amber-500 border-t-transparent" />
      </div>
    );
  }

  // The layout hides the tab in this case; this covers a direct link.
  if (available === false) {
    return (
      <div className="px-3 py-4 md:px-4" data-testid="discussions-unavailable">
        <p className="rounded-md border border-gray-200 bg-gray-50 p-3 text-sm text-gray-700">
          Discussions aren&apos;t available for this course.
        </p>
      </div>
    );
  }
  return <CourseDiscussions courseId={courseId} />;
}
