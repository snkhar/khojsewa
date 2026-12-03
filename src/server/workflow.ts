import { AppError } from "@/lib/errors";
import type { ListingStatus } from "@prisma/client";

export function nextOwnerStatus(current: ListingStatus, intent: "draft" | "submit", isStaffEditor: boolean) {
  if (isStaffEditor) return current;
  if (intent === "draft") {
    if (current !== "DRAFT" && current !== "REJECTED") {
      throw new AppError(400, "This listing can no longer be saved as a draft", "VALIDATION");
    }
    return "DRAFT" as const;
  }
  return "PENDING" as const;
}

export function parseDate(value?: string | null) {
  if (!value) return null;
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) throw new AppError(422, "Invalid date", "VALIDATION");
  return date;
}
