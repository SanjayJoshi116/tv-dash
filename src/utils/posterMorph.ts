// The poster that moves from a card into Show Detail's hero during the page transition
// (page-transitions): both carry the view-transition name `show-poster`, and only one element per
// snapshot may (two abort the transition — e.g. the Dashboard shows one show in two sections).
// So the name is given at click time to the clicked link's own poster, and every other morph
// poster loses it, the current page's hero included:
// - card posters carry `data-morph="card"` (PosterThumb `morph`), unnamed until clicked
// - the hero carries `data-morph="hero"` and the name as an inline style; it is keyed by the
//   show, so the next show's hero mounts named again
// The clicked card keeps its name until the next location commits (clearMorphCards, AppLayout):
// by then the old snapshot is taken, and the card is hidden (kept list) or gone.
export const POSTER_MORPH_NAME = 'show-poster'

const setName = (el: HTMLElement, name: string): void => {
  ;(el.style as CSSStyleDeclaration & { viewTransitionName: string }).viewTransitionName = name
}

// Every morph poster loses the name: a show → show move whose old hero must not slide into the
// new one (WatchOrderNav's `[` / `]`; its links get the same through nameMorphSource)
export function clearMorphNames(): void {
  document.querySelectorAll<HTMLElement>('[data-morph]').forEach((el) => setName(el, ''))
}

// Before a plain click on a show link navigates (ShowLink)
export function nameMorphSource(link: Element): void {
  clearMorphNames()
  const poster = link.querySelector<HTMLElement>('[data-morph="card"]')
  if (poster) setName(poster, POSTER_MORPH_NAME)
}

// After a navigation commits: no card keeps the name into the next transition
export function clearMorphCards(): void {
  document.querySelectorAll<HTMLElement>('[data-morph="card"]').forEach((el) => setName(el, ''))
}
