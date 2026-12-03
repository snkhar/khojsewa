export type PropertyDetail = "bedrooms" | "bathrooms" | "kitchens" | "floor" | "floors" | "size" | "furnished" | "parking" | "available";

const residential: PropertyDetail[] = ["bedrooms", "bathrooms", "kitchens", "floor", "floors", "size", "furnished", "parking", "available"];

export function propertyDetails(slug: string): PropertyDetail[] {
  switch (slug) {
    case "land-sale":
      return ["size"];
    case "shop-rent":
      return ["floor", "size", "parking", "available"];
    case "room-rent":
      return ["bedrooms", "floor", "size", "furnished", "parking", "available"];
    case "office-rent":
      return ["bathrooms", "floor", "floors", "size", "furnished", "parking", "available"];
    case "commercial":
      return ["bathrooms", "floor", "floors", "size", "parking", "available"];
    case "other-property":
      return ["size", "parking", "available"];
    default:
      return residential;
  }
}

export function fitPropertyDetails<T extends {
  bedrooms: number | null;
  bathrooms: number | null;
  kitchens: number | null;
  floorNumber: number | null;
  totalFloors: number | null;
  parking: boolean;
  furnished: "FURNISHED" | "SEMI_FURNISHED" | "UNFURNISHED" | "NOT_APPLICABLE";
  size: string | null;
  availableFrom: Date | null;
}>(slug: string, input: T): T {
  const show = new Set(propertyDetails(slug));
  return {
    ...input,
    bedrooms: show.has("bedrooms") ? input.bedrooms : null,
    bathrooms: show.has("bathrooms") ? input.bathrooms : null,
    kitchens: show.has("kitchens") ? input.kitchens : null,
    floorNumber: show.has("floor") ? input.floorNumber : null,
    totalFloors: show.has("floors") ? input.totalFloors : null,
    parking: show.has("parking") ? input.parking : false,
    furnished: show.has("furnished") ? input.furnished : "NOT_APPLICABLE",
    size: show.has("size") ? input.size : null,
    availableFrom: show.has("available") ? input.availableFrom : null,
  };
}
