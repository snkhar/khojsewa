export type SessionUser = {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  locale: string;
  avatarUrl: string | null;
  role: string;
  roleId: string;
  permissions: string[];
  tokenVersion: number;
};

export type NamedPlace = { id: string; name: string; nameNe: string } | null;

export type CardProperty = {
  id: string;
  slug: string;
  title: string;
  listingType: "RENT" | "SALE";
  price: number;
  currency: string;
  negotiable: boolean;
  bedrooms: number | null;
  bathrooms: number | null;
  bathroomType?: "ATTACHED" | "COMMON" | null;
  parking: boolean;
  furnished: string;
  size: string | null;
  isFeatured: boolean;
  isSponsored: boolean;
  sponsoredId: string | null;
  coverUrl: string | null;
  areaName: string | null;
  exactLocation: boolean;
  latitude: number | null;
  longitude: number | null;
  category: { nameEn: string; nameNe: string; slug: string };
  city: NamedPlace;
  province: NamedPlace;
  status?: string;
  rejectionReason?: string | null;
  createdAt: string;
  durationDays?: number | null;
  expiresAt?: string | null;
  approvedAt?: string | null;
};

export type CardBusiness = {
  id: string;
  slug: string;
  name: string;
  description: string;
  phone: string | null;
  logoUrl: string | null;
  coverUrl: string | null;
  isFeatured: boolean;
  isSponsored: boolean;
  sponsoredId: string | null;
  latitude: number | null;
  longitude: number | null;
  category: { nameEn: string; nameNe: string; slug: string };
  city: NamedPlace;
  status?: string;
  rejectionReason?: string | null;
};

export type CardPost = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  type: string;
  coverUrl: string | null;
  startDate: string | null;
  endDate: string | null;
  isSponsored: boolean;
  sponsoredId: string | null;
  businessName: string;
  businessSlug: string;
  city: NamedPlace;
  status?: string;
  rejectionReason?: string | null;
  latitude: number | null;
  longitude: number | null;
};
