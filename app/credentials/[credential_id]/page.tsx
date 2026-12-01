import {
  PublicCertificatePage,
  certificatePageMetadata,
  type CertificateRouteParams,
} from '@/components/certificates/public-certificate-page';

export function generateMetadata(props: CertificateRouteParams) {
  return certificatePageMetadata(props);
}

export default function Page(props: CertificateRouteParams) {
  return <PublicCertificatePage {...props} />;
}
