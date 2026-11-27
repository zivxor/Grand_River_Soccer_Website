"use client";

import type { ReactNode } from "react";

/** A submit button that asks "are you sure?" first. Use inside a <form>. */
export default function ConfirmButton({
  message,
  className = "text-sm font-medium text-red-700 hover:underline",
  children,
}: {
  message: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <button
      type="submit"
      className={className}
      onClick={(e) => {
        if (!confirm(message)) e.preventDefault();
      }}
    >
      {children}
    </button>
  );
}
