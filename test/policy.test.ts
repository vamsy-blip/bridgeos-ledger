import { describe, it, expect } from "vitest";
import { nextFailedState, isLockedOut, isSessionExpired } from "../src/policy.js";

const NOW = 1_700_000_000_000;
const min = 60_000;

describe("nextFailedState", () => {
  it("counts and locks at the threshold (default 5)", () => {
    expect(nextFailedState(0)).toEqual({ failedLogins: 1, locked: false });
    expect(nextFailedState(3)).toEqual({ failedLogins: 4, locked: false });
    expect(nextFailedState(4)).toEqual({ failedLogins: 0, locked: true });
  });
  it("honours a custom threshold", () => {
    expect(nextFailedState(2, 3)).toEqual({ failedLogins: 0, locked: true });
  });
});

describe("isLockedOut", () => {
  it("respects the lockout window", () => {
    expect(isLockedOut(new Date(NOW + 10 * min), NOW)).toBe(true);
    expect(isLockedOut(new Date(NOW - 10 * min), NOW)).toBe(false);
    expect(isLockedOut(null, NOW)).toBe(false);
  });
});

describe("isSessionExpired", () => {
  it("flags absolute expiry", () => {
    expect(isSessionExpired(new Date(NOW - min), new Date(NOW), { now: NOW })).toBe(true);
  });
  it("flags idle expiry", () => {
    expect(isSessionExpired(new Date(NOW + 60 * min), new Date(NOW - 61 * min), { now: NOW, idleMs: 60 * min })).toBe(true);
  });
  it("passes an active session", () => {
    expect(isSessionExpired(new Date(NOW + 60 * min), new Date(NOW - min), { now: NOW })).toBe(false);
  });
});
