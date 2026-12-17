'use client';

import { useMemo, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, ClipboardCheck, Lock, Search } from 'lucide-react';
import {
  useGetCourseGradeResultsQuery,
  type CourseAssessmentUnit,
  type GradeResult,
} from '@iblai/iblai-js/data-layer';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { UserDisplayName } from '@/components/user-display-name';
import { cn } from '@/lib/utils';
import { useGetGradebookQuery } from '@/services/instructor';
import { formatPercent } from './all-grades';
import { useCourseGrade } from './use-course-grade';
import { groupBySection } from './use-assessment-units';
import { UserAssessmentPanel } from './user-assessment-panel';

const PAGE_SIZE = 25;
const ALL_UNITS = 'all';

export interface AssessmentUser {
  student: GradeResult['student'];
  /** Attempts at each unit, newest first, by `usageId`. */
  attempts: Record<string, GradeResult[]>;
  lastGraded: string;
}

/** One entry per user with at least one result, most recently graded first. */
export function groupByUser(attemptsByUnit: Record<string, GradeResult[]>): AssessmentUser[] {
  const users = new Map<string, AssessmentUser>();
  for (const [usageId, results] of Object.entries(attemptsByUnit)) {
    for (const result of results) {
      const { username } = result.student;
      const user = users.get(username) ?? {
        student: result.student,
        attempts: {},
        lastGraded: result.graded_at,
      };
      (user.attempts[usageId] ??= []).push(result);
      if (result.graded_at > user.lastGraded) user.lastGraded = result.graded_at;
      users.set(username, user);
    }
  }
  return [...users.values()].sort((a, b) => b.lastGraded.localeCompare(a.lastGraded));
}

function CourseGradeCell({ courseId, username }: { courseId: string; username: string }) {
  const percent = useCourseGrade(courseId, username);
  return percent === undefined ? (
    <span className="font-normal text-gray-500">–</span>
  ) : (
    formatPercent(percent)
  );
}

function UnitGradeCell({ result }: { result?: GradeResult }) {
  if (!result) {
    return (
      <span className="text-gray-500">
        <span aria-hidden>–</span>
        <span className="sr-only">Not taken yet</span>
      </span>
    );
  }
  const notInCourse = (result.override_status ?? result.status) === 'failed';
  return (
    <>
      <span className="font-medium text-gray-900">{formatPercent(result.effective_score)}</span>
      {notInCourse ? (
        <span className="block text-xs text-red-700">Not in course grade</span>
      ) : result.override_score !== null ? (
        <span className="block text-xs text-gray-500">Adjusted</span>
      ) : null}
    </>
  );
}

function EmptyState({
  icon: Icon,
  title,
  children,
}: {
  icon: typeof Lock;
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-gray-300 px-6 py-10 text-center">
      <Icon className="h-8 w-8 text-gray-400" aria-hidden />
      <p className="text-sm font-semibold text-gray-900">{title}</p>
      <p className="text-sm text-gray-600">{children}</p>
    </div>
  );
}

/** Users who have taken an agent-graded unit of the course, with their latest grades. */
export function AssessmentGrades({
  courseId,
  tenantKey,
  units,
  viewSwitch,
}: {
  courseId: string;
  tenantKey: string;
  units: CourseAssessmentUnit[];
  viewSwitch: ReactNode;
}) {
  const [search, setSearch] = useState('');
  const [unitFilter, setUnitFilter] = useState(ALL_UNITS);
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);

  const { data, isError, isFetching, refetch } = useGetCourseGradeResultsQuery({
    org: tenantKey,
    units,
  });
  const { data: enrolled } = useGetGradebookQuery({
    courseId,
    includeCourseTeam: true,
    pageSize: 1,
  });

  const users = useMemo(() => groupByUser(data?.attempts ?? {}), [data]);
  const readable = units.filter((unit) => !data?.unavailable.includes(unit.usageId));
  const columns =
    unitFilter === ALL_UNITS ? readable : readable.filter((unit) => unit.usageId === unitFilter);

  const term = search.trim().toLowerCase();
  const matches = users.filter(
    ({ student, attempts }) =>
      (unitFilter === ALL_UNITS || attempts[unitFilter]) &&
      `${student.name} ${student.email} ${student.username}`.toLowerCase().includes(term),
  );
  const lastPage = Math.max(0, Math.ceil(matches.length / PAGE_SIZE) - 1);
  const currentPage = Math.min(page, lastPage);
  const rows = matches.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE);
  const selectedUser = users.find(({ student }) => student.username === selected);

  const total = enrolled?.total_users_count ?? 0;
  // Someone who has since left the course still counts as having taken it.
  const outOf = total > 1 && total >= users.length ? ` of ${total}` : '';
  const count = `${users.length}${outOf} ${users.length === 1 && !outOf ? 'user' : 'users'} ${
    users.length === 1 ? 'has' : 'have'
  } taken an assessment`;

  let body: ReactNode;
  if (!data) {
    body =
      isError && !isFetching ? (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          Couldn&apos;t load the assessment results.
          <Button type="button" variant="outline" size="sm" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      ) : (
        <p className="text-sm text-gray-500">Loading assessment results…</p>
      );
  } else if (readable.length === 0) {
    body = (
      <EmptyState icon={Lock} title="Assessment Results Not Available">
        The agents that grade this course may have been deleted, or you may not have access to them.
      </EmptyState>
    );
  } else if (users.length === 0) {
    body = (
      <EmptyState icon={ClipboardCheck} title="No Results Yet">
        Users appear here once an agent grades their first assessment in this course.
      </EmptyState>
    );
  } else {
    body = (
      <>
        <div className="flex flex-wrap items-center gap-2">
          <label className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <Input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(0);
              }}
              placeholder="Search by name or email"
              aria-label="Search users"
              className="h-9 w-72 pl-8"
            />
          </label>
          {readable.length > 1 && (
            <Select
              value={unitFilter}
              onValueChange={(value) => {
                setUnitFilter(value);
                setPage(0);
              }}
            >
              <SelectTrigger className="h-9 w-56" aria-label="Assessment">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_UNITS}>All Assessments</SelectItem>
                {groupBySection(readable).map((section) => (
                  <SelectGroup key={section.id}>
                    <SelectLabel>{section.name}</SelectLabel>
                    {section.units.map((unit) => (
                      <SelectItem key={unit.usageId} value={unit.usageId}>
                        {unit.name}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
        {readable.length < units.length && (
          <p className="text-xs text-gray-500">
            {units.length - readable.length === 1
              ? "1 assessment isn't shown because its agent isn't available to you."
              : `${units.length - readable.length} assessments aren't shown because their agents aren't available to you.`}
          </p>
        )}
        <div className="min-h-0 flex-1 overflow-auto rounded-lg border border-gray-200">
          <table
            className="w-full min-w-max border-collapse text-sm tabular-nums"
            data-testid="assessment-grades-table"
          >
            <thead className="sticky top-0 z-10 bg-gray-50 text-left align-middle text-xs font-semibold text-gray-600">
              <tr>
                <th scope="col" className="sticky left-0 z-20 bg-gray-50 px-3 py-2">
                  User
                </th>
                {columns.map((unit) => (
                  <th
                    key={unit.usageId}
                    scope="col"
                    className="max-w-56 px-3 py-2 break-words whitespace-normal"
                  >
                    {unit.name}
                    <span className="block font-normal text-gray-500">{unit.sectionName}</span>
                  </th>
                ))}
                <th scope="col" className="px-3 py-2">
                  Last Graded
                </th>
                <th scope="col" className="px-3 py-2">
                  Course Grade
                </th>
              </tr>
            </thead>
            <tbody className={cn(isFetching && 'opacity-60')}>
              {rows.length === 0 && (
                <tr>
                  <td colSpan={columns.length + 3} className="px-3 py-8 text-center text-gray-500">
                    No users match your search.
                  </td>
                </tr>
              )}
              {rows.map(({ student, attempts, lastGraded }) => (
                <tr
                  key={student.username}
                  className="group cursor-pointer border-t border-gray-100 hover:bg-gray-50"
                  onClick={() => setSelected(student.username)}
                  data-testid="assessment-grades-row"
                >
                  <th
                    scope="row"
                    className="sticky left-0 z-10 bg-white px-3 py-2 text-left font-normal group-hover:bg-gray-50"
                  >
                    {/* The row opens the panel; this is its keyboard way in. */}
                    <button
                      type="button"
                      className="cursor-pointer rounded text-left font-medium text-amber-800 group-hover:underline focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:outline-none"
                    >
                      <UserDisplayName
                        username={student.username}
                        fallback={student.name || student.email}
                      />
                    </button>
                    <span className="block text-xs text-gray-500">{student.email}</span>
                  </th>
                  {columns.map((unit) => (
                    <td key={unit.usageId} className="px-3 py-2">
                      <UnitGradeCell result={attempts[unit.usageId]?.[0]} />
                    </td>
                  ))}
                  <td className="px-3 py-2 text-gray-600">
                    {new Date(lastGraded).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </td>
                  <td className="px-3 py-2 font-semibold text-gray-900">
                    <CourseGradeCell courseId={courseId} username={student.username} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {lastPage > 0 && (
          <div className="flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={currentPage === 0}
              onClick={() => setPage(currentPage - 1)}
            >
              <ChevronLeft className="h-4 w-4" /> Previous
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={currentPage === lastPage}
              onClick={() => setPage(currentPage + 1)}
            >
              Next <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        )}
      </>
    );
  }

  return (
    <div
      className="flex min-h-0 flex-1 flex-col gap-4 px-3 py-4 md:px-4"
      data-testid="assessment-grades"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-gray-900">Grades</h2>
          {data && readable.length > 0 && <p className="text-xs text-gray-500">{count}</p>}
        </div>
        {viewSwitch}
      </div>
      {body}
      {selectedUser && (
        <UserAssessmentPanel
          courseId={courseId}
          tenantKey={tenantKey}
          user={selectedUser}
          units={readable}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  );
}
