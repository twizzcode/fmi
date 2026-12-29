import type { Metadata } from "next";
import Script from "next/script";
import { Toaster } from "sonner";
import "./globals.css";
import { Geist } from "next/font/google";
import { appUrl, createAppUrl } from "@/lib/app-config";
import { cn } from "@/lib/utils";

const geist = Geist({subsets:['latin'],variable:'--font-sans'});
const isProduction = process.env.NODE_ENV === "production";
const siteName = "FMI FMIPA UNNES";
const siteDescription = "Website resmi Forum Mahasiswa Islam FMIPA UNNES untuk informasi berita, galeri, struktur organisasi, dan profil lembaga.";
const defaultOgImage = createAppUrl("/images/logo-fmi-hitam.png").toString();

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: siteName,
    template: `%s | ${siteName}`,
  },
  description: siteDescription,
  applicationName: siteName,
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "id_ID",
    url: appUrl,
    siteName,
    title: siteName,
    description: siteDescription,
    images: [
      {
        url: defaultOgImage,
        alt: siteName,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: siteName,
    description: siteDescription,
    images: [defaultOgImage],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  icons: {
    icon: "/images/logo-fmi-hitam.png",
    apple: "/images/logo-fmi-hitam.png",
    shortcut: "/images/logo-fmi-hitam.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={cn("h-full scroll-smooth", "font-sans", geist.variable)}>
      <body className="min-h-full bg-[var(--background)] text-[var(--foreground)]">
        {children}
        {isProduction && (
          <>
            <Script id="gtm-init" strategy="beforeInteractive">
              {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());`}
            </Script>
            <Script
              id="gtm-loader"
              src="https://www.googletagmanager.com/gtm.js?id=GTM-M94F5TJ5"
              strategy="beforeInteractive"
            />
          </>
        )}
        <Script
          src="https://umami.twizzcode.my.id/script.js"
          strategy="beforeInteractive"
          data-website-id="2f54bb86-73f1-4efb-b2a9-230de73c19d3"
        />
        <Toaster position="top-center" richColors />
      </body>
    </html>
  );
}
