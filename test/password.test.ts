import { describe, it, expect } from "vitest";
import { hashPassword, verifyPassword } from "../src/password.js";

describe("password hashing", () => {
  it("verifies the correct password", () => {
    const stored = hashPassword("correct horse");
    expect(verifyPassword("correct horse", stored)).toBe(true);
  });
  it("rejects the wrong password", () => {
    expect(verifyPassword("wrong", hashPassword("correct horse"))).toBe(false);
  });
  it("rejects malformed/empty stored hashes", () => {
    expect(verifyPassword("x", null)).toBe(false);
    expect(verifyPassword("x", "")).toBe(false);
    expect(verifyPassword("x", "no-colon")).toBe(false);
  });
  it("uses a random salt (two hashes of the same password differ)", () => {
    expect(hashPassword("same")).not.toBe(hashPassword("same"));
  });
  it("embeds the work factor in the stored format", () => {
    expect(hashPassword("x").split(":").length).toBe(3);
  });
});
