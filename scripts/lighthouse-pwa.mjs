import { spawnSync } from "node:child_process";

const url = process.env.PRODUCTION_URL ?? process.argv[2];

if (!url) {
  console.error("Usage: PRODUCTION_URL=https://app.vercel.app npm run pwa:lighthouse");
  process.exit(1);
}

const result = spawnSync(
  "npx",
  [
    "lighthouse",
    url,
    "--chrome-flags=--headless",
    "--output=json",
    "--output-path=./lighthouse-pwa.json",
    "--only-audits=installable-manifest,service-worker,splash-screen,themed-omnibox,maskable-icon,content-width",
    "--quiet",
  ],
  { stdio: "inherit", shell: true }
);

if (result.status !== 0) {
  process.exit(result.status ?? 1);
}

console.log("Lighthouse PWA report saved to lighthouse-pwa.json");
