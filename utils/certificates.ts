import dayjs from 'dayjs';
import type {
  CredentialDefinition,
  CredentialSignal,
  CredentialType,
  IssuedCredential,
  PublicCertificate,
} from '@/types/credentials';

const CREDENTIAL_TYPE_LABELS: Record<CredentialType, string> = {
  COURSE_CERTIFICATE: 'Course certificate',
  PROGRAM_CERTIFICATE: 'Program certificate',
  PATHWAY_CERTIFICATE: 'Pathway certificate',
  CERTIFICATE: 'Certificate',
  MICROCREDENTIAL: 'Micro-credential',
};

/** The types a certificate can be created with; the others are read-only legacy values. */
export const CREDENTIAL_TYPE_OPTIONS: Array<{ value: CredentialType; label: string }> = [
  { value: 'COURSE_CERTIFICATE', label: CREDENTIAL_TYPE_LABELS.COURSE_CERTIFICATE },
  { value: 'PROGRAM_CERTIFICATE', label: CREDENTIAL_TYPE_LABELS.PROGRAM_CERTIFICATE },
];

/** Which catalog items a certificate of this type is attached to and issued for. */
export const attachmentKind = (credentialType: string | null | undefined) =>
  credentialType === 'PROGRAM_CERTIFICATE' ? 'programs' : 'courses';

export const CREDENTIAL_SIGNAL_OPTIONS: Array<{
  value: CredentialSignal;
  label: string;
  hint: string;
}> = [
  {
    value: 'COURSE_PASSED',
    label: 'When the learner passes the course',
    hint: 'Issued automatically once the learner reaches the passing grade.',
  },
  {
    value: 'COURSE_COMPLETED',
    label: 'When the learner completes the course',
    hint: 'Issued automatically once every unit is complete.',
  },
];

const humanise = (value: string) => {
  const words = value.replace(/_/g, ' ').toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
};

export const credentialTypeLabel = (value: string | null | undefined) =>
  (value && CREDENTIAL_TYPE_LABELS[value as CredentialType]) ||
  (value ? humanise(value) : 'Certificate');

export const credentialSignalLabel = (value: string | null | undefined) =>
  CREDENTIAL_SIGNAL_OPTIONS.find((option) => option.value === value)?.label ?? 'Manual issue only';

/**
 * DM dates certificates as `YYYY-MM-DD HH:mm:ss+00:00`; Safari refuses the
 * space, so it becomes the ISO `T` before parsing.
 */
export const parseIssuedOn = (value: string | null | undefined) => {
  if (!value) return null;
  const parsed = dayjs(value.replace(' ', 'T'));
  return parsed.isValid() ? parsed : null;
};

export const formatIssuedOn = (value: string | null | undefined) =>
  parseIssuedOn(value)?.format('MMM D, YYYY') ?? '—';

export type CredentialTarget = {
  kind: 'course' | 'program' | 'pathway';
  id: string;
  name: string;
  /** A program's key, when the credential carries it; an issue names the program by key. */
  key?: string;
};

/** Everything a credential can be issued for, in the order the API lists them. */
export const credentialTargets = (
  credential: Pick<CredentialDefinition, 'courses' | 'programs' | 'pathways'> | null | undefined,
): CredentialTarget[] => [
  ...(credential?.courses ?? []).map((course) => ({
    kind: 'course' as const,
    id: course.course_id,
    name: course.name || course.course_id,
  })),
  ...(credential?.programs ?? []).map((program) => ({
    kind: 'program' as const,
    id: program.program_id,
    name: program.name || program.program_id,
    ...(program.program_key ? { key: program.program_key } : {}),
  })),
  ...(credential?.pathways ?? []).map((pathway) => ({
    kind: 'pathway' as const,
    id: pathway.pathway_id,
    name: pathway.name || pathway.pathway_id,
  })),
];

export const targetKey = (target: Pick<CredentialTarget, 'kind' | 'id'>) =>
  `${target.kind}:${target.id}`;

/** The course / program / pathway an issued certificate was earned for. */
export const issuedFor = (
  issued: Pick<IssuedCredential, 'course' | 'program' | 'pathway'>,
): CredentialTarget | null => {
  if (issued.course) {
    return {
      kind: 'course',
      id: issued.course.course_id,
      name: issued.course.name || issued.course.course_id,
    };
  }
  if (issued.program) {
    return {
      kind: 'program',
      id: issued.program.program_id,
      name: issued.program.name || issued.program.program_id,
    };
  }
  if (issued.pathway) {
    return {
      kind: 'pathway',
      id: issued.pathway.pathway_id,
      name: issued.pathway.name || issued.pathway.pathway_id,
    };
  }
  return null;
};

export const recipientLabel = (issued: Pick<IssuedCredential, 'recipient'>) =>
  issued.recipient?.name?.trim() || issued.recipient?.username || 'Unknown learner';

export const certificatesPath = (tenant: string) => `/platform/${tenant}/certificates`;

export const certificatePath = (tenant: string, entityId: string) =>
  `${certificatesPath(tenant)}/${encodeURIComponent(entityId)}`;

/** The shareable, sign-in-free page for one issued certificate. */
export const publicCertificatePath = (assertionEntityId: string) =>
  `/certificates/${encodeURIComponent(assertionEntityId)}`;

/** The absolute shareable address, for profiles and share links. */
export const publicCertificateUrl = (assertionEntityId: string) =>
  `${window.location.origin}${publicCertificatePath(assertionEntityId)}`;

/** The same certificate inside the signed-in app, for people who have an account here. */
export const inAppCertificatePath = (tenant: string, assertionEntityId: string) =>
  `/platform/${tenant}/credentials/${encodeURIComponent(assertionEntityId)}`;

export const targetPath = (tenant: string, target: Pick<CredentialTarget, 'kind' | 'id'>) => {
  switch (target.kind) {
    case 'course':
      return `/platform/${tenant}/courses/${encodeURIComponent(target.id)}`;
    case 'program':
      return `/platform/${tenant}/programs/${encodeURIComponent(target.id)}`;
    default:
      return null;
  }
};

export const CERTIFICATE_FALLBACK_TITLE = 'Certificate of Achievement';

/** The words every share surface uses: page title, social card, post text. */
export function certificateSeoText(certificate: PublicCertificate) {
  const recipient = certificate.recipient?.name?.trim() || null;
  const itemName = certificate.course?.name?.trim() || null;
  const certificateTitle =
    certificate.credentialDetails?.name_override?.trim() || CERTIFICATE_FALLBACK_TITLE;
  const issuedOn = parseIssuedOn(certificate.issuedOn)
    ? formatIssuedOn(certificate.issuedOn)
    : null;
  const achievement = itemName ? `a certificate for ${itemName}` : `the ${certificateTitle}`;
  const title = recipient
    ? `${recipient} earned ${achievement}`
    : itemName
      ? `Certificate for ${itemName}`
      : certificateTitle;
  const description = [
    `Verified certificate issued${recipient ? ` to ${recipient}` : ''}`,
    itemName ? ` for completing ${itemName}` : '',
    issuedOn ? ` on ${issuedOn}` : '',
    '. View and verify it online.',
  ].join('');
  return { recipient, itemName, certificateTitle, issuedOn, title, description };
}

/** "Course certificate" → ["COURSE", "CERTIFICATE"]; one word stays one line. */
export const sealLines = (label: string) => {
  const words = label.trim().toUpperCase().split(/\s+/).filter(Boolean);
  if (words.length <= 1) return words;
  return [words.slice(0, -1).join(' '), words[words.length - 1]];
};
