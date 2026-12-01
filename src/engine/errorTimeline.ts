export const BUCKET_MS = 5000;

/**
 * Errors per 5-second bucket of active time. Bucket i covers [5000i, 5000(i+1)) ms.
 * There are floor(durationMs / 5000) + 1 buckets, empty trailing ones included, so a
 * zero-duration session gives [0].
 * An error time outside [0, durationMs] cannot occur. If one did, it would be put in the
 * nearest bucket, so the buckets always sum to the error count.
 */
export function errorTimeline(errorAtMs: readonly (number | null)[], durationMs: number): number[] {
  const duration = durationMs > 0 ? durationMs : 0;
  const buckets: number[] = new Array<number>(Math.floor(duration / BUCKET_MS) + 1).fill(0);
  const last = buckets.length - 1;
  for (const at of errorAtMs) {
    if (at === null) continue;
    const raw = Math.floor(at / BUCKET_MS);
    const index = raw > 0 ? Math.min(raw, last) : 0;
    buckets[index] = (buckets[index] ?? 0) + 1;
  }
  return buckets;
}
