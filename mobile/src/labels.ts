export type Locale = "ne" | "en";

const statusText: Record<string, { ne: string; en: string }> = {
  DRAFT: { ne: "मस्यौदा", en: "Draft" },
  PENDING: { ne: "समीक्षा बाँकी", en: "Pending review" },
  APPROVED: { ne: "स्वीकृत", en: "Approved" },
  REJECTED: { ne: "अस्वीकृत", en: "Rejected" },
  SUSPENDED: { ne: "निलम्बित", en: "Suspended" },
  EXPIRED: { ne: "म्याद सकियो", en: "Expired" },
  NEW: { ne: "नयाँ अनुरोध", en: "New request" },
  CONTACT_PENDING: { ne: "सम्पर्क बाँकी", en: "Contact pending" },
  CONTACTED: { ne: "सम्पर्क भयो", en: "Contacted" },
  DISCUSSION: { ne: "छलफल जारी", en: "Discussion in progress" },
  CONFIRMED: { ne: "पुष्टि भयो", en: "Confirmed" },
  PRODUCTION: { ne: "निर्माण जारी", en: "Production in progress" },
  VIDEO_READY: { ne: "भिडियो तयार", en: "Video ready" },
  PUBLISHED: { ne: "प्रकाशित", en: "Published" },
  COMPLETED: { ne: "पूरा भयो", en: "Completed" },
  CANCELLED: { ne: "रद्द", en: "Cancelled" },
  OPEN: { ne: "खुला", en: "Open" },
  IN_PROGRESS: { ne: "जारी", en: "In progress" },
  CLOSED: { ne: "बन्द", en: "Closed" },
  REVIEWING: { ne: "हेरिँदै", en: "Reviewing" },
  RESOLVED: { ne: "समाधान भयो", en: "Resolved" },
  DISMISSED: { ne: "खारेज", en: "Dismissed" },
  ACTIVE: { ne: "सक्रिय", en: "Active" },
};

const roleText: Record<string, { ne: string; en: string }> = {
  USER: { ne: "प्रयोगकर्ता", en: "User" },
  ADMIN: { ne: "प्रशासक", en: "Admin" },
};

export function statusLabel(code: string | null | undefined, locale: Locale) {
  if (!code) return "";
  return statusText[code]?.[locale] || code;
}

export function roleLabel(code: string | null | undefined, locale: Locale) {
  if (!code) return "";
  return roleText[code]?.[locale] || code;
}
