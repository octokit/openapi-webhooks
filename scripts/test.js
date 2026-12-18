import { readdirSync, readFileSync } from "node:fs";
import assert from "node:assert/strict";

const VERIFY_FOLDERS = ["cache", "packages/openapi-webhooks/generated"];

console.log("Verifying folders: %j", VERIFY_FOLDERS);
const files = VERIFY_FOLDERS.map((folder) =>
  readdirSync(folder)
    .filter((file) => file.endsWith(".json"))
    .map((file) => `${folder}/${file}`),
).flat();

const errors = [];
for (const file of files) {
  try {
    JSON.parse(readFileSync(file, "utf-8"));
  } catch (error) {
    errors.push({ file, error });
  }
}

if (errors.length > 0) {
  for (const error of errors) {
    console.log(`${error.file}: ${error.error.message}`);
  }
  process.exit(1);
} else {
  console.log("✅ No errors found");
}

const schema = JSON.parse(
  readFileSync(
    "packages/openapi-webhooks/generated/api.github.com.json",
    "utf-8",
  ),
);
const transitionTypes = readFileSync(
  "packages/openapi-webhooks-types-transition/types.ts",
  "utf-8",
);
const referencedKeys = [
  ...transitionTypes.matchAll(/WebhookEventDefinition<"([^"]+)">/g),
].map((match) => match[1]);
assert.deepEqual(
  new Set(referencedKeys),
  new Set(Object.keys(schema.webhooks)),
);

for (const action of ["added", "removed"]) {
  const key = `issue-relates-to-${action}`;
  const typeName = `IssueRelatesToRelatesTo${action === "added" ? "Added" : "Removed"}Event`;
  assert.match(
    transitionTypes,
    new RegExp(
      `export type ${typeName} =\\s*WebhookEventDefinition<"${key}">;`,
    ),
  );
}
assert.match(
  transitionTypes,
  /export type IssueRelatesToEvent =\s*\| WebhookEventDefinition<"issue-relates-to-added">\s*\| WebhookEventDefinition<"issue-relates-to-removed">;/,
);
assert.match(
  transitionTypes,
  /issue_relates_to:\s*\| WebhookEventDefinition<"issue-relates-to-added">\s*\| WebhookEventDefinition<"issue-relates-to-removed">;/,
);
