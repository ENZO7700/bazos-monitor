#!/usr/bin/env node
/**
 * Nastaví NEXT_PUBLIC_WEBMCP_ORIGIN_TRIAL_TOKEN do .deploy-secrets, .env a Vercel.
 *
 * Registrácia tokenu (jednorazovo, web + Google login):
 *   npm run webmcp:register
 *
 * Nastavenie tokenu (CLI):
 *   npm run webmcp:token -- "TvojOriginTrialToken..."
 *   echo "TvojToken" | npm run webmcp:token
 *   npm run webmcp:token   # interaktívny prompt
 */
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { join } from "node:path";

const KEY = "NEXT_PUBLIC_WEBMCP_ORIGIN_TRIAL_TOKEN";
const REGISTER_URL =
  "https://developer.chrome.com/origintrials#/register_trial/4163014905550602241";
const ORIGIN = "https://bazos-monitor.vercel.app";
const root = process.cwd();
const secretsPath = join(root, ".deploy-secrets");

function upsertEnvVar(filePath, key, value) {
  let contents = existsSync(filePath) ? readFileSync(filePath, "utf8") : "";
  const line = `${key}=${value}`;
  const pattern = new RegExp(`^${key}=.*$`, "m");

  if (pattern.test(contents)) {
    contents = contents.replace(pattern, line);
  } else {
    contents += `${contents.endsWith("\n") || contents.length === 0 ? "" : "\n"}${line}\n`;
  }

  writeFileSync(filePath, contents, { mode: 0o600 });
}

async function readTokenFromStdin() {
  if (process.stdin.isTTY) return null;

  const chunks = [];
  for await (const chunk of process.stdin) {
    chunks.push(chunk);
  }
  const value = Buffer.concat(chunks).toString("utf8").trim();
  return value || null;
}

async function promptToken() {
  const rl = createInterface({ input: process.stdin, output: process.stderr });
  const token = await new Promise((resolve) => {
    rl.question(
      "Vlož origin trial token (z Chrome Origin Trials) a stlač Enter:\n> ",
      resolve
    );
  });
  rl.close();
  return token.trim();
}

function openRegistrationPage() {
  const platform = process.platform;
  if (platform === "darwin") {
    spawnSync("open", [REGISTER_URL], { stdio: "ignore" });
    return;
  }
  if (platform === "linux") {
    spawnSync("xdg-open", [REGISTER_URL], { stdio: "ignore" });
    return;
  }
  if (platform === "win32") {
    spawnSync("cmd", ["/c", "start", "", REGISTER_URL], { stdio: "ignore", shell: true });
  }
}

async function main() {
  const args = process.argv.slice(2);

  if (args[0] === "--register-only") {
    console.error(`Otváram registráciu pre origin: ${ORIGIN}`);
    console.error(`Ak sa stránka neotvorí: ${REGISTER_URL}`);
    openRegistrationPage();
    console.error("\nPo registrácii spusti:");
    console.error('  npm run webmcp:token -- "TvojToken"');
    return;
  }

  let token = args[0]?.trim() || process.env.WEBMCP_ORIGIN_TRIAL_TOKEN?.trim() || null;

  if (!token) {
    token = await readTokenFromStdin();
  }

  if (!token) {
    console.error("Token nebol zadaný. Otváram Chrome Origin Trials registráciu...\n");
    console.error(`Origin (presne): ${ORIGIN}`);
    openRegistrationPage();
    token = await promptToken();
  }

  if (!token) {
    console.error("Chýba token. Ukončujem.");
    process.exit(1);
  }

  if (token.length < 20) {
    console.error("Token vyzerá príliš krátko — skontroluj skopírovanú hodnotu.");
    process.exit(1);
  }

  const slash = token.lastIndexOf("/");
  if (slash !== -1) {
    try {
      const payload = JSON.parse(
        Buffer.from(token.slice(slash + 1), "base64").toString("utf8")
      );
      if (payload.isThirdParty === true) {
        console.warn(
          "\n⚠ Token je registrovaný ako Third party. Na vlastnej doméne použite Third party: No,"
        );
        console.warn(
          "  inak Chrome vypíše chybu Permissions-Policy a WebMCP trial sa neaktivuje.\n"
        );
      }
    } catch {
      // ignore malformed payload
    }
  }

  if (!existsSync(secretsPath)) {
    console.error("Chýba .deploy-secrets — najprv spusti: npm run secrets:generate");
    process.exit(1);
  }

  upsertEnvVar(secretsPath, KEY, token);
  console.log(`✓ ${KEY} uložený do .deploy-secrets`);

  const setup = spawnSync("npm", ["run", "env:setup"], { stdio: "inherit", cwd: root });
  if (setup.status !== 0) process.exit(setup.status ?? 1);

  const sync = spawnSync("npm", ["run", "vercel:env"], { stdio: "inherit", cwd: root });
  if (sync.status !== 0) process.exit(sync.status ?? 1);

  console.log("\nHotovo. Pre aktiváciu na produkcii redeploy:");
  console.log("  npm run vercel:deploy");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
