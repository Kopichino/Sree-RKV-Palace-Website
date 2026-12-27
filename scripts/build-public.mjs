import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { resolve, join } from "node:path";

// Stage only the guest experience. Never copy environment files, private routes
// or original camera files into the static build.
const url = new URL(process.argv[2] || "https://sreerkvpalace.grownrobin128.chatgpt.site");
if (url.protocol !== "https:" || url.href !== url.origin + "/") {
  throw new Error("Pass the public HTTPS origin without a path.");
}
mkdirSync(".tmp", { recursive: true });
const dir = mkdtempSync(resolve(".tmp/public-"));
const copy = (path, dest = path) => cpSync(path, join(dir, dest), { recursive: true });
for (const path of [
  "app/layout.tsx", "app/icon.svg", "app/globals.css", "app/experience.css",
  "components", "lib/demo.json", "lib/model.ts", "lib/stays.ts", "tsconfig.json",
  "postcss.config.mjs", "package.json", "public/demo/vertical.mp4", "public/inauguration.mp4",
]) copy(path);
copy("scripts/public-page.tsx", "app/page.tsx");
for (const { src } of JSON.parse(readFileSync("lib/demo.json", "utf8")).media) {
  if (!/^\/demo\/[\w-]+\.(webp|mp4)$/.test(src)) throw new Error("Invalid asset: " + src);
  copy("public" + src);
}
writeFileSync(join(dir, "next.config.mjs"),
  'export default { output: "export", images: { unoptimized: true } };\n');
writeFileSync(join(dir, "public/robots.txt"),
  `User-agent: *\nAllow: /\nSitemap: ${url.origin}/sitemap.xml\n`);
writeFileSync(join(dir, "public/sitemap.xml"),
  `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${url.href}</loc></url></urlset>\n`);
execFileSync(process.execPath, [resolve("node_modules/next/dist/bin/next"), "build", "--webpack"], {
  cwd: dir, stdio: "inherit", env: { ...process.env, SITE_URL: url.origin },
});
console.log("Static site ready at", join(dir, "out"));
