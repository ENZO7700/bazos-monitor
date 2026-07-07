import { readFileSync, existsSync } from "node:fs";

const reportPath = process.argv[2] ?? "./lighthouse-agentic.json";

if (!existsSync(reportPath)) {
  console.error(`Report not found: ${reportPath}`);
  console.error("Run: PRODUCTION_URL=https://app.vercel.app npm run agentic:lighthouse");
  process.exit(1);
}

const report = JSON.parse(readFileSync(reportPath, "utf8"));
const category = report.categories?.["agentic-browsing"];

if (!category) {
  console.error("No agentic-browsing category in report (Chrome 150+ required).");
  process.exit(1);
}

const score = category.score ?? 0;
const auditRefs = category.auditRefs ?? [];

console.log(`Agentic browsing pass ratio: ${score} (${Math.round(score * 100)}%)`);
console.log("");

const criticalIds = new Set([
  "llms-txt",
  "llms-txt-file",
  "document-title",
  "html-has-lang",
  "meta-description",
]);

let criticalFailures = 0;

for (const ref of auditRefs) {
  const audit = report.audits?.[ref.id];
  if (!audit) continue;

  const status =
    audit.score === 1 ? "pass" : audit.score === 0 ? "fail" : audit.score == null ? "na" : "partial";
  const weight = ref.weight ?? 0;
  console.log(`  [${status}] ${ref.id} (weight ${weight}) — ${audit.title}`);

  if (criticalIds.has(ref.id) && audit.score !== 1) {
    criticalFailures += 1;
  }
}

console.log("");
console.log(`Category score: ${score}`);

if (criticalFailures > 0) {
  console.error(`\n${criticalFailures} critical audit(s) failed.`);
  process.exit(1);
}

if (score < 0.5) {
  console.warn("\nWarning: agentic browsing score below 50% (partial readiness).");
}
