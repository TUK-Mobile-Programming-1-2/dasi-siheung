#!/usr/bin/env node

/**
 * verify-team-hygiene.mjs
 *
 * Repository hygiene verification script for Dasi Siheung.
 * Designed to run with zero external npm dependencies.
 *
 * Scope:
 * 1. Common secret pattern detection (API keys, private keys, tokens, forbidden files like .env).
 *    Note: Scans for common secret patterns; does not guarantee absolute absence of all secrets or PII.
 * 2. Git conflict markers (<<<<<<<, =======, >>>>>>>).
 * 3. Required collaboration template presence.
 * 4. Transparent declaration that application product builds are not executed in this hygiene workflow.
 */

import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join, resolve, relative } from "node:path";
import { execFileSync } from "node:child_process";

const ROOT_DIR = resolve(process.cwd());

// 1. Forbidden file name patterns
const FORBIDDEN_FILE_PATTERNS = [
  /^\.env(\..+)?$/,
  /^id_rsa.*$/,
  /\.pem$/,
  /\.p12$/,
  /\.keystore$/,
  /\.jks$/,
];

// 2. Common secret content patterns
// Supports plain keys, underscore-prefixed keys (e.g. DB_PASSWORD, MY_API_KEY),
// and JSON quoted keys (e.g. "password", "api_key").
const SECRET_KEY_PATTERN =
  '(?:"?[A-Za-z0-9_]*(?:api_key|api_secret|client_secret|access_token|password)"?)';

const SECRET_CONTENT_PATTERNS = [
  {
    name: "Private Key Header",
    regex: /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/,
  },
  {
    name: "Hardcoded JWT Token",
    regex: /eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/,
  },
  {
    name: "Generic Quoted Secret String Literal",
    // Matches quoted string literals of 16+ chars assigned to secret keys across all files
    regex: new RegExp(
      `${SECRET_KEY_PATTERN}\\s*[:=]\\s*["'][A-Za-z0-9+/=_-]{16,}["']`,
      "i",
    ),
  },
  {
    name: "AWS Access Key ID",
    regex:
      /(?:A3T[A-Z0-9]|AKIA|AGPA|AIDA|AROA|AIPA|ANPA|ANVA|ASIA)[A-Z0-9]{16}/,
  },
  { name: "Google API / Service Account Key", regex: /AIza[0-9A-Za-z-_]{35}/ },
  {
    name: "Slack Token",
    regex: /xox[baprs]-[0-9]{10,}-[0-9]{10,}-[a-zA-Z0-9]{24,}/,
  },
];

// Configuration file types where unquoted values are inspected
const CONFIG_FILE_PATTERN =
  /\.(?:properties|ini|cfg|conf|env(?:\..+)?|ya?ml|toml|txt)$/i;
const UNQUOTED_CONFIG_SECRET_REGEX = new RegExp(
  `${SECRET_KEY_PATTERN}\\s*[:=]\\s*[A-Za-z0-9+/=_-]{16,}(?:\\s*|$)`,
  "im",
);

// 3. Git merge conflict markers
const CONFLICT_MARKERS = [/^[<]{7}\s/m, /^[=]{7}\s*$/m, /^[>]{7}\s/m];

// Exempt validator files by exact relative path only
const EXEMPT_PATHS = new Set([
  "scripts/verify-team-hygiene.mjs",
  "scripts/tests/hygiene.test.mjs",
]);

function walkDir(dir, baseDir) {
  const entries = readdirSync(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    if (entry.name === ".git" || entry.name === "node_modules") continue;
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...walkDir(fullPath, baseDir));
    } else if (entry.isFile()) {
      files.push(relative(baseDir, fullPath));
    }
  }
  return files;
}

export function getFilesToCheck(targetDir) {
  try {
    // Attempt git ls-files with NUL delimiter for safe filename handling
    const stdout = execFileSync(
      "git",
      ["ls-files", "-z", "-co", "--exclude-standard"],
      {
        cwd: targetDir,
        encoding: "utf-8",
        stdio: ["pipe", "pipe", "pipe"],
      },
    );
    return stdout
      .split("\0")
      .map((f) => f.trim())
      .filter((f) => f.length > 0 && existsSync(join(targetDir, f)));
  } catch {
    // Fallback for non-git fixture directories (e.g., temporary unit test directories)
    return walkDir(targetDir, targetDir);
  }
}

export function runHygieneCheck(targetDir = ROOT_DIR, options = {}) {
  const checkTemplates = options.checkTemplates ?? true;
  const results = {
    passed: true,
    errors: [],
    warnings: [],
    checkedFiles: 0,
    notice:
      "Notice: This workflow only verifies repository hygiene. Android, Spring Boot, and React application compilation, unit testing, and integration testing are not executed in this repository hygiene check.",
  };

  const files = getFilesToCheck(targetDir);
  results.checkedFiles = files.length;

  for (const relPath of files) {
    const fileName = relPath.split("/").pop() || relPath;

    // Check forbidden file names
    for (const pattern of FORBIDDEN_FILE_PATTERNS) {
      if (pattern.test(fileName)) {
        if (fileName === ".env.example") continue;
        results.errors.push(
          `[Forbidden File Name] ${relPath} matches pattern ${pattern}`,
        );
        results.passed = false;
      }
    }

    // Skip binary files from regex checks
    const ext = fileName.includes(".")
      ? fileName.split(".").pop()?.toLowerCase()
      : "";
    const binaryExts = new Set([
      "png",
      "jpg",
      "jpeg",
      "gif",
      "ico",
      "pdf",
      "jar",
      "apk",
      "zip",
      "gz",
    ]);
    if (ext && binaryExts.has(ext)) continue;

    let content = "";
    try {
      content = readFileSync(join(targetDir, relPath), "utf-8");
    } catch {
      continue;
    }

    // Check conflict markers
    for (const marker of CONFLICT_MARKERS) {
      if (marker.test(content)) {
        results.errors.push(
          `[Git Conflict Marker] Unresolved merge conflict detected in ${relPath}`,
        );
        results.passed = false;
        break;
      }
    }

    // Check secret patterns (exempting validator files by exact path)
    if (!EXEMPT_PATHS.has(relPath)) {
      for (const { name, regex } of SECRET_CONTENT_PATTERNS) {
        if (regex.test(content)) {
          results.errors.push(
            `[Potential Secret Detected] ${name} in ${relPath}`,
          );
          results.passed = false;
        }
      }

      // Check unquoted secret values in configuration-type files only
      // (avoids false positives on JS/Java identifiers like password = getPasswordFromEnvironment)
      if (
        CONFIG_FILE_PATTERN.test(fileName) ||
        fileName === ".env" ||
        fileName.startsWith(".env.")
      ) {
        if (UNQUOTED_CONFIG_SECRET_REGEX.test(content)) {
          results.errors.push(
            `[Potential Secret Detected] Unquoted Configuration Secret in ${relPath}`,
          );
          results.passed = false;
        }
      }
    }
  }

  // Check required collaboration templates when enabled
  if (checkTemplates) {
    const requiredTemplates = [
      ".github/ISSUE_TEMPLATE/feature_discussion.yml",
      ".github/ISSUE_TEMPLATE/bug_report.yml",
      ".github/ISSUE_TEMPLATE/policy_decision.yml",
      ".github/ISSUE_TEMPLATE/config.yml",
      ".github/pull_request_template.md",
      ".github/CODEOWNERS",
    ];

    for (const template of requiredTemplates) {
      if (!existsSync(join(targetDir, template))) {
        results.errors.push(
          `[Missing Required Template] ${template} is required but not found.`,
        );
        results.passed = false;
      }
    }
  }

  return results;
}

// CLI execution
if (
  process.argv[1] &&
  resolve(process.argv[1]) === resolve(import.meta.filename || "")
) {
  console.log("=== Dasi Siheung Repository Hygiene Verification ===\n");
  console.log(
    "Scope: Common secret pattern detection (quoted secret literals, unquoted config secrets), git conflict markers, mandatory collaboration templates.\n",
  );

  const result = runHygieneCheck(ROOT_DIR);

  console.log(`Checked ${result.checkedFiles} file(s).`);

  if (result.warnings.length > 0) {
    console.log("\n[Warnings]");
    for (const w of result.warnings) {
      console.log(` - ${w}`);
    }
  }

  console.log(`\n${result.notice}`);

  if (!result.passed) {
    console.error("\n[Hygiene Check FAILED]");
    for (const err of result.errors) {
      console.error(` ❌ ${err}`);
    }
    process.exit(1);
  }

  console.log(
    "\n✅ Repository hygiene check PASSED (clean files, no common secrets detected, no conflict markers).",
  );
  process.exit(0);
}
