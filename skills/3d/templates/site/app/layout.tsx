import type { Metadata, Viewport } from "next";
import "./astryx.css";
import "./globals.css";
import { Providers } from "./providers";
import { Footer } from "@/components/Footer";
import { scene } from "@/scene.config";

export const metadata: Metadata = {
  title: scene.title,
  description: "{{DESCRIPTION}}",
};

export const viewport: Viewport = { themeColor: "#0b0b0c", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="{{LANG}}">
      <body>
        <Providers>
          {children}
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
