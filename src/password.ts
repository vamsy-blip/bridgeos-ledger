import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

// Password hashing (scrypt). Stored as "N:salt:hash" so the work factor travels
// with the hash and can be raised later without breaking existing credentials.

const N = 1 << 17; // 131072
const R = 8;
const P = 1;
const KEYLEN = 64;
const MAXMEM = 256 * 1024 * 1024;

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, KEYLEN, { N, r: R, p: P, maxmem: MAXMEM }).toString("hex");
  return `${N}:${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string | null | undefined): boolean {
  if (!stored) return false;
  const parts = stored.split(":");
  let n = N;
  let salt: string;
  let hash: string;
  if (parts.length === 3) {
    n = parseInt(parts[0], 10) || N;
    [, salt, hash] = parts;
  } else if (parts.length === 2) {
    n = 16384; // legacy "salt:hash"
    [salt, hash] = parts;
  } else {
    return false;
  }
  if (!salt || !hash) return false;
  const ref = Buffer.from(hash, "hex");
  const test = scryptSync(password, salt, ref.length || KEYLEN, { N: n, r: R, p: P, maxmem: MAXMEM });
  return ref.length === test.length && timingSafeEqual(ref, test);
}
