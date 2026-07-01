import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";
import { Providers } from "@/src/components/providers";
import "./globals.css";

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://devlens-gamma.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: {
    default: "DevLens — Frontend engineering observatory",
    template: "%s · DevLens",
  },
  description: "Audits, AI analysis, architecture, and code review for frontend engineers.",
  icons: { icon: "/logo.svg" },
  openGraph: {
    title: "DevLens — Frontend engineering observatory",
    description: "Audits, AI analysis, architecture, and code review for frontend engineers.",
    url: SITE,
    siteName: "DevLens",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "DevLens — Frontend engineering observatory",
    description: "Audits, AI analysis, architecture, and code review for frontend engineers.",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning className={`h-full ${GeistSans.variable} ${GeistMono.variable}`}>
      <body className="grid-overlay flex min-h-full flex-col">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "SoftwareApplication",
              name: "DevLens",
              applicationCategory: "DeveloperApplication",
              operatingSystem: "Web",
              url: SITE,
              description:
                "AI-powered frontend engineering platform: performance audits, AI analysis, architecture insights, bundle analysis, and code review.",
              author: { "@type": "Person", name: "Harsh Raj", url: "https://harsh-portfolio-ten.vercel.app" },
            }),
          }}
        />
        <Providers>{children}</Providers>
        <Analytics />
      </body>
    </html>
  );
}
