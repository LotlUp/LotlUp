// A short burst of confetti. Purely decorative: hidden from screen readers and skipped when motion is reduced.
const COLORS = ['--pink', '--sunny', '--lagoon', '--sky', '--grape', '--leaf', '--coral']

export function Celebrate() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-40 overflow-hidden motion-reduce:hidden">
      {Array.from({ length: 48 }, (_, i) => (
        <span key={i} className="absolute -top-4 block animate-confetti rounded-sm" style={{
          left: `${(i * 37) % 100}%`, width: 8 + (i % 3) * 3, height: 12 + (i % 4) * 2,
          background: `var(${COLORS[i % COLORS.length]})`, animationDelay: `${(i % 12) * 0.08}s`,
        }} />
      ))}
    </div>
  )
}
