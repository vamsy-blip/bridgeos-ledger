import { sha256 } from "./crypto.js";

/** The seed value for the first entry's `prevHash`. */
export const GENESIS = "GENESIS";

/**
 * Deterministic, key-sorted JSON serialization (Dates → ISO 8601) so the same
 * logical payload always hashes identically regardless of key insertion order
 * or serialization environment. This is what makes the chain verifiable.
 */
export function canonical(value: unknown): string {
  return stable(value);
}

function stable(v: unknown): string {
  if (v === null || v === undefined) return "null";
  if (v instanceof Date) return JSON.stringify(v.toISOString());
  const t = typeof v;
  if (t === "number" || t === "boolean" || t === "string") return JSON.stringify(v);
  if (Array.isArray(v)) return "[" + v.map(stable).join(",") + "]";
  if (t === "object") {
    const o = v as Record<string, unknown>;
    const keys = Object.keys(o).sort();
    return "{" + keys.map((k) => JSON.stringify(k) + ":" + stable(o[k])).join(",") + "}";
  }
  return "null";
}

/** hash(n) = sha256( prevHash + "\n" + canonical(payload) ) */
export function computeHash(prevHash: string, payload: unknown): string {
  return sha256(prevHash + "\n" + canonical(payload));
}

/**
 * Compute the link for the next entry given the current chain head hash.
 * Persist the returned `prevHash` and `hash` alongside your `payload`.
 *
 *   const head = await store.headHash();           // or GENESIS if empty
 *   const { prevHash, hash } = linkRow(head, payload);
 *   await store.append({ ...payload, prevHash, hash });
 */
export function linkRow(prevHash: string, payload: unknown): { prevHash: string; hash: string } {
  return { prevHash, hash: computeHash(prevHash, payload) };
}

/** A deterministic signature manifestation over a set of fields (e.g. a Part 11 e-signature digest). */
export function signatureHash(parts: Record<string, unknown>): string {
  return sha256(canonical(parts));
}

export interface ChainEntry {
  /** the canonical payload that was hashed */
  payload: unknown;
  /** the stored hash of the previous entry (or GENESIS for the first) */
  prevHash: string;
  /** the stored hash of this entry */
  hash: string;
}

export type VerifyResult =
  | { ok: true; count: number }
  | { ok: false; count: number; brokenAtIndex: number; reason: string };

/**
 * Verify a contiguous run of entries (in order). Returns the first break.
 *
 * - Full verification: `verifyChain(allEntries)` (seed = GENESIS).
 * - Incremental verification after a checkpoint (O(events-since-checkpoint)):
 *   `verifyChain(entriesAfterCheckpoint, checkpoint.hash, checkpoint.count)`.
 */
export function verifyChain(entries: ChainEntry[], seedPrevHash: string = GENESIS, seedCount = 0): VerifyResult {
  let prev = seedPrevHash;
  for (let i = 0; i < entries.length; i++) {
    const e = entries[i];
    if (e.prevHash !== prev) {
      return { ok: false, count: seedCount + entries.length, brokenAtIndex: i, reason: "broken link: prevHash does not match the previous entry's hash" };
    }
    if (e.hash !== computeHash(prev, e.payload)) {
      return { ok: false, count: seedCount + entries.length, brokenAtIndex: i, reason: "record altered after signing: recomputed hash does not match" };
    }
    prev = e.hash;
  }
  return { ok: true, count: seedCount + entries.length };
}
