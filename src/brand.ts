import brand from '../brand.json'
// Single source for the product name. Run `node scripts/rename.mjs "New Name" new-slug` to rename everywhere user-facing.
export const BRAND = brand as { name: string; slug: string; repo: string; exampleHost: string }
