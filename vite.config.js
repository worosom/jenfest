import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import netlify from "@netlify/vite-plugin";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// Tells the service worker what this build is made of, so it can save the whole app (every game
// chunk included) for offline use, and tell one build from the next
const serviceWorkerManifest = () => {
  let outDir;
  return {
    name: "remquest-service-worker-manifest",
    apply: "build",
    configResolved(config) {
      outDir = config.build.outDir;
    },
    writeBundle(_, bundle) {
      const files = Object.keys(bundle)
        .filter((f) => f.startsWith("assets/"))
        // Of the font files, only the Latin woff2 that browsers here will actually use
        .filter((f) => !/\.(woff2?|ttf)$/.test(f) || /alegreya-latin-\d+-(normal|italic)-[\w-]+\.woff2$/.test(f))
        .map((f) => `/${f}`)
        .sort();
      const media = ["textures", "fonts"].flatMap((dir) => readdirSync(join("public", dir)).map((f) => `/${dir}/${f}`)).sort();
      const build = createHash("sha256").update(files.join("\n")).digest("hex").slice(0, 12);
      const path = join(outDir, "service-worker.js");
      const worker = readFileSync(path, "utf8")
        .replace("'__BUILD__'", JSON.stringify(build))
        .replace("self.__PRECACHE__ || []", JSON.stringify(files))
        .replace("self.__PRECACHE_MEDIA__ || []", JSON.stringify(media));
      writeFileSync(path, worker);
    },
  };
};

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), netlify(), serviceWorkerManifest()],
    server: {
        allowedHosts: ['*']
    }
});
