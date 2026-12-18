import type { Metadata, Viewport } from "next";
import { Andika, Nunito } from "next/font/google";
import { brand } from "@/config/brand";
import "./globals.css";

// Nunito for the UI; Andika (designed for beginning readers) for displayed vocabulary words (`font-word`).
const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin"],
});

const andika = Andika({
  variable: "--font-andika",
  subsets: ["latin"],
  weight: ["400", "700"],
});

export const metadata: Metadata = {
  title: brand.appName,
  description: brand.tagline,
  applicationName: brand.appName,
};

// "cover" lets the phone tab bar pad itself with env(safe-area-inset-bottom).
export const viewport: Viewport = { viewportFit: "cover" };

// Applies a saved light/dark choice before first paint (see ThemeToggle).
const themeScript = `try{var t=localStorage.getItem('theme');if(t)document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${nunito.variable} ${andika.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
