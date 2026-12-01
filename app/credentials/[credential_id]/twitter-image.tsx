import { renderCertificateSocialImage } from '@/lib/certificate-social-image';

export const runtime = 'nodejs';
export const alt = 'Verified certificate';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

type Params = { credential_id: string };

export default async function Image({ params }: { params: Params | Promise<Params> }) {
  const { credential_id } = await params;
  return renderCertificateSocialImage(decodeURIComponent(credential_id));
}
