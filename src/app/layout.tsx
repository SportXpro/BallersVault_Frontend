import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

import { Header } from "../components/Header";
import { SessionProvider } from "../lib/session";
import { archivo, plexMono } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "BallersVault", template: "%s · BallersVault" },
  description:
    "Fund the journey. Verify the progress. Never own the player. Purpose-locked, independently verified sponsorship for young footballers, on Stellar.",
  applicationName: "BallersVault",
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = { themeColor: "#073d27" };

export const dynamic = "force-dynamic";

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${archivo.variable} ${plexMono.variable}`}>
      <body>
        <SessionProvider>
          <a className="skipLink" href="#main">
            Skip to main content
          </a>
          <Header />
          <main id="main" className="container">
            {children}
          </main>
          <footer className="footer">
            <div className="container spread">
              <span>
                <strong>BallersVault</strong>: fund the journey, verify the progress, never own the
                player.
              </span>
              <span>
                Sponsorships are not investments and carry no claim on any player&apos;s earnings.
              </span>
            </div>
          </footer>
        </SessionProvider>
      </body>
    </html>
  );
}
