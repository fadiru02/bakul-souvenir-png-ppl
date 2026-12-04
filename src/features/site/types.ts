export type SiteSettingsData = {
  whatsappNumber: string;
  instagramUsername: string;
  instagramUrl: string;
  email: string;
  address: string;
  openingHours: string;
  mapLatitude: number;
  mapLongitude: number;
  mapUrl: string;
  aboutTitle: string;
  aboutDescription: string;
  aboutImageUrl: string | null;
  aboutSince: string;
};

export type HomepageDocumentData = {
  id: string;
  title: string;
  tag: string;
  quote: string;
  imageUrl: string;
  sortOrder: number;
  isActive: boolean;
};

export type HomepageFeaturedProductData = {
  id: string;
  productId: string;
  name: string;
  slug: string;
  price: number;
  status: "DRAFT" | "ACTIVE" | "ARCHIVED";
  primaryImageUrl: string | null;
  sortOrder: number;
  isActive: boolean;
};

export type FeaturedProductCandidate = {
  id: string;
  name: string;
  slug: string;
  price: number;
  status: "DRAFT" | "ACTIVE" | "ARCHIVED";
  primaryImageUrl: string | null;
};

export type SiteFormState = {
  error?: string;
  fieldErrors?: Record<string, string[]>;
};
