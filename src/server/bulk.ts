import type { ContentRequestStatus, ReportStatus } from "@prisma/client";
import { AppError } from "@/lib/errors";
import type { SessionUser } from "@/lib/types";
import { reviewBusiness } from "@/server/businesses";
import { updateContentRequest } from "@/server/content-requests";
import { moderateInquiry, setInquiryStatus } from "@/server/inquiries";
import { reviewPost } from "@/server/posts";
import { reviewProperty } from "@/server/properties";
import { updateReport } from "@/server/reports";

const kinds = ["property", "business", "post", "report", "content", "inquiry", "thread"] as const;
type Kind = (typeof kinds)[number];

const reviewActions = ["approve", "reject", "request_info", "suspend", "restore", "expire", "feature", "unfeature"];
const reportActions: ReportStatus[] = ["REVIEWING", "RESOLVED", "DISMISSED"];
const contentActions: ContentRequestStatus[] = ["NEW", "CONTACT_PENDING", "CONTACTED", "DISCUSSION", "CONFIRMED", "PRODUCTION", "VIDEO_READY", "PUBLISHED", "COMPLETED", "CANCELLED"];
const inquiryActions = ["close", "reopen", "flag"] as const;

function isKind(value: string): value is Kind {
  return (kinds as readonly string[]).includes(value);
}

export async function runBulk(actor: SessionUser, raw: unknown) {
  const body = raw && typeof raw === "object" ? raw as Record<string, unknown> : {};
  const kind = typeof body.kind === "string" ? body.kind : "";
  const action = typeof body.action === "string" ? body.action : "";
  const reason = typeof body.reason === "string" ? body.reason : "";
  if (!isKind(kind)) throw new AppError(422, "Choose a list", "VALIDATION");
  const allowed = actionsFor(kind);
  if (!allowed.includes(action)) throw new AppError(422, "Choose an action", "VALIDATION");
  const ids = [...new Set((Array.isArray(body.ids) ? body.ids : []).filter((id): id is string => typeof id === "string" && /^[a-z0-9]{8,40}$/i.test(id)))].slice(0, 100);
  if (!ids.length) throw new AppError(422, "Select at least one item", "VALIDATION");
  if (needsReason(kind, action) && reason.trim().length < 3) throw new AppError(422, "A reason is required", "VALIDATION");

  const failed: { id: string; message: string }[] = [];
  let done = 0;
  for (const id of ids) {
    try {
      await applyOne(actor, kind, id, action, reason);
      done += 1;
    } catch (error) {
      failed.push({ id, message: error instanceof AppError ? error.message : "Could not update this item" });
    }
  }
  return { done, failed };
}

function actionsFor(kind: Kind) {
  if (kind === "report") return reportActions;
  if (kind === "content") return contentActions;
  if (kind === "inquiry") return [...inquiryActions];
  if (kind === "thread") return ["close", "reopen"];
  if (kind === "post") return reviewActions.filter((item) => item !== "feature" && item !== "unfeature");
  return reviewActions;
}

function needsReason(kind: Kind, action: string) {
  if (kind === "property" && (action === "reject" || action === "request_info" || action === "suspend")) return true;
  return (kind === "business" || kind === "post") && (action === "reject" || action === "request_info");
}

async function applyOne(actor: SessionUser, kind: Kind, id: string, action: string, reason: string) {
  if (kind === "property") return reviewProperty(actor, id, { action, reason });
  if (kind === "business") return reviewBusiness(actor, id, { action, reason });
  if (kind === "post") return reviewPost(actor, id, { action, reason });
  if (kind === "report") return updateReport(actor, id, action as ReportStatus);
  if (kind === "content") return updateContentRequest(actor, id, { status: action });
  if (kind === "inquiry") return moderateInquiry(actor, id, action as (typeof inquiryActions)[number]);
  return setInquiryStatus(actor, id, { status: action === "close" ? "CLOSED" : "IN_PROGRESS" });
}
