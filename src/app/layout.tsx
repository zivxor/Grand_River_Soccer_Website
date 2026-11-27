import type { ReactNode } from "react";
import type { Metadata } from "next";
import { Inter, Oswald } from "next/font/google";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import "./globals.css";

const oswald = Oswald({ subsets: ["latin"], variable: "--font-oswald" });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

// Every page reads live data (standings, schedules), so render on each request.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { default: "Grand River Soccer Club", template: "%s | Grand River Soccer Club" },
  description: "Adult indoor soccer leagues: women's, men's and co-ed, 5v5 and 7v7.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${oswald.variable} ${inter.variable}`}>
      <body className="flex min-h-screen flex-col bg-gray-50 font-sans text-gray-900">
        <Header />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
