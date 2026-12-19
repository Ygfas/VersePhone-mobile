// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require("eslint-config-expo/flat");

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ["dist/*", ".expo/*"],
  },
  {
    files: [
      "**/__tests__/**/*.{js,jsx}",
      "**/*.test.{js,jsx}",
      "jest.setup.js",
    ],
    languageOptions: {
      globals: {
        jest: "readonly",
        test: "readonly",
        it: "readonly",
        expect: "readonly",
        describe: "readonly",
        beforeEach: "readonly",
        afterEach: "readonly",
        beforeAll: "readonly",
        afterAll: "readonly",
        require: "readonly",
      },
    },
  },
  {
    rules: {
      // Rule ini menandai pemanggilan `muat()`/`load()` async di useEffect
      // seolah setState sinkron; pola fetch-di-effect tetap dipakai.
      // ponytail: tetap warning supaya setState sinkron yang nyata kelihatan.
      "react-hooks/set-state-in-effect": "warn",
    },
  },
]);
