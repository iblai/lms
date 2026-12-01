import { Assertion } from '@iblai/iblai-api';

export interface Expires {
  amount: number | null;
  duration: string | null;
}

export interface Signatory {
  name: string;
  title?: string | null;
  signature?: string | null;
}

export interface IssuerDetails {
  name: string;
  org: string;
  entityId: string;
  signatories: Signatory[];
  url: string | null;
  iconImage: string | null;
  allowed_template_tags: unknown | null;
}

export interface CredentialCourse {
  name: string;
  course_id: string;
}

export interface CredentialProgram {
  name: string;
  program_id: string;
  /** The program's key (`program-v1:…`), what an issue names it by; not every DM sends it. */
  program_key?: string | null;
}

export interface CredentialPathway {
  name: string;
  pathway_id: string;
}

export type CredentialSignal = 'COURSE_PASSED' | 'COURSE_COMPLETED';

export type CredentialType =
  | 'MICROCREDENTIAL'
  | 'CERTIFICATE'
  | 'PROGRAM_CERTIFICATE'
  | 'COURSE_CERTIFICATE'
  | 'PATHWAY_CERTIFICATE';

/** A credential definition (the certificate template attached to courses / programs). */
export interface CredentialDetails {
  entityId: string;
  name: string;
  name_override: string | null;
  description: string | null;
  criteriaUrl: string | null;
  criteriaNarrative: string | null;
  createdAt: string;
  iconImage: string | null;
  icon_image_id: number | null;
  backgroundImage: string | null;
  background_image_id: number | null;
  thumbnailImage: string | null;
  thumbnail_image_id: number | null;
  catalog_items: string[];
  courses: CredentialCourse[];
  programs: CredentialProgram[];
  pathways: CredentialPathway[];
  issuerDetails: IssuerDetails | null;
  html_template: string | null;
  css_template: string | null;
  metadata: Record<string, unknown> | null;
  credentialType: CredentialType | string | null;
  expires: Expires;
  tags: unknown | null;
  signatories: Signatory[];
  signal: CredentialSignal | string | null;
}

export type CredentialDefinition = CredentialDetails;

export interface CredentialRecipient {
  username: string;
  name?: string | null;
}

export interface CredentialMetadata {
  org_id: string | null;
  assigned_at: string;
  assigned_by: string;
  assignment_id: string;
  issuance_type: string;
  assigned_by_id: number;
}

/** An issued certificate (a DM "assertion"). */
export interface IssuedCredential {
  entityId: string;
  issuedOn: string;
  credentialDetails: CredentialDetails;
  recipient: CredentialRecipient;
  metadata: Partial<CredentialMetadata> | null;
  course: CredentialCourse | null;
  program: CredentialProgram | null;
  pathway?: CredentialPathway | null;
  narrative: string | null;
  revoked: boolean;
  revocationReason: string | null;
  acceptance: string;
  expires: string | null;
}

export type Credential = IssuedCredential;

export interface Paginated<T> {
  next: string | null;
  previous: string | null;
  count: number;
  data: T[];
  num_pages: number;
  page_number: number;
  max_page_size?: number;
}

/** Body of `POST/PUT .../credentials/orgs/<org>/users/<me>/[<id>]`. */
export interface CredentialPayload {
  name: string;
  description?: string;
  issuer: string;
  credentialType?: CredentialType | string;
  signal?: CredentialSignal | string;
  courses?: string[];
  programs?: string[];
  pathways?: string[];
  icon_image_id?: number | null;
}

export interface IssueCredentialPayload {
  recipient: { identity: string };
  course?: string;
  program?: string;
  pathway?: string;
}

export interface BulkIssueCredentialPayload {
  users: string[];
  course?: string;
  program?: string;
  pathway?: string;
}

export interface BulkIssueResult {
  issued: string[];
  skipped: string[];
}

export interface UploadedCredentialImage {
  id: number;
  name: string | null;
  image: string;
}

export type CredentialsResponse = {
  data: Assertion[];
};

export type CustomAssertion = Assertion & {
  credentialDetails: Record<string, any>;
};

/** What DM's anonymous lookup of an issued certificate returns; 404 once revoked. */
export interface PublicCertificate {
  entityId: string;
  issuedOn: string;
  credentialDetails: {
    name_override: string | null;
    signatories: Signatory[];
    issuerDetails?: { signatories: Signatory[] };
  };
  recipient: { name: string | null };
  course: CredentialCourse | null;
}
