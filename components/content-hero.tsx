'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Image from 'next/image';
import type { LucideIcon } from 'lucide-react';

export interface ContentHeroFact {
  key: string;
  icon: LucideIcon;
  label: string;
  value: string;
}

interface ContentHeroProps {
  /** Prefixes the test ids, e.g. `program` → `program-hero`. */
  testIdPrefix: string;
  eyebrow: string;
  title: string;
  description?: string;
  /** The image (or video preview) on the right. */
  media: ReactNode;
  /** The call to action, or what replaces it once the learner has access. */
  action?: ReactNode;
  /** A short line beside the action, e.g. the enrollment deadline. */
  actionNote?: string;
  /** Completion percentage; omitted when there is nothing to show. */
  progress?: number | null;
  facts: ContentHeroFact[];
  /** The banner, laid behind the hero under a dark overlay. */
  backgroundImage?: string;
}

/**
 * The headline of a course or program page: what it is, the call to action
 * and the key facts, laid out like a catalog page. The page's `h1` is the
 * navbar title, so the title here is an `h2` styled as the headline.
 */
export function ContentHero({
  testIdPrefix,
  eyebrow,
  title,
  description,
  media,
  action,
  actionNote,
  progress,
  facts,
  backgroundImage,
}: ContentHeroProps) {
  const hasProgress = typeof progress === 'number';
  const [backgroundFailed, setBackgroundFailed] = useState(false);
  useEffect(() => setBackgroundFailed(false), [backgroundImage]);
  const onBanner = !!backgroundImage && !backgroundFailed;

  return (
    <section
      className={`relative overflow-hidden border-b border-gray-200 ${
        onBanner ? 'bg-gray-900' : 'bg-gradient-to-br from-amber-50 via-white to-amber-50'
      }`}
      data-testid={`${testIdPrefix}-hero`}
      data-banner={onBanner ? 'true' : undefined}
    >
      {onBanner && (
        <>
          <Image
            src={backgroundImage}
            alt=""
            fill
            unoptimized
            priority
            className="object-cover"
            data-testid={`${testIdPrefix}-hero-background`}
            onError={() => setBackgroundFailed(true)}
          />
          {/* Darkest behind the text on the left so it stays readable on any banner. */}
          <div
            className="absolute inset-0 bg-gradient-to-r from-gray-900/90 via-gray-900/75 to-gray-900/40"
            aria-hidden
          />
        </>
      )}
      <div className="relative grid w-full gap-8 px-6 pt-8 pb-6 md:grid-cols-[minmax(0,1fr)_320px] md:items-center md:pt-10 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0">
          <p
            className={`text-xs font-semibold tracking-wider uppercase ${
              onBanner ? 'text-gray-200' : 'text-amber-700'
            }`}
          >
            {eyebrow}
          </p>
          <h2
            className={`mt-2 text-2xl font-semibold sm:text-3xl lg:text-4xl ${
              onBanner ? 'text-white' : 'text-gray-900'
            }`}
            data-testid={`${testIdPrefix}-hero-title`}
          >
            {title}
          </h2>
          {description && (
            <p
              className={`mt-3 line-clamp-3 max-w-2xl whitespace-pre-line ${
                onBanner ? 'text-gray-100' : 'text-gray-600'
              }`}
            >
              {description}
            </p>
          )}

          {(action || actionNote) && (
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
              {action}
              {actionNote && (
                <p className={`text-sm ${onBanner ? 'text-gray-100' : 'text-gray-600'}`}>
                  {actionNote}
                </p>
              )}
            </div>
          )}

          {hasProgress && (
            <div className="mt-6 max-w-md space-y-2" data-testid={`${testIdPrefix}-progress`}>
              <div className="flex justify-between text-sm">
                <span className={onBanner ? 'text-gray-100' : 'text-gray-600'}>Your progress</span>
                <span className={`font-medium ${onBanner ? 'text-white' : 'text-gray-800'}`}>
                  {Math.round(progress)}%
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-gray-200">
                <div
                  className="h-2 rounded-full bg-amber-500"
                  style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
                />
              </div>
            </div>
          )}
        </div>

        <div className="w-full overflow-hidden rounded-xl shadow-md">{media}</div>
      </div>

      {facts.length > 0 && (
        <div className="relative w-full px-6 pb-8">
          {/* One row that scrolls sideways when the facts outgrow it; focusable
              so keyboard users can scroll it too. */}
          <dl
            className="flex overflow-x-auto rounded-xl border border-gray-200 bg-white shadow-sm focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:outline-none"
            style={{ scrollbarWidth: 'thin' }}
            tabIndex={0}
            aria-label="Key facts"
            data-testid={`${testIdPrefix}-page-facts`}
            data-tour={`${testIdPrefix}-facts`}
          >
            {facts.map(({ key, icon: Icon, value, label }, index) => (
              <div
                key={key}
                className={`flex flex-1 shrink-0 items-start gap-3 p-4 ${
                  index < facts.length - 1 ? 'border-r border-gray-200' : ''
                }`}
                style={{ minWidth: '11rem' }}
              >
                <Icon className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" aria-hidden />
                <div className="min-w-0">
                  <dt className="text-sm whitespace-nowrap text-gray-500">{label}</dt>
                  <dd className="font-semibold break-words text-gray-900">{value}</dd>
                </div>
              </div>
            ))}
          </dl>
        </div>
      )}
    </section>
  );
}
