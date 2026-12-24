import type { Metadata, Viewport } from "next";
import {
  Figtree,
  Fraunces,
  Geist,
  IBM_Plex_Mono,
  IBM_Plex_Sans,
  Inter,
  Instrument_Sans,
  Instrument_Serif,
  JetBrains_Mono,
  Plus_Jakarta_Sans,
} from "next/font/google";
import { KitProvider } from "@/components/site/kit";
import { PreviewThemeProvider } from "@/components/site/preview-theme";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { SiteChrome } from "@/components/site/site-chrome";
import { companyFonts } from "@/company/fonts";
import { RETRY_MISSING_FILES } from "@/lib/missing-files";
import { siteStyle } from "@/lib/site-theme";
import { ICON_PATH, OG_SIZE, SITE_NAME, SITE_URL, ogImagePath } from "@/lib/seo";
import { isPrivate, settings } from "@/lib/settings";
import { ownTheme } from "@/lib/themes";
import "./globals.css";

const instrumentSans = Instrument_Sans({ variable: "--font-instrument-sans", subsets: ["latin"] });
// Every other font belongs to a preview theme. Without preloading, the browser fetches one only
// when a preview on the page is drawn in it.
const instrumentSerif = Instrument_Serif({ variable: "--font-instrument-serif", subsets: ["latin"], weight: "400", preload: false });
const jetbrainsMono = JetBrains_Mono({ variable: "--font-jetbrains-mono", subsets: ["latin"], preload: false });
const inter = Inter({ variable: "--font-inter", subsets: ["latin"], preload: false });
const geist = Geist({ variable: "--font-geist", subsets: ["latin"], preload: false });
const fraunces = Fraunces({ variable: "--font-fraunces", subsets: ["latin"], preload: false });
const plexSans = IBM_Plex_Sans({ variable: "--font-ibm-plex-sans", subsets: ["latin"], weight: ["400", "500", "600"], preload: false });
const plexMono = IBM_Plex_Mono({ variable: "--font-ibm-plex-mono", subsets: ["latin"], weight: ["400", "500"], preload: false });
const jakarta = Plus_Jakarta_Sans({ variable: "--font-plus-jakarta-sans", subsets: ["latin"], preload: false });
const figtree = Figtree({ variable: "--font-figtree", subsets: ["latin"], preload: false });
const themeFonts = [...[fraunces, plexSans, plexMono, jakarta, figtree].map((f) => f.variable), ...companyFonts].join(" ");

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_NAME,
    template: `%s · ${SITE_NAME}`,
  },
  description: settings.description,
  icons: { icon: { url: ICON_PATH, type: "image/svg+xml" } },
  ...(isPrivate && { robots: { index: false, follow: false } }),
  applicationName: SITE_NAME,
  authors: [settings.owner],
  creator: settings.owner.name,
  publisher: settings.owner.name,
  // Pages set their own Open Graph and Twitter cards through pageMetadata(); this is the fallback.
  openGraph: {
    title: SITE_NAME,
    description: settings.description,
    url: SITE_URL,
    siteName: SITE_NAME,
    locale: "en_GB",
    type: "website",
    images: [{ url: ogImagePath("/"), ...OG_SIZE, alt: SITE_NAME }],
  },
  twitter: { card: "summary_large_image", images: [ogImagePath("/")] },
};

export const viewport: Viewport = { themeColor: ownTheme.tokens.background };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${instrumentSans.variable} ${instrumentSerif.variable} ${jetbrainsMono.variable} ${geist.variable} ${inter.variable} ${themeFonts} h-full`}
      style={siteStyle}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: RETRY_MISSING_FILES }} />
      </head>
      <body className="flex min-h-full flex-col">
        <PreviewThemeProvider>
          <KitProvider>
            <SiteChrome>
              <SiteHeader />
            </SiteChrome>
            <main className="flex-1">{children}</main>
            <SiteChrome>
              <SiteFooter />
            </SiteChrome>
          </KitProvider>
        </PreviewThemeProvider>
      </body>
    </html>
  );
}
