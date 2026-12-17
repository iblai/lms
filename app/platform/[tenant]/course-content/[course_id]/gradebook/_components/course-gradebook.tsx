'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import { cn } from '@/lib/utils';
import { AllGrades } from './all-grades';
import { AssessmentGrades } from './assessment-grades';
import { useAssessmentUnits } from './use-assessment-units';

const VIEWS = { assessments: 'Assessments', all: 'All Grades' } as const;
type View = keyof typeof VIEWS;

/**
 * The course's grades: the units an agent graded, with feedback, and every
 * grade edX holds. A course without agent-graded units only has the latter.
 */
export function CourseGradebook({ courseId }: { courseId: string }) {
  const { tenant } = useParams<{ tenant: string }>();
  const [view, setView] = useState<View>('assessments');
  const { units, isLoading } = useAssessmentUnits(courseId, tenant);

  const viewSwitch = (
    <div
      role="group"
      aria-label="Gradebook view"
      className="flex h-9 items-center rounded-md border border-gray-200 bg-gray-50 p-0.5 text-sm font-medium"
    >
      {(Object.keys(VIEWS) as View[]).map((key) => (
        <button
          key={key}
          type="button"
          aria-pressed={view === key}
          onClick={() => setView(key)}
          className={cn(
            'h-full rounded px-3 transition-colors',
            view === key ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-900',
          )}
        >
          {VIEWS[key]}
        </button>
      ))}
    </div>
  );

  let content;
  if (isLoading) {
    content = <p className="px-3 py-4 text-sm text-gray-500 md:px-4">Loading grades…</p>;
  } else if (units.length === 0) {
    content = <AllGrades courseId={courseId} />;
  } else if (view === 'all') {
    content = <AllGrades courseId={courseId} viewSwitch={viewSwitch} />;
  } else {
    content = (
      <AssessmentGrades
        courseId={courseId}
        tenantKey={tenant}
        units={units}
        viewSwitch={viewSwitch}
      />
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col" data-testid="course-gradebook">
      {content}
    </div>
  );
}
