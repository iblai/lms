'use client';

import { useParams } from 'next/navigation';
import { useGetDiscussionsAvailableQuery } from '@/services/discussions';
import { CourseDiscussions } from './_components/course-discussions';
import { AppLoader } from '@/components/app-loader';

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
        <div aria-hidden="true">
          <AppLoader className="h-auto" />
        </div>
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
