import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, rmSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { runHygieneCheck } from "../verify-team-hygiene.mjs";

function withTempFixture(fn) {
  const dir = mkdtempSync(join(tmpdir(), "hygiene-fixture-"));
  try {
    return fn(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test("runHygieneCheck passes on current clean repository workspace", () => {
  const result = runHygieneCheck();
  assert.equal(
    result.passed,
    true,
    `Expected check to pass, but got errors: ${result.errors.join(", ")}`,
  );
  assert.equal(result.errors.length, 0);
  assert.ok(result.notice.includes("Android, Spring Boot, and React"));
});

test("clean fixture directory passes hygiene checks", () => {
  withTempFixture((dir) => {
    writeFileSync(join(dir, "README.md"), "# Sample Project\n\nAll clean here.");
    writeFileSync(join(dir, ".env.example"), "PORT=8080\nDB_HOST=localhost");
    mkdirSync(join(dir, "src"));
    writeFileSync(join(dir, "src", "index.js"), 'console.log("Hello world");\n');

    const result = runHygieneCheck(dir, { checkTemplates: false });
    assert.equal(result.passed, true);
    assert.equal(result.errors.length, 0);
    assert.equal(result.checkedFiles, 3);
  });
});

test("forbidden files (.env, id_rsa, .pem) are detected in fixture", () => {
  withTempFixture((dir) => {
    writeFileSync(join(dir, ".env"), "SECRET_TOKEN=supersecret");
    writeFileSync(join(dir, "id_rsa"), "fake-key-data");
    writeFileSync(join(dir, "cert.pem"), "fake-cert-data");

    const result = runHygieneCheck(dir, { checkTemplates: false });
    assert.equal(result.passed, false);
    assert.ok(result.errors.some((e) => e.includes(".env")));
    assert.ok(result.errors.some((e) => e.includes("id_rsa")));
    assert.ok(result.errors.some((e) => e.includes("cert.pem")));
  });
});

test("git conflict markers are detected in fixture", () => {
  withTempFixture((dir) => {
    const conflictedContent = [
      "function test() {",
      "<<<<<<< HEAD",
      "  return 1;",
      "=======",
      "  return 2;",
      ">>>>>>> feature",
      "}",
    ].join("\n");

    writeFileSync(join(dir, "conflict.js"), conflictedContent);

    const result = runHygieneCheck(dir, { checkTemplates: false });
    assert.equal(result.passed, false);
    assert.ok(result.errors.some((e) => e.includes("[Git Conflict Marker]")));
  });
});

test("private key pattern is detected in fixture", () => {
  withTempFixture((dir) => {
    const keyContent =
      "-----BEGIN RSA PRIVATE KEY-----\nMIIEowIBAAKCAQEA...\n-----END RSA PRIVATE KEY-----";
    writeFileSync(join(dir, "leaked_key.txt"), keyContent);

    const result = runHygieneCheck(dir, { checkTemplates: false });
    assert.equal(result.passed, false);
    assert.ok(result.errors.some((e) => e.includes("Private Key Header")));
  });
});

test("unquoted secret values are detected without false positives on ordinary config", () => {
  withTempFixture((dir) => {
    // Normal configuration should pass
    const cleanConfig = [
      "PORT=8080",
      "NODE_ENV=production",
      "DB_NAME=dasi_siheung",
      "API_URL=https://api.example.com/v1",
      "APP_TITLE=Dasi Siheung Service",
    ].join("\n");
    writeFileSync(join(dir, "app-config.txt"), cleanConfig);

    const cleanResult = runHygieneCheck(dir, { checkTemplates: false });
    assert.equal(cleanResult.passed, true);
    assert.equal(cleanResult.errors.length, 0);

    // Unquoted API key should be caught
    const secretConfig = ["PORT=8080", "API_KEY=abcdef1234567890secretkey"].join("\n");
    writeFileSync(join(dir, "secret-config.txt"), secretConfig);

    const secretResult = runHygieneCheck(dir, { checkTemplates: false });
    assert.equal(secretResult.passed, false);
    assert.ok(secretResult.errors.some((e) => e.includes("Generic API Secret Key")));
  });
});

test("missing required collaboration templates causes hygiene check to fail", () => {
  withTempFixture((dir) => {
    mkdirSync(join(dir, ".github", "ISSUE_TEMPLATE"), { recursive: true });
    writeFileSync(join(dir, ".github", "CODEOWNERS"), "# draft\n");
    writeFileSync(join(dir, ".github", "pull_request_template.md"), "# PR\n");
    writeFileSync(join(dir, ".github", "ISSUE_TEMPLATE", "bug_report.yml"), "name: bug\n");
    writeFileSync(join(dir, ".github", "ISSUE_TEMPLATE", "feature_discussion.yml"), "name: feat\n");
    writeFileSync(join(dir, ".github", "ISSUE_TEMPLATE", "policy_decision.yml"), "name: policy\n");
    // Notice: config.yml is deliberately omitted

    const result = runHygieneCheck(dir, { checkTemplates: true });
    assert.equal(result.passed, false);
    assert.ok(
      result.errors.some(
        (e) =>
          e.includes("[Missing Required Template]") &&
          e.includes(".github/ISSUE_TEMPLATE/config.yml"),
      ),
    );
  });
});

test("filenames with spaces and subdirectories are handled safely in fixture", () => {
  withTempFixture((dir) => {
    const subDir = join(dir, "nested folder");
    mkdirSync(subDir);
    writeFileSync(join(subDir, "my document with spaces.md"), "# Document Content\n");

    const result = runHygieneCheck(dir, { checkTemplates: false });
    assert.equal(result.passed, true);
    assert.equal(result.checkedFiles, 1);
  });
});
