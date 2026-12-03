import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import React from 'react';

vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: any) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock('@iblai/iblai-js/web-containers', () => ({
  CertificateThumbnail: (props: any) => (
    <div
      data-testid="certificate-thumbnail"
      data-title={props.title}
      data-recipient={props.recipient}
      data-item={props.itemName ?? ''}
      data-logo={props.logo ?? ''}
      data-issued={props.issuedOn}
      data-signatories={(props.signatories ?? []).map((s: any) => s.name).join(',')}
      data-seal={props.sealLabel}
      data-issuer={props.issuerName ?? ''}
    />
  ),
}));

import {
  CertificateCard,
  PREVIEW_RECIPIENT,
  attachmentsSummary,
  credentialSignatories,
} from '../certificate-card';

const credential = (overrides: Record<string, unknown> = {}) =>
  ({
    entityId: 'c1',
    name: 'Course Cert',
    credentialType: 'COURSE_CERTIFICATE',
    signal: 'COURSE_PASSED',
    iconImage: null,
    backgroundImage: null,
    courses: [{ course_id: 'course-1', name: 'Course One' }],
    programs: [],
    pathways: [],
    ...overrides,
  }) as any;

describe('attachmentsSummary', () => {
  it('names the first few attachments and counts the rest', () => {
    expect(attachmentsSummary(credential())).toBe('Course One');
    expect(
      attachmentsSummary(
        credential({
          courses: [
            { course_id: 'a', name: 'A' },
            { course_id: 'b', name: 'B' },
          ],
          programs: [{ program_id: 'p', name: 'P' }],
        }),
      ),
    ).toBe('A, B +1 more');
    expect(attachmentsSummary(credential({ courses: [] }))).toBe('Not attached');
  });
});

describe('credentialSignatories', () => {
  it("uses the certificate's own signatories, then the issuer's", () => {
    const own = { name: 'Own' };
    const issuer = { name: 'Issuer' };
    expect(
      credentialSignatories(
        credential({ signatories: [own], issuerDetails: { signatories: [issuer] } }),
      ),
    ).toEqual([own]);
    expect(
      credentialSignatories(
        credential({ signatories: [], issuerDetails: { signatories: [issuer] } }),
      ),
    ).toEqual([issuer]);
    expect(credentialSignatories(credential({ issuerDetails: null }))).toEqual([]);
  });
});

describe('CertificateCard', () => {
  const renderCard = (overrides: Record<string, unknown> = {}, logo?: string | null) =>
    render(<CertificateCard tenant="acme" credential={credential(overrides)} logo={logo} />);

  it('shows the name, type and attachments and links to the certificate', () => {
    renderCard();
    const card = screen.getByTestId('certificate-card');
    expect(card).toHaveTextContent('Course certificate');
    expect(card).toHaveTextContent('Course One');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Course Cert' })).toHaveAttribute(
      'href',
      '/platform/acme/certificates/c1',
    );
  });

  it('previews a copy issued today to a stand-in learner for the first attachment', () => {
    renderCard(
      {
        name_override: 'Diploma',
        issuerDetails: { name: 'Acme Academy', signatories: [] },
      },
      'https://cdn/logo.png',
    );
    const thumbnail = screen.getByTestId('certificate-thumbnail');
    expect(thumbnail).toHaveAttribute('data-title', 'Diploma');
    expect(thumbnail).toHaveAttribute('data-recipient', PREVIEW_RECIPIENT);
    expect(thumbnail).toHaveAttribute('data-item', 'Course One');
    expect(thumbnail).toHaveAttribute('data-logo', 'https://cdn/logo.png');
    expect(thumbnail).toHaveAttribute('data-seal', 'Course certificate');
    expect(thumbnail).toHaveAttribute('data-issuer', 'Acme Academy');
    expect(thumbnail.getAttribute('data-issued')).toMatch(/^[A-Z][a-z]{2} \d{1,2}, \d{4}$/);
  });

  it('falls back to the name and leaves the item out when nothing is attached', () => {
    renderCard({ courses: [] });
    const thumbnail = screen.getByTestId('certificate-thumbnail');
    expect(thumbnail).toHaveAttribute('data-title', 'Course Cert');
    expect(thumbnail).toHaveAttribute('data-item', '');
  });
});
