import { describe, it, expect, vi } from 'vitest';

vi.mock('@/lib/config', () => ({
  config: {
    urls: {
      studioUrl: () => 'https://studio.example.com',
      legacyLmsUrl: () => 'https://learn.example.com',
    },
  },
}));

import {
  courseOrg,
  edxSsoLoginUrl,
  fromDateInputValue,
  fromDateTimeInputValue,
  isValidProgramId,
  parseStudioViews,
  programIdFromName,
  programPath,
  studioAuthoringUrl,
  studioBasePath,
  studioCoursePath,
  toDateInputValue,
  toDateTimeInputValue,
} from '../studio';

const COURSE_KEY = 'course-v1:org+CS101+2026';

describe('courseOrg', () => {
  it('reads the organization from a course key only', () => {
    expect(courseOrg(COURSE_KEY)).toBe('org');
    expect(courseOrg('program-v1:org+P1')).toBe('');
    expect(courseOrg('')).toBe('');
  });
});

describe('studio paths', () => {
  it('builds the Studio home path for a tenant', () => {
    expect(studioBasePath('acme')).toBe('/platform/acme/studio');
  });

  it('builds a course path, defaulting to the details section', () => {
    expect(studioCoursePath('acme', COURSE_KEY)).toBe(
      '/platform/acme/studio/courses/course-v1%3Aorg%2BCS101%2B2026/details',
    );
    expect(studioCoursePath('acme', COURSE_KEY, 'outline')).toBe(
      '/platform/acme/studio/courses/course-v1%3Aorg%2BCS101%2B2026/outline',
    );
  });

  it('builds the program page path from the program id', () => {
    expect(programPath('acme', 'data science')).toBe('/platform/acme/programs/data%20science');
  });

  it('points the authoring URL at the course page on the Studio host', () => {
    expect(studioAuthoringUrl(COURSE_KEY)).toBe(`https://studio.example.com/course/${COURSE_KEY}`);
  });

  it('builds the SSO login URL with an encoded code and redirect', () => {
    expect(edxSsoLoginUrl('a b', 'https://apps.learn.example.com/x?y=1')).toBe(
      'https://learn.example.com/ibl/ai/sso/backend/edx/login?code=a%20b&redirect_url=https%3A%2F%2Fapps.learn.example.com%2Fx%3Fy%3D1',
    );
  });
});

describe('program IDs', () => {
  it('derives an ID from the program name', () => {
    expect(programIdFromName('  Data Science: Fundamentals!  ')).toBe('data-science-fundamentals');
    expect(programIdFromName('!!!')).toBe('');
    expect(programIdFromName('a'.repeat(80))).toHaveLength(50);
  });

  it('accepts letters, digits, hyphens and underscores only', () => {
    expect(isValidProgramId('data-science_101')).toBe(true);
    expect(isValidProgramId('data science')).toBe(false);
    expect(isValidProgramId('')).toBe(false);
  });
});

describe('date input conversion', () => {
  it('reads the day out of an ISO timestamp', () => {
    expect(toDateInputValue('2026-06-19T19:28:12Z')).toBe('2026-06-19');
    expect(toDateInputValue(null)).toBe('');
    expect(toDateInputValue('soon')).toBe('');
  });

  it('keeps the original timestamp when the day is unchanged', () => {
    expect(fromDateInputValue('2026-06-19', '2026-06-19T19:28:12Z')).toBe('2026-06-19T19:28:12Z');
  });

  it('stores midnight UTC for a changed day and null for a cleared one', () => {
    expect(fromDateInputValue('2026-07-01', '2026-06-19T19:28:12Z')).toBe('2026-07-01T00:00:00Z');
    expect(fromDateInputValue('2026-07-01', null)).toBe('2026-07-01T00:00:00Z');
    expect(fromDateInputValue('', '2026-06-19T19:28:12Z')).toBeNull();
  });
});

describe('datetime-local conversion', () => {
  const iso = '2026-06-19T19:28:12Z';
  const local = () => {
    const date = new Date(iso);
    const pad = (value: number) => String(value).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
      date.getHours(),
    )}:${pad(date.getMinutes())}`;
  };

  it('shows a timestamp in the local timezone and nothing for unset or junk', () => {
    expect(toDateTimeInputValue(iso)).toBe(local());
    expect(toDateTimeInputValue(null)).toBe('');
    expect(toDateTimeInputValue('')).toBe('');
    expect(toDateTimeInputValue('soon')).toBe('');
  });

  it('keeps the original timestamp while the local minute is unchanged', () => {
    expect(fromDateTimeInputValue(local(), iso)).toBe(iso);
  });

  it('stores a changed local time as a UTC timestamp without milliseconds', () => {
    const changed = fromDateTimeInputValue('2026-07-01T09:30', iso);
    expect(changed).toBe(new Date('2026-07-01T09:30').toISOString().replace(/\.\d{3}Z$/, 'Z'));
    expect(fromDateTimeInputValue('', iso)).toBeNull();
    expect(fromDateTimeInputValue('not a date', null)).toBeNull();
  });
});

describe('parseStudioViews', () => {
  it('reads the content types in a fixed order and drops unknown ones', () => {
    expect(parseStudioViews('programs,courses')).toEqual(['courses', 'programs']);
    expect(parseStudioViews('programs,pathways')).toEqual(['programs']);
  });

  it('defaults to courses', () => {
    expect(parseStudioViews(null)).toEqual(['courses']);
    expect(parseStudioViews('')).toEqual(['courses']);
    expect(parseStudioViews('nonsense')).toEqual(['courses']);
  });
});
