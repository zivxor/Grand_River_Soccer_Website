import type { RegistrationStatus } from "@/lib/admin-queries";

export const STATUS_STYLE: Record<RegistrationStatus, string> = {
  pending: "bg-amber-100 text-amber-800",
  paid: "bg-blue-100 text-blue-800",
  confirmed: "bg-green-100 text-green-800",
  waitlist: "bg-purple-100 text-purple-800",
  cancelled: "bg-gray-100 text-gray-600",
};
