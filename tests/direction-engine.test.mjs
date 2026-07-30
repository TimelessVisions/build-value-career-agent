import assert from "node:assert/strict";
import test from "node:test";
import { buildDirection } from "../src/direction-engine.js";

test("builds a tailored direction and rejects an empty concept", () => {
  const result = buildDirection({ concept: "  A city wakes.  ", tone: "uncanny", format: "45" });
  assert.equal(result.concept, "A city wakes.");
  assert.match(result.visual, /impossible continuity/);
  assert.match(result.production, /45 seconds/);
  assert.throws(() => buildDirection({ concept: " ", tone: "electric", format: "15" }), /rough concept/);
});
