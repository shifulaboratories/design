import type { Metadata } from "next";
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
import { getTheme, themeStyle } from "@/lib/themes";
import "./globals.css";

const instrumentSans = Instrument_Sans({ variable: "--font-instrument-sans", subsets: ["latin"] });
// Fonts only some preview themes use are not preloaded, so they never compete with the site's own.
const instrumentSerif = Instrument_Serif({ variable: "--font-instrument-serif", subsets: ["latin"], weight: "400", preload: false });
const jetbrainsMono = JetBrains_Mono({ variable: "--font-jetbrains-mono", subsets: ["latin"] });
const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const geist = Geist({ variable: "--font-geist", subsets: ["latin"], preload: false });
// Theme-only fonts (Editorial, Ledger Pro, Glass, Field): not preloaded, since the site chrome never uses them.
const fraunces = Fraunces({ variable: "--font-fraunces", subsets: ["latin"], preload: false });
const plexSans = IBM_Plex_Sans({ variable: "--font-ibm-plex-sans", subsets: ["latin"], weight: ["400", "500", "600"], preload: false });
const plexMono = IBM_Plex_Mono({ variable: "--font-ibm-plex-mono", subsets: ["latin"], weight: ["400", "500"], preload: false });
const jakarta = Plus_Jakarta_Sans({ variable: "--font-plus-jakarta-sans", subsets: ["latin"], preload: false });
const figtree = Figtree({ variable: "--font-figtree", subsets: ["latin"], preload: false });
const themeFonts = [fraunces, plexSans, plexMono, jakarta, figtree].map((f) => f.variable).join(" ");

export const metadata: Metadata = {
  metadataBase: new URL("https://design.shifulab.com"),
  title: {
    default: "Shifu Design Library",
    template: "%s · Shifu Design Library",
  },
  description:
    "Open-source themes and copy-paste React components from Shifu Labs. Pick a theme, copy a part, ship the site.",
  openGraph: {
    title: "Shifu Design Library",
    description: "Open-source themes and copy-paste React components from Shifu Labs.",
    url: "https://design.shifulab.com",
    siteName: "Shifu Design Library",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${instrumentSans.variable} ${instrumentSerif.variable} ${jetbrainsMono.variable} ${geist.variable} ${inter.variable} ${themeFonts} h-full`}
      style={themeStyle(getTheme("shifu"))}
    >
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
