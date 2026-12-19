// SYNO-3D-UNSTYLED
// A neutral placeholder so the starter builds. Generate the real theme from the
// chosen art direction with skills/3d/scripts/astryx-theme.mjs; it replaces this file.
import { defineTheme } from "@astryxdesign/core/theme";

export const siteTheme = defineTheme({
  name: "starter",
  tokens: {
    "--color-background-body": ["#0b0b0c", "#0b0b0c"],
    "--color-text-primary": ["#f2f2f0", "#f2f2f0"],
    "--color-accent": ["#d6c7a1", "#d6c7a1"],
    "--color-on-accent": ["#0b0b0c", "#0b0b0c"],
  },
});
