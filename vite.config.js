import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Vite bundles the React app for fast local development and production builds.
export default defineConfig({
  plugins: [react()],
});
