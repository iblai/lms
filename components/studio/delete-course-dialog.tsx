'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { ActionButton, Notice } from '@/components/certificates/certificate-ui';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useDeleteStudioCourseMutation } from '@/services/studio';

export interface CourseToDelete {
  courseKey: string;
  name: string;
}

const FALLBACK_ERROR = 'The course could not be deleted. Please try again.';

const deleteErrorMessage = (error: unknown) => {
  const data = (error as { data?: unknown } | null)?.data;
  return typeof data === 'string' && data ? data : FALLBACK_ERROR;
};

export function DeleteCourseDialog({
  course,
  onOpenChange,
  onDeleted,
}: {
  course: CourseToDelete | null;
  onOpenChange: (open: boolean) => void;
  onDeleted?: (course: CourseToDelete) => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const [deleteCourse, { isLoading }] = useDeleteStudioCourseMutation();
  const open = !!course;

  useEffect(() => {
    if (open) setError(null);
  }, [open]);

  const changeOpen = (next: boolean) => {
    if (!isLoading) onOpenChange(next);
  };

  const confirm = async () => {
    if (!course) return;
    setError(null);
    try {
      await deleteCourse({ courseKey: course.courseKey }).unwrap();
    } catch (deleteError) {
      setError(deleteErrorMessage(deleteError));
      return;
    }
    toast.success('Course deleted');
    onOpenChange(false);
    onDeleted?.(course);
  };

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogContent className="max-w-md" data-testid="delete-course-dialog">
        <DialogHeader>
          <DialogTitle className="break-words">Delete “{course?.name ?? ''}”?</DialogTitle>
          <DialogDescription>
            This permanently deletes the course. Its content cannot be restored, and learners’
            enrollments, grades and certificates are left without a course.
          </DialogDescription>
        </DialogHeader>
        <p className="text-sm text-gray-600">
          If learners have already used this course, archive it instead by setting a Course End date
          in the past on its Details page.
        </p>
        <p className="text-xs break-all text-gray-500">{course?.courseKey}</p>
        {error && <Notice tone="error">{error}</Notice>}
        <DialogFooter>
          <ActionButton
            type="button"
            variant="secondary"
            onClick={() => changeOpen(false)}
            disabled={isLoading}
          >
            Cancel
          </ActionButton>
          <ActionButton
            type="button"
            variant="destructive"
            onClick={() => void confirm()}
            disabled={isLoading}
            data-testid="delete-course-submit"
          >
            {isLoading ? 'Deleting…' : 'Delete Course'}
          </ActionButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
