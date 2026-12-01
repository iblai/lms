import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import React from 'react';

vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: any) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));
vi.mock('@/components/certificates/issued-certificates-table', () => ({
  IssuedCertificatesTable: ({ credential, pageSize }: any) => (
    <div
      data-testid="issued-table"
      data-credential={credential.entityId}
      data-page-size={pageSize}
    />
  ),
}));
vi.mock('@/components/certificates/credential-form-dialog', () => ({
  CredentialFormDialog: ({ open, presetCourses, onOpenChange }: any) =>
    open ? (
      <div data-testid="form-dialog" data-preset={JSON.stringify(presetCourses)}>
        <button type="button" onClick={() => onOpenChange(false)}>
          close form
        </button>
      </div>
    ) : null,
}));
vi.mock('@/components/certificates/issue-certificate-dialog', () => ({
  IssueCertificateDialog: ({ credential, presetTarget, onOpenChange }: any) => (
    <div
      data-testid="issue-dialog"
      data-credential={credential.entityId}
      data-preset={`${presetTarget.kind}:${presetTarget.id}`}
    >
      <button type="button" onClick={() => onOpenChange(false)}>
        close issue
      </button>
    </div>
  ),
}));
const hooks = vi.hoisted(() => ({ list: vi.fn(), course: vi.fn() }));
vi.mock('@/services/credentials', () => ({
  useListCredentialsQuery: (...args: any[]) => hooks.list(...args),
}));
vi.mock('@/services/course-metadata', () => ({
  useGetCourseMetaDataQuery: (...args: any[]) => hooks.course(...args),
}));
vi.mock('@/hooks/use-tenant-param', () => ({ useTenantParam: () => 'acme' }));
vi.mock('@/utils/helpers', () => ({ getUserName: () => 'admin' }));

import { CertificatesSection } from '../certificates-section';

const COURSE = 'course-v1:acme+101+2026';
const credential = (overrides: Record<string, unknown> = {}) => ({
  entityId: 'c1',
  name: 'Course Cert',
  credentialType: 'COURSE_CERTIFICATE',
  signal: 'COURSE_PASSED',
  courses: [{ course_id: COURSE, name: 'Intro' }],
  programs: [],
  pathways: [],
  ...overrides,
});
const loaded = (data: unknown[]) => ({
  data: { data, count: data.length, num_pages: 1, page_number: 1, next: null, previous: null },
  isLoading: false,
  isError: false,
  error: undefined,
  refetch: vi.fn(),
});

describe('CertificatesSection', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    hooks.course.mockReturnValue({ data: { title: 'Intro to Acme' } });
  });

  it("lists the course's certificates with their issued copies and links", () => {
    hooks.list.mockReturnValue(
      loaded([credential(), credential({ entityId: 'c2', name: 'Other' })]),
    );

    render(<CertificatesSection courseId={COURSE} />);
    expect(hooks.list).toHaveBeenCalledWith({
      org: 'acme',
      username: 'admin',
      course: COURSE,
      pageSize: 50,
    });
    expect(hooks.course).toHaveBeenCalledWith({ courseKey: COURSE });
    const panels = screen.getAllByTestId('course-certificate');
    expect(panels).toHaveLength(2);
    expect(panels[0]).toHaveTextContent('Course Cert');
    expect(panels[0]).toHaveTextContent('Course certificate · When the learner passes the course');
    expect(screen.getAllByTestId('issued-table')[0]).toHaveAttribute('data-page-size', '5');
    expect(screen.getAllByRole('link', { name: 'Manage' })[1]).toHaveAttribute(
      'href',
      '/platform/acme/certificates/c2',
    );
    expect(screen.getByRole('link', { name: /All certificates/ })).toHaveAttribute(
      'href',
      '/platform/acme/certificates',
    );
  });

  it('opens the issue dialog for the course, and the create dialog preset to it', () => {
    hooks.list.mockReturnValue(loaded([credential()]));
    render(<CertificatesSection courseId={COURSE} />);

    fireEvent.click(screen.getByTestId('issue-course-certificate'));
    const issue = screen.getByTestId('issue-dialog');
    expect(issue).toHaveAttribute('data-credential', 'c1');
    expect(issue).toHaveAttribute('data-preset', `course:${COURSE}`);
    fireEvent.click(screen.getByText('close issue'));
    expect(screen.queryByTestId('issue-dialog')).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId('create-certificate'));
    expect(screen.getByTestId('form-dialog')).toHaveAttribute(
      'data-preset',
      JSON.stringify([{ id: COURSE, name: 'Intro to Acme' }]),
    );
    fireEvent.click(screen.getByText('close form'));
    expect(screen.queryByTestId('form-dialog')).not.toBeInTheDocument();
  });

  it('presets the course by id while its title is unknown', () => {
    hooks.course.mockReturnValue({ data: undefined });
    hooks.list.mockReturnValue(loaded([]));
    render(<CertificatesSection courseId={COURSE} />);
    fireEvent.click(screen.getByTestId('create-certificate'));
    expect(screen.getByTestId('form-dialog')).toHaveAttribute(
      'data-preset',
      JSON.stringify([{ id: COURSE, name: COURSE }]),
    );
  });

  it('shows the loading, empty and error states', () => {
    hooks.list.mockReturnValue({ ...loaded([]), isLoading: true, data: undefined });
    const { rerender } = render(<CertificatesSection courseId={COURSE} />);
    expect(screen.getByText('Loading certificates…')).toBeInTheDocument();

    hooks.list.mockReturnValue(loaded([]));
    rerender(<CertificatesSection courseId={COURSE} />);
    expect(screen.getByRole('status')).toHaveTextContent(
      'No certificate is attached to this course yet.',
    );

    const refetch = vi.fn();
    hooks.list.mockReturnValue({
      ...loaded([]),
      isError: true,
      error: new Error('down'),
      data: undefined,
      refetch,
    });
    rerender(<CertificatesSection courseId={COURSE} />);
    expect(screen.getByRole('alert')).toHaveTextContent('down');
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(refetch).toHaveBeenCalled();
  });
});
