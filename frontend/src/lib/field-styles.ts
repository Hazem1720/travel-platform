// The filled "tile" look of form fields on paper (DESIGN.md, Inputs): one
// definition instead of a copy in every form (GEN-17, F46).

/** Full-size field: 44px tall. */
export const FIELD_TILE =
  "h-11 rounded-xl border-transparent bg-muted px-4 font-semibold shadow-none dark:bg-muted";

/** Compact field inside cards and panels: 44px on phones, 40px from sm up (F24). */
export const FIELD_TILE_COMPACT =
  "h-11 rounded-xl border-transparent bg-muted px-3 font-semibold shadow-none sm:h-10 dark:bg-muted";
