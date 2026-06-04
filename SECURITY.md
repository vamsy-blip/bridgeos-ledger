# Security Policy

`bridgeos-ledger` is an integrity primitive used in regulated, safety-relevant
systems. We take security reports seriously and welcome AI-assisted review
(e.g. Claude Mythos / Project Glasswing).

## Reporting a vulnerability

Please report privately to **security@qbridge.ai** — do not open a public issue
for an exploitable vulnerability. Include a description, affected version, and a
reproduction if possible. We aim to acknowledge within 3 business days.

## Supported versions

| Version | Supported |
|---|---|
| 0.x | ✅ (pre-1.0; latest minor) |

## Scope & design notes

- The library is **storage-agnostic**: it does not read or write your database,
  network, or filesystem. It processes only the payloads you pass in.
- It has **no runtime dependencies** beyond Node's built-in `crypto`, minimizing
  supply-chain surface.
- Integrity is only as strong as where checkpoint/head hashes are anchored —
  for high assurance, anchor them in append-only/WORM storage or a timestamping
  authority outside the primary database.
