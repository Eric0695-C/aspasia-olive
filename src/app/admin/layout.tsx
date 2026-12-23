import type { Metadata } from "next";
import { Geist, Playfair_Display } from "next/font/google";
import "../globals.css";

// Layout raíz del panel (la web pública tiene el suyo en [lang]/layout.tsx).
export const metadata: Metadata = {
  title: { default: "Panel · Aspasia Olive", template: "%s · Panel Aspasia" },
  robots: { index: false, follow: false },
};

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const display = Playfair_Display({ variable: "--font-display-face", subsets: ["latin", "latin-ext"] });

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${geistSans.variable} ${display.variable} h-full antialiased`}>
      <body className="min-h-full bg-[#f4f1e7] text-[#1c1c14] [&_.font-display]:[font-variant-numeric:lining-nums]">{children}</body>
    </html>
  );
}
