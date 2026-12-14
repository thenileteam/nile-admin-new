/**
 * One status vocabulary for the whole console.
 *
 * Every value here comes from an API response or a type in `src/api`. New work
 * renders a status through `StatusChip`, never through a local colour choice.
 */

export type StatusTone = "neutral" | "success" | "warning" | "danger" | "info";

/**
 * Tone per status value. Neutral is a real choice: refunds and closed records
 * are finished, not broken, so they do not wear an error colour.
 */
export const STATUS_TONE: Record<string, StatusTone> = {
  // Order lifecycle
  PENDING: "warning",
  CONFIRMED: "info",
  PROCESSING: "info",
  READY_FOR_FULFILLMENT: "info",
  SHIPPED: "info",
  DELIVERED: "success",
  COMPLETED: "success",
  CANCELLED: "danger",
  CANCELED: "danger",
  REFUNDED: "neutral",
  RETURN_REQUESTED: "warning",
  RETURNED: "neutral",
  ON_HOLD: "warning",

  // Payments
  PAID: "success",
  UNPAID: "warning",
  PENDING_PAYMENT: "warning",
  PAYMENT_CONFIRMED: "warning",
  PARTIALLY_PAID: "info",
  PARTIALLY_REFUNDED: "neutral",
  AUTHORIZED: "info",
  VOIDED: "neutral",
  FAILED: "danger",

  // Store, approval, subscription
  ACTIVE: "success",
  LIVE: "success",
  APPROVED: "success",
  SUSPENDED: "danger",
  REJECTED: "danger",
  EXPIRED: "danger",
  BLOCKED: "danger",
  CLOSED: "neutral",

  // Support and tasks
  OPEN: "warning",
  TODO: "neutral",
  IN_PROGRESS: "info",
  REVIEW: "info",
  UNDER_REVIEW: "info",
  INFO_REQUIRED: "warning",
  SUBMITTED: "warning",
  RESOLVED: "success",
  DONE: "success",

  // CAC and shipping
  IN_TRANSIT: "info",

  // Sessions and auth
  "SIGNED-OUT": "neutral",
  SUCCESS: "success",
  SUCCESSFUL: "success",
  LOGIN_SUCCESS: "success",
  LOGIN_FAILED: "danger",
  REFRESH: "neutral",
  LOGOUT: "neutral",
  SESSION_REVOKED: "danger",
};

/** Priority is a separate axis: urgent work must stand out, low work must not. */
export const PRIORITY_TONE: Record<string, StatusTone> = {
  LOW: "neutral",
  MEDIUM: "neutral",
  NORMAL: "neutral",
  HIGH: "warning",
  URGENT: "danger",
};

/** Display labels. Sentence case, no shouting. */
export const STATUS_LABEL: Record<string, string> = {
  PENDING: "Pending",
  READY_FOR_FULFILLMENT: "Ready to fulfil",
  RETURN_REQUESTED: "Return requested",
  ON_HOLD: "On hold",
  UNPAID: "Unpaid",
  PARTIALLY_PAID: "Partially paid",
  PENDING_PAYMENT: "Pending payment",
  PAYMENT_CONFIRMED: "Payment confirmed",
  PARTIALLY_REFUNDED: "Partially refunded",
  IN_PROGRESS: "In progress",
  IN_TRANSIT: "In transit",
  UNDER_REVIEW: "Under review",
  INFO_REQUIRED: "More info needed",
  SUBMITTED: "Submitted",
  LOGIN_SUCCESS: "Login success",
  LOGIN_FAILED: "Login failed",
  SESSION_REVOKED: "Session revoked",
  "SIGNED-OUT": "Signed out",
  TODO: "To do",
};

/** TRAILING_UNDERSCORES -> "Trailing underscores". */
export const humanize = (value: string): string => {
  const text = value.replaceAll("_", " ").replaceAll("-", " ").trim().toLowerCase();
  if (!text) return "Unknown";
  return text.charAt(0).toUpperCase() + text.slice(1);
};

export const statusTone = (value?: string | null): StatusTone => {
  if (!value) return "neutral";
  return STATUS_TONE[value.toUpperCase()] ?? "neutral";
};

export const statusLabel = (value?: string | null): string => {
  if (!value) return "Unknown";
  const upper = value.toUpperCase();
  return STATUS_LABEL[upper] ?? humanize(value);
};

export const priorityTone = (value?: string | null): StatusTone => {
  if (!value) return "neutral";
  return PRIORITY_TONE[value.toUpperCase()] ?? "neutral";
};
