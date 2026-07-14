import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// base is set for GitHub Pages project hosting at /<repo>/.
// Override with BASE_PATH env at build time if the repo is renamed.
const base = process.env.BASE_PATH ?? "/jankharch/";

export default defineConfig({
  base,
  plugins: [react()],
  server: {
    port: 5183,
  },
});
