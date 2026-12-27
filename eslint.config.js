import js from "@eslint/js";
import { defineConfig, globalIgnores } from "eslint/config";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import globals from "globals";

export default defineConfig([
  globalIgnores(["dist"]),
  {
    files: ["**/*.{js,jsx}"],
    extends: [js.configs.recommended],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    rules: {
      // ESLint does not count JSX as a use of a variable, so skip capitalised names.
      "no-unused-vars": ["error", { varsIgnorePattern: "^([A-Z]|motion$)", argsIgnorePattern: "^[A-Z]" }],
    },
  },
  {
    files: ["src/**/*.{js,jsx}"],
    extends: [reactHooks.configs["recommended-latest"], reactRefresh.configs.vite],
    languageOptions: { globals: globals.browser },
  },
  {
    files: ["api/**/*.js", "tests/**/*.js", "*.js"],
    languageOptions: { globals: globals.node },
  },
]);
