import { PrismaClient, type ListingType } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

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
] as const;

const propertyCategories: { slug: string; nameEn: string; nameNe: string; defaultType: ListingType | null; sortOrder: number }[] = [
  { slug: "house-rent", nameEn: "House for Rent", nameNe: "घर भाडा", defaultType: "RENT", sortOrder: 1 },
  { slug: "room-rent", nameEn: "Room for Rent", nameNe: "कोठा भाडा", defaultType: "RENT", sortOrder: 2 },
  { slug: "apartment-rent", nameEn: "Flat / Apartment for Rent", nameNe: "फ्ल्याट / अपार्टमेन्ट भाडा", defaultType: "RENT", sortOrder: 3 },
  { slug: "shop-rent", nameEn: "Shop for Rent", nameNe: "पसल भाडा", defaultType: "RENT", sortOrder: 4 },
  { slug: "office-rent", nameEn: "Office Space for Rent", nameNe: "कार्यालय भाडा", defaultType: "RENT", sortOrder: 5 },
  { slug: "commercial", nameEn: "Commercial Property", nameNe: "व्यावसायिक सम्पत्ति", defaultType: null, sortOrder: 6 },
  { slug: "land-sale", nameEn: "Land for Sale", nameNe: "जग्गा बिक्री", defaultType: "SALE", sortOrder: 7 },
  { slug: "house-sale", nameEn: "House for Sale", nameNe: "घर बिक्री", defaultType: "SALE", sortOrder: 8 },
  { slug: "apartment-sale", nameEn: "Apartment for Sale", nameNe: "अपार्टमेन्ट बिक्री", defaultType: "SALE", sortOrder: 9 },
  { slug: "other-property", nameEn: "Other Properties", nameNe: "अन्य सम्पत्ति", defaultType: null, sortOrder: 10 },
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
] as const;

const locations: { name: string; nameNe: string; slug: string; lat?: number; lng?: number; districts: { name: string; nameNe: string; slug: string; cities: { name: string; nameNe: string; slug: string; lat: number; lng: number }[] }[] }[] = [
  { name: "Koshi", nameNe: "कोशी", slug: "koshi", districts: [
    { name: "Morang", nameNe: "मोरङ", slug: "morang", cities: [{ name: "Biratnagar", nameNe: "विराटनगर", slug: "biratnagar", lat: 26.4525, lng: 87.2718 }] },
    { name: "Sunsari", nameNe: "सुनसरी", slug: "sunsari", cities: [{ name: "Dharan", nameNe: "धरान", slug: "dharan", lat: 26.812, lng: 87.283 }, { name: "Itahari", nameNe: "इटहरी", slug: "itahari", lat: 26.6639, lng: 87.2742 }] },
    { name: "Jhapa", nameNe: "झापा", slug: "jhapa", cities: [{ name: "Birtamod", nameNe: "बिर्तामोड", slug: "birtamod", lat: 26.6434, lng: 88.0 }] },
  ]},
  { name: "Madhesh", nameNe: "मधेश", slug: "madhesh", districts: [
    { name: "Parsa", nameNe: "पर्सा", slug: "parsa", cities: [{ name: "Birgunj", nameNe: "वीरगञ्ज", slug: "birgunj", lat: 27.011, lng: 84.877 }] },
    { name: "Dhanusha", nameNe: "धनुषा", slug: "dhanusha", cities: [{ name: "Janakpur", nameNe: "जनकपुर", slug: "janakpur", lat: 26.7288, lng: 85.9263 }] },
  ]},
  { name: "Bagmati", nameNe: "बागमती", slug: "bagmati", districts: [
    { name: "Kathmandu", nameNe: "काठमाडौं", slug: "kathmandu", cities: [
      { name: "Kathmandu", nameNe: "काठमाडौं", slug: "kathmandu-metro", lat: 27.7172, lng: 85.324 },
      { name: "Kirtipur", nameNe: "कीर्तिपुर", slug: "kirtipur", lat: 27.678, lng: 85.277 },
      { name: "Budhanilkantha", nameNe: "बुढानिलकण्ठ", slug: "budhanilkantha", lat: 27.78, lng: 85.362 },
    ]},
    { name: "Lalitpur", nameNe: "ललितपुर", slug: "lalitpur", cities: [{ name: "Lalitpur", nameNe: "ललितपुर", slug: "lalitpur-metro", lat: 27.6588, lng: 85.3247 }] },
    { name: "Bhaktapur", nameNe: "भक्तपुर", slug: "bhaktapur", cities: [{ name: "Bhaktapur", nameNe: "भक्तपुर", slug: "bhaktapur-metro", lat: 27.671, lng: 85.4298 }] },
    { name: "Chitwan", nameNe: "चितवन", slug: "chitwan", cities: [{ name: "Bharatpur", nameNe: "भरतपुर", slug: "bharatpur", lat: 27.6833, lng: 84.4333 }] },
    { name: "Makwanpur", nameNe: "मकवानपुर", slug: "makwanpur", cities: [{ name: "Hetauda", nameNe: "हेटौंडा", slug: "hetauda", lat: 27.4284, lng: 85.0322 }] },
  ]},
  { name: "Gandaki", nameNe: "गण्डकी", slug: "gandaki", districts: [
    { name: "Kaski", nameNe: "कास्की", slug: "kaski", cities: [{ name: "Pokhara", nameNe: "पोखरा", slug: "pokhara", lat: 28.2096, lng: 83.9856 }] },
  ]},
  { name: "Lumbini", nameNe: "लुम्बिनी", slug: "lumbini", districts: [
    { name: "Rupandehi", nameNe: "रुपन्देही", slug: "rupandehi", cities: [{ name: "Butwal", nameNe: "बुटवल", slug: "butwal", lat: 27.7, lng: 83.448 }] },
    { name: "Banke", nameNe: "बाँके", slug: "banke", cities: [{ name: "Nepalgunj", nameNe: "नेपालगञ्ज", slug: "nepalgunj", lat: 28.05, lng: 81.6167 }] },
  ]},
  { name: "Karnali", nameNe: "कर्णाली", slug: "karnali", districts: [
    { name: "Surkhet", nameNe: "सुर्खेत", slug: "surkhet", cities: [{ name: "Birendranagar", nameNe: "वीरेन्द्रनगर", slug: "birendranagar", lat: 28.597, lng: 81.633 }] },
  ]},
  { name: "Sudurpashchim", nameNe: "सुदूरपश्चिम", slug: "sudurpashchim", districts: [
    { name: "Kailali", nameNe: "कैलाली", slug: "kailali", cities: [{ name: "Dhangadhi", nameNe: "धनगढी", slug: "dhangadhi", lat: 28.6852, lng: 80.6216 }] },
    { name: "Kanchanpur", nameNe: "कञ्चनपुर", slug: "kanchanpur", cities: [{ name: "Bhimdatta", nameNe: "भीमदत्त", slug: "bhimdatta", lat: 28.987, lng: 80.166 }] },
  ]},
];

const settings: Record<string, string> = {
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
  why_points: JSON.stringify([
    { title_en: "Reviewed before it goes public", title_ne: "सार्वजनिक हुनुअघि समीक्षा", body_en: "Property listings, business profiles, and offers stay hidden until an administrator approves them.", body_ne: "सम्पत्ति, व्यवसाय र अफर प्रशासकले स्वीकृत नगरेसम्म लुकेका रहन्छन्।" },
    { title_en: "Local, not generic", title_ne: "स्थानीय जानकारी", body_en: "Search by province, district, and city across Nepal, with Nepali as the primary language.", body_ne: "नेपालका प्रदेश, जिल्ला र शहरअनुसार खोज्नुहोस्। मुख्य भाषा नेपाली हो।" },
    { title_en: "Sponsored means sponsored", title_ne: "प्रायोजित भनेको प्रायोजित", body_en: "Paid placements are labelled and kept separate from ordinary listings.", body_ne: "सशुल्क स्थान छुट्याएर देखाइन्छ र सामान्य सूचीभन्दा फरक चिनाइन्छ।" },
    { title_en: "A person still calls you", title_ne: "मान्छे नै फोन गर्छ", body_en: "Promotional video requests start at a published price. The team confirms the work by phone.", body_ne: "प्रवर्द्धनात्मक भिडियो तोकिएको मूल्यबाट सुरु हुन्छ। टोलीले फोन गरेर काम पुष्टि गर्छ।" },
  ]),
};

async function main() {
  for (const [key, description] of permissions) {
    await prisma.permission.upsert({ where: { key }, update: { description }, create: { key, description } });
  }
  const allPermissions = await prisma.permission.findMany();
  const roles = [
    { key: "admin", nameEn: "Administrator", nameNe: "प्रशासक", description: "Full platform control" },
    { key: "business_owner", nameEn: "Business owner", nameNe: "व्यवसाय धनी", description: "Can manage a business profile" },
    { key: "user", nameEn: "Registered user", nameNe: "प्रयोगकर्ता", description: "Can submit listings and save properties" },
  ];
  for (const role of roles) {
    await prisma.role.upsert({ where: { key: role.key }, update: { nameEn: role.nameEn, nameNe: role.nameNe, description: role.description, isSystem: true }, create: { ...role, isSystem: true } });
  }
  const adminRole = await prisma.role.findUniqueOrThrow({ where: { key: "admin" } });
  for (const permission of allPermissions) {
    await prisma.rolePermission.upsert({
      where: { roleId_permissionId: { roleId: adminRole.id, permissionId: permission.id } },
      update: {},
      create: { roleId: adminRole.id, permissionId: permission.id },
    });
  }
  const passwordHash = await bcrypt.hash("Admin@12345", 10);
  const userHash = await bcrypt.hash("User@12345", 10);
  const admin = await prisma.user.upsert({
    where: { email: "admin@khojsewa.local" },
    update: {},
    create: { email: "admin@khojsewa.local", name: "Site Admin", phone: "9800000000", passwordHash, roleId: adminRole.id, locale: "ne", profile: { create: {} } },
  });
  const userRole = await prisma.role.findUniqueOrThrow({ where: { key: "user" } });
  await prisma.user.upsert({
    where: { email: "user@khojsewa.local" },
    update: {},
    create: { email: "user@khojsewa.local", name: "Sample User", phone: "9811111111", passwordHash: userHash, roleId: userRole.id, locale: "ne", profile: { create: {} } },
  });
  for (const category of propertyCategories) {
    await prisma.propertyCategory.upsert({ where: { slug: category.slug }, update: category, create: category });
  }
  for (const [index, [slug, nameEn, nameNe]] of businessCategories.entries()) {
    await prisma.businessCategory.upsert({ where: { slug }, update: { nameEn, nameNe, sortOrder: index + 1 }, create: { slug, nameEn, nameNe, sortOrder: index + 1 } });
  }
  for (const [key, value] of Object.entries(settings)) {
    await prisma.platformSetting.upsert({ where: { key }, update: {}, create: { key, value } });
  }
  for (const province of locations) {
    let provinceRow = await prisma.location.findFirst({ where: { slug: province.slug, type: "province" } });
    if (!provinceRow) provinceRow = await prisma.location.create({ data: { name: province.name, nameNe: province.nameNe, slug: province.slug, type: "province" } });
    for (const district of province.districts) {
      let districtRow = await prisma.location.findFirst({ where: { slug: district.slug, parentId: provinceRow.id } });
      if (!districtRow) districtRow = await prisma.location.create({ data: { name: district.name, nameNe: district.nameNe, slug: district.slug, type: "district", parentId: provinceRow.id } });
      for (const city of district.cities) {
        const existing = await prisma.location.findFirst({ where: { slug: city.slug, parentId: districtRow.id } });
        if (!existing) {
          await prisma.location.create({ data: { name: city.name, nameNe: city.nameNe, slug: city.slug, type: "city", parentId: districtRow.id, latitude: city.lat, longitude: city.lng } });
        }
      }
    }
  }
  console.log("Seed complete.");
  console.log("Admin: admin@khojsewa.local / Admin@12345");
  console.log("User: user@khojsewa.local / User@12345");
  console.log("Admin id:", admin.id);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
}).finally(async () => {
  await prisma.$disconnect();
});
