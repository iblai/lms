'use client';

import Image from 'next/image';
import { resolveLmsAssetUrl } from '@/utils/helpers';

const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '');
const list = (value: unknown) =>
  Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === 'string') : [];

/**
 * The program's banner, description and topics, shown to everyone who opens
 * the program page. The dates, price and credential sit in the page's sidebar.
 */
export function ProgramAbout({ details }: { details: Record<string, unknown> }) {
  const description = text(details.description);
  const subject = text(details.subject);
  const banner = resolveLmsAssetUrl(text(details.banner_image));
  const topics = list(details.topics);
  const tags = list(details.tags);

  return (
    <div className="space-y-6" data-testid="program-about">
      {banner && (
        <div className="relative aspect-[3/1] w-full overflow-hidden rounded-lg border border-gray-200 bg-gray-100">
          <Image
            src={banner}
            alt=""
            fill
            unoptimized
            className="object-cover"
            data-testid="program-about-banner"
          />
        </div>
      )}

      <section className="rounded-lg border border-gray-200 bg-white p-6">
        <h2 className="text-lg font-medium text-gray-800">About this program</h2>
        {subject && <p className="mt-1 text-sm font-medium text-amber-700">{subject}</p>}
        {description ? (
          <p className="mt-4 whitespace-pre-line text-gray-600">{description}</p>
        ) : (
          <p className="mt-4 text-sm text-gray-500 italic">No description available.</p>
        )}

        {(topics.length > 0 || tags.length > 0) && (
          <div className="mt-6 space-y-3" data-testid="program-chips">
            {topics.length > 0 && (
              <div>
                <p className="mb-2 text-xs font-medium tracking-wide text-gray-500 uppercase">
                  Topics
                </p>
                <div className="flex flex-wrap gap-2">
                  {topics.map((topic) => (
                    <span
                      key={topic}
                      className="rounded-full bg-amber-50 px-3 py-1 text-sm text-amber-800"
                    >
                      {topic}
                    </span>
                  ))}
                </div>
              </div>
            )}
            {tags.length > 0 && (
              <div>
                <p className="mb-2 text-xs font-medium tracking-wide text-gray-500 uppercase">
                  Tags
                </p>
                <div className="flex flex-wrap gap-2">
                  {tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-gray-100 px-3 py-1 text-sm text-gray-700"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
