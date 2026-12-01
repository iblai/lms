import { describe, it, expect } from 'vitest';
import {
  CREDENTIAL_SIGNAL_OPTIONS,
  CREDENTIAL_TYPE_OPTIONS,
  attachmentKind,
  inAppCertificatePath,
  certificatePath,
  certificateSeoText,
  certificatesPath,
  credentialSignalLabel,
  credentialTargets,
  credentialTypeLabel,
  formatIssuedOn,
  issuedFor,
  parseIssuedOn,
  publicCertificatePath,
  publicCertificateUrl,
  recipientLabel,
  targetKey,
  targetPath,
  sealLines,
} from '../certificates';

describe('labels', () => {
  it('names every known type and signal', () => {
    CREDENTIAL_TYPE_OPTIONS.forEach((option) =>
      expect(credentialTypeLabel(option.value)).toBe(option.label),
    );
    CREDENTIAL_SIGNAL_OPTIONS.forEach((option) =>
      expect(credentialSignalLabel(option.value)).toBe(option.label),
    );
  });

  it('humanises unknown types and falls back for missing ones', () => {
    expect(CREDENTIAL_TYPE_OPTIONS.map((option) => option.value)).toEqual([
      'COURSE_CERTIFICATE',
      'PROGRAM_CERTIFICATE',
    ]);
    // Types no longer offered keep their names on existing certificates.
    expect(credentialTypeLabel('MICROCREDENTIAL')).toBe('Micro-credential');
    expect(credentialTypeLabel('PATHWAY_CERTIFICATE')).toBe('Pathway certificate');
    expect(credentialTypeLabel('CERTIFICATE')).toBe('Certificate');
    expect(credentialTypeLabel('SOME_NEW_TYPE')).toBe('Some new type');
    expect(credentialTypeLabel('MICRO_CREDENTIAL')).toBe('Micro credential');
    expect(credentialTypeLabel(null)).toBe('Certificate');
    expect(credentialTypeLabel(undefined)).toBe('Certificate');
    expect(credentialSignalLabel('WHATEVER')).toBe('Manual issue only');
    expect(credentialSignalLabel(null)).toBe('Manual issue only');
  });
});

describe('issue dates', () => {
  it('parses the DM "date space time" format and formats it', () => {
    expect(parseIssuedOn('2026-04-14 09:36:53.618668+00:00')?.isValid()).toBe(true);
    expect(formatIssuedOn('2025-11-11 12:03:23+00:00')).toBe('Nov 11, 2025');
    expect(formatIssuedOn('2025-11-11T12:03:23Z')).toBe('Nov 11, 2025');
  });

  it('shows a dash for missing or unreadable dates', () => {
    expect(parseIssuedOn(null)).toBeNull();
    expect(parseIssuedOn('')).toBeNull();
    expect(parseIssuedOn('not a date')).toBeNull();
    expect(formatIssuedOn(undefined)).toBe('—');
    expect(formatIssuedOn('garbage')).toBe('—');
  });
});

describe('targets', () => {
  const credential = {
    courses: [
      { course_id: 'course-v1:a+b+c', name: 'Course A' },
      { course_id: 'c2', name: '' },
    ],
    programs: [
      { program_id: '2025', name: 'Program P', program_key: 'program-v1:x+2025' },
      { program_id: 'p2', name: '' },
    ],
    pathways: [
      { pathway_id: 'pw', name: 'Pathway W' },
      { pathway_id: 'pw2', name: '' },
    ],
  };

  it('lists courses, programs then pathways, naming unnamed ones by id', () => {
    expect(credentialTargets(credential)).toEqual([
      { kind: 'course', id: 'course-v1:a+b+c', name: 'Course A' },
      { kind: 'course', id: 'c2', name: 'c2' },
      { kind: 'program', id: '2025', name: 'Program P', key: 'program-v1:x+2025' },
      { kind: 'program', id: 'p2', name: 'p2' },
      { kind: 'pathway', id: 'pw', name: 'Pathway W' },
      { kind: 'pathway', id: 'pw2', name: 'pw2' },
    ]);
    expect(credentialTargets(null)).toEqual([]);
    expect(credentialTargets({ courses: [], programs: undefined as any, pathways: [] })).toEqual(
      [],
    );
  });

  it('keys a target by kind and id', () => {
    expect(targetKey({ kind: 'course', id: 'x' })).toBe('course:x');
  });

  it('resolves what an issued certificate was earned for', () => {
    expect(issuedFor({ course: { course_id: 'c', name: 'C' }, program: null })).toEqual({
      kind: 'course',
      id: 'c',
      name: 'C',
    });
    expect(issuedFor({ course: { course_id: 'c', name: '' }, program: null })).toMatchObject({
      name: 'c',
    });
    expect(issuedFor({ course: null, program: { program_id: 'p', name: 'P' } })).toEqual({
      kind: 'program',
      id: 'p',
      name: 'P',
    });
    expect(issuedFor({ course: null, program: { program_id: 'p', name: '' } })).toMatchObject({
      name: 'p',
    });
    expect(
      issuedFor({ course: null, program: null, pathway: { pathway_id: 'w', name: 'W' } }),
    ).toEqual({ kind: 'pathway', id: 'w', name: 'W' });
    expect(
      issuedFor({ course: null, program: null, pathway: { pathway_id: 'w', name: '' } }),
    ).toMatchObject({ name: 'w' });
    expect(issuedFor({ course: null, program: null })).toBeNull();
  });

  it('labels a recipient by name, then username', () => {
    expect(recipientLabel({ recipient: { username: 'ada', name: ' Ada L ' } })).toBe('Ada L');
    expect(recipientLabel({ recipient: { username: 'ada', name: '' } })).toBe('ada');
    expect(recipientLabel({ recipient: undefined as any })).toBe('Unknown learner');
  });
});

describe('attachmentKind', () => {
  it('attaches programs to program certificates and courses to everything else', () => {
    expect(attachmentKind('PROGRAM_CERTIFICATE')).toBe('programs');
    expect(attachmentKind('COURSE_CERTIFICATE')).toBe('courses');
    expect(attachmentKind('CERTIFICATE')).toBe('courses');
    expect(attachmentKind(null)).toBe('courses');
  });
});

describe('paths', () => {
  it('builds the certificate admin routes', () => {
    expect(certificatesPath('acme')).toBe('/platform/acme/certificates');
    expect(certificatePath('acme', 'a b')).toBe('/platform/acme/certificates/a%20b');
  });

  it('builds the shareable link of an issued certificate', () => {
    expect(publicCertificatePath('a b')).toBe('/certificates/a%20b');
    expect(publicCertificateUrl('a b')).toBe(`${window.location.origin}/certificates/a%20b`);
    expect(inAppCertificatePath('acme', 'a b')).toBe('/platform/acme/credentials/a%20b');
  });

  it('links courses and programs, but not pathways', () => {
    expect(targetPath('acme', { kind: 'course', id: 'course-v1:a+b+c' })).toBe(
      '/platform/acme/courses/course-v1%3Aa%2Bb%2Bc',
    );
    expect(targetPath('acme', { kind: 'program', id: '2025' })).toBe(
      '/platform/acme/programs/2025',
    );
    expect(targetPath('acme', { kind: 'pathway', id: 'w' })).toBeNull();
  });
});

describe('sharing', () => {
  const publicCertificate = (overrides: Record<string, unknown> = {}) =>
    ({
      entityId: 'a1',
      issuedOn: '2026-11-26 07:38:08+00:00',
      credentialDetails: { name_override: null, signatories: [] },
      recipient: { name: 'Ada Lovelace' },
      course: { name: 'Logic I', course_id: 'c' },
      ...overrides,
    }) as any;

  it('words who earned what for titles, cards and posts', () => {
    expect(certificateSeoText(publicCertificate())).toEqual({
      recipient: 'Ada Lovelace',
      itemName: 'Logic I',
      certificateTitle: 'Certificate of Achievement',
      issuedOn: 'Nov 26, 2026',
      title: 'Ada Lovelace earned a certificate for Logic I',
      description:
        'Verified certificate issued to Ada Lovelace for completing Logic I on Nov 26, 2026. View and verify it online.',
    });
    expect(
      certificateSeoText(
        publicCertificate({
          course: null,
          credentialDetails: { name_override: ' Diploma ' },
        }),
      ).title,
    ).toBe('Ada Lovelace earned the Diploma');
    const anonymous = certificateSeoText(
      publicCertificate({ recipient: { name: ' ' }, issuedOn: 'bad' }),
    );
    expect(anonymous.title).toBe('Certificate for Logic I');
    expect(anonymous.issuedOn).toBeNull();
    expect(anonymous.description).toBe(
      'Verified certificate issued for completing Logic I. View and verify it online.',
    );
    expect(
      certificateSeoText(
        publicCertificate({ recipient: null, course: null, credentialDetails: null }),
      ).title,
    ).toBe('Certificate of Achievement');
  });
});

describe('sealLines', () => {
  it('puts the last word on its own line', () => {
    expect(sealLines('Course certificate')).toEqual(['COURSE', 'CERTIFICATE']);
    expect(sealLines('Program  level certificate')).toEqual(['PROGRAM LEVEL', 'CERTIFICATE']);
    expect(sealLines('Certificate')).toEqual(['CERTIFICATE']);
    expect(sealLines('  ')).toEqual([]);
  });
});
