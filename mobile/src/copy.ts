import { createContext, createElement, useContext, type ReactNode } from "react";

export type Locale = "ne" | "en";

const strings = {
  ne: {
    home: "गृह", explore: "खोज", add: "थप्नुहोस्", saved: "सुरक्षित", profile: "प्रोफाइल",
    headline: "आफ्नो ठाउँ भेट्नुहोस्।", homeLead: "सम्पत्ति, स्थानीय व्यवसाय र अफर यही एपबाट।",
    categories: "श्रेणी", cities: "शहर", recent: "भर्खरैका सम्पत्ति", offers: "अफर",
    noListings: "स्वीकृत सम्पत्ति अहिले छैन।", noOffers: "सक्रिय अफर छैन।", noBusiness: "स्वीकृत व्यवसाय अहिले छैन।",
    rent: "भाडा", buy: "किन्न", sale: "बिक्री", business: "व्यवसाय", searchWord: "खोज", searchPh: "क्षेत्र, सम्पत्ति वा व्यवसाय",
    noResults: "यो खोजसँग मिल्ने परिणाम छैन।", searchHint: "अर्को शब्द, स्थान वा फिल्टर प्रयास गर्नुहोस्।", searchFailed: "खोज असफल",
    addTitle: "सूची थप्नुहोस्", addGuest: "सम्पत्ति वा व्यवसाय पठाउन पहिले प्रवेश गर्नुहोस्। भिडियो अनुरोध अतिथिले पनि गर्न सक्छ।",
    login: "प्रवेश", videoPrice: "भिडियो अनुरोध", whatAdd: "के थप्ने?",
    propertyListing: "सम्पत्ति सूची", registerBusiness: "व्यवसाय दर्ता", promotion: "व्यवसाय प्रवर्द्धन",
    back: "पछाडि", newProperty: "नयाँ सम्पत्ति", title: "शीर्षक", price: "मूल्य",
    description: "विवरण, कम्तीमा २० अक्षर", owner: "धनीको नाम", phone: "सम्पर्क नम्बर",
    photoPicked: "तस्बिर छानियो", pickPhoto: "तस्बिर छान्नुहोस्", photoSize: "सुझाइएको आकार: 1200×800 px", sending: "पठाउँदै",
    submitReview: "समीक्षाका लागि पठाउनुहोस्", sentStatus: "पठाइयो। स्थिति",
    couldNotSend: "पठाउन सकिएन", serverDown: "सर्भर जोडिएन", submit: "पठाउनुहोस्",
    businessName: "व्यवसायको नाम", details: "विवरण", businessSent: "व्यवसाय पठाइयो। स्थिति",
    needBusiness: "पहिले व्यवसाय दर्ता गर्नुहोस्।", promoSent: "प्रवर्द्धन पठाइयो। स्थिति",
    videoTitle: "भिडियो अनुरोध", videoLead: "सुरु मूल्य", videoPay: "भुक्तानी अहिले अनलाइन होइन।",
    contactPerson: "सम्पर्क व्यक्तिको नाम", category: "श्रेणी", place: "स्थान", offering: "व्यवसायले के दिन्छ?",
    videoSent: "दर्ता भयो। टोलीले सम्पर्क गर्नेछ।", requestWord: "अनुरोध",
    savedLogin: "सुरक्षित सूची हेर्न प्रवेश गर्नुहोस्।", noSaved: "सुरक्षित सम्पत्ति छैन।",
    register: "दर्ता", fullName: "पूरा नाम", email: "इमेल", password: "पासवर्ड",
    loginAction: "प्रवेश गर्नुहोस्", registerAction: "खाता खोल्नुहोस्",
    newAccount: "नयाँ खाता", haveAccount: "पहिले नै दर्ता छ", forgot: "पासवर्ड बिर्सनुभयो?",
    server: "सर्भर", saveServer: "सर्भर सुरक्षित गर्नुहोस्", loginFailed: "प्रवेश असफल",
    inquiries: "सोधपुछ", notices: "सूचना", videos: "भिडियो", account: "खाता",
    myProperties: "मेरा सम्पत्ति", noMine: "अहिले सूची छैन।", logout: "बाहिर निस्कनुहोस्",
    month: "/ महिना", sponsored: "प्रायोजित", featured: "विशेष", loading: "लोड हुँदैछ",
    language: "भाषा", location: "स्थान", anyPlace: "जुनसुकै स्थान", seeAll: "सबै हेर्नुहोस्", all: "सबै", promo: "प्रचार",
    listings: "सूची", filters: "फिल्टर", hideFilters: "फिल्टर लुकाउनुहोस्", clearAll: "सबै हटाउनुहोस्",
    sort: "क्रम", newest: "नयाँ पहिले", lowPrice: "कम मूल्य", highPrice: "बढी मूल्य", oldest: "पुरानो पहिले",
    updated: "भर्खर अद्यावधिक", featuredFirst: "विशेष पहिले", popular: "धेरै हेरिएको",
    beds: "शयनकक्ष", parking: "पार्किङ", furnished: "फर्निचर", furnishedFull: "फर्निस्ड", semi: "अर्ध फर्निस्ड", unfurnished: "बिना फर्निचर",
    min: "न्यूनतम मूल्य", max: "अधिकतम मूल्य", suggestions: "सुझाव", noSuggest: "मिल्ने सुझाव छैन।",
    results: "नतिजा", previous: "अघिल्लो", next: "अर्को", page: "पृष्ठ", retry: "फेरि प्रयास",
    unread: "नपढिएको", dashboard: "ड्यासबोर्ड", whatsapp: "व्हाट्सएप", address: "ठेगाना", bio: "परिचय",
    marketingOn: "इमेल सूचना खुला छ", marketingOff: "इमेल सूचना बन्द छ", contactPref: "सम्पर्क रोजाइ",
    badEmail: "मान्य इमेल लेख्नुहोस्।", weakPassword: "पासवर्ड कम्तीमा ८ अक्षरको हुनुपर्छ र अक्षर तथा अंक दुवै चाहिन्छ।",
    needPassword: "पासवर्ड लेख्नुहोस्।", needName: "नाम कम्तीमा २ अक्षरको हुनुपर्छ।", needPhone: "फोन कम्तीमा ७ अक्षरको हुनुपर्छ।",
    needTitle: "शीर्षक कम्तीमा ५ अक्षरको हुनुपर्छ।", needDescription: "विवरण अपुग छ।", badPrice: "मूल्य शून्यभन्दा बढी हुनुपर्छ।",
    needCategory: "श्रेणी छान्नुहोस्।", mismatch: "दुवै पासवर्ड मिल्नुपर्छ।", needToken: "रिसेट कोड अपुग छ।",
    needMessage: "सन्देश छोटो छ।", passwordHint: "कम्तीमा ८ अक्षर, एउटा अक्षर र एउटा अंक।",
    negotiable: "मोलमोलाइ हुन्छ", size: "आकार", bathrooms: "स्नानघर", gallery: "तस्बिर",
    save: "मनपर्ने", savedWord: "मनपर्नेमा छ", heart: "मनपर्ने बदल्नुहोस्",
    businessMissing: "यो व्यवसाय उपलब्ध छैन।", offerMissing: "यो अफर उपलब्ध छैन।",
    openSite: "वेबसाइटमा खोल्नुहोस्", more: "अझै लोड गर्नुहोस्", welcome: "तपाईंको खाता",
    devLink: "विकास रिसेट लिंक", confirm: "फेरि पासवर्ड", current: "हालको पासवर्ड", savedOk: "सुरक्षित भयो।",
  },
  en: {
    home: "Home", explore: "Search", add: "Add", saved: "Saved", profile: "Profile",
    headline: "Find your place.", homeLead: "Properties, local businesses and offers in this app.",
    categories: "Categories", cities: "Cities", recent: "Latest properties", offers: "Offers",
    noListings: "No approved properties right now.", noOffers: "No active offers.", noBusiness: "No approved businesses right now.",
    rent: "Rent", buy: "Buy", sale: "Sale", business: "Business", searchWord: "Search", searchPh: "Area, property, or business",
    noResults: "Nothing matches this search.", searchHint: "Try another word, place, or filter.", searchFailed: "Search failed",
    addTitle: "Add a listing", addGuest: "Sign in before sending a property or business. Guests can still request a video.",
    login: "Sign in", videoPrice: "Video request", whatAdd: "What do you want to add?",
    propertyListing: "Property listing", registerBusiness: "Register a business", promotion: "Business promotion",
    back: "Back", newProperty: "New property", title: "Title", price: "Price",
    description: "Description, at least 20 characters", owner: "Owner name", phone: "Contact number",
    photoPicked: "Photo selected", pickPhoto: "Choose a photo", photoSize: "Suggested size: 1200×800 px", sending: "Sending",
    submitReview: "Submit for review", sentStatus: "Sent. Status",
    couldNotSend: "Could not send", serverDown: "The server did not connect", submit: "Send",
    businessName: "Business name", details: "Description", businessSent: "Business sent. Status",
    needBusiness: "Register a business first.", promoSent: "Promotion sent. Status",
    videoTitle: "Video request", videoLead: "Starting price", videoPay: "Payment is not taken online.",
    contactPerson: "Contact name", category: "Category", place: "Location", offering: "What does the business offer?",
    videoSent: "was registered. The team will be in touch.", requestWord: "Request",
    savedLogin: "Sign in to see saved properties.", noSaved: "No saved properties.",
    register: "Register", fullName: "Full name", email: "Email", password: "Password",
    loginAction: "Sign in", registerAction: "Create account",
    newAccount: "New account", haveAccount: "Already registered", forgot: "Forgot password?",
    server: "Server", saveServer: "Save server", loginFailed: "Sign-in failed",
    inquiries: "Inquiries", notices: "Notifications", videos: "Videos", account: "Account",
    myProperties: "My properties", noMine: "No listings yet.", logout: "Log out",
    month: "/ month", sponsored: "Sponsored", featured: "Featured", loading: "Loading",
    language: "Language", location: "Location", anyPlace: "Any location", seeAll: "See all", all: "All", promo: "Promotions",
    listings: "listings", filters: "Filters", hideFilters: "Hide filters", clearAll: "Clear all",
    sort: "Sort", newest: "Newest", lowPrice: "Lowest price", highPrice: "Highest price", oldest: "Oldest first",
    updated: "Recently updated", featuredFirst: "Featured first", popular: "Most viewed",
    beds: "Bedrooms", parking: "Parking", furnished: "Furnishing", furnishedFull: "Furnished", semi: "Semi-furnished", unfurnished: "Unfurnished",
    min: "Minimum price", max: "Maximum price", suggestions: "Suggestions", noSuggest: "No matching suggestions.",
    results: "results", previous: "Previous", next: "Next", page: "Page", retry: "Try again",
    unread: "Unread", dashboard: "Dashboard", whatsapp: "WhatsApp", address: "Address", bio: "About",
    marketingOn: "Email notices are on", marketingOff: "Email notices are off", contactPref: "Contact preference",
    badEmail: "Enter a valid email.", weakPassword: "Use at least 8 characters with a letter and a number.",
    needPassword: "Enter a password.", needName: "Name needs at least 2 characters.", needPhone: "Phone needs at least 7 characters.",
    needTitle: "Title needs at least 5 characters.", needDescription: "The description is too short.", badPrice: "Price must be greater than zero.",
    needCategory: "Choose a category.", mismatch: "The passwords need to match.", needToken: "The reset code is incomplete.",
    needMessage: "The message is too short.", passwordHint: "At least 8 characters, with a letter and a number.",
    negotiable: "Negotiable", size: "Size", bathrooms: "Bathrooms", gallery: "Photos",
    save: "Save", savedWord: "Saved", heart: "Toggle favourite",
    businessMissing: "This business is unavailable.", offerMissing: "This offer is unavailable.",
    openSite: "Open on the website", more: "Load more", welcome: "Your account",
    devLink: "Development reset link", confirm: "Confirm password", current: "Current password", savedOk: "Saved.",
  },
} as const;

export type Copy = { [K in keyof (typeof strings)["ne"]]: string };

const LocaleContext = createContext<Locale>("ne");

export function LocaleProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  return createElement(LocaleContext.Provider, { value: locale }, children);
}

export function useLocale() {
  return useContext(LocaleContext);
}

export function useCopy(): Copy {
  return strings[useContext(LocaleContext)];
}

export function fieldNote(copy: Copy, code: string | null) {
  if (code === "email") return copy.badEmail;
  if (code === "weak") return copy.weakPassword;
  if (code === "password") return copy.needPassword;
  if (code === "name") return copy.needName;
  if (code === "phone") return copy.needPhone;
  if (code === "title") return copy.needTitle;
  if (code === "description") return copy.needDescription;
  if (code === "message") return copy.needMessage;
  if (code === "price") return copy.badPrice;
  if (code === "category") return copy.needCategory;
  if (code === "mismatch") return copy.mismatch;
  if (code === "token") return copy.needToken;
  return "";
}
