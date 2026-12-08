/**
 * Scrolls to the top. Newer Chrome returns a Promise from scrollTo that rejects if the
 * scroll is interrupted (e.g. by a tap); swallow that so it never surfaces as an error.
 */
export function scrollToTop(): void {
  try {
    const r = window.scrollTo(0, 0) as unknown;
    if (r && typeof (r as Promise<void>).catch === 'function') (r as Promise<void>).catch(() => undefined);
  } catch {
    /* ignore */
  }
}
