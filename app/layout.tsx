import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Footer, Header } from "@/components/site";
import { SettingsProvider } from "@/components/settings";
import { home, indexableSite, publicOrigin } from "@/lib/seo/metadata";
import { initializeTheme } from "@/lib/theme";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(publicOrigin ?? `http://localhost:${process.env.PORT || 3000}`),
  title: home.title,
  description: home.description,
  robots: { index: indexableSite, follow: indexableSite },
  applicationName: "PicTaper",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="en" suppressHydrationWarning>
    <head><script dangerouslySetInnerHTML={{ __html: initializeTheme }} /></head>
    {/* Browser extensions such as Grammarly can add attributes before hydration. */}
    <body suppressHydrationWarning>
      <a className="skip-link" href="#main">Skip to content</a>
      <SettingsProvider>
        <Header />
        <main id="main" tabIndex={-1}>{children}</main>
        <Footer />
      </SettingsProvider>
    </body>
  </html>;
}
