import "dotenv/config";
import { mkdir, writeFile, access } from "node:fs/promises";
import path from "node:path";
import { PrismaClient, type BusinessPostType, type ContentRequestStatus, type FurnishedStatus, type ListingStatus, type ListingType } from "@prisma/client";
import bcrypt from "bcryptjs";

/**
 * Development-only demo data for KhojSewa.
 * Identified by @demo.khojsewa.local emails and demo- slugs.
 * Re-running creates nothing that already exists and does not edit existing rows,
 * except filling a demo record that was saved without its images.
 */
if (process.env.NODE_ENV === "production") {
  console.error("Refusing demo data because NODE_ENV is production.");
  process.exit(1);
}

const prisma = new PrismaClient();
const DEMO_NOTE = "demo-seed";
const PASSWORD = "Demo@12345";
const imageDir = path.join(process.cwd(), "public", "uploads", "demo");

const photos: Record<string, string> = {
  houseA: "photo-1564013799919-ab600027ffc6",
  houseB: "photo-1570129477492-45c003edd2be",
  houseC: "photo-1600585154340-be6161a56a0c",
  houseD: "photo-1568605114967-8130f3a36994",
  houseE: "photo-1600596542815-ffad4c1539a9",
  roomA: "photo-1522771739844-6a9f6d5f14af",
  roomB: "photo-1505693416388-ac5ce068fe85",
  roomC: "photo-1616594039964-ae9021a400a0",
  flatA: "photo-1502672260266-1c1ef2d93688",
  flatB: "photo-1522708323590-d24dbb6b0267",
  flatC: "photo-1493809842364-78817add7ffb",
  shopA: "photo-1441986300917-64674bd600d8",
  shopB: "photo-1472851294608-062f824d29cc",
  shopC: "photo-1555529669-e69e7aa0ba9a",
  officeA: "photo-1497366216548-37526070297c",
  officeB: "photo-1497366811353-6870744d04b2",
  landA: "photo-1500382017468-9049fed747ef",
  landB: "photo-1464226184884-fa280b87c399",
  towerA: "photo-1486406146926-c627a92ad1ab",
  towerB: "photo-1460317442991-0ec209397118",
  dineA: "photo-1517248135467-4c7edcad34c4",
  dineB: "photo-1414235077428-338989a2e8c0",
  cafeA: "photo-1495474472287-4d71bcdd2085",
  cafeB: "photo-1554118811-1e0d58224f24",
  clothA: "photo-1441984904996-e0b6ba687e04",
  clothB: "photo-1445205170230-053b83016050",
  gadgetA: "photo-1498049794561-7780e7231661",
  gadgetB: "photo-1510557880182-3d4d3cba35a5",
  salonA: "photo-1560066984-138dadb4c035",
  salonB: "photo-1522337360788-8b13dee7a37e",
  hotelA: "photo-1566073771259-6a8506099945",
  hotelB: "photo-1551882547-ff40c63fe5fa",
  schoolA: "photo-1524178232363-1fb2b075b655",
  schoolB: "photo-1503676260728-1c00da094a0b",
  sofaA: "photo-1555041469-a586c61ea9bc",
  sofaB: "photo-1493663284031-b7e3aefcae8e",
  grocA: "photo-1542838132-92c53300491e",
  grocB: "photo-1578916171728-46686eac8d58",
  autoA: "photo-1486262715619-67b85e0b08d3",
  autoB: "photo-1487754180451-c456f719a1fc",
  techA: "photo-1519389950473-47ba0277781c",
  helpA: "photo-1521791136064-7986c2920216",
  foodA: "photo-1504674900247-0877df9cc836",
  foodB: "photo-1476224203421-9ac39bcb3327",
};

const stats = {
  usersCreated: 0,
  usersSkipped: 0,
  propertiesCreated: 0,
  propertiesSkipped: 0,
  businessesCreated: 0,
  businessesSkipped: 0,
  postsCreated: 0,
  postsSkipped: 0,
  sponsorshipsCreated: 0,
  sponsorshipsSkipped: 0,
  requestsCreated: 0,
  requestsSkipped: 0,
  imagesDownloaded: 0,
  imagesCached: 0,
  imagesFallback: 0,
};

function daysFromNow(days: number) {
  const date = new Date();
  date.setHours(10, 0, 0, 0);
  date.setDate(date.getDate() + days);
  return date;
}

function social(slug: string) {
  return {
    website: `https://example.com/demo/${slug}`,
    facebook: `https://example.com/demo/facebook/${slug}`,
    instagram: `https://example.com/demo/instagram/${slug}`,
  };
}

function svgFallback(label: string, hue: number) {
  const safe = label.replace(/[<>&"]/g, "");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="750" viewBox="0 0 1200 750">
  <rect width="1200" height="750" fill="hsl(${hue} 32% 24%)"/>
  <rect x="70" y="90" width="1060" height="520" rx="28" fill="hsl(${hue} 28% 92%)"/>
  <circle cx="220" cy="310" r="70" fill="hsl(${hue} 40% 42%)"/>
  <rect x="340" y="250" width="280" height="180" rx="12" fill="hsl(${hue} 24% 78%)"/>
  <text x="90" y="690" font-family="sans-serif" font-size="42" fill="white">${safe}</text>
</svg>`;
}

const imageJobs = new Map<string, Promise<string>>();

function ensureImage(key: string) {
  const existing = imageJobs.get(key);
  if (existing) return existing;
  const job = saveImage(key);
  imageJobs.set(key, job);
  return job;
}

async function saveImage(key: string) {
  await mkdir(imageDir, { recursive: true });
  const photo = photos[key];
  if (!photo) throw new Error(`Unknown demo image ${key}`);
  for (const ext of ["jpg", "png", "webp", "svg"]) {
    const file = path.join(imageDir, `${key}.${ext}`);
    try {
      await access(file);
      stats.imagesCached += 1;
      return `/uploads/demo/${key}.${ext}`;
    } catch {
      /* not stored yet */
    }
  }
  try {
    const response = await fetch(`https://images.unsplash.com/${photo}?auto=format&fit=crop&w=1200&q=70`);
    const bytes = Buffer.from(await response.arrayBuffer());
    const kind = response.ok ? imageKind(bytes) : null;
    if (kind) {
      await writeFile(path.join(imageDir, `${key}.${kind}`), bytes);
      stats.imagesDownloaded += 1;
      return `/uploads/demo/${key}.${kind}`;
    }
  } catch (error) {
    console.warn(`Image download failed for ${key}:`, error instanceof Error ? error.message : error);
  }
  const hue = [...key].reduce((sum, char) => sum + char.charCodeAt(0), 0) % 360;
  await writeFile(path.join(imageDir, `${key}.svg`), svgFallback(key, hue), "utf8");
  stats.imagesFallback += 1;
  return `/uploads/demo/${key}.svg`;
}

function imageKind(bytes: Buffer) {
  if (bytes.length < 4000) return null;
  if (bytes[0] === 0xff && bytes[1] === 0xd8) return "jpg";
  if (bytes[0] === 0x89 && bytes[1] === 0x50) return "png";
  if (bytes.subarray(0, 4).toString() === "RIFF") return "webp";
  return null;
}

type Place = { cityId: string; districtId: string; provinceId: string; lat: number; lng: number };

async function loadPlaces() {
  const slugs = ["kathmandu-metro", "lalitpur-metro", "bhaktapur-metro", "pokhara", "bharatpur", "butwal", "biratnagar", "dharan"] as const;
  const places = {} as Record<(typeof slugs)[number], Place>;
  for (const slug of slugs) {
    const city = await prisma.location.findFirst({ where: { slug, type: "city" }, include: { parent: true } });
    if (!city?.parentId || !city.parent?.parentId) throw new Error(`City ${slug} is missing. Run npm run db:seed first.`);
    places[slug] = { cityId: city.id, districtId: city.parentId, provinceId: city.parent.parentId, lat: city.latitude ?? 27.7, lng: city.longitude ?? 85.3 };
  }
  return places;
}

async function loadMap<T extends { id: string; slug: string }>(rows: T[]) {
  return new Map(rows.map((row) => [row.slug, row.id]));
}

async function ensureUser(input: { email: string; name: string; phone: string; roleId: string; locale?: string }) {
  const existing = await prisma.user.findUnique({ where: { email: input.email }, include: { profile: true } });
  if (existing) {
    if (!existing.profile) await prisma.userProfile.create({ data: { userId: existing.id, bio: "KhojSewa demo account." } });
    stats.usersSkipped += 1;
    return existing;
  }
  const passwordHash = await bcrypt.hash(PASSWORD, 10);
  const user = await prisma.user.create({
    data: {
      email: input.email,
      name: input.name,
      phone: input.phone,
      passwordHash,
      roleId: input.roleId,
      locale: input.locale ?? "ne",
      status: "ACTIVE",
      profile: { create: { bio: "KhojSewa demo account. सम्पर्क नम्बर काल्पनिक हो।", contactPreference: "phone" } },
    },
    include: { profile: true },
  });
  stats.usersCreated += 1;
  return user;
}

type PropertySeed = {
  slug: string;
  owner: string;
  category: string;
  title: string;
  description: string;
  listingType: ListingType;
  price: string;
  city: keyof Awaited<ReturnType<typeof loadPlaces>>;
  area: string;
  address: string;
  bedrooms?: number;
  bathrooms?: number;
  kitchens?: number;
  floor?: number;
  floors?: number;
  parking?: boolean;
  furnished?: FurnishedStatus;
  size?: string;
  status: ListingStatus;
  featured?: boolean;
  rejection?: string;
  age: number;
  views: number;
  phone: string;
  images: [string, string];
  pin: number;
};

async function ensureProperty(input: PropertySeed, ownerId: string, categoryId: string, place: Place) {
  const urls = await Promise.all(input.images.map((key) => ensureImage(key)));
  const found = await prisma.property.findUnique({ where: { slug: input.slug }, include: { images: true } });
  if (found) {
    if (found.images.length === 0) {
      await prisma.propertyImage.createMany({
        data: urls.map((url, index) => ({ propertyId: found.id, url, isCover: index === 0, sortOrder: index })),
      });
    }
    stats.propertiesSkipped += 1;
    return found;
  }
  const submittedAt = daysFromNow(-input.age);
  const approved = input.status === "APPROVED";
  const row = await prisma.property.create({
    data: {
      ownerId,
      categoryId,
      title: input.title,
      slug: input.slug,
      description: input.description,
      listingType: input.listingType,
      price: input.price,
      currency: "NPR",
      negotiable: true,
      provinceId: place.provinceId,
      districtId: place.districtId,
      cityId: place.cityId,
      areaName: input.area,
      address: input.address,
      latitude: place.lat + input.pin * 0.008,
      longitude: place.lng + input.pin * 0.006,
      exactLocation: false,
      bedrooms: input.bedrooms ?? null,
      bathrooms: input.bathrooms ?? null,
      kitchens: input.kitchens ?? null,
      floorNumber: input.floor ?? null,
      totalFloors: input.floors ?? null,
      parking: input.parking ?? false,
      furnished: input.furnished ?? "NOT_APPLICABLE",
      size: input.size ?? null,
      availableFrom: daysFromNow(approved ? 7 : 20),
      ownerName: input.owner,
      contactPhone: input.phone,
      whatsapp: input.phone,
      contactPreference: "phone",
      status: input.status,
      rejectionReason: input.rejection ?? null,
      adminNote: DEMO_NOTE,
      isFeatured: Boolean(approved && input.featured),
      viewCount: input.views,
      submittedAt,
      approvedAt: approved ? daysFromNow(-input.age + 1) : null,
      createdAt: submittedAt,
      images: { create: urls.map((url, index) => ({ url, isCover: index === 0, sortOrder: index })) },
    },
  });
  stats.propertiesCreated += 1;
  return row;
}

type BusinessSeed = {
  slug: string;
  category: string;
  name: string;
  description: string;
  city: keyof Awaited<ReturnType<typeof loadPlaces>>;
  address: string;
  phone: string;
  hours: string;
  status: ListingStatus;
  featured?: boolean;
  rejection?: string;
  age: number;
  views: number;
  logo: string;
  cover: string;
  pin: number;
};

async function ensureBusiness(input: BusinessSeed, ownerId: string, categoryId: string, place: Place) {
  const [logoUrl, coverUrl] = await Promise.all([ensureImage(input.logo), ensureImage(input.cover)]);
  const found = await prisma.business.findUnique({ where: { slug: input.slug } });
  if (found) {
    if (!found.logoUrl || !found.coverUrl) {
      await prisma.business.update({
        where: { id: found.id },
        data: { logoUrl: found.logoUrl ?? logoUrl, coverUrl: found.coverUrl ?? coverUrl },
      });
    }
    stats.businessesSkipped += 1;
    return found;
  }
  const links = social(input.slug);
  const row = await prisma.business.create({
    data: {
      ownerId,
      categoryId,
      name: input.name,
      slug: input.slug,
      description: input.description,
      logoUrl,
      coverUrl,
      phone: input.phone,
      whatsapp: input.phone,
      ...links,
      address: input.address,
      provinceId: place.provinceId,
      districtId: place.districtId,
      cityId: place.cityId,
      latitude: place.lat + input.pin * 0.007,
      longitude: place.lng - input.pin * 0.005,
      exactLocation: false,
      openingHours: input.hours,
      status: input.status,
      rejectionReason: input.rejection ?? null,
      adminNote: DEMO_NOTE,
      isFeatured: Boolean(input.status === "APPROVED" && input.featured),
      viewCount: input.views,
      createdAt: daysFromNow(-input.age),
    },
  });
  stats.businessesCreated += 1;
  return row;
}

type PostSeed = {
  slug: string;
  business: string;
  type: BusinessPostType;
  title: string;
  description: string;
  status: ListingStatus;
  start: number;
  end: number | null;
  image: string;
  phone: string;
};

async function ensurePost(input: PostSeed, business: { id: string; ownerId: string; provinceId: string | null; districtId: string | null; cityId: string | null; address: string | null; latitude: number | null; longitude: number | null }) {
  const url = await ensureImage(input.image);
  const found = await prisma.businessPost.findUnique({ where: { slug: input.slug }, include: { images: true } });
  if (found) {
    if (found.images.length === 0) await prisma.businessPostImage.create({ data: { postId: found.id, url, sortOrder: 0 } });
    stats.postsSkipped += 1;
    return found;
  }
  const row = await prisma.businessPost.create({
    data: {
      businessId: business.id,
      authorId: business.ownerId,
      type: input.type,
      title: input.title,
      slug: input.slug,
      description: input.description,
      provinceId: business.provinceId,
      districtId: business.districtId,
      cityId: business.cityId,
      address: business.address,
      latitude: business.latitude,
      longitude: business.longitude,
      startDate: daysFromNow(input.start),
      endDate: input.end == null ? null : daysFromNow(input.end),
      contactPhone: input.phone,
      ctaLabel: "विवरण हेर्नुहोस्",
      ctaUrl: `https://example.com/demo/${input.slug}`,
      status: input.status,
      adminNote: DEMO_NOTE,
      viewCount: input.status === "APPROVED" ? 12 : 0,
      createdAt: daysFromNow(Math.min(input.start, -1)),
      images: { create: [{ url, sortOrder: 0 }] },
    },
  });
  stats.postsCreated += 1;
  return row;
}

async function main() {
  const [adminRole, ownerRole, userRole, adminUser] = await Promise.all([
    prisma.role.findUniqueOrThrow({ where: { key: "admin" } }),
    prisma.role.findUniqueOrThrow({ where: { key: "business_owner" } }),
    prisma.role.findUniqueOrThrow({ where: { key: "user" } }),
    prisma.user.findUnique({ where: { email: "admin@khojsewa.local" } }),
  ]);
  const users = {
    ramesh: await ensureUser({ email: "demo.ramesh@demo.khojsewa.local", name: "रमेश श्रेष्ठ", phone: "9801000101", roleId: userRole.id }),
    sita: await ensureUser({ email: "demo.sita@demo.khojsewa.local", name: "सीता गुरुङ", phone: "9801000102", roleId: userRole.id }),
    anita: await ensureUser({ email: "demo.anita@demo.khojsewa.local", name: "अनिता महर्जन", phone: "9801000103", roleId: ownerRole.id }),
    bikash: await ensureUser({ email: "demo.bikash@demo.khojsewa.local", name: "बिकास राई", phone: "9801000104", roleId: ownerRole.id }),
    nirmala: await ensureUser({ email: "demo.nirmala@demo.khojsewa.local", name: "निर्मला कार्की", phone: "9801000105", roleId: userRole.id }),
    admin: await ensureUser({ email: "demo.admin@demo.khojsewa.local", name: "डेमो प्रशासक", phone: "9801000106", roleId: adminRole.id }),
  };
  const places = await loadPlaces();
  const propertyCategories = await loadMap(await prisma.propertyCategory.findMany());
  const businessCategories = await loadMap(await prisma.businessCategory.findMany());
  const categoryId = (slug: string) => {
    const id = propertyCategories.get(slug);
    if (!id) throw new Error(`Property category ${slug} is missing.`);
    return id;
  };
  const businessCategoryId = (slug: string) => {
    const id = businessCategories.get(slug);
    if (!id) throw new Error(`Business category ${slug} is missing.`);
    return id;
  };

  const properties: PropertySeed[] = [
    { slug: "demo-house-rent-baluwatar", owner: "रमेश श्रेष्ठ", category: "house-rent", title: "बालुवाटारमा परिवारका लागि घर भाडामा", description: "बालुवाटारको शान्त गल्लीमा दुईतले घर। भुइँ तलामा बैठक, भान्सा र एउटा शयनकक्ष छ। माथिल्लो तलामा दुई शयनकक्ष र साझा बैठक छ। पानी ट्याङ्की, सौर्य ब्याकअप र एउटा कार पार्किङ उपलब्ध छ। डेमो सम्पर्क मात्र हो।", listingType: "RENT", price: "75000", city: "kathmandu-metro", area: "बालुवाटार", address: "बालुवाटार चोक नजिक, काठमाडौं", bedrooms: 3, bathrooms: 2, kitchens: 1, floor: 1, floors: 2, parking: true, furnished: "SEMI_FURNISHED", size: "५ आना", status: "APPROVED", featured: true, age: 6, views: 86, phone: "9801000201", images: ["houseA", "houseC"], pin: 1 },
    { slug: "demo-house-rent-lakeside", owner: "सीता गुरुङ", category: "house-rent", title: "पोखरा लेकसाइड नजिक घर भाडामा", description: "लेकसाइडबाट केही मिनेटको दूरीमा बगैंचासहितको घर। तीन शयनकक्ष, दुई बाथरूम र छुट्टै भान्सा छ। पर्यटक र परिवार दुवैका लागि उपयुक्त। पानी र इन्टरनेट जोडिएको छ। डेमो सम्पर्क मात्र हो।", listingType: "RENT", price: "45000", city: "pokhara", area: "लेकसाइड", address: "लेकसाइड गल्ली ६ नजिक, पोखरा", bedrooms: 3, bathrooms: 2, kitchens: 1, floors: 2, parking: true, furnished: "FURNISHED", size: "४ आना", status: "APPROVED", featured: true, age: 11, views: 64, phone: "9801000202", images: ["houseB", "houseE"], pin: -1 },
    { slug: "demo-room-thamel", owner: "रमेश श्रेष्ठ", category: "room-rent", title: "थमेलमा एट्याच बाथरूमको कोठा", description: "थमेलको होटल गल्लीभन्दा एक लेन भित्र एकल व्यक्तिका लागि कोठा। आफ्नै बाथरूम, साझा भान्सा र वाइफाइ छ। बिजुली र पानीको भाडा मासिक भाडाभित्र हो। डेमो सम्पर्क मात्र हो।", listingType: "RENT", price: "14000", city: "kathmandu-metro", area: "थमेल", address: "थाहितिबाट थमेलतर्फ, काठमाडौं", bedrooms: 1, bathrooms: 1, kitchens: 0, floor: 2, floors: 4, parking: false, furnished: "SEMI_FURNISHED", size: "एउटा कोठा", status: "APPROVED", age: 3, views: 41, phone: "9801000203", images: ["roomA", "roomB"], pin: 2 },
    { slug: "demo-room-dharan", owner: "सीता गुरुङ", category: "room-rent", title: "धरान भानुचोक नजिक विद्यार्थी कोठा", description: "भानुचोकबाट हिँडेर पुगिने शान्त कोठा। पलङ, मेच र दराज छन्। साझा बाथरूम सफा राखिन्छ र धारा नियमित आउँछ। कलेज जाने विद्यार्थीलाई प्राथमिकता। डेमो सम्पर्क मात्र हो।", listingType: "RENT", price: "8000", city: "dharan", area: "भानुचोक", address: "भानुचोक पूर्व, धरान", bedrooms: 1, bathrooms: 1, kitchens: 0, floor: 1, floors: 3, parking: false, furnished: "FURNISHED", size: "एउटा कोठा", status: "APPROVED", age: 9, views: 22, phone: "9801000204", images: ["roomC", "roomA"], pin: 1 },
    { slug: "demo-flat-jhamsikhel", owner: "रमेश श्रेष्ठ", category: "apartment-rent", title: "जावलाखेल नजिक दुई कोठाको फ्ल्याट", description: "ललितपुर जावलाखेलनजिक अपार्टमेन्टको तेस्रो तला। दुई शयनकक्ष, बैठक, आधुनिक भान्सा र एउटा पार्किङ छ। लिफ्ट र सुरक्षा गार्ड छन्। डेमो सम्पर्क मात्र हो।", listingType: "RENT", price: "42000", city: "lalitpur-metro", area: "जावलाखेल", address: "जावलाखेल चोक दक्षिण, ललितपुर", bedrooms: 2, bathrooms: 2, kitchens: 1, floor: 3, floors: 6, parking: true, furnished: "SEMI_FURNISHED", size: "1,050 sq. ft.", status: "APPROVED", featured: true, age: 4, views: 73, phone: "9801000205", images: ["flatA", "flatC"], pin: -2 },
    { slug: "demo-flat-butwal", owner: "सीता गुरुङ", category: "apartment-rent", title: "बुटवल ट्राफिकचोक नजिक फ्ल्याट", description: "मुख्य सडकबाट भित्रको अपार्टमेन्ट। तीन शयनकक्ष, दुई बाथरूम र बाल्कोनी छ। परिवारका लागि तयार। पानी ट्याङ्की र जेनेरेटर ब्याकअप छ। डेमो सम्पर्क मात्र हो।", listingType: "RENT", price: "28000", city: "butwal", area: "ट्राफिकचोक", address: "ट्राफिकचोक पश्चिम, बुटवल", bedrooms: 3, bathrooms: 2, kitchens: 1, floor: 2, floors: 5, parking: true, furnished: "UNFURNISHED", size: "1,200 sq. ft.", status: "APPROVED", age: 15, views: 18, phone: "9801000206", images: ["flatB", "flatA"], pin: 2 },
    { slug: "demo-shop-newroad", owner: "रमेश श्रेष्ठ", category: "shop-rent", title: "न्युरोडमा सटर भाडामा", description: "न्युरोडको पैदल यात्री धेरै आउने खण्डमा झ्यालसहितको सटर। करिब १८ फिट अगाडि र ३० फिट गहिराइ। रोलिङ सटर र एउटा भण्डार कोठा छ। डेमो सम्पर्क मात्र हो।", listingType: "RENT", price: "95000", city: "kathmandu-metro", area: "न्युरोड", address: "न्युरोड गेट नजिक, काठमाडौं", bathrooms: 1, parking: false, furnished: "NOT_APPLICABLE", size: "१८ × ३० फिट", status: "APPROVED", featured: true, age: 8, views: 55, phone: "9801000207", images: ["shopA", "shopB"], pin: 3 },
    { slug: "demo-office-putalisadak", owner: "सीता गुरुङ", category: "office-rent", title: "पुतलीसडकमा तयार अफिस स्पेस", description: "पुतलीसडकको व्यावसायिक भवनमा १,४०० वर्गफिट अफिस। छुट्टै केबिन, बैठक कोठा र प्यान्ट्री छ। लिफ्ट, पार्किङ र फाइबर इन्टरनेट उपलब्ध छ। डेमो सम्पर्क मात्र हो।", listingType: "RENT", price: "85000", city: "kathmandu-metro", area: "पुतलीसडक", address: "पुतलीसडक, काठमाडौं", bathrooms: 2, floor: 4, floors: 8, parking: true, furnished: "FURNISHED", size: "1,400 sq. ft.", status: "APPROVED", featured: true, age: 5, views: 39, phone: "9801000208", images: ["officeA", "officeB"], pin: -1 },
    { slug: "demo-office-biratnagar", owner: "रमेश श्रेष्ठ", category: "office-rent", title: "विराटनगर ट्राफिकचोकमा अफिस", description: "ट्राफिकचोक नजिकको भवनमा खुला अफिस। आठ जनाको टिम अटाउँछ। रिसेप्सन ठाउँ र एउटा बैठक कोठा छ। डेमो सम्पर्क मात्र हो।", listingType: "RENT", price: "35000", city: "biratnagar", area: "ट्राफिकचोक", address: "ट्राफिकचोक, विराटनगर", bathrooms: 1, floor: 2, floors: 4, parking: true, furnished: "SEMI_FURNISHED", size: "780 sq. ft.", status: "APPROVED", age: 18, views: 16, phone: "9801000209", images: ["officeB", "towerA"], pin: 1 },
    { slug: "demo-house-sale-bhaktapur", owner: "सीता गुरुङ", category: "house-sale", title: "भक्तपुर सूर्यविनायकमा घर बिक्री", description: "सूर्यविनायकबाट मुख्य सडक जोडिने चार आनामा बनेको सवा दुई तले घर। चार शयनकक्ष, छतको टेरिस र पार्किङ छ। कागज प्रमाणित भएको डेमो सूची हो।", listingType: "SALE", price: "28500000", city: "bhaktapur-metro", area: "सूर्यविनायक", address: "सूर्यविनायक सडक, भक्तपुर", bedrooms: 4, bathrooms: 3, kitchens: 1, floors: 3, parking: true, furnished: "UNFURNISHED", size: "४ आना", status: "APPROVED", featured: true, age: 12, views: 91, phone: "9801000210", images: ["houseD", "houseA"], pin: 2 },
    { slug: "demo-land-chitwan", owner: "रमेश श्रेष्ठ", category: "land-sale", title: "भरतपुर नारायणगढमा घडेरी बिक्री", description: "नारायणगढको बस्तीभित्र ८ आना घडेरी। सडक २० फिट र चारैतिर घरहरू छन्। लालपुर्जा डेमो कागजको रूपमा वर्णन गरिएको छ, वास्तविक कारोबार होइन।", listingType: "SALE", price: "16500000", city: "bharatpur", area: "नारायणगढ", address: "नारायणगढ पूर्व, भरतपुर", parking: false, furnished: "NOT_APPLICABLE", size: "८ आना", status: "APPROVED", age: 21, views: 27, phone: "9801000211", images: ["landA", "landB"], pin: -2 },
    { slug: "demo-commercial-baneshwor", owner: "सीता गुरुङ", category: "commercial", title: "नयाँ बानेश्वरमा व्यावसायिक तला भाडामा", description: "नयाँ बानेश्वरको मुख्य सडकमा पूरै तला। शोरूम वा क्लिनिकका लागि खुला हल, दुई केबिन र ग्राहक प्रतीक्षा ठाउँ छ। डेमो सम्पर्क मात्र हो।", listingType: "RENT", price: "160000", city: "kathmandu-metro", area: "नयाँ बानेश्वर", address: "नयाँ बानेश्वर चोक, काठमाडौं", bathrooms: 2, floor: 1, floors: 5, parking: true, furnished: "SEMI_FURNISHED", size: "2,400 sq. ft.", status: "APPROVED", age: 2, views: 48, phone: "9801000212", images: ["towerA", "towerB"], pin: 2 },
    { slug: "demo-shop-butwal-pending", owner: "रमेश श्रेष्ठ", category: "shop-rent", title: "बुटवलमा किरानाका लागि सटर", description: "बस्तीभित्रको सटर। अगाडि सटर र पछाडि भण्डार छ। स्वीकृतिका लागि पठाइएको डेमो सूची हो।", listingType: "RENT", price: "32000", city: "butwal", area: "मिलनचोक", address: "मिलनचोक, बुटवल", bathrooms: 1, furnished: "NOT_APPLICABLE", size: "१२ × २२ फिट", status: "PENDING", age: 1, views: 0, phone: "9801000213", images: ["shopC", "shopA"], pin: 1 },
    { slug: "demo-land-kathmandu-pending", owner: "सीता गुरुङ", category: "land-sale", title: "कीर्तिपुरतर्फ लाग्ने घडेरी", description: "कच्ची सडक जोडिएको छ आना जग्गा। नक्सा पास र बाटोको चौडाइ प्रमाण अझै बाँकी भएकाले समीक्षामा छ। डेमो सूची हो।", listingType: "SALE", price: "22000000", city: "kathmandu-metro", area: "कालिमाटी", address: "कालिमाटी पश्चिम, काठमाडौं", furnished: "NOT_APPLICABLE", size: "६ आना", status: "PENDING", age: 2, views: 0, phone: "9801000214", images: ["landB", "landA"], pin: -1 },
    { slug: "demo-room-lalitpur-pending", owner: "रमेश श्रेष्ठ", category: "room-rent", title: "पाटन ढोका नजिक कोठा भाडामा", description: "एकल कोठा, साझा भान्सा। फोटो र नियम समीक्षा हुन बाँकी डेमो सूची हो।", listingType: "RENT", price: "11000", city: "lalitpur-metro", area: "पाटन ढोका", address: "पाटन ढोका, ललितपुर", bedrooms: 1, bathrooms: 1, floor: 3, floors: 4, furnished: "UNFURNISHED", size: "एउटा कोठा", status: "PENDING", age: 1, views: 0, phone: "9801000215", images: ["roomB", "roomC"], pin: 3 },
    { slug: "demo-house-rent-butwal-rejected", owner: "सीता गुरुङ", category: "house-rent", title: "बुटवलमा घर भाडामा", description: "दुई शयनकक्षको घर भनिएको छ। फोटो धमिलो भएकाले अस्वीकार गरिएको डेमो सूची हो।", listingType: "RENT", price: "25000", city: "butwal", area: "देविनगर", address: "देविनगर, बुटवल", bedrooms: 2, bathrooms: 1, furnished: "UNFURNISHED", size: "३ आना", status: "REJECTED", rejection: "फोटो स्पष्ट छैन। कोठाको मापन, भाडामा के समावेश छ र उपलब्ध मिति लेख्नुहोस्।", age: 7, views: 0, phone: "9801000216", images: ["houseE", "houseB"], pin: -2 },
    { slug: "demo-commercial-pokhara-rejected", owner: "रमेश श्रेष्ठ", category: "commercial", title: "पोखरामा व्यावसायिक भवनको अंश", description: "सडकछेउको तला बिक्रीमा राखिएको डेमो सूची। स्वामित्व कागज अपूर्ण भएकाले अस्वीकार गरिएको हो।", listingType: "SALE", price: "42000000", city: "pokhara", area: "चिप्लेढुङ्गा", address: "चिप्लेढुङ्गा, पोखरा", bathrooms: 2, parking: true, furnished: "NOT_APPLICABLE", size: "३,००० sq. ft.", status: "REJECTED", rejection: "स्वामित्व कागजको विवरण अपूर्ण छ। लालपुर्जा वा कम्पनी कागज स्पष्ट नभएसम्म सार्वजनिक गर्न मिल्दैन।", age: 10, views: 0, phone: "9801000217", images: ["towerB", "officeA"], pin: 2 },
  ];

  const propertyIds = new Map<string, string>();
  for (const item of properties) {
    const ownerId = item.owner === "सीता गुरुङ" ? users.sita.id : users.ramesh.id;
    const row = await ensureProperty(item, ownerId, categoryId(item.category), places[item.city]);
    propertyIds.set(item.slug, row.id);
  }

  const businesses: Array<BusinessSeed & { owner: "anita" | "bikash" }> = [
    { slug: "demo-thamel-kitchen", owner: "anita", category: "restaurants", name: "थमेल किचन", description: "नेवारी परिकार र दालभातको घरेलु रेस्टुरेन्ट। बेलुकाको भीडका लागि टेबल पहिले बुक गर्न सकिन्छ। डेमो व्यवसाय हो।", city: "kathmandu-metro", address: "थमेल, काठमाडौं", phone: "9801000301", hours: "आइत–शुक्र ११:००–२१:३०, शनि १२:००–२२:००", status: "APPROVED", featured: true, age: 20, views: 120, logo: "dineB", cover: "dineA", pin: 1 },
    { slug: "demo-lakeside-coffee", owner: "anita", category: "restaurants", name: "लेकसाइड कफी", description: "फेवाताल हेर्ने टेरेसमा कफी, बेकरी र हल्का खाजा। बिहानको सिफ्ट सात बजे खुल्छ। डेमो व्यवसाय हो।", city: "pokhara", address: "लेकसाइड, पोखरा", phone: "9801000302", hours: "दैनिक ०७:००–२०:००", status: "APPROVED", featured: true, age: 14, views: 88, logo: "cafeB", cover: "cafeA", pin: -1 },
    { slug: "demo-patan-weaves", owner: "anita", category: "fashion", name: "पाटन विभ्स", description: "हातले बुनेका पछ्यौरा, कटन कुर्ता र स्थानीय डिजाइनका झोला। पाटन दरबार नजिकको पसल। डेमो व्यवसाय हो।", city: "lalitpur-metro", address: "पाटन दरबार क्षेत्र, ललितपुर", phone: "9801000303", hours: "आइत–शुक्र १०:००–१८:३०", status: "APPROVED", age: 16, views: 44, logo: "clothB", cover: "clothA", pin: 2 },
    { slug: "demo-newroad-gadgets", owner: "bikash", category: "electronics", name: "न्युरोड ग्याजेट्स", description: "मोबाइल, इयरफोन र ल्यापटप सहायक सामग्री। बिलसहितको सामान मात्र राखिन्छ। डेमो व्यवसाय हो।", city: "kathmandu-metro", address: "न्युरोड, काठमाडौं", phone: "9801000304", hours: "आइत–शुक्र १०:००–१९:३०, शनि ११:००–१७:००", status: "APPROVED", featured: true, age: 9, views: 76, logo: "gadgetB", cover: "gadgetA", pin: 2 },
    { slug: "demo-bhaktapur-glow", owner: "anita", category: "beauty", name: "भक्तपुर ग्लो स्टुडियो", description: "कपाल काट्ने, अनुहारको हेरचाह र दैनिक मेकअप। अपोइन्टमेन्ट फोनबाट लिन सकिन्छ। डेमो व्यवसाय हो।", city: "bhaktapur-metro", address: "दत्तत्रय मन्दिर नजिक, भक्तपुर", phone: "9801000305", hours: "मंगल–आइत ०९:३०–१९:००, सोमबार बन्द", status: "APPROVED", age: 13, views: 31, logo: "salonB", cover: "salonA", pin: 1 },
    { slug: "demo-pokhara-lake-inn", owner: "bikash", category: "hotels", name: "पोखरा लेक इन", description: "लेकसाइडबाट छोटो दूरीमा बारकोठा भएका कोठा। बिहानको खाजा समावेश छ। डेमो होटल हो।", city: "pokhara", address: "लेकसाइड गल्ली ४, पोखरा", phone: "9801000306", hours: "रिसेप्सन २४ घण्टा", status: "APPROVED", featured: true, age: 25, views: 102, logo: "hotelB", cover: "hotelA", pin: -2 },
    { slug: "demo-butwal-skill", owner: "bikash", category: "education", name: "बुटवल स्किल हब", description: "कम्प्युटर आधारभूत, अङ्ग्रेजी बोल्ने अभ्यास र छोटो लेखा तालिम। साँझका कक्षा पनि छन्। डेमो संस्था हो।", city: "butwal", address: "ट्राफिकचोक, बुटवल", phone: "9801000307", hours: "आइत–शुक्र ०७:००–११:०० र १६:००–१९:००", status: "APPROVED", age: 19, views: 29, logo: "schoolB", cover: "schoolA", pin: 1 },
    { slug: "demo-chitwan-wood", owner: "anita", category: "furniture", name: "चितवन वुड हाउस", description: "साल र सेसौको सोफा, खाट र भान्साको सेट। मापनअनुसार बनाउन अर्डर लिइन्छ। डेमो पसल हो।", city: "bharatpur", address: "नारायणगढ, भरतपुर", phone: "9801000308", hours: "आइत–शुक्र ०९:००–१८:००", status: "APPROVED", age: 8, views: 24, logo: "sofaB", cover: "sofaA", pin: 2 },
    { slug: "demo-dharan-mart", owner: "bikash", category: "grocery", name: "धरान बजार मार्ट", description: "दैनिक किराना, दूधजन्य सामान र स्थानीय तरकारी। घर डेलिभरी धरान भित्रका टोलमा। डेमो पसल हो।", city: "dharan", address: "भानुचोक, धरान", phone: "9801000309", hours: "दैनिक ०७:००–२१:००", status: "APPROVED", age: 6, views: 37, logo: "grocB", cover: "grocA", pin: -1 },
    { slug: "demo-biratnagar-auto", owner: "bikash", category: "automotive", name: "विराटनगर अटो केयर", description: "मोटरसाइकल सर्भिस, तेल परिवर्तन र सामान्य मर्मत। सामानको बिल दिइन्छ। डेमो वर्कसप हो।", city: "biratnagar", address: "ट्राफिकचोक, विराटनगर", phone: "9801000310", hours: "आइत–शुक्र ०८:३०–१८:३०", status: "APPROVED", age: 17, views: 21, logo: "autoB", cover: "autoA", pin: 1 },
    { slug: "demo-lalitpur-homehelp", owner: "anita", category: "other-services", name: "ललितपुर होम हेल्प", description: "घर सफा गर्ने, साना मर्मत र सर्ने दिनको सहयोग। टोली पहिले फोन गरेर समय मिलाउँछ। डेमो सेवा हो।", city: "lalitpur-metro", address: "कुपण्डोल, ललितपुर", phone: "9801000311", hours: "आइत–शुक्र ०८:००–१७:००", status: "APPROVED", age: 4, views: 15, logo: "helpA", cover: "officeB", pin: -1 },
    { slug: "demo-biratnagar-hostel", owner: "bikash", category: "hotels", name: "विराटनगर होस्टेल", description: "छोटो बसाइका लागि सफा कोठा र साझा बैठक। स्टेसनबाट रिक्सामा आउन सकिन्छ। डेमो होस्टेल हो।", city: "biratnagar", address: "स्टेसन रोड, विराटनगर", phone: "9801000312", hours: "चेक-इन १२:००, चेक-आउट ११:००", status: "APPROVED", age: 3, views: 19, logo: "hotelA", cover: "hotelB", pin: 3 },
    { slug: "demo-kathmandu-codepath", owner: "bikash", category: "technology", name: "काठमाडौं कोड पाथ", description: "साना पसलका लागि वेबसाइट र बिलिङ सेटअप। प्रोफाइल अझै समीक्षामा रहेको डेमो व्यवसाय हो।", city: "kathmandu-metro", address: "पुतलीसडक, काठमाडौं", phone: "9801000313", hours: "आइत–शुक्र १०:००–१८:००", status: "PENDING", age: 1, views: 0, logo: "techA", cover: "techA", pin: 2 },
    { slug: "demo-butwal-garage-rejected", owner: "anita", category: "automotive", name: "बुटवल क्विक ग्यारेज", description: "कार धुने र सामान्य सर्भिस भनिएको डेमो प्रोफाइल। दर्ता विवरण नपुगेकाले अस्वीकार गरिएको हो।", city: "butwal", address: "मिलनचोक, बुटवल", phone: "9801000314", hours: "आइत–शुक्र ०९:००–१७:००", status: "REJECTED", rejection: "व्यवसाय दर्ता नम्बर र पसलको स्पष्ट स्थान नक्सामा देखाउनुहोस्।", age: 5, views: 0, logo: "autoA", cover: "autoB", pin: -2 },
  ];

  const businessRows = new Map<string, { id: string; ownerId: string; provinceId: string | null; districtId: string | null; cityId: string | null; address: string | null; latitude: number | null; longitude: number | null; phone: string }>();
  for (const item of businesses) {
    const row = await ensureBusiness(item, users[item.owner].id, businessCategoryId(item.category), places[item.city]);
    businessRows.set(item.slug, row);
  }

  const posts: PostSeed[] = [
    { slug: "demo-open-thamel-kitchen", business: "demo-thamel-kitchen", type: "NEW_OPENING", title: "थमेल किचन अब साँझको सिफ्टमा खुलेको छ", description: "नयाँ भान्सा टोलीसहित थमेल किचन सार्वजनिक भएको छ। पहिलो हप्ता खाजाको सेटमा चिया समावेश छ।", status: "APPROVED", start: -5, end: 25, image: "dineA", phone: "9801000301" },
    { slug: "demo-open-lake-inn", business: "demo-pokhara-lake-inn", type: "NEW_OPENING", title: "पोखरा लेक इनका नयाँ कोठा खुले", description: "तालतिर फर्केका चार कोठा थपिएका छन्। बिहानको खाजा भाडाभित्र छ।", status: "APPROVED", start: -2, end: 40, image: "hotelA", phone: "9801000306" },
    { slug: "demo-open-wood-pending", business: "demo-chitwan-wood", type: "NEW_OPENING", title: "चितवन वुड हाउसको शोरूम खुल्दै छ", description: "नारायणगढमा नयाँ शोरूमको घोषणा समीक्षामा छ।", status: "PENDING", start: 4, end: 30, image: "sofaA", phone: "9801000308" },
    { slug: "demo-discount-gadgets", business: "demo-newroad-gadgets", type: "DISCOUNT", title: "ल्यापटप ब्याग र इयरफोनमा २०% छुट", description: "यो साता चयन गरिएका सहायक सामग्रीमा २० प्रतिशत छुट। पसलमा बिल माग्न सकिन्छ। डेमो अफर हो।", status: "APPROVED", start: -1, end: 12, image: "gadgetA", phone: "9801000304" },
    { slug: "demo-discount-weaves", business: "demo-patan-weaves", type: "DISCOUNT", title: "कटन कुर्तामा १५% छुट", description: "पाटन विभ्समा चयन गरिएका कटन कुर्तामा १५ प्रतिशत छुट। स्टक सकिएपछि अफर बन्द हुन्छ।", status: "APPROVED", start: -3, end: 10, image: "clothA", phone: "9801000303" },
    { slug: "demo-discount-mart-pending", business: "demo-dharan-mart", type: "DISCOUNT", title: "साप्ताहिक किरानामा छुट", description: "तरकारी र दालको प्याकमा छुट प्रस्ताव समीक्षामा छ।", status: "PENDING", start: 0, end: 8, image: "grocA", phone: "9801000309" },
    { slug: "demo-season-dashain", business: "demo-dharan-mart", type: "SEASONAL_OFFER", title: "दशैंको किराना प्याक", description: "चाडको किराना प्याकमा तेल, दाल र चामल सँगै किन्दा मूल्य मिलाइएको छ। म्यादभित्र मात्र।", status: "APPROVED", start: -6, end: 18, image: "grocB", phone: "9801000309" },
    { slug: "demo-season-tihar-expired", business: "demo-thamel-kitchen", type: "SEASONAL_OFFER", title: "तिहारको विशेष थाली", description: "तिहारको सेट थाली सकिएको डेमो अफर। मिति बितिसकेको छ।", status: "EXPIRED", start: -40, end: -3, image: "foodB", phone: "9801000301" },
    { slug: "demo-launch-sofa", business: "demo-chitwan-wood", type: "PRODUCT_LAUNCH", title: "नयाँ तीन सिट सोफा सार्वजनिक", description: "सालको फ्रेम र स्थानीय कपडामा नयाँ सोफा शोरूममा राखिएको छ।", status: "APPROVED", start: -4, end: 20, image: "sofaA", phone: "9801000308" },
    { slug: "demo-launch-course-pending", business: "demo-butwal-skill", type: "PRODUCT_LAUNCH", title: "नयाँ साँझको अङ्ग्रेजी ब्याच", description: "नयाँ ब्याचको घोषणा स्वीकृतिका लागि पठाइएको छ।", status: "PENDING", start: 6, end: 40, image: "schoolA", phone: "9801000307" },
    { slug: "demo-move-glow", business: "demo-bhaktapur-glow", type: "RELOCATION", title: "भक्तपुर ग्लो स्टुडियो नयाँ गल्लीमा सारियो", description: "स्टुडियो दत्तत्रय मन्दिरको पूर्व गल्लीमा सारिएको छ। पुरानो ठेगानामा अब पसल छैन।", status: "APPROVED", start: -8, end: 30, image: "salonA", phone: "9801000305" },
    { slug: "demo-move-auto", business: "demo-biratnagar-auto", type: "RELOCATION", title: "अटो केयर ट्राफिकचोकको नयाँ वर्कसपमा", description: "विराटनगर अटो केयर मुख्य सडकभित्रको नयाँ ग्यारेजमा सरेको छ। पुरानो साइट बन्द छ।", status: "APPROVED", start: -9, end: 21, image: "autoA", phone: "9801000310" },
    { slug: "demo-event-skill", business: "demo-butwal-skill", type: "EVENT", title: "निःशुल्क कम्प्युटर परिचय सत्र", description: "शनिबार बिहान एक घण्टाको परिचय सत्र। सिट सीमित छन्। डेमो कार्यक्रम हो।", status: "APPROVED", start: 3, end: 16, image: "schoolB", phone: "9801000307" },
    { slug: "demo-event-inn", business: "demo-pokhara-lake-inn", type: "EVENT", title: "लेक इनमा स्थानीय सांगीतिक साँझ", description: "आउँदो शुक्रबार साँझ आँगनमा छोटो सांगीतिक कार्यक्रम। होटलका पाहुनाका लागि।", status: "APPROVED", start: 9, end: 11, image: "hotelB", phone: "9801000306" },
    { slug: "demo-special-coffee", business: "demo-lakeside-coffee", type: "SPECIAL_OFFER", title: "दुई कफी किन्दा बेकरी आधा मूल्य", description: "दिउँसो २ बजे अघि दुई कप कफीमा बेकरी आधा मूल्य। डेमो अफर हो।", status: "APPROVED", start: -2, end: 14, image: "cafeA", phone: "9801000302" },
    { slug: "demo-special-kitchen-expired", business: "demo-thamel-kitchen", type: "SPECIAL_OFFER", title: "सिकारको साप्ताहिक थाली", description: "यो थालीको अफर सकिएको छ। नयाँ मिति पछि मात्र फर्किन्छ।", status: "EXPIRED", start: -20, end: -1, image: "foodA", phone: "9801000301" },
  ];

  const postIds = new Map<string, string>();
  for (const item of posts) {
    const business = businessRows.get(item.business);
    if (!business) throw new Error(`Missing business ${item.business}`);
    const row = await ensurePost(item, business);
    postIds.set(item.slug, row.id);
  }

  const sponsorships: { targetType: "PROPERTY" | "BUSINESS" | "BUSINESS_POST"; slug: string; priority: number; age: number }[] = [
    { targetType: "PROPERTY", slug: "demo-house-rent-baluwatar", priority: 1, age: 1 },
    { targetType: "BUSINESS", slug: "demo-thamel-kitchen", priority: 1, age: 2 },
    { targetType: "BUSINESS_POST", slug: "demo-discount-gadgets", priority: 2, age: 3 },
    { targetType: "PROPERTY", slug: "demo-flat-jhamsikhel", priority: 2, age: 4 },
    { targetType: "BUSINESS", slug: "demo-pokhara-lake-inn", priority: 3, age: 5 },
  ];
  for (const item of sponsorships) {
    const targetId = item.targetType === "PROPERTY" ? propertyIds.get(item.slug) : item.targetType === "BUSINESS" ? businessRows.get(item.slug)?.id : postIds.get(item.slug);
    if (!targetId) throw new Error(`Missing sponsorship target ${item.slug}`);
    const existing = await prisma.sponsoredContent.findFirst({ where: { targetType: item.targetType, targetId, placement: "HOMEPAGE_LISTINGS" } });
    if (existing) {
      stats.sponsorshipsSkipped += 1;
      continue;
    }
    await prisma.sponsoredContent.create({
      data: {
        targetType: item.targetType,
        targetId,
        placement: "HOMEPAGE_LISTINGS",
        priority: item.priority,
        startDate: daysFromNow(-10),
        endDate: daysFromNow(50),
        isActive: true,
        createdById: adminUser?.id ?? users.admin.id,
        createdAt: daysFromNow(-item.age),
      },
    });
    stats.sponsorshipsCreated += 1;
  }

  const requests: { code: string; user: keyof typeof users; business: string; contact: string; phone: string; category: string; location: string; offering: string; style: string; status: ContentRequestStatus; note: string; agreed?: string }[] = [
    { code: "KS-DEMO-2026-001", user: "anita", business: "थमेल किचन", contact: "अनिता महर्जन", phone: "9801000401", category: "रेस्टुरेन्ट", location: "थमेल, काठमाडौं", offering: "नेवारी परिकार र साँझको भीड देखाउने एक मिनेटको भिडियो।", style: "घरेलु र न्यानो", status: "NEW", note: "डेमो अनुरोध। ग्राहकलाई अझै फोन गरिएको छैन।" },
    { code: "KS-DEMO-2026-002", user: "bikash", business: "न्युरोड ग्याजेट्स", contact: "बिकास राई", phone: "9801000402", category: "इलेक्ट्रोनिक्स", location: "न्युरोड, काठमाडौं", offering: "नयाँ इयरफोन लाइनको छोटो प्रदर्शन।", style: "सफा पसल भित्र", status: "CONTACT_PENDING", note: "डेमो: फोन गर्ने पालो आज दिउँसो।" },
    { code: "KS-DEMO-2026-003", user: "anita", business: "लेकसाइड कफी", contact: "अनिता महर्जन", phone: "9801000403", category: "क्याफे", location: "लेकसाइड, पोखरा", offering: "बिहानको टेरेस र कफी बनाउने क्रम।", style: "प्राकृतिक उज्यालो", status: "CONTACTED", note: "डेमो: मालिकसँग कुरा भयो। शुक्रबार बिहान खाली हुनुहुन्छ।" },
    { code: "KS-DEMO-2026-004", user: "bikash", business: "पोखरा लेक इन", contact: "बिकास राई", phone: "9801000404", category: "होटल", location: "लेकसाइड, पोखरा", offering: "कोठा, आँगन र तालतिरको बाटो।", style: "यात्रा वृत्तचित्र", status: "PRODUCTION", note: "डेमो: छायाङ्कन सकियो। सम्पादन बाँकी। अनलाइन भुक्तानी लिइएको छैन।" },
    { code: "KS-DEMO-2026-005", user: "anita", business: "पाटन विभ्स", contact: "अनिता महर्जन", phone: "9801000405", category: "लुगा", location: "पाटन, ललितपुर", offering: "हाते बुनाइ र पसलको छोटो परिचय।", style: "शान्त र विस्तृत", status: "COMPLETED", note: "डेमो: काम पूरा मानिएको छ। वास्तविक भिडियो फाइल राखिएको छैन।", agreed: "3000" },
  ];
  for (const item of requests) {
    const existing = await prisma.contentServiceRequest.findUnique({ where: { requestCode: item.code } });
    if (existing) {
      stats.requestsSkipped += 1;
      continue;
    }
    const image = await ensureImage("dineA");
    await prisma.contentServiceRequest.create({
      data: {
        requestCode: item.code,
        userId: users[item.user].id,
        businessName: item.business,
        contactName: item.contact,
        phone: item.phone,
        whatsapp: item.phone,
        category: item.category,
        location: item.location,
        offering: item.offering,
        videoStyle: item.style,
        message: "यो डेमो भिडियो अनुरोध हो। भुक्तानी अनलाइन हुँदैन।",
        preferredTime: "दिउँसो २ बजेपछि",
        imageUrls: JSON.stringify([image]),
        currency: "NPR",
        listedPrice: "3000",
        agreedPrice: item.agreed ?? null,
        status: item.status,
        internalNotes: item.note,
        assignedToId: item.status === "NEW" || item.status === "CONTACT_PENDING" ? null : (adminUser?.id ?? users.admin.id),
        createdAt: daysFromNow(item.status === "COMPLETED" ? -12 : -3),
      },
    });
    stats.requestsCreated += 1;
  }

  const favoriteProperty = propertyIds.get("demo-flat-jhamsikhel");
  if (favoriteProperty) {
    await prisma.propertyFavorite.upsert({
      where: { userId_propertyId: { userId: users.nirmala.id, propertyId: favoriteProperty } },
      update: {},
      create: { userId: users.nirmala.id, propertyId: favoriteProperty },
    });
  }

  const [propertyCount, businessCount, postCount, sponsoredCount, requestCount] = await Promise.all([
    prisma.property.count({ where: { adminNote: DEMO_NOTE, deletedAt: null } }),
    prisma.business.count({ where: { adminNote: DEMO_NOTE, deletedAt: null } }),
    prisma.businessPost.count({ where: { adminNote: DEMO_NOTE, deletedAt: null } }),
    prisma.sponsoredContent.count({ where: { isActive: true, placement: "HOMEPAGE_LISTINGS" } }),
    prisma.contentServiceRequest.count({ where: { requestCode: { startsWith: "KS-DEMO-" } } }),
  ]);
  console.log(JSON.stringify({ run: stats, stored: { properties: propertyCount, businesses: businessCount, posts: postCount, activeHomepageSponsorships: sponsoredCount, videoRequests: requestCount } }, null, 2));
  console.log("Demo users use Demo@12345. Emails end with @demo.khojsewa.local.");
  console.log("Existing users and listings were not modified.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
}).finally(async () => {
  await prisma.$disconnect();
});
