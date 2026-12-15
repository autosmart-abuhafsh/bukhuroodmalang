export type Language = 'id' | 'ar';

export interface BilingualText {
  id: string;
  ar: string;
}

export interface HeroContent {
  brandTitle: BilingualText;
  headline: BilingualText;
  description: BilingualText;
  originNote: BilingualText;
  imageUrl: string;
}

export interface CompanyProfile {
  summary: BilingualText;
  history: BilingualText;
  origin: BilingualText;
  vision: BilingualText;
  mission: BilingualText;
  productionFocus: BilingualText;
  qualityCommitment: BilingualText;
  partnershipCommitment: BilingualText;
}

export type ProductCategory = 'bukhur_kalimantan' | 'oud_chips' | 'bukhur_blend' | 'bulk_b2b';

export interface Product {
  id: string;
  code: string;
  nameId: string;
  nameAr: string;
  category: ProductCategory;
  imageUrl: string;
  description: BilingualText;
  specifications: BilingualText;
  origin: BilingualText;
  aromaProfile: BilingualText;
  packagingSize: BilingualText;
  moq: BilingualText;
  published: boolean;
  isDemo: boolean;
  updatedAt: string;
}

export interface ProductionStage {
  id: string;
  order: number;
  title: BilingualText;
  description: BilingualText;
  imageUrl: string;
}

export type DocumentCategory =
  | 'company_legality'
  | 'producer_identity'
  | 'trade_document'
  | 'origin_document'
  | 'export_document'
  | 'saudi_partnership_doc'
  | 'verified_certificate';

export type DocumentVisibility = 'public_download' | 'view_only' | 'partner_request' | 'private_admin';
export type DocumentVerificationStatus = 'placeholder_demo' | 'pending_verification' | 'verified';

export interface LegalityDocument {
  id: string;
  category: DocumentCategory;
  title: BilingualText;
  referencePlaceholder: string;
  description: BilingualText;
  visibility: DocumentVisibility;
  status: DocumentVerificationStatus;
  scopeType: 'corporate_b2b' | 'regulatory_compliance';
  fileUrl?: string;
  fileName?: string;
  updatedAt: string;
}

export type AgreementStatus =
  | 'draft'
  | 'under_review'
  | 'needs_revision'
  | 'internally_approved'
  | 'sent_to_partner'
  | 'signed'
  | 'completed'
  | 'cancelled'
  | 'archived';

export type AgreementLanguageMode = 'id' | 'ar' | 'bilingual';

export type AgreementBlockType = 'heading' | 'article' | 'paragraph' | 'list' | 'table' | 'signature';
export type TextAlignment = 'left' | 'center' | 'right' | 'justify';
export type LineSpacing = 'compact' | 'normal' | 'relaxed';

export interface AgreementBlock {
  id: string;
  type: AgreementBlockType;
  articleNumber?: string;
  contentId: string;
  contentAr: string;
  listStyle?: 'bullet' | 'numbered';
  itemsId?: string[];
  itemsAr?: string[];
  tableHeaders?: string[];
  tableRows?: string[][];
  align: TextAlignment;
  spacing: LineSpacing;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
}

export interface AgreementRevision {
  id: string;
  version: number;
  changedBy: string;
  changedByEmail: string;
  changedAt: string;
  changedSections: string[];
  statusAtRevision: AgreementStatus;
}

export interface SignedDocumentRecord {
  fileId: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  uploadedBy: string;
  uploadedAt: string;
  signedDateNote: string;
}

export interface CommercialAgreement {
  id: string;
  classification: 'b2b_commercial';
  isPrivate: true;
  languageMode: AgreementLanguageMode;
  showLogo: boolean;
  status: AgreementStatus;
  version: number;
  // 28 structured agreement fields
  title: string;
  titleAr: string;
  agreementNumber: string;
  agreementDate: string;
  firstPartyName: string;
  firstPartyIdentity: string;
  firstPartyAddress: string;
  secondPartyName: string;
  secondPartyIdentity: string;
  secondPartyAddress: string;
  country: string;
  partnershipType: string;
  productDescription: string;
  orderQuantity: string;
  unitPrice: string;
  totalPrice: string;
  currency: 'SAR' | 'USD' | 'IDR';
  paymentTerms: string;
  shippingTerms: string;
  shippingLocation: string;
  shippingSchedule: string;
  qualityTerms: string;
  packagingTerms: string;
  firstPartyRightsObligations: string;
  secondPartyRightsObligations: string;
  confidentiality: string;
  forceMajeure: string;
  disputeResolution: string;
  governingLaw: string;
  validityPeriod: string;
  additionalTerms: string;
  signatureFirstPartyName: string;
  signatureFirstPartyTitle: string;
  signatureSecondPartyName: string;
  signatureSecondPartyTitle: string;
  signaturePlaceDate: string;
  // Rich manual editor document blocks
  blocks: AgreementBlock[];
  // Human review acknowledgement for bilingual legal text
  humanLegalReviewed: boolean;
  // Private signed final document upload (required for legal execution)
  signedDocument: SignedDocumentRecord | null;
  // Full revision history
  revisions: AgreementRevision[];
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

export type InquiryStatus = 'new' | 'reviewing' | 'discussion' | 'negotiation' | 'completed';

export interface PartnershipInquiry {
  id: string;
  fullName: string;
  companyName: string;
  country: string;
  city: string;
  email: string;
  whatsapp: string;
  businessType: string;
  productInterest: string;
  estimatedOrder: string;
  partnershipType: string;
  message: string;
  language: Language;
  status: InquiryStatus;
  internalNotes: string;
  createdAt: string;
}

export type GalleryCategory = 'product_photo' | 'production_doc' | 'packaging' | 'company_activity' | 'official_video';

export interface GalleryItem {
  id: string;
  category: GalleryCategory;
  mediaType: 'image' | 'video';
  title: BilingualText;
  caption: BilingualText;
  url: string;
  posterUrl?: string;
  isDemo: boolean;
}

export interface MediaAsset {
  id: string;
  name: string;
  type: 'image' | 'video' | 'document';
  mimeType?: string;
  sizeBytes?: number;
  url: string;
  source: 'generated' | 'uploaded_server' | 'external';
  createdAt: string;
}

export interface OfficialContact {
  whatsapp: string;
  email: string;
  companyAddress: BilingualText;
  productionAddress: BilingualText;
  instagram: string;
  facebook: string;
  linkedin: string;
  googleMapsUrl: string;
  operatingHours: BilingualText;
  isPlaceholder: boolean;
}

export interface AppsScriptConfig {
  enabled: boolean;
  webAppUrl: string;
  hasSecret: boolean;
  lastSyncedAt: string;
  lastSyncStatus: string;
}

export interface SiteSettings {
  defaultLanguage: Language;
  siteName: string;
  seoDescriptionId: string;
  seoDescriptionAr: string;
  showDemoMarkers: boolean;
  storageMode: 'server_persistent';
  appsScript?: AppsScriptConfig;
}

export type AdminRole = 'super_admin' | 'admin' | 'editor';

export interface AdminUser {
  id: string;
  username?: string;
  name: string;
  email: string;
  role: AdminRole;
  status: 'active' | 'inactive';
  lastActive: string;
}

export interface ActivityLogEntry {
  id: string;
  actor: string;
  action: BilingualText;
  module: string;
  timestamp: string;
}

export interface PublicSitePayload {
  hero: HeroContent;
  companyProfile: CompanyProfile;
  products: Product[];
  productionStages: ProductionStage[];
  legalityDocuments: LegalityDocument[];
  gallery: GalleryItem[];
  contact: OfficialContact;
  settings: SiteSettings;
}

export interface SiteState extends PublicSitePayload {
  agreements: CommercialAgreement[];
  inquiries: PartnershipInquiry[];
  mediaLibrary: MediaAsset[];
  users: AdminUser[];
  activityLog: ActivityLogEntry[];
}
