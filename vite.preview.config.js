import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
export default defineConfig({ root: "/tmp/gymak/scripts/design-preview", publicDir: "/tmp/gymak/public", plugins: [react()], server: { port: 5199, host: "127.0.0.1", fs: { allow: ["/tmp/gymak"] } } });
