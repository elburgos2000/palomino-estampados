"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { CartDrawer } from "@/components/CartDrawer";

export function AppChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isStudioSuite = pathname?.startsWith("/estudio");

  if (isStudioSuite) {
    return (
      <>
        <main className="flex-1 min-h-screen">{children}</main>
        <CartDrawer />
      </>
    );
  }

  return (
    <>
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
      <CartDrawer />
    </>
  );
}
