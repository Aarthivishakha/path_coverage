import { execSync } from "node:child_process";
import { writeFileSync, readFileSync, unlinkSync, existsSync } from "node:fs";
import path from "node:path";

const GAP_BRANCH_MATRIX = [
  {
    branch: "branch-1",
    omitted: "Path Coverage %",
    action: () => {
      // Delete .nycrc.json
      if (existsSync(".nycrc.json")) {
        unlinkSync(".nycrc.json");
      }
      // Revert nyc wrapping in package.json
      if (existsSync("package.json")) {
        const pkg = JSON.parse(readFileSync("package.json", "utf8"));
        pkg.scripts["test:coverage"] = "npm test";
        pkg.scripts["test:coverage:gate"] = "npm test";
        writeFileSync("package.json", JSON.stringify(pkg, null, 2));
      }
    }
  },
  {
    branch: "branch-2",
    omitted: "Automated Quality Enforcement",
    action: () => {
      // Modify ci.yml workflow to remove coverage gate
      const ciPath = ".github/workflows/ci.yml";
      if (existsSync(ciPath)) {
        let content = readFileSync(ciPath, "utf8");
        content = content.replace("npm run test:coverage:gate", "npm test");
        writeFileSync(ciPath, content);
      }
    }
  },
  {
    branch: "branch-3",
    omitted: "Cross-Component Mapping",
    action: () => {
      // Delete integration test test/api/items.test.ts
      const testPath = "test/api/items.test.ts";
      if (existsSync(testPath)) {
        unlinkSync(testPath);
      }
    }
  },
  {
    branch: "branch-4",
    omitted: "Error Flow Verification",
    action: () => {
      // Revert exception path testing inside db.test.ts
      const testPath = "test/lib/db.test.ts";
      if (existsSync(testPath)) {
        let content = readFileSync(testPath, "utf8");
        // Comment out blocks mentioning rejects or throws
        content = content.replace(/it\(['"]throws[\s\S]*?\}\);/g, "/* Exception test omitted */");
        content = content.replace(/it\(['"]getItems\(\) throws[\s\S]*?\}\);/g, "/* Exception test omitted */");
        writeFileSync(testPath, content);
      }
    }
  },
  {
    branch: "branch-5",
    omitted: "Ghost Code Discovery",
    action: () => {
      // Revert ESLint static analysis config by deleting it
      if (existsSync("eslint.config.mjs")) {
        unlinkSync("eslint.config.mjs");
      }
    }
  },
  {
    branch: "branch-6",
    omitted: "Iterative Route Analysis",
    action: () => {
      // Revert loop route tests in db.test.ts
      const testPath = "test/lib/db.test.ts";
      if (existsSync(testPath)) {
        let content = readFileSync(testPath, "utf8");
        content = content.replace(/it\(['"]getItems\(\) returns[\s\S]*?\}\);/g, "/* Loop test omitted */");
        writeFileSync(testPath, content);
      }
    }
  },
  {
    branch: "branch-7",
    omitted: "Deep Logic Probing",
    action: () => {
      // Remove stryker configuration and mutation workflow
      if (existsSync("stryker.conf.json")) {
        unlinkSync("stryker.conf.json");
      }
      const workflowPath = ".github/workflows/mutation.yml";
      if (existsSync(workflowPath)) {
        unlinkSync(workflowPath);
      }
    }
  },
  {
    branch: "branch-8",
    omitted: "Gap Identification",
    action: () => {
      // Delete delta checks and baseline
      if (existsSync("scripts/coverage-delta.mjs")) {
        unlinkSync("scripts/coverage-delta.mjs");
      }
      if (existsSync("coverage-baseline.json")) {
        unlinkSync("coverage-baseline.json");
      }
    }
  },
  {
    branch: "branch-9",
    omitted: "Full Logic Validation",
    action: () => {
      // Remove strict nyc coverage gate parameters
      if (existsSync("package.json")) {
        const pkg = JSON.parse(readFileSync("package.json", "utf8"));
        pkg.scripts["test:coverage:gate"] = "nyc npm test";
        writeFileSync("package.json", JSON.stringify(pkg, null, 2));
      }
    }
  },
  {
    branch: "branch-10",
    omitted: "Path Execution Tracking",
    action: () => {
      // Delete mocha-stats sidecar
      if (existsSync("scripts/mocha-stats.mjs")) {
        unlinkSync("scripts/mocha-stats.mjs");
      }
    }
  }
];

function runCmd(cmd) {
  try {
    return execSync(cmd, { encoding: "utf-8", cwd: process.cwd(), stdio: "pipe" });
  } catch (err) {
    console.error(`Error running command: ${cmd}\n`, err.message);
    return null;
  }
}

console.log("=== CREATING & PUSHING 10 PATH COVERAGE GAP BRANCHES ===\n");

runCmd("git checkout -f main");

const results = [];

for (const entry of GAP_BRANCH_MATRIX) {
  console.log(`\n--------------------------------------------------`);
  console.log(`Creating branch: ${entry.branch} (Omitted: ${entry.omitted})...`);

  // Checkout clean branch from main
  runCmd(`git checkout -f -B ${entry.branch} main`);

  // Apply specific changes
  entry.action();

  // Create manifest file
  const manifest = {
    branch: entry.branch,
    omittedMetric: entry.omitted,
    metricsCovered: [
      "Path Execution Tracking",
      "Full Logic Validation",
      "Gap Identification",
      "Deep Logic Probing",
      "Iterative Route Analysis",
      "Ghost Code Discovery",
      "Error Flow Verification",
      "Cross-Component Mapping",
      "Automated Quality Enforcement",
      "Path Coverage %"
    ].filter(m => m !== entry.omitted),
    createdAt: new Date().toISOString()
  };
  writeFileSync("gap_manifest.json", JSON.stringify(manifest, null, 2));

  // Git add & commit
  runCmd("git add -A");
  runCmd(`git commit -m "feat(gap-test): omit metric ${entry.omitted} for evaluation"`);

  // Push to remote
  console.log(`Pushing branch ${entry.branch} to origin...`);
  const pushRes = runCmd(`git push -f origin ${entry.branch}`);

  if (pushRes !== null) {
    console.log(`✅ Branch ${entry.branch} is successfully live on remote!`);
    results.push({ branch: entry.branch, omitted: entry.omitted, status: "✅ SUCCESS" });
  } else {
    console.log(`❌ Branch ${entry.branch} push failed.`);
    results.push({ branch: entry.branch, omitted: entry.omitted, status: "❌ FAILED" });
  }
}

// Revert to main
runCmd("git checkout -f main");

console.log("\n=======================================================");
console.log("🎉 ALL 10 PROGRESSIVE GAP BRANCHES CREATED AND PUSHED!");
console.log("=======================================================\n");
console.table(results);
