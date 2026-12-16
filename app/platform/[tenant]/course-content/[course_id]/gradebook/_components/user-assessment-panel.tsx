'use client';

import { AssessmentUnitResult } from '@iblai/iblai-js/web-containers';
import type { CourseAssessmentUnit } from '@iblai/iblai-js/data-layer';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { useUserDisplayName } from '@/hooks/users/use-user-display-name';
import { formatPercent } from './all-grades';
import type { AssessmentUser } from './assessment-grades';
import { groupBySection } from './use-assessment-units';
import { useCourseGrade } from './use-course-grade';

/** One user's result in every agent-graded unit of the course. */
export function UserAssessmentPanel({
  courseId,
  tenantKey,
  user,
  units,
  onClose,
}: {
  courseId: string;
  tenantKey: string;
  user: AssessmentUser;
  units: CourseAssessmentUnit[];
  onClose: () => void;
}) {
  const { student, attempts } = user;
  const name = useUserDisplayName(student.username, student.name || student.email);
  const courseGrade = useCourseGrade(courseId, student.username);
  const graded = units.filter((unit) => attempts[unit.usageId]);

  return (
    <Sheet open onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        className="flex w-full flex-col gap-0 bg-gray-50 p-0 sm:max-w-lg"
        data-testid="user-assessment-panel"
      >
        <SheetHeader className="border-b border-gray-200 bg-white px-5 py-4 pr-12 text-left">
          <SheetTitle>{name}</SheetTitle>
          <SheetDescription>{student.email}</SheetDescription>
        </SheetHeader>
        <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto px-5 py-4">
          <p className="pb-1 text-sm text-gray-700">
            {graded.length} of {units.length} {units.length === 1 ? 'assessment' : 'assessments'}{' '}
            graded.
            {courseGrade !== undefined && (
              <>
                {' '}
                Course grade is{' '}
                <strong className="font-semibold">{formatPercent(courseGrade)}</strong>.
              </>
            )}
          </p>
          {groupBySection(units).map((section) => (
            <section key={section.id} className="space-y-2.5 pb-3">
              <h3 className="text-sm font-semibold text-gray-900">{section.name}</h3>
              {section.units.map((unit) => (
                <AssessmentUnitResult
                  key={unit.usageId}
                  unit={unit}
                  attempts={attempts[unit.usageId] ?? []}
                  tenantKey={tenantKey}
                  defaultOpen={unit.usageId === graded[0]?.usageId}
                  canOverride
                />
              ))}
            </section>
          ))}
        </div>
      </SheetContent>
    </Sheet>
  );
}
