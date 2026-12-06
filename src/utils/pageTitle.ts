// A leaf module (no route imports): e2e imports APP_NAME, and normalizePath is used by the shell
// and the routes. The title itself comes from the page table: routes/pageTitle.ts (pageTitleFor).

export const APP_NAME = 'TV Dashboard'

// Route-lookup form of a pathname: trailing slashes stripped ('/' for the root) and lowercased —
// react-router matches case-insensitively, so /Stats renders Statistics and must be titled so.
export function normalizePath(pathname: string): string {
  return pathname.replace(/\/+$/, '').toLowerCase() || '/'
}
