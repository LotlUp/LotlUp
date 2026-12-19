// Drawn here rather than emoji, so the navigation looks the same on every device.
const PATHS = {
  learn: 'M3 11l9-8 9 8M5 10v10h14V10M10 20v-6h4v6',
  words: 'M4 19V5a2 2 0 012-2h14v16H6a2 2 0 00-2 2zM8 8h8M8 12h5',
  events: 'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5M9 15l2 2 4-4',
  league: 'M7 4h10v5a5 5 0 01-10 0zM7 6H4v1a4 4 0 004 4M17 6h3v1a4 4 0 01-4 4M12 14v4M8 21h8M9 18h6',
  shop: 'M5 8h14l-1 13H6zM9 10V6a3 3 0 016 0v4',
  me: 'M12 21a9 9 0 100-18 9 9 0 000 18zM8.5 14a4.5 4.5 0 007 0M9 9.5h.01M15 9.5h.01',
}
export type NavName = keyof typeof PATHS

export const NavIcon = ({ name }: { name: NavName }) => (
  <svg viewBox="0 0 24 24" className="size-6" aria-hidden fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d={PATHS[name]} /></svg>
)
