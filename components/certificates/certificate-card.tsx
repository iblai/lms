'use client';

import Link from 'next/link';
import { CertificateThumbnail } from '@iblai/iblai-js/web-containers';
import type { CredentialDefinition, Signatory } from '@/types/credentials';
import {
  certificatePath,
  credentialTargets,
  credentialTypeLabel,
  formatIssuedOn,
} from '@/utils/certificates';

/** "Course A, Course B +2 more" for a credential's attachments. */
export const attachmentsSummary = (credential: CredentialDefinition, shown = 2) => {
  const names = credentialTargets(credential).map((target) => target.name);
  if (names.length === 0) return 'Not attached';
  const rest = names.length - shown;
  return rest > 0 ? `${names.slice(0, shown).join(', ')} +${rest} more` : names.join(', ');
};

export const PREVIEW_RECIPIENT = 'Learner name';

export const credentialSignatories = (credential: CredentialDefinition): Signatory[] =>
  credential.signatories?.length
    ? credential.signatories
    : (credential.issuerDetails?.signatories ?? []);

export function CertificateCard({
  tenant,
  credential,
  logo,
}: {
  tenant: string;
  credential: CredentialDefinition;
  /** The organisation's logo, printed on every certificate. */
  logo?: string | null;
}) {
  const attachments = attachmentsSummary(credential);
  return (
    <div
      className="relative flex h-full flex-col overflow-hidden rounded-md border border-gray-200 bg-white shadow-sm transition-transform duration-500 ease-in-out hover:scale-105"
      data-testid="certificate-card"
    >
      <div className="relative aspect-video w-full overflow-hidden bg-gray-100">
        {/* What a learner's copy looks like, issued today to a stand-in name. */}
        <div className="absolute inset-0 m-3">
          <CertificateThumbnail
            title={credential.name_override || credential.name}
            recipient={PREVIEW_RECIPIENT}
            itemName={credentialTargets(credential)[0]?.name}
            issuedOn={formatIssuedOn(new Date().toISOString())}
            signatories={credentialSignatories(credential)}
            logo={logo}
            sealLabel={credentialTypeLabel(credential.credentialType)}
            issuerName={credential.issuerDetails?.name}
          />
        </div>
        <div className="absolute bottom-2 left-2 rounded-sm bg-amber-500 px-2 py-1 text-xs text-white uppercase">
          {credentialTypeLabel(credential.credentialType)}
        </div>
      </div>
      <div className="flex flex-1 flex-col p-4 pb-3">
        <h3 className="line-clamp-2 h-10 text-xs font-medium text-gray-900 sm:text-sm">
          {/* Stretched over the card so the whole card opens it. */}
          <Link
            href={certificatePath(tenant, credential.entityId)}
            className="after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:rounded-md focus-visible:after:ring-2 focus-visible:after:ring-[var(--primary)]"
          >
            {credential.name}
          </Link>
        </h3>
        <p className="mt-3 truncate text-xs text-gray-500" title={attachments}>
          {attachments}
        </p>
      </div>
    </div>
  );
}
