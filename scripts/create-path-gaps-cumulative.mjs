import { execSync } from "node:child_process";
import { writeFileSync, readFileSync, unlinkSync, existsSync } from "node:fs";

// Individual metric removal actions
const actions = {
  m10: () => {
    // Path Coverage %
    if (existsSync(".nycrc.json")) unlinkSync(".nycrc.json");
    if (existsSync("package.json")) {
      const pkg = JSON.parse(readFileSync("package.json", "utf8"));
      pkg.scripts["test:coverage"] = "npm test";
      pkg.scripts["test:coverage:gate"] = "npm test";
      writeFileSync("package.json", JSON.stringify(pkg, null, 2));
    }
  },
  m9: () => {
    // Automated Quality Enforcement
    const ciPath = ".github/workflows/ci.yml";
    if (existsSync(ciPath)) {
      let content = readFileSync(ciPath, "utf8");
      content = content.replace("npm run test:coverage:gate", "npm test");
      writeFileSync(ciPath, content);
    }
  },
  m8: () => {
    // Cross-Component Mapping
    const testPath = "test/api/items.test.ts";
    if (existsSync(testPath)) unlinkSync(testPath);
  },
  m7: () => {
    // Error Flow Verification
    const testPath = "test/lib/db.test.ts";
    if (existsSync(testPath)) {
      let content = readFileSync(testPath, "utf8");
      content = content.replace(/it\(['"]throws[\s\S]*?\}\);/g, "/* Exception test omitted */");
      content = content.replace(/it\(['"]getItems\(\) throws[\s\S]*?\}\);/g, "/* Exception test omitted */");
      writeFileSync(testPath, content);
    }
  },
  m6: () => {
    // Ghost Code Discovery
    if (existsSync("eslint.config.mjs")) unlinkSync("eslint.config.mjs");
  },
  m5: () => {
    // Iterative Route Analysis
    const testPath = "test/lib/db.test.ts";
    if (existsSync(testPath)) {
      let content = readFileSync(testPath, "utf8");
      content = content.replace(/it\(['"]getItems\(\) returns[\s\S]*?\}\);/g, "/* Loop test omitted */");
      writeFileSync(testPath, content);
    }
  },
  m4: () => {
    // Deep Logic Probing
    if (existsSync("stryker.conf.json")) unlinkSync("stryker.conf.json");
    const workflowPath = ".github/workflows/mutation.yml";
    if (existsSync(workflowPath)) unlinkSync(workflowPath);
  },
  m3: () => {
    // Gap Identification
    if (existsSync("scripts/coverage-delta.mjs")) unlinkSync("scripts/coverage-delta.mjs");
    if (existsSync("coverage-baseline.json")) unlinkSync("coverage-baseline.json");
  },
  m2: () => {
    // Full Logic Validation
    if (existsSync("package.json")) {
      const pkg = JSON.parse(readFileSync("package.json", "utf8"));
      pkg.scripts["test:coverage:gate"] = "nyc npm test";
      writeFileSync("package.json", JSON.stringify(pkg, null, 2));
    }
  },
  m1: () => {
    // Path Execution Tracking
    if (existsSync("scripts/mocha-stats.mjs")) unlinkSync("scripts/mocha-stats.mjs");
  }
};

const METRIC_NAMES = [
  "Path Execution Tracking",       // 1
  "Full Logic Validation",          // 2
  "Gap Identification",             // 3
  "Deep Logic Probing",             // 4
  "Iterative Route Analysis",       // 5
  "Ghost Code Discovery",          // 6
  "Error Flow Verification",        // 7
  "Cross-Component Mapping",        // 8
  "Automated Quality Enforcement",  // 9
  "Path Coverage %"                 // 10
];

const CUMULATIVE_BRANCH_MATRIX = [
  { branch: "branch-11", omittedIndices: [9, 8], actionKeys: ["m10", "m9"] },
  { branch: "branch-12", omittedIndices: [9, 8, 7], actionKeys: ["m10", "m9", "m8"] },
  { branch: "branch-13", omittedIndices: [9, 8, 7, 6], actionKeys: ["m10", "m9", "m8", "m7"] },
  { branch: "branch-14", omittedIndices: [9, 8, 7, 6, 5], actionKeys: ["m10", "m9", "m8", "m7", "m6"] },
  { branch: "branch-15", omittedIndices: [9, 8, 7, 6, 5, 4], actionKeys: ["m10", "m9", "m8", "m7", "m6", "m5"] },
  { branch: "branch-16", omittedIndices: [9, 8, 7, 6, 5, 4, 3], actionKeys: ["m10", "m9", "m8", "m7", "m6", "m5", "m4"] },
  { branch: "branch-17", omittedIndices: [9, 8, 7, 6, 5, 4, 3, 2], actionKeys: ["m10", "m9", "m8", "m7", "m6", "m5", "m4", "m3"] },
  { branch: "branch-18", omittedIndices: [9, 8, 7, 6, 5, 4, 3, 2, 1], actionKeys: ["m10", "m9", "m8", "m7", "m6", "m5", "m4", "m3", "m2"] },
  { branch: "branch-19", omittedIndices: [9, 8, 7, 6, 5, 4, 3, 2, 1, 0], actionKeys: ["m10", "m9", "m8", "m7", "m6", "m5", "m4", "m3", "m2", "m1"] }
];

function runCmd(cmd) {
  try {
    return execSync(cmd, { encoding: "utf-8", cwd: process.cwd(), stdio: "pipe" });
  } catch (err) {
    console.error(`Error running command: ${cmd}\n`, err.message);
    return null;
  }
}

console.log("=== CREATING & PUSHING CUMULATIVE PATH COVERAGE GAP BRANCHES (11-19) ===\n");

runCmd("git checkout -f main");

const results = [];

for (const entry of CUMULATIVE_BRANCH_MATRIX) {
  const omittedMetrics = entry.omittedIndices.map(idx => METRIC_NAMES[idx]);
  const coveredMetrics = METRIC_NAMES.filter((_, idx) => !entry.omittedIndices.includes(idx));

  console.log(`\n--------------------------------------------------`);
  console.log(`Creating branch: ${entry.branch} (Omitted: ${omittedMetrics.join(", ")})`);

  // Checkout clean branch from main
  runCmd(`git checkout -f -B ${entry.branch} main`);

  // Apply cumulative omission actions
  entry.actionKeys.forEach(key => {
    actions[key]();
  });

  // Create manifest file
  const manifest = {
    branch: entry.branch,
    omittedMetrics,
    metricsCovered: coveredMetrics,
    createdAt: new Date().toISOString()
  };
  writeFileSync("gap_manifest.json", JSON.stringify(manifest, null, 2));

  // Commit changes
  runCmd("git add -A");
  runCmd(`git commit -m "feat(gap-test): create ${entry.branch} with ${omittedMetrics.length} omitted metrics"`);

  // Push to remote
  console.log(`Pushing branch ${entry.branch} to origin...`);
  const pushRes = runCmd(`git push -f origin ${entry.branch}`);

  if (pushRes !== null) {
    console.log(`✅ Branch ${entry.branch} is successfully live on remote!`);
    results.push({ branch: entry.branch, omittedCount: omittedMetrics.length, status: "✅ SUCCESS" });
  } else {
    console.log(`❌ Branch ${entry.branch} push failed.`);
    results.push({ branch: entry.branch, omittedCount: omittedMetrics.length, status: "❌ FAILED" });
  }
}

// Revert to main
runCmd("git checkout -f main");

console.log("\n=======================================================");
console.log("🎉 ALL CUMULATIVE GAP BRANCHES (11-19) CREATED & PUSHED!");
console.log("=======================================================\n");
console.table(results);
