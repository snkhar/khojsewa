import { z } from "zod";
import { AppError } from "@/lib/errors";
import { sanitizeText } from "@/lib/sanitize";

const text = (min: number, max: number) =>
  z.string().transform(sanitizeText).pipe(z.string().min(min).max(max));

const optionalText = (max: number) =>
  z
    .string()
    .nullable()
    .optional()
    .transform((value) => {
      if (value == null) return null;
      const clean = sanitizeText(value);
      return clean.length ? clean.slice(0, max) : null;
    });

const optionalUrl = z
  .string()
  .nullable()
  .optional()
  .transform((value) => {
    if (value == null) return null;
    const clean = sanitizeText(value);
    if (!clean) return null;
    if (!/^https?:\/\//i.test(clean)) {
      throw new AppError(422, "Links must start with http:// or https://", "VALIDATION");
    }
    return clean.slice(0, 300);
  });

const optionalInt = z.number().int().min(0).max(200).nullable().optional();

export const registerSchema = z
  .object({
    name: text(2, 80),
    email: z.string().trim().email().max(160).transform((value) => value.toLowerCase()),
    phone: text(7, 20),
    password: z.string().min(8).max(72).regex(/[A-Za-z]/).regex(/[0-9]/),
    confirmPassword: z.string().min(8).max(72),
  })
  .refine((value) => value.password === value.confirmPassword, { path: ["confirmPassword"] });

export const loginSchema = z.object({
  email: z.string().trim().email().transform((value) => value.toLowerCase()),
  password: z.string().min(1).max(72),
});

export const propertySchema = z.object({
  title: text(5, 140),
  categoryId: z.string().min(1),
  listingType: z.enum(["RENT", "SALE"]),
  description: text(20, 8000),
  price: z.number().positive().max(999999999999),
  negotiable: z.boolean().optional().default(false),
  provinceId: z.string().nullable().optional(),
  districtId: z.string().nullable().optional(),
  cityId: z.string().nullable().optional(),
  areaName: optionalText(120),
  address: optionalText(500),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
  bedrooms: optionalInt,
  bathrooms: optionalInt,
  bathroomType: z.enum(["ATTACHED", "COMMON"]).nullable().optional(),
  kitchens: optionalInt,
  floorNumber: optionalInt,
  totalFloors: optionalInt,
  parking: z.boolean().optional().default(false),
  furnished: z.enum(["FURNISHED", "SEMI_FURNISHED", "UNFURNISHED", "NOT_APPLICABLE"]).optional(),
  size: optionalText(60),
  availableFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  ownerName: text(2, 80),
  contactPhone: text(7, 20),
  whatsapp: optionalText(20),
  contactPreference: optionalText(40),
  intent: z.enum(["draft", "submit"]),
  durationDays: z.number().int().min(1).max(365).optional(),
  titleEn: z.string().max(140).optional(),
  titleNe: z.string().max(140).optional(),
  descriptionEn: z.string().max(8000).optional(),
  descriptionNe: z.string().max(8000).optional(),
});

export const renewListingSchema = z.object({
  durationDays: z.number().int().min(1).max(365),
});

export const businessSchema = z.object({
  name: text(2, 140),
  categoryId: z.string().min(1),
  description: text(20, 8000),
  phone: text(7, 20),
  whatsapp: optionalText(20),
  website: optionalUrl,
  facebook: optionalUrl,
  instagram: optionalUrl,
  address: optionalText(500),
  provinceId: z.string().nullable().optional(),
  districtId: z.string().nullable().optional(),
  cityId: z.string().nullable().optional(),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
  openingHours: optionalText(2000),
  intent: z.enum(["draft", "submit"]),
});

export const postSchema = z.object({
  businessId: z.string().min(1),
  type: z.enum([
    "NEW_OPENING",
    "SPECIAL_OFFER",
    "DISCOUNT",
    "RELOCATION",
    "PRODUCT_LAUNCH",
    "EVENT",
    "SEASONAL_OFFER",
    "NEWS",
  ]),
  title: text(5, 160),
  description: text(10, 8000),
  provinceId: z.string().nullable().optional(),
  districtId: z.string().nullable().optional(),
  cityId: z.string().nullable().optional(),
  address: optionalText(500),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  contactPhone: optionalText(20),
  ctaLabel: optionalText(40),
  ctaUrl: optionalUrl,
  intent: z.enum(["draft", "submit"]),
});

export const contentRequestSchema = z.object({
  businessName: text(2, 140),
  contactName: text(2, 80),
  phone: text(7, 20),
  whatsapp: optionalText(20),
  category: text(2, 80),
  location: text(2, 160),
  offering: text(10, 4000),
  videoStyle: optionalText(160),
  message: optionalText(4000),
  preferredTime: optionalText(120),
});

export const inquirySchema = z.object({
  propertyId: z.string().min(1),
  message: text(5, 2000),
  name: optionalText(80),
  email: z.preprocess((value) => (value == null || value === "" ? undefined : value), z.string().trim().email().optional()),
  phone: optionalText(20),
  preferredContact: z.enum(["MESSAGES", "PHONE", "EMAIL", "WHATSAPP"]).optional(),
});

export const inquiryMessageSchema = z.object({
  message: text(1, 2000),
});

export const inquiryStatusSchema = z.object({
  status: z.enum(["CLOSED", "IN_PROGRESS"]),
});

export const reportSchema = z.object({
  targetType: z.enum(["PROPERTY", "BUSINESS", "BUSINESS_POST", "ADVERTISEMENT", "USER"]),
  targetId: z.string().min(1),
  reason: text(5, 160),
  details: optionalText(2000),
});

export const reviewSchema = z.object({
  action: z.enum(["approve", "reject", "request_info", "suspend", "restore", "expire", "feature", "unfeature"]),
  reason: z.string().optional().transform((value) => (value ? sanitizeText(value).slice(0, 2000) : "")),
});

export const sponsorshipSchema = z.object({
  targetType: z.enum(["PROPERTY", "BUSINESS", "BUSINESS_POST"]),
  targetId: z.string().min(1),
  placement: z.enum([
    "HOMEPAGE_LISTINGS",
    "SPONSORED_PROPERTIES",
    "SPONSORED_BUSINESSES",
    "SPONSORED_OFFERS",
    "FEATURED_PROMOTIONS",
    "SPONSORED_CONTENT",
  ]),
  priority: z.number().int().min(1).max(3),
  startDate: z.string().min(8),
  endDate: z.string().min(8),
  isActive: z.boolean().optional().default(true),
});

export const accountSchema = z.object({
  name: text(2, 80),
  phone: text(7, 20),
  locale: z.enum(["ne", "en"]),
  whatsapp: optionalText(20),
  address: optionalText(300),
  bio: optionalText(1000),
  contactPreference: optionalText(40),
  marketingEmail: z.boolean().optional(),
});

export const passwordSchema = z.object({
  currentPassword: z.string().min(1).max(72),
  newPassword: z.string().min(8).max(72).regex(/[A-Za-z]/).regex(/[0-9]/),
});

const newPassword = z.string().min(8).max(72).regex(/[A-Za-z]/).regex(/[0-9]/);

export const forgotSchema = z.object({
  email: z.string().trim().email().max(160).transform((value) => value.toLowerCase()),
});

export const resetSchema = z
  .object({
    token: z.string().regex(/^[a-f0-9]{64}$/),
    password: newPassword,
    confirmPassword: z.string().min(8).max(72),
  })
  .refine((value) => value.password === value.confirmPassword, { path: ["confirmPassword"] });

export function parseBody<T>(schema: z.ZodType<T>, data: unknown): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    throw new AppError(422, "Some fields are invalid. Check the required information.", "VALIDATION");
  }
  return result.data;
}
