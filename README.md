# bridgeos-ledger

**A tamper-evident, hash-chained append-only audit ledger — with checkpointed
verification and battle-tested auth primitives. Storage-agnostic, zero runtime
dependencies (Node `crypto` only).**

Extracted from the governance spine of **IRCM Command · BridgeOS**, a regulated
clinical-research platform (IRB review, FDA safety reporting). The pattern is
generic: any system that needs a provable, inspection-ready record of *who did
what, when* — finance, healthcare, infrastructure, supply chain — can use it.

- **Tamper-evident.** Each entry commits to the previous one
  (`hash = sha256(prevHash + canonical(payload))`). Altering any historical record
  breaks that entry's hash *and* every hash after it.
- **Scales.** Verification is incremental — verify only the entries since the last
  signed **checkpoint**, not the whole chain. `O(events-since-checkpoint)`.
- **Deterministic.** Key-sorted canonical serialization (Dates → ISO) so the same
  logical payload always hashes identically across environments.
- **Storage-agnostic.** You bring persistence (Postgres, SQLite, files, anything);
  the library is pure functions.
- **No runtime dependencies.** Just `node:crypto`.

> Aligned with **21 CFR Part 11 §11.10(e)** (computer-generated, time-stamped audit
> trails) and the integrity expectations of HIPAA and SOX-style controls. Not, by
> itself, a compliance certification — it's the integrity primitive you build on.

## Install

```bash
npm install bridgeos-ledger
```

## Quick start — append & verify

```ts
import { GENESIS, linkRow, verifyChain, type ChainEntry } from "bridgeos-ledger";

// 1. APPEND: link each payload to the current chain head, then persist it.
const store: ChainEntry[] = [];
function append(payload: unknown) {
  const head = store.at(-1)?.hash ?? GENESIS;
  const { prevHash, hash } = linkRow(head, payload);
  store.push({ payload, prevHash, hash }); // ← your DB write goes here
}

append({ at: new Date(), actor: "alice", action: "APPROVE", target: "RM-2291" });
append({ at: new Date(), actor: "bob",   action: "SIGN",    target: "RM-2291" });

// 2. VERIFY: recompute the whole chain.
verifyChain(store); // → { ok: true, count: 2 }

// 3. TAMPER: edit a historical record out-of-band…
store[0] = { ...store[0], payload: { ...store[0].payload as object, actor: "mallory" } };
verifyChain(store); // → { ok: false, brokenAtIndex: 0, reason: "record altered…" }
```

### Scale: checkpoint + incremental verification

```ts
// Persist a checkpoint of the current head so you don't re-verify history each time:
const checkpoint = { hash: store.at(-1)!.hash, count: store.length };

// Later, verify only what's new since the checkpoint:
const since = store.slice(checkpoint.count);
verifyChain(since, checkpoint.hash, checkpoint.count); // O(since.length)
```

> Take a checkpoint only after a **full** `verifyChain` passes — a checkpoint
> trusts the history it covers. For maximum assurance, anchor checkpoint hashes in
> external WORM storage or a timestamping authority.

## Auth primitives

```ts
import { hashPassword, verifyPassword, nextFailedState, isSessionExpired } from "bridgeos-ledger";

const stored = hashPassword("s3cret");          // scrypt; work factor embedded ("N:salt:hash")
verifyPassword("s3cret", stored);               // true (constant-time)

nextFailedState(4);                             // → { failedLogins: 0, locked: true }  (lockout at 5)
isSessionExpired(expiresAt, lastSeenAt, { idleMs: 30 * 60_000 }); // absolute + sliding idle
```

## API

| Export | Purpose |
|---|---|
| `GENESIS` | seed `prevHash` for the first entry |
| `canonical(value)` | deterministic, key-sorted serialization |
| `computeHash(prevHash, payload)` | the chain hash function |
| `linkRow(prevHash, payload)` | `{ prevHash, hash }` for the next entry |
| `signatureHash(parts)` | deterministic e-signature digest |
| `verifyChain(entries, seedPrevHash?, seedCount?)` | full or incremental verification → `VerifyResult` |
| `sha256(s)` | hex digest |
| `hashPassword` / `verifyPassword` | scrypt hashing (cost embedded) |
| `nextFailedState` / `isLockedOut` / `isSessionExpired` | lockout & session-timeout decisions |

## Develop

```bash
npm install
npm test        # vitest
npm run build   # tsc → dist/
```

## Security

We welcome AI-assisted security review (e.g. Claude Mythos / Project Glasswing).
Report vulnerabilities per [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE) © QBridge
