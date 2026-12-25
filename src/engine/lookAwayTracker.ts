/** Head turn, relative to the person's own straight-ahead pose, that counts as turned away */
const AWAY_YAW_DEG = 36;
/** The head must come back inside this angle, so an angle near the limit does not flicker */
const BACK_YAW_DEG = 28;
/** A fully turned head is no longer detected as a face: keep counting this long after it was last seen */
const FACE_LOST_HOLD_MS = 10_000;
const MAX_FRAME_GAP_MS = 3_000;

/**
 * Times how long a person on the live camera has been turned away.
 * It starts only from a face seen turning away: an empty chair or a dark picture never starts it.
 */
export class LookAwayTracker {
  private since: number | null = null;
  private lastSeenAwayAt = 0;
  private lastUpdateAt: number | null = null;

  reset(): void {
    this.since = null;
    this.lastUpdateAt = null;
  }

  /** `yaw` is null when no usable face is visible. Returns seconds turned away. */
  update(now: number, yaw: number | null, neutralYaw = 0): number {
    if (this.lastUpdateAt !== null && now - this.lastUpdateAt > MAX_FRAME_GAP_MS) this.since = null;
    this.lastUpdateAt = now;

    if (yaw === null) {
      if (now - this.lastSeenAwayAt > FACE_LOST_HOLD_MS) this.since = null;
    } else {
      const turn = Math.abs(yaw - neutralYaw);
      if (turn > AWAY_YAW_DEG || (this.since !== null && turn > BACK_YAW_DEG)) {
        this.since ??= now;
        this.lastSeenAwayAt = now;
      } else {
        this.since = null;
      }
    }
    return this.since === null ? 0 : (now - this.since) / 1000;
  }
}
