import assert from "node:assert/strict";
// @ts-expect-error registerHooks exists in Node 26 but not in the installed @types/node 20
import { registerHooks } from "node:module";
import test from "node:test";

// Node cannot resolve the extensionless "./types" import inside validate.ts (tsc and Next can),
// so retry unresolved specifiers with ".ts" before loading it.
registerHooks({
  resolve(specifier: string, context: unknown, next: (s: string, c: unknown) => unknown) {
    try {
      return next(specifier, context);
    } catch {
      return next(specifier + ".ts", context);
    }
  },
});
const { parseItemInput } = await import("./validate");

const valid = { title: "  Wifi  ", category: "Codes", content: " 1234 ", tags: ["home"] };

test("valid input is trimmed and returned", () => {
  assert.deepEqual(parseItemInput(valid), {
    title: "Wifi",
    category: "Codes",
    content: " 1234 ",
    tags: ["home"],
  });
});

test("missing or blank title is rejected", () => {
  assert.throws(() => parseItemInput({ ...valid, title: "   " }), /Title is required/);
  assert.throws(() => parseItemInput({ ...valid, title: undefined }), /Title is required/);
});

test("title over 200 characters is rejected", () => {
  assert.throws(() => parseItemInput({ ...valid, title: "a".repeat(201) }), /200/);
});

test("unknown category is rejected", () => {
  assert.throws(() => parseItemInput({ ...valid, category: "Secrets" }), /category/);
});

test("tags are trimmed, de-duplicated and empty ones dropped", () => {
  const { tags } = parseItemInput({ ...valid, tags: [" bank ", "bank", "", "  ", "card"] });
  assert.deepEqual(tags, ["bank", "card"]);
});

test("too many or too long tags are rejected", () => {
  const many = Array.from({ length: 21 }, (_, i) => `t${i}`);
  assert.throws(() => parseItemInput({ ...valid, tags: many }), /20 tags/);
  assert.throws(() => parseItemInput({ ...valid, tags: ["x".repeat(41)] }), /40 characters/);
});

test("non-object input is rejected", () => {
  assert.throws(() => parseItemInput(null), /Invalid item/);
});
