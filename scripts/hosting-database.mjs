import { createRequire } from "node:module";
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const bcrypt = require("bcryptjs");
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const output = process.argv[2] || path.join(root, "hosting-database.sql");

const migrationsDir = path.join(root, "prisma", "migrations");
const migrations = readdirSync(migrationsDir)
  .filter((name) => name !== "migration_lock.toml")
  .sort()
  .map((name) => readFileSync(path.join(migrationsDir, name, "migration.sql"), "utf8").replaceAll(
    "DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;",
    "ENGINE=InnoDB ROW_FORMAT=DYNAMIC DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;",
  ));

function quote(value) {
  if (value == null) return "NULL";
  return `'${String(value).replaceAll("\\", "\\\\").replaceAll("'", "''")}'`;
}

const permissions = [
  ["users.manage", "Manage users"],
  ["properties.review", "Review property listings"],
  ["businesses.review", "Review business profiles"],
  ["posts.review", "Review business promotions"],
  ["ads.manage", "Manage sponsored placements"],
  ["content.manage", "Manage video requests"],
  ["locations.manage", "Manage locations"],
  ["categories.manage", "Manage categories"],
  ["reports.manage", "Manage reports"],
  ["settings.manage", "Manage website settings"],
  ["languages.manage", "Manage languages"],
  ["roles.manage", "Manage roles"],
  ["analytics.view", "View analytics"],
  ["audit.view", "View the audit log"],
];
const roles = [
  ["role_admin", "admin", "Administrator", "प्रशासक", "Full platform control"],
  ["role_business", "business_owner", "Business owner", "व्यवसाय धनी", "Can manage a business profile"],
  ["role_user", "user", "Registered user", "प्रयोगकर्ता", "Can submit listings and save properties"],
];
const propertyCategories = [
  ["house-rent", "House for Rent", "घर भाडा", "RENT", 1],
  ["room-rent", "Room for Rent", "कोठा भाडा", "RENT", 2],
  ["apartment-rent", "Flat / Apartment for Rent", "फ्ल्याट / अपार्टमेन्ट भाडा", "RENT", 3],
  ["shop-rent", "Shop for Rent", "पसल भाडा", "RENT", 4],
  ["office-rent", "Office Space for Rent", "कार्यालय भाडा", "RENT", 5],
  ["commercial", "Commercial Property", "व्यावसायिक सम्पत्ति", null, 6],
  ["land-sale", "Land for Sale", "जग्गा बिक्री", "SALE", 7],
  ["house-sale", "House for Sale", "घर बिक्री", "SALE", 8],
  ["apartment-sale", "Apartment for Sale", "अपार्टमेन्ट बिक्री", "SALE", 9],
  ["other-property", "Other Properties", "अन्य सम्पत्ति", null, 10],
];
const businessCategories = [
  ["restaurants", "Restaurants & Cafes", "रेस्टुरेन्ट र क्याफे"],
  ["fashion", "Clothing & Fashion", "लुगा र फेसन"],
  ["electronics", "Electronics", "इलेक्ट्रोनिक्स"],
  ["grocery", "Grocery Stores", "किराना पसल"],
  ["hotels", "Hotels & Travel", "होटल र यात्रा"],
  ["beauty", "Beauty & Salon", "सौन्दर्य र सैलुन"],
  ["education", "Education & Training", "शिक्षा र तालिम"],
  ["healthcare", "Healthcare", "स्वास्थ्य"],
  ["automotive", "Automotive", "अटोमोबाइल"],
  ["real-estate", "Real Estate Agencies", "रियल इस्टेट एजेन्सी"],
  ["construction", "Construction", "निर्माण"],
  ["furniture", "Furniture", "फर्निचर"],
  ["technology", "Technology", "प्रविधि"],
  ["other-services", "Other Services", "अन्य सेवा"],
];
const locations = [
  ["Koshi", "कोशी", "koshi", [["Morang", "मोरङ", "morang", [["Biratnagar", "विराटनगर", "biratnagar", 26.4525, 87.2718]]], ["Sunsari", "सुनसरी", "sunsari", [["Dharan", "धरान", "dharan", 26.812, 87.283], ["Itahari", "इटहरी", "itahari", 26.6639, 87.2742]]], ["Jhapa", "झापा", "jhapa", [["Birtamod", "बिर्तामोड", "birtamod", 26.6434, 88.0]]]]],
  ["Madhesh", "मधेश", "madhesh", [["Parsa", "पर्सा", "parsa", [["Birgunj", "वीरगञ्ज", "birgunj", 27.011, 84.877]]], ["Dhanusha", "धनुषा", "dhanusha", [["Janakpur", "जनकपुर", "janakpur", 26.7288, 85.9263]]]]],
  ["Bagmati", "बागमती", "bagmati", [["Kathmandu", "काठमाडौं", "kathmandu", [["Kathmandu", "काठमाडौं", "kathmandu-metro", 27.7172, 85.324], ["Kirtipur", "कीर्तिपुर", "kirtipur", 27.678, 85.277], ["Budhanilkantha", "बुढानिलकण्ठ", "budhanilkantha", 27.78, 85.362]]], ["Lalitpur", "ललितपुर", "lalitpur", [["Lalitpur", "ललितपुर", "lalitpur-metro", 27.6588, 85.3247]]], ["Bhaktapur", "भक्तपुर", "bhaktapur", [["Bhaktapur", "भक्तपुर", "bhaktapur-metro", 27.671, 85.4298]]], ["Chitwan", "चितवन", "chitwan", [["Bharatpur", "भरतपुर", "bharatpur", 27.6833, 84.4333]]], ["Makwanpur", "मकवानपुर", "makwanpur", [["Hetauda", "हेटौंडा", "hetauda", 27.4284, 85.0322]]]]],
  ["Gandaki", "गण्डकी", "gandaki", [["Kaski", "कास्की", "kaski", [["Pokhara", "पोखरा", "pokhara", 28.2096, 83.9856]]]]],
  ["Lumbini", "लुम्बिनी", "lumbini", [["Rupandehi", "रुपन्देही", "rupandehi", [["Butwal", "बुटवल", "butwal", 27.7, 83.448]]], ["Banke", "बाँके", "banke", [["Nepalgunj", "नेपालगञ्ज", "nepalgunj", 28.05, 81.6167]]]]],
  ["Karnali", "कर्णाली", "karnali", [["Surkhet", "सुर्खेत", "surkhet", [["Birendranagar", "वीरेन्द्रनगर", "birendranagar", 28.597, 81.633]]]]],
  ["Sudurpashchim", "सुदूरपश्चिम", "sudurpashchim", [["Kailali", "कैलाली", "kailali", [["Dhangadhi", "धनगढी", "dhangadhi", 28.6852, 80.6216]]], ["Kanchanpur", "कञ्चनपुर", "kanchanpur", [["Bhimdatta", "भीमदत्त", "bhimdatta", 28.987, 80.166]]]]],
];
const settings = {
  platform_name: "KhojSewa",
  currency: "NPR",
  timezone: "Asia/Kathmandu",
  default_locale: "ne",
  enabled_locales: "ne,en",
  video_price: "3000",
  request_prefix: "KS",
  email_provider: "log",
  sms_provider: "log",
  push_provider: "expo",
  hero_title_en: "Find Your Place. Discover Your Community.",
  hero_title_ne: "आफ्नो ठाउँ भेट्नुहोस्। आफ्नो समुदाय चिन्नुहोस्।",
  hero_subtitle_en: "Explore properties, discover local businesses, and find the opportunities that connect you to your community.",
  hero_subtitle_ne: "सम्पत्ति हेर्नुहोस्, स्थानीय व्यवसाय पत्ता लगाउनुहोस्, र समुदायसँग जोड्ने अवसर भेट्नुहोस्।",
  video_headline_en: "Let Us Tell Your Business Story.",
  video_headline_ne: "हामी तपाईंको व्यवसायको कथा भनौं।",
  video_description_en: "We create engaging promotional videos for local businesses and publish them across {name}'s social media channels to help you reach more potential customers.",
  video_description_ne: "हामी स्थानीय व्यवसायका लागि आकर्षक प्रवर्द्धनात्मक भिडियो बनाउँछौं र थप ग्राहकसम्म पुग्न {name} का सामाजिक सञ्जालमा प्रकाशित गर्छौं।",
  meta_description_en: "Find rentals, homes, land, and local businesses across Nepal.",
  meta_description_ne: "नेपालभर भाडा, घर, जग्गा र स्थानीय व्यवसाय भेट्नुहोस्।",
};

const lines = [
  "-- KhojSewa empty database import. Run once in phpMyAdmin on an empty database.",
  "SET NAMES utf8mb4;",
  "SET FOREIGN_KEY_CHECKS = 0;",
  "SET default_storage_engine=InnoDB;",
  ...migrations,
  "SET FOREIGN_KEY_CHECKS = 1;",
  "",
  "-- Starter roles, categories, cities, and the local demo accounts.",
  ...permissions.map(([key, description]) => `INSERT INTO \`permissions\` (\`id\`, \`key\`, \`description\`) VALUES (${quote(`perm_${key}`)}, ${quote(key)}, ${quote(description)});`),
  ...roles.map(([id, key, nameEn, nameNe, description]) => `INSERT INTO \`roles\` (\`id\`, \`key\`, \`name_en\`, \`name_ne\`, \`description\`, \`is_system\`, \`updated_at\`) VALUES (${quote(id)}, ${quote(key)}, ${quote(nameEn)}, ${quote(nameNe)}, ${quote(description)}, true, NOW(3));`),
  ...permissions.map(([key]) => `INSERT INTO \`role_permissions\` (\`role_id\`, \`permission_id\`) VALUES ('role_admin', ${quote(`perm_${key}`)});`),
];

const adminHash = bcrypt.hashSync("Admin@12345", 10);
const userHash = bcrypt.hashSync("User@12345", 10);
lines.push(
  `INSERT INTO \`users\` (\`id\`, \`email\`, \`phone\`, \`password_hash\`, \`name\`, \`role_id\`, \`locale\`, \`updated_at\`) VALUES ('user_admin', 'admin@khojsewa.local', '9800000000', ${quote(adminHash)}, 'Site Admin', 'role_admin', 'ne', NOW(3));`,
  `INSERT INTO \`users\` (\`id\`, \`email\`, \`phone\`, \`password_hash\`, \`name\`, \`role_id\`, \`locale\`, \`updated_at\`) VALUES ('user_sample', 'user@khojsewa.local', '9811111111', ${quote(userHash)}, 'Sample User', 'role_user', 'ne', NOW(3));`,
  "INSERT INTO `user_profiles` (`id`, `user_id`) VALUES ('profile_admin', 'user_admin'), ('profile_sample', 'user_sample');",
);
for (const [slug, nameEn, nameNe, defaultType, sortOrder] of propertyCategories) {
  lines.push(`INSERT INTO \`property_categories\` (\`id\`, \`slug\`, \`name_en\`, \`name_ne\`, \`default_type\`, \`sort_order\`) VALUES (${quote(`pcat_${slug}`)}, ${quote(slug)}, ${quote(nameEn)}, ${quote(nameNe)}, ${defaultType ? quote(defaultType) : "NULL"}, ${sortOrder});`);
}
businessCategories.forEach(([slug, nameEn, nameNe], index) => {
  lines.push(`INSERT INTO \`business_categories\` (\`id\`, \`slug\`, \`name_en\`, \`name_ne\`, \`sort_order\`) VALUES (${quote(`bcat_${slug}`)}, ${quote(slug)}, ${quote(nameEn)}, ${quote(nameNe)}, ${index + 1});`);
});
for (const [key, value] of Object.entries(settings)) {
  lines.push(`INSERT INTO \`platform_settings\` (\`key\`, \`value\`, \`updated_at\`) VALUES (${quote(key)}, ${quote(value)}, NOW(3));`);
}
for (const [name, nameNe, slug, districts] of locations) {
  const provinceId = `loc_${slug}`;
  lines.push(`INSERT INTO \`locations\` (\`id\`, \`name\`, \`name_ne\`, \`type\`, \`slug\`, \`updated_at\`) VALUES (${quote(provinceId)}, ${quote(name)}, ${quote(nameNe)}, 'province', ${quote(slug)}, NOW(3));`);
  for (const [districtName, districtNe, districtSlug, cities] of districts) {
    const districtId = `loc_${districtSlug}`;
    lines.push(`INSERT INTO \`locations\` (\`id\`, \`parent_id\`, \`name\`, \`name_ne\`, \`type\`, \`slug\`, \`updated_at\`) VALUES (${quote(districtId)}, ${quote(provinceId)}, ${quote(districtName)}, ${quote(districtNe)}, 'district', ${quote(districtSlug)}, NOW(3));`);
    for (const [cityName, cityNe, citySlug, lat, lng] of cities) {
      lines.push(`INSERT INTO \`locations\` (\`id\`, \`parent_id\`, \`name\`, \`name_ne\`, \`type\`, \`slug\`, \`latitude\`, \`longitude\`, \`updated_at\`) VALUES (${quote(`loc_${citySlug}`)}, ${quote(districtId)}, ${quote(cityName)}, ${quote(cityNe)}, 'city', ${quote(citySlug)}, ${lat}, ${lng}, NOW(3));`);
    }
  }
}

mkdirSync(path.dirname(output), { recursive: true });
writeFileSync(output, `${lines.join("\n")}\n`, "utf8");
console.log(output);
