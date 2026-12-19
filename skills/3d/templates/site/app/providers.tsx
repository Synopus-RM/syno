"use client";
// Astryx supplies the site's 2D controls (nav, panels, configurator, dialogs,
// language switcher), themed by this project's own art direction.
import Link from "next/link";
import { Theme } from "@astryxdesign/core/theme";
import { LinkProvider } from "@astryxdesign/core/Link";
import { siteTheme } from "@/theme/astryx-theme";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <Theme theme={siteTheme} mode="dark">
      <LinkProvider component={Link}>{children}</LinkProvider>
    </Theme>
  );
}
