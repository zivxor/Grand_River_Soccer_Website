import type { ReactNode } from "react";

export default function Notice({
  kind,
  children,
}: {
  kind: "success" | "error";
  children: ReactNode;
}) {
  const styles =
    kind === "success"
      ? "border-green-300 bg-green-50 text-green-800"
      : "border-red-300 bg-red-50 text-red-800";
  return <div className={`mb-6 rounded-md border px-4 py-3 ${styles}`}>{children}</div>;
}
