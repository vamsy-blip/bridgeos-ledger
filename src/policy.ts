// Pure auth-policy decisions: brute-force lockout and session timeouts.
// Keep these out of your I/O layer so they are trivially unit-testable.

/** Decide the next failed-login state. Locks (and resets the counter) at `maxFailed`. */
export function nextFailedState(current: number, maxFailed = 5): { failedLogins: number; locked: boolean } {
  const next = current + 1;
  const locked = next >= maxFailed;
  return { failedLogins: locked ? 0 : next, locked };
}

/** True if a `lockedUntil` timestamp is still in the future. */
export function isLockedOut(lockedUntil: Date | null | undefined, now: number = Date.now()): boolean {
  return !!lockedUntil && lockedUntil.getTime() > now;
}

/**
 * True if a session is invalid by either the absolute timeout (`expiresAt`) or
 * the sliding idle timeout (`idleMs` since `lastSeenAt`).
 */
export function isSessionExpired(
  expiresAt: Date,
  lastSeenAt: Date,
  opts: { idleMs?: number; now?: number } = {},
): boolean {
  const now = opts.now ?? Date.now();
  const idleMs = opts.idleMs ?? 60 * 60 * 1000; // 60 min default
  return expiresAt.getTime() < now || now - lastSeenAt.getTime() > idleMs;
}
