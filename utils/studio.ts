import { config } from '@/lib/config';

export type StudioView = 'courses' | 'programs';

export const STUDIO_VIEWS: StudioView[] = ['courses', 'programs'];

/**
 * The content types Studio lists, from `?content=courses,programs`. Unknown
 * values are dropped, and courses alone is the default.
 */
export const parseStudioViews = (param: string | null | undefined): StudioView[] => {
  const requested = (param ?? '').split(',');
  const views = STUDIO_VIEWS.filter((view) => requested.includes(view));
  return views.length > 0 ? views : ['courses'];
};

export const studioBasePath = (tenant: string) => `/platform/${tenant}/studio`;

export const studioCoursePath = (tenant: string, courseKey: string, section = 'details') =>
  `${studioBasePath(tenant)}/courses/${encodeURIComponent(courseKey)}/${section}`;

export const programPath = (tenant: string, programId: string) =>
  `/platform/${tenant}/programs/${encodeURIComponent(programId)}`;

/** Studio's own page for a course (outline, units, xblocks) — what the Outline section embeds. */
export const studioAuthoringUrl = (courseKey: string) =>
  `${config.urls.studioUrl()}/course/${courseKey}`;

/**
 * The edX SSO login view: signs the browser into edX with a one-time code and
 * redirects to `redirectUrl`. Studio has no IBL sign-in of its own, so an
 * embedded Studio page is always entered through this.
 */
export const edxSsoLoginUrl = (code: string, redirectUrl: string) =>
  `${config.urls.legacyLmsUrl()}/ibl/ai/sso/backend/edx/login?code=${encodeURIComponent(
    code,
  )}&redirect_url=${encodeURIComponent(redirectUrl)}`;

/** `course-v1:{org}+{number}+{run}` → `{org}`; empty for anything else. */
export const courseOrg = (courseKey: string) =>
  courseKey.match(/^course-v1:([^+]+)\+[^+]+\+[^+]+$/)?.[1] ?? '';

/** A program ID derived from its name: lowercase letters, digits and hyphens. */
export const programIdFromName = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 50);

export const isValidProgramId = (programId: string) => /^[A-Za-z0-9_-]+$/.test(programId);

const pad = (value: number) => String(value).padStart(2, '0');

/**
 * An ISO timestamp as a `datetime-local` input value in the browser's
 * timezone (`2026-06-19T19:28`), the way Studio's own pickers show it; empty
 * when unset or unparsable.
 */
export const toDateTimeInputValue = (value: unknown) => {
  if (typeof value !== 'string' || !value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`;
};

/**
 * A `datetime-local` value back to the UTC timestamp the settings endpoint
 * stores. The original timestamp is kept while it still reads as the same
 * local minute, so saving an untouched form never rewrites a date.
 */
export const fromDateTimeInputValue = (value: string, original: unknown) => {
  if (!value) return null;
  if (toDateTimeInputValue(original) === value) return original as string;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString().replace(/\.\d{3}Z$/, 'Z');
};

/** `2026-06-19T19:28:12Z` → `2026-06-19` for a date input; empty when unset. */
export const toDateInputValue = (value: unknown) =>
  typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value) ? value.slice(0, 10) : '';

/**
 * A date input value back to the ISO timestamp the settings endpoint stores.
 * The original timestamp is kept when the day is unchanged, so saving an
 * untouched form never shifts a course's start time to midnight.
 */
export const fromDateInputValue = (value: string, original: unknown) => {
  if (!value) return null;
  if (typeof original === 'string' && original.slice(0, 10) === value) return original;
  return `${value}T00:00:00Z`;
};
