import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { readFileSync } from "node:fs";

export default defineConfig(({ mode, command }) => {
  const certificatePath = process.env.HTTPS_PFX_PATH;
  const certificatePassword = process.env.HTTPS_PFX_PASSWORD;
  const isDevServer = command === "serve" && mode !== "test";

  if (isDevServer && (!certificatePath || !certificatePassword)) {
    throw new Error(
      "Local HTTPS is required. Run the VS Code task 'Setup local HTTPS certificate', then start the frontend task.",
    );
  }

  return {
    plugins: [react()],
    server: {
      host: "127.0.0.1",
      port: 5500,
      strictPort: true,
      https: certificatePath
        ? {
            pfx: readFileSync(certificatePath),
            passphrase: certificatePassword,
          }
        : undefined,
    },
    test: {
      environment: "jsdom",
      setupFiles: "./src/testSetup.js",
    },
  };
});
