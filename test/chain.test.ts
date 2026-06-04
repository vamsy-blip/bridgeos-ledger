import { describe, it, expect } from "vitest";
import { linkRow, verifyChain, GENESIS, canonical, type ChainEntry } from "../src/chain.js";

function build(payloads: unknown[]): ChainEntry[] {
  let prev = GENESIS;
  return payloads.map((payload) => {
    const { hash } = linkRow(prev, payload);
    const entry: ChainEntry = { payload, prevHash: prev, hash };
    prev = hash;
    return entry;
  });
}

describe("canonical serialization", () => {
  it("is independent of key insertion order", () => {
    expect(canonical({ a: 1, b: 2 })).toBe(canonical({ b: 2, a: 1 }));
  });
  it("renders Dates as ISO 8601", () => {
    expect(canonical({ at: new Date("2026-01-01T00:00:00Z") })).toContain("2026-01-01T00:00:00.000Z");
  });
});

describe("verifyChain", () => {
  it("verifies a well-formed chain", () => {
    expect(verifyChain(build([{ a: 1 }, { a: 2 }, { a: 3 }]))).toEqual({ ok: true, count: 3 });
  });

  it("verifies an empty chain", () => {
    expect(verifyChain([])).toEqual({ ok: true, count: 0 });
  });

  it("detects an altered record and reports the index", () => {
    const c = build([{ a: 1 }, { a: 2 }, { a: 3 }]);
    c[1] = { ...c[1], payload: { a: 99 } }; // edit contents, keep stored hash
    const r = verifyChain(c);
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.brokenAtIndex).toBe(1);
      expect(r.reason).toMatch(/altered/);
    }
  });

  it("detects a broken prevHash link", () => {
    const c = build([{ a: 1 }, { a: 2 }]);
    c[1] = { ...c[1], prevHash: "deadbeef" };
    const r = verifyChain(c);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.brokenAtIndex).toBe(1);
  });

  it("supports incremental verification from a checkpoint", () => {
    const all = build([{ a: 1 }, { a: 2 }, { a: 3 }, { a: 4 }]);
    // checkpoint after index 1: seed with all[1].hash and a base count of 2
    const since = all.slice(2);
    expect(verifyChain(since, all[1].hash, 2)).toEqual({ ok: true, count: 4 });
  });
});
