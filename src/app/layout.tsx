import type { Metadata } from "next";
import { MotionConfig } from "motion/react";
import { TooltipProvider } from "@/components/ui/tooltip";
import "./globals.css";

export const metadata: Metadata = {
  title: "uc-c | UnderCode Calendar",
  description:
    "Kalender Indonesia dengan latar hitam kotak-kotak catur, tanggal merah resmi, urutan Senin-Minggu, serta popup dan pin ke window.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className="dark h-full antialiased">
      <body className="bg-uc-checkerboard min-h-full flex flex-col">
        <MotionConfig reducedMotion="user">
          <TooltipProvider delay={200}>{children}</TooltipProvider>
        </MotionConfig>
      </body>
    </html>
  );
}
