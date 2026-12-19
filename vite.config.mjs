import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { transformSync } from "esbuild";
import fs from "node:fs";
import path from "node:path";

/*
 * The project is a static, multi-page site. Vite minifies the HTML-referenced
 * CSS and keeps the site's classic scripts as separate cacheable files. This
 * plugin copies the runtime assets and minifies those classic scripts into
 * dist/ without changing their paths or execution order.
 */
function copyDirectory(source, destination, minifyJavaScript = false) {
  fs.mkdirSync(destination, { recursive: true });
  for (const entry of fs.readdirSync(source, { withFileTypes: true })) {
    const sourcePath = path.join(source, entry.name);
    const destinationPath = path.join(destination, entry.name);
    if (entry.isDirectory()) {
      copyDirectory(sourcePath, destinationPath, minifyJavaScript);
    } else if (minifyJavaScript && entry.name.endsWith(".js")) {
      const result = transformSync(fs.readFileSync(sourcePath, "utf8"), {
        minify: true,
        target: "es2020",
        legalComments: "none"
      });
      fs.writeFileSync(destinationPath, `${result.code}\n`);
    } else {
      fs.copyFileSync(sourcePath, destinationPath);
    }
  }
}

function staticAssetsPlugin() {
  return {
    name: "rafna-static-assets",
    apply: "build",
    closeBundle() {
      const dist = path.resolve(process.cwd(), "dist");
      // Vite fingerprints assets referenced from HTML/CSS. These optimized
      // variants are constructed at runtime by the catalogue scripts, so they
      // keep their original paths in the production build.
      copyDirectory(
        "assets/images/optimized",
        path.join(dist, "assets/images/optimized")
      );
      copyDirectory("js", path.join(dist, "js"), true);
      const robotsSource = path.resolve(process.cwd(), "robots.txt");
      if (fs.existsSync(robotsSource)) {
        fs.copyFileSync(robotsSource, path.join(dist, "robots.txt"));
      }
    }
  };
}

export default defineConfig({
  root: ".",
  base: "./",
  publicDir: false,
  plugins: [react(), staticAssetsPlugin()],
  build: {
    outDir: "dist",
    emptyOutDir: true,
    assetsDir: "_vite",
    minify: "esbuild",
    cssMinify: true,
    sourcemap: false,
    target: "es2020",
    rollupOptions: {
      input: {
        main: path.resolve(process.cwd(), "index.html"),
        shop: path.resolve(process.cwd(), "shop.html"),
        product: path.resolve(process.cwd(), "product.html"),
        contact: path.resolve(process.cwd(), "contact.html")
      }
    }
  },
  server: {
    host: "0.0.0.0",
    port: 4173,
    allowedHosts: true
  },
  preview: {
    host: "0.0.0.0",
    port: 4174,
    allowedHosts: true
  }
});
