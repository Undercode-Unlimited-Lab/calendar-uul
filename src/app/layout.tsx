import type { Metadata } from "next";
import { MotionConfig } from "motion/react";
import { TooltipProvider } from "@/components/ui/tooltip";
import "./globals.css";

export const metadata: Metadata = {
  title: "uc-c | UnderCode Calendar",
  description:
    "Kalender Indonesia dengan tema Light, Dark, dan Vice, tanggal merah dinamis, multi-layout, serta popup dan pin ke window.",
};

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem("uc-c:theme");if(t!=="light"&&t!=="dark"&&t!=="vice"){t="dark";}document.documentElement.dataset.theme=t;document.documentElement.classList.toggle("dark",t!=="light");}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" data-theme="dark" className="dark h-full antialiased" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="bg-uc-checkerboard min-h-full flex flex-col">
        <MotionConfig reducedMotion="user">
          <TooltipProvider delay={200}>{children}</TooltipProvider>
        </MotionConfig>
      </body>
    </html>
  );
}
