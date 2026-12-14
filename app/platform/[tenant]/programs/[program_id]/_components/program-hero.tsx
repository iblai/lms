'use client';

import Image from 'next/image';
import { ContentHero, type ContentHeroFact } from '@/components/content-hero';
import { SkeletonCourseAccessBtn } from '@/components/skeleton-course-access-btn';

export type ProgramFact = ContentHeroFact;

interface ProgramHeroProps {
  title: string;
  subject?: string;
  description?: string;
  image: string;
  fallbackImage: string;
  facts: ProgramFact[];
  cta?: { label: string; onClick: () => void; disabled?: boolean } | null;
  /** Holds the CTA's place, as the course page does, until the page knows which to offer. */
  ctaLoading?: boolean;
  /** Shown instead of the CTA once the learner is enrolled. */
  enrolled?: boolean;
  /** Completion percentage; omitted when the learner has none. */
  completion?: number | null;
  /** A short line beside the CTA, e.g. the enrollment deadline. */
  ctaNote?: string;
  /** The program banner, shown behind the hero. */
  banner?: string;
}

export function ProgramHero({
  title,
  subject,
  description,
  image,
  fallbackImage,
  facts,
  cta,
  ctaLoading,
  enrolled,
  completion,
  ctaNote,
  banner,
}: ProgramHeroProps) {
  const action = ctaLoading ? (
    <div className="w-56" data-testid="program-page-cta-loading">
      <SkeletonCourseAccessBtn />
    </div>
  ) : cta ? (
    <button
      type="button"
      onClick={cta.onClick}
      disabled={cta.disabled}
      className="rounded-md bg-gradient-to-r from-[var(--button-primary-gradient-from)] to-[var(--button-primary-gradient-to)] px-8 py-3 font-medium text-[var(--button-primary-text)] shadow-sm transition-opacity hover:opacity-[var(--button-primary-hover-opacity)] disabled:opacity-50"
      data-testid="program-page-cta"
    >
      {cta.label}
    </button>
  ) : enrolled ? (
    <span className="rounded-full bg-amber-100 px-4 py-2 text-sm font-medium text-amber-800">
      You&apos;re enrolled
    </span>
  ) : null;

  return (
    <ContentHero
      testIdPrefix="program"
      eyebrow={`Program${subject ? ` · ${subject}` : ''}`}
      title={title}
      description={description}
      action={action}
      actionNote={ctaNote}
      progress={completion}
      facts={facts}
      backgroundImage={banner}
      media={
        <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-white">
          <Image
            src={image}
            alt={title}
            fill
            unoptimized
            className="object-cover"
            data-testid="program-page-card-image"
            onError={(event) => {
              event.currentTarget.src = fallbackImage;
            }}
          />
        </div>
      }
    />
  );
}
