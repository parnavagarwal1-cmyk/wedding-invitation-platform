export type TemplateId =
  | "template-1"
  | "template-2"
  | "template-3"
  | "template-4"
  | "template-5"
  | "template-6";

export type WeddingStatus = "draft" | "published";

export interface WeddingEvent {
  id: string;
  name: string;
  dateLabel: string;
  timeLabel: string;
  venue: string;
  address: string;
  description: string;
  mapUrl: string;
  mediaUrl?: string;
  mediaType?: "image" | "video";
}

export interface GalleryPhoto {
  url: string;
  caption: string;
}

export interface FamilyBlessingGroup {
  groupLabel: string;
  members: string;
}

export interface WeddingData {
  id: string;
  slug: string;
  templateId: TemplateId;
  status: WeddingStatus;

  groomName: string;
  brideName: string;
  groomParents: string;
  brideParents: string;

  weddingDate: string;
  weddingDateDisplay: string;
  weddingDayDisplay: string;
  weddingTimeDisplay: string;
  ceremonyTitle: string;

  invocationTitle: string;
  invocationShloka: string;
  introEyebrow: string;
  heavenlyBlessings?: string;
  introMessage: string;
  storyTitle: string;
  storyParagraphs: string[];
  familyBlessings: FamilyBlessingGroup[];

  heroPhotoUrl: string;
  monogramUrl?: string;
  couplePhotos: string[];
  galleryPhotos: GalleryPhoto[];
  events: WeddingEvent[];

  venueName: string;
  venueAddress: string;
  venueCity: string;
  venueState: string;
  googleMapsUrl: string;
  venueEmbedQuery: string;
  venues?: { name: string; address?: string; mapUrl?: string }[];
  showRsvp?: boolean;
  footerSignoff?: string;

  journeyFromCity: string;
  journeyFromCode: string;
  journeyToCity: string;
  journeyToCode: string;

  rsvpPhone: string;
  rsvpNote: string;
  footerMessage: string;
  musicUrl: string;

  createdAt: string;
  updatedAt: string;
}

export interface RsvpSubmission {
  id: string;
  weddingId: string;
  guestName: string;
  phone: string;
  attending: boolean;
  guestCount: number;
  message: string;
  createdAt: string;
}

export interface BlessingItem {
  id: string;
  weddingId: string;
  authorName: string;
  message: string;
  createdAt: string;
}

export interface TemplateMeta {
  id: TemplateId;
  name: string;
  subtitle: string;
  accentColor: string;
  bgColor: string;
  description: string;
}
