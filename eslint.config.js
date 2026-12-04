// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require("eslint-config-expo/flat");

// Sisa komponen template create-expo-app yang tidak dipakai layar mana pun.
// Sudah dikecualikan juga dari tsconfig; hapus filenya lalu hapus daftar ini.
const DEAD_TEMPLATE_FILES = [
  "src/components/app-tabs.tsx",
  "src/components/app-tabs.web.tsx",
  "src/components/animated-icon.tsx",
  "src/components/animated-icon.web.tsx",
  "src/components/themed-text.tsx",
  "src/components/themed-view.tsx",
  "src/components/hint-row.tsx",
  "src/components/web-badge.tsx",
  "src/components/ui/collapsible.tsx",
  "src/hooks/use-theme.ts",
  "src/hooks/use-color-scheme.ts",
  "src/hooks/use-color-scheme.web.ts",
];

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ["dist/*", ...DEAD_TEMPLATE_FILES],
  }
]);
