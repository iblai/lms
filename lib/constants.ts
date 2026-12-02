export enum SERVICES {
  /**
   * The Open edX LMS through DM's `/v1/lms/{edx_path}` proxy, with the DM
   * token (DM mints the edX JWT server-side; the app holds none). The proxy
   * refuses the `/api/ibl/...` family except the paths DM opens one by one,
   * and the course or org a request names must belong to the token's platform.
   */
  LMS = 'LMS',
  AXD = 'AXD',
  DM = 'DM',
  /** Open edX Studio through DM's `/v1/studio/{edx_path}` proxy, like `LMS`. */
  STUDIO = 'STUDIO',
}

/**
 * How long catalog-ish caches (search results, enrollments,
 * recommendations) outlive their last subscriber, in seconds. Long enough
 * that navigating away from Home/Discover and back renders instantly from
 * cache instead of refetching behind a loader.
 */
export const CATALOG_CACHE_SECONDS = 600;

/**
 * How long a course's `course_metadata` payload outlives its last
 * subscriber, in seconds. The payload is effectively static (title, dates,
 * artwork), every lazy trigger drops its subscription as soon as the next
 * one fires, and the same course is looked up from several places (course
 * page, navbar title, enrolled-card artwork), so the RTK Query 60s default
 * meant the same course was refetched over and over.
 */
export const COURSE_METADATA_CACHE_SECONDS = 1800;

export const NON_AUTH_PAGES = {
  START: '/start',
};
