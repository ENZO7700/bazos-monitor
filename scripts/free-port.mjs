import { execSync } from "node:child_process";

const port = process.argv[2] ?? "3000";

function getPids(targetPort) {
  try {
    const output = execSync(`lsof -ti tcp:${targetPort} -sTCP:LISTEN`, {
      encoding: "utf8",
    }).trim();
    return output ? output.split("\n").filter(Boolean) : [];
  } catch {
    return [];
  }
}

const pids = getPids(port);
if (pids.length === 0) {
  process.exit(0);
}

for (const pid of pids) {
  try {
    const command = execSync(`ps -p ${pid} -o comm=`, { encoding: "utf8" }).trim();
    if (!command.includes("node")) continue;
    process.kill(Number(pid), "SIGTERM");
    console.log(`Ukončený starý dev server na porte ${port} (PID ${pid})`);
  } catch {
    // Process already exited.
  }
}
