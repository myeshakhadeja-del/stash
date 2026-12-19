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

const { addDays, isDate, localDate } = await import("./dates");
const { quickItem } = await import("./quick");

const valid = {
  title: "  Wifi  ",
  category: "Codes",
  content: " 1234 ",
  tags: ["home"],
  bucket: "Unsorted",
  due_on: null,
};

test("valid input is trimmed and returned", () => {
  assert.deepEqual(parseItemInput(valid), {
    title: "Wifi",
    category: "Codes",
    content: " 1234 ",
    tags: ["home"],
    bucket: "Unsorted",
    due_on: null,
  });
});

test("unknown bucket and impossible dates are rejected", () => {
  assert.throws(() => parseItemInput({ ...valid, bucket: "Work" }), /bucket/);
  assert.throws(() => parseItemInput({ ...valid, due_on: "2026-02-31" }), /date/);
  assert.throws(() => parseItemInput({ ...valid, due_on: "tomorrow" }), /date/);
  assert.equal(parseItemInput({ ...valid, due_on: "2026-12-24" }).due_on, "2026-12-24");
});

test("dates roll over months and years", () => {
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(addDays("2026-03-01", -1), "2026-02-28");
  assert.equal(localDate(new Date(2026, 0, 5)), "2026-01-05");
  assert.equal(isDate("2026-13-01"), false);
});

test("a quick dump becomes an item without asking for anything", () => {
  assert.deepEqual(quickItem("  buy milk ", "x"), {
    title: "buy milk",
    category: "Notes",
    content: "",
    tags: [],
    bucket: "Unsorted",
    due_on: null,
  });
  const note = quickItem("Essay ideas\n- one\n- two", "x");
  assert.equal(note.title, "Essay ideas");
  assert.equal(note.content, "Essay ideas\n- one\n- two");
  const link = quickItem("https://www.example.com/a?b=1", "x");
  assert.deepEqual([link.title, link.category, link.content], ["example.com", "Links", "https://www.example.com/a?b=1"]);
  assert.equal(quickItem("", "Screenshot").title, "Screenshot");
  // Every quick item must pass the same validation as the full form.
  assert.doesNotThrow(() => parseItemInput(quickItem("a".repeat(500), "x")));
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
