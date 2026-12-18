import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
const mutation = vi.hoisted(() => ({ run: vi.fn(), state: { isLoading: false } }));
vi.mock('@/services/studio', () => ({
  useDeleteStudioCourseMutation: () => [mutation.run, mutation.state],
}));

import { toast } from 'sonner';
import { DeleteCourseDialog } from '../delete-course-dialog';

const course = { courseKey: 'course-v1:org+A+1', name: 'Algebra' };

describe('DeleteCourseDialog', () => {
  const onOpenChange = vi.fn();
  const onDeleted = vi.fn();
  const dialog = (target: typeof course | null = course) => (
    <DeleteCourseDialog course={target} onOpenChange={onOpenChange} onDeleted={onDeleted} />
  );
  const rejectWith = (error: unknown) =>
    mutation.run.mockReturnValue({ unwrap: () => Promise.reject(error) });

  beforeEach(() => {
    vi.clearAllMocks();
    mutation.state.isLoading = false;
    mutation.run.mockReturnValue({ unwrap: () => Promise.resolve({}) });
  });

  it('stays closed without a course', () => {
    render(dialog(null));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('warns that deletion is permanent and deletes nothing on Cancel', () => {
    render(dialog());
    expect(screen.getByRole('dialog')).toHaveTextContent('Delete “Algebra”?');
    expect(screen.getByRole('dialog')).toHaveTextContent('This permanently deletes the course.');
    expect(screen.getByRole('dialog')).toHaveTextContent('course-v1:org+A+1');
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(mutation.run).not.toHaveBeenCalled();
  });

  it('deletes on confirm, closes and reports back', async () => {
    render(dialog());
    fireEvent.click(screen.getByRole('button', { name: 'Delete Course' }));
    await waitFor(() => expect(onDeleted).toHaveBeenCalledWith(course));
    expect(mutation.run).toHaveBeenCalledWith({ courseKey: 'course-v1:org+A+1' });
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(toast.success).toHaveBeenCalledWith('Course deleted');
  });

  it('stays open with the reason when the delete fails', async () => {
    rejectWith({ status: 404, data: 'Course key does not exist' });
    render(dialog());
    fireEvent.click(screen.getByRole('button', { name: 'Delete Course' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Course key does not exist');
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(onDeleted).not.toHaveBeenCalled();
  });

  it('falls back to a generic reason', async () => {
    rejectWith(new Error('boom'));
    render(dialog());
    fireEvent.click(screen.getByRole('button', { name: 'Delete Course' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('The course could not be deleted.');
  });

  it('cannot be dismissed or resubmitted while deleting', () => {
    mutation.state.isLoading = true;
    render(dialog());
    expect(screen.getByRole('button', { name: 'Deleting…' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(onOpenChange).not.toHaveBeenCalled();
  });
});
