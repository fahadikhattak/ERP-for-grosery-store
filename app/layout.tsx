import { MobileNav } from "@/components/layout/mobile-nav";
import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { ToastProvider } from "@/components/ui/toast";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "iQra Traders — Grocery ERP",
    template: "%s · iQra Traders",
  },
  description: "Shop operations, money and committees in one place.",
};

export const viewport: Viewport = {
  colorScheme: "light",
  themeColor: "#0F6B4F",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <ToastProvider>
          <div className="min-h-screen lg:pl-[240px]">
            <Sidebar />
            <Topbar />
            <main className="mx-auto w-full max-w-[1440px] px-4 pb-24 pt-5 sm:px-6 lg:pb-10">
              {children}
            </main>
          </div>
          <MobileNav />
        </ToastProvider>
      </body>
    </html>
  );
}
