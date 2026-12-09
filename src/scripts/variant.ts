// Which site design this visitor is on. The Cloudflare worker (cloudflare-worker/worker.js) sets window.md_variant
// to 'new' | 'old' on every HTML page. This code only ever ships in the NEW design, so with no worker in front
// (netlify.app preview, local dev) it is 'new'. The old site sends nothing, so a lead row WITHOUT md_variant is old.
export const getVariant = (): 'new' | 'old' => ((window as any).md_variant === 'old' ? 'old' : 'new');

/** The group this visitor was ASSIGNED to by the worker (sticky, even on pinned pages). Report on this one. */
export const getGroup = (): 'new' | 'old' => ((window as any).md_group === 'old' ? 'old' : (window as any).md_group === 'new' ? 'new' : getVariant());
