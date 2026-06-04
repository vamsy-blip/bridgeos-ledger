/**
 * bridgeos-ledger — a tamper-evident, hash-chained append-only audit ledger
 * with checkpointed verification, plus auth primitives. Storage-agnostic,
 * zero runtime dependencies (Node `crypto` only). Extracted from the
 * IRCM Command · BridgeOS governance spine.
 */
export { GENESIS, canonical, computeHash, linkRow, signatureHash, verifyChain } from "./chain.js";
export type { ChainEntry, VerifyResult } from "./chain.js";
export { sha256 } from "./crypto.js";
export { hashPassword, verifyPassword } from "./password.js";
export { nextFailedState, isLockedOut, isSessionExpired } from "./policy.js";
