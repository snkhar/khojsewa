import "dotenv/config";
import { writeFileSync } from "node:fs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const out = process.argv[2] || "C:\\xampp\\htdocs\\khojsewa-demo-data.sql";

function quote(value) {
  if (value == null) return "NULL";
  if (value instanceof Date) return `'${value.toISOString().slice(0, 23).replace("T", " ")}'`;
  if (typeof value === "boolean") return value ? "1" : "0";
  if (typeof value === "number") return Number.isFinite(value) ? String(value) : "NULL";
  if (typeof value === "bigint") return value.toString();
  if (typeof value === "object" && value !== null && typeof value.toFixed === "function") return quote(value.toString());
  return `'${String(value).replaceAll("\\", "\\\\").replaceAll("'", "''")}'`;
}

function lookup(table, column, value, extra = "") {
  return `(SELECT \`id\` FROM \`${table}\` WHERE \`${column}\` = ${quote(value)}${extra} LIMIT 1)`;
}

const lines = [
  "-- KhojSewa demo listings. Import once in phpMyAdmin.",
  "-- Existing rows stay. A demo email or slug that already exists is skipped.",
  "SET NAMES utf8mb4;",
  "SET FOREIGN_KEY_CHECKS = 0;",
];

function insertOnce(table, columns, values, existsSql) {
  lines.push(
    `INSERT INTO \`${table}\` (${columns.map((column) => `\`${column}\``).join(", ")})`,
    `SELECT ${values.join(", ")} FROM DUAL WHERE NOT EXISTS (${existsSql});`,
  );
}

const users = await prisma.user.findMany({
  where: { email: { endsWith: "@demo.khojsewa.local" }, deletedAt: null },
  include: { role: true, profile: true },
});
const userId = new Map(users.map((user) => [user.id, `demo_${user.email.split("@")[0].replaceAll(".", "_")}`]));

for (const user of users) {
  const id = userId.get(user.id);
  insertOnce(
    "users",
    ["id", "email", "phone", "password_hash", "name", "role_id", "status", "locale", "token_version", "created_at", "updated_at"],
    [quote(id), quote(user.email), quote(user.phone), quote(user.passwordHash), quote(user.name), lookup("roles", "key", user.role.key), quote(user.status), quote(user.locale), String(user.tokenVersion), "NOW(3)", "NOW(3)"],
    `SELECT 1 FROM \`users\` WHERE \`email\` = ${quote(user.email)}`,
  );
  if (user.profile) {
    insertOnce(
      "user_profiles",
      ["id", "user_id", "bio", "address", "whatsapp", "contact_preference", "marketing_email"],
      [quote(`${id}_profile`), lookup("users", "email", user.email), quote(user.profile.bio), quote(user.profile.address), quote(user.profile.whatsapp), quote(user.profile.contactPreference), quote(user.profile.marketingEmail)],
      `SELECT 1 FROM \`user_profiles\` WHERE \`user_id\` = ${lookup("users", "email", user.email)}`,
    );
  }
}

const properties = await prisma.property.findMany({
  where: { adminNote: "demo-seed", deletedAt: null },
  include: { category: true, city: true, district: true, province: true, owner: true, images: { orderBy: { sortOrder: "asc" } } },
});
for (const row of properties) {
  const id = row.slug;
  const approved = row.status === "APPROVED";
  insertOnce(
    "properties",
    ["id", "owner_id", "category_id", "title", "slug", "description", "listing_type", "price", "currency", "negotiable", "province_id", "district_id", "city_id", "area_name", "address", "latitude", "longitude", "exact_location", "bedrooms", "bathrooms", "kitchens", "floor_number", "total_floors", "parking", "furnished", "size", "available_from", "owner_name", "contact_phone", "whatsapp", "contact_preference", "status", "rejection_reason", "admin_note", "is_featured", "view_count", "submitted_at", "approved_at", "expires_at", "duration_days", "created_at", "updated_at"],
    [
      quote(id),
      lookup("users", "email", row.owner.email),
      lookup("property_categories", "slug", row.category.slug),
      quote(row.title),
      quote(row.slug),
      quote(row.description),
      quote(row.listingType),
      quote(row.price),
      quote(row.currency),
      quote(row.negotiable),
      row.province ? `(SELECT \`id\` FROM \`locations\` WHERE \`slug\` = ${quote(row.province.slug)} AND \`type\` = 'province' LIMIT 1)` : "NULL",
      row.district ? `(SELECT \`id\` FROM \`locations\` WHERE \`slug\` = ${quote(row.district.slug)} AND \`type\` = 'district' LIMIT 1)` : "NULL",
      row.city ? `(SELECT \`id\` FROM \`locations\` WHERE \`slug\` = ${quote(row.city.slug)} AND \`type\` = 'city' LIMIT 1)` : "NULL",
      quote(row.areaName),
      quote(row.address),
      quote(row.latitude),
      quote(row.longitude),
      quote(row.exactLocation),
      quote(row.bedrooms),
      quote(row.bathrooms),
      quote(row.kitchens),
      quote(row.floorNumber),
      quote(row.totalFloors),
      quote(row.parking),
      quote(row.furnished),
      quote(row.size),
      approved ? "DATE_ADD(NOW(3), INTERVAL 7 DAY)" : "DATE_ADD(NOW(3), INTERVAL 20 DAY)",
      quote(row.ownerName),
      quote(row.contactPhone),
      quote(row.whatsapp),
      quote(row.contactPreference),
      quote(row.status),
      quote(row.rejectionReason),
      quote("demo-seed"),
      quote(row.isFeatured),
      String(row.viewCount),
      "DATE_SUB(NOW(3), INTERVAL 6 DAY)",
      approved ? "DATE_SUB(NOW(3), INTERVAL 5 DAY)" : "NULL",
      approved ? "DATE_ADD(NOW(3), INTERVAL 90 DAY)" : "NULL",
      approved ? "90" : "NULL",
      "DATE_SUB(NOW(3), INTERVAL 6 DAY)",
      "NOW(3)",
    ],
    `SELECT 1 FROM \`properties\` WHERE \`slug\` = ${quote(row.slug)}`,
  );
  row.images.forEach((image, index) => {
    insertOnce(
      "property_images",
      ["id", "property_id", "url", "is_cover", "is_video", "sort_order"],
      [quote(`${id}-img-${index}`), lookup("properties", "slug", row.slug), quote(image.url), quote(image.isCover), quote(image.isVideo), String(index)],
      `SELECT 1 FROM \`property_images\` WHERE \`id\` = ${quote(`${id}-img-${index}`)}`,
    );
  });
}

const businesses = await prisma.business.findMany({
  where: { adminNote: "demo-seed", deletedAt: null },
  include: { category: true, city: true, district: true, province: true, owner: true },
});
for (const row of businesses) {
  insertOnce(
    "businesses",
    ["id", "owner_id", "category_id", "name", "slug", "description", "logo_url", "cover_url", "phone", "whatsapp", "website", "facebook", "instagram", "address", "province_id", "district_id", "city_id", "latitude", "longitude", "exact_location", "opening_hours", "status", "rejection_reason", "admin_note", "is_featured", "view_count", "created_at", "updated_at"],
    [
      quote(row.slug),
      lookup("users", "email", row.owner.email),
      lookup("business_categories", "slug", row.category.slug),
      quote(row.name),
      quote(row.slug),
      quote(row.description),
      quote(row.logoUrl),
      quote(row.coverUrl),
      quote(row.phone),
      quote(row.whatsapp),
      quote(row.website),
      quote(row.facebook),
      quote(row.instagram),
      quote(row.address),
      row.province ? `(SELECT \`id\` FROM \`locations\` WHERE \`slug\` = ${quote(row.province.slug)} AND \`type\` = 'province' LIMIT 1)` : "NULL",
      row.district ? `(SELECT \`id\` FROM \`locations\` WHERE \`slug\` = ${quote(row.district.slug)} AND \`type\` = 'district' LIMIT 1)` : "NULL",
      row.city ? `(SELECT \`id\` FROM \`locations\` WHERE \`slug\` = ${quote(row.city.slug)} AND \`type\` = 'city' LIMIT 1)` : "NULL",
      quote(row.latitude),
      quote(row.longitude),
      quote(row.exactLocation),
      quote(row.openingHours),
      quote(row.status),
      quote(row.rejectionReason),
      quote("demo-seed"),
      quote(row.isFeatured),
      String(row.viewCount),
      "DATE_SUB(NOW(3), INTERVAL 8 DAY)",
      "NOW(3)",
    ],
    `SELECT 1 FROM \`businesses\` WHERE \`slug\` = ${quote(row.slug)}`,
  );
}

const posts = await prisma.businessPost.findMany({
  where: { adminNote: "demo-seed", deletedAt: null },
  include: { business: true, author: true, images: { orderBy: { sortOrder: "asc" } } },
});
for (const row of posts) {
  insertOnce(
    "business_posts",
    ["id", "business_id", "author_id", "type", "title", "slug", "description", "province_id", "district_id", "city_id", "address", "latitude", "longitude", "start_date", "end_date", "contact_phone", "cta_label", "cta_url", "status", "admin_note", "view_count", "created_at", "updated_at"],
    [
      quote(row.slug),
      lookup("businesses", "slug", row.business.slug),
      lookup("users", "email", row.author.email),
      quote(row.type),
      quote(row.title),
      quote(row.slug),
      quote(row.description),
      row.business.provinceId ? `(SELECT \`province_id\` FROM \`businesses\` WHERE \`slug\` = ${quote(row.business.slug)} LIMIT 1)` : "NULL",
      row.business.districtId ? `(SELECT \`district_id\` FROM \`businesses\` WHERE \`slug\` = ${quote(row.business.slug)} LIMIT 1)` : "NULL",
      row.business.cityId ? `(SELECT \`city_id\` FROM \`businesses\` WHERE \`slug\` = ${quote(row.business.slug)} LIMIT 1)` : "NULL",
      quote(row.address),
      quote(row.latitude),
      quote(row.longitude),
      row.status === "EXPIRED" ? "DATE_SUB(NOW(3), INTERVAL 40 DAY)" : "DATE_SUB(NOW(3), INTERVAL 2 DAY)",
      row.status === "EXPIRED" ? "DATE_SUB(NOW(3), INTERVAL 1 DAY)" : "DATE_ADD(NOW(3), INTERVAL 30 DAY)",
      quote(row.contactPhone),
      quote(row.ctaLabel),
      quote(row.ctaUrl),
      quote(row.status),
      quote("demo-seed"),
      String(row.viewCount),
      "DATE_SUB(NOW(3), INTERVAL 4 DAY)",
      "NOW(3)",
    ],
    `SELECT 1 FROM \`business_posts\` WHERE \`slug\` = ${quote(row.slug)}`,
  );
  row.images.forEach((image, index) => {
    insertOnce(
      "business_post_images",
      ["id", "post_id", "url", "sort_order"],
      [quote(`${row.slug}-img-${index}`), lookup("business_posts", "slug", row.slug), quote(image.url), String(index)],
      `SELECT 1 FROM \`business_post_images\` WHERE \`id\` = ${quote(`${row.slug}-img-${index}`)}`,
    );
  });
}

const propertyIds = properties.map((row) => row.id);
const businessIds = businesses.map((row) => row.id);
const postIds = posts.map((row) => row.id);
const ads = await prisma.sponsoredContent.findMany({
  where: {
    placement: "HOMEPAGE_LISTINGS",
    OR: [
      { targetType: "PROPERTY", targetId: { in: propertyIds } },
      { targetType: "BUSINESS", targetId: { in: businessIds } },
      { targetType: "BUSINESS_POST", targetId: { in: postIds } },
    ],
  },
  include: { createdBy: true },
});
for (const ad of ads) {
  const target = ad.targetType === "PROPERTY" ? properties.find((row) => row.id === ad.targetId) : ad.targetType === "BUSINESS" ? businesses.find((row) => row.id === ad.targetId) : posts.find((row) => row.id === ad.targetId);
  if (!target) continue;
  const targetTable = ad.targetType === "PROPERTY" ? "properties" : ad.targetType === "BUSINESS" ? "businesses" : "business_posts";
  const id = `demo-ad-${target.slug}`;
  insertOnce(
    "sponsored_contents",
    ["id", "target_type", "target_id", "placement", "priority", "start_date", "end_date", "is_active", "impressions", "clicks", "created_by_id", "created_at", "updated_at"],
    [
      quote(id),
      quote(ad.targetType),
      lookup(targetTable, "slug", target.slug),
      quote(ad.placement),
      String(ad.priority),
      "DATE_SUB(NOW(3), INTERVAL 10 DAY)",
      "DATE_ADD(NOW(3), INTERVAL 50 DAY)",
      "1",
      "0",
      "0",
      ad.createdBy ? lookup("users", "email", ad.createdBy.email) : lookup("users", "email", "admin@khojsewa.local"),
      "NOW(3)",
      "NOW(3)",
    ],
    `SELECT 1 FROM \`sponsored_contents\` WHERE \`id\` = ${quote(id)} OR (\`target_type\` = ${quote(ad.targetType)} AND \`target_id\` = ${lookup(targetTable, "slug", target.slug)} AND \`placement\` = ${quote(ad.placement)})`,
  );
}

const requests = await prisma.contentServiceRequest.findMany({
  where: { requestCode: { startsWith: "KS-DEMO-" } },
  include: { user: true, assignedTo: true },
});
for (const row of requests) {
  insertOnce(
    "content_service_requests",
    ["id", "request_code", "user_id", "business_name", "contact_name", "phone", "whatsapp", "category", "location", "offering", "video_style", "message", "preferred_time", "image_urls", "currency", "listed_price", "agreed_price", "status", "internal_notes", "assigned_to_id", "created_at", "updated_at"],
    [
      quote(row.requestCode),
      quote(row.requestCode),
      row.user ? lookup("users", "email", row.user.email) : "NULL",
      quote(row.businessName),
      quote(row.contactName),
      quote(row.phone),
      quote(row.whatsapp),
      quote(row.category),
      quote(row.location),
      quote(row.offering),
      quote(row.videoStyle),
      quote(row.message),
      quote(row.preferredTime),
      quote(row.imageUrls),
      quote(row.currency),
      quote(row.listedPrice),
      quote(row.agreedPrice),
      quote(row.status),
      quote(row.internalNotes),
      row.assignedTo ? lookup("users", "email", row.assignedTo.email) : "NULL",
      "DATE_SUB(NOW(3), INTERVAL 3 DAY)",
      "NOW(3)",
    ],
    `SELECT 1 FROM \`content_service_requests\` WHERE \`request_code\` = ${quote(row.requestCode)}`,
  );
}

const favorites = await prisma.propertyFavorite.findMany({
  where: { propertyId: { in: propertyIds }, user: { email: { endsWith: "@demo.khojsewa.local" } } },
  include: { user: true, property: true },
});
for (const row of favorites) {
  lines.push(
    `INSERT INTO \`property_favorites\` (\`user_id\`, \`property_id\`, \`created_at\`)`,
    `SELECT ${lookup("users", "email", row.user.email)}, ${lookup("properties", "slug", row.property.slug)}, NOW(3) FROM DUAL`,
    `WHERE NOT EXISTS (SELECT 1 FROM \`property_favorites\` WHERE \`user_id\` = ${lookup("users", "email", row.user.email)} AND \`property_id\` = ${lookup("properties", "slug", row.property.slug)});`,
  );
}

lines.push("SET FOREIGN_KEY_CHECKS = 1;");
writeFileSync(out, `${lines.join("\n")}\n`, "utf8");
console.log(JSON.stringify({
  file: out,
  users: users.length,
  properties: properties.length,
  businesses: businesses.length,
  posts: posts.length,
  ads: ads.length,
  requests: requests.length,
  favorites: favorites.length,
}));
await prisma.$disconnect();
