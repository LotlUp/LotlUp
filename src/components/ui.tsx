import type { ComponentProps, ReactNode } from 'react'

export function Button({ variant = 'primary', className = '', ...props }: ComponentProps<'button'> & { variant?: 'primary' | 'secondary' | 'success' }) {
  const look = {
    primary: 'bg-primary text-on-primary',
    success: 'bg-success text-on-success',
    secondary: 'bg-surface text-text border-2 border-border',
  }[variant]
  return (
    <button
      {...props}
      className={`raised min-h-12 rounded-2xl px-5 font-extrabold uppercase tracking-wide disabled:cursor-not-allowed disabled:bg-locked-bg disabled:text-text-muted disabled:border-transparent ${look} ${className}`}
    />
  )
}

export function ProgressBar({ value, max, label }: { value: number; max: number; label: string }) {
  const pct = max ? Math.min(100, (value / max) * 100) : 0
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value} className="h-3 w-full overflow-hidden rounded-full bg-track">
      <div className="h-full rounded-full bg-primary transition-[width] duration-500" style={{ width: `${pct}%` }} />
    </div>
  )
}

export const Check = ({ className = '' }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
)
export const XIcon = ({ className = '' }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
)
export const Flame = ({ className = '' }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden fill="currentColor"><path d="M12 2c1 4 5 5.5 5 11a5 5 0 01-10 0c0-2.5 1.2-4 2.5-5 0 2 1 3 2 3 0-3-1.5-5.5.5-9z" /></svg>
)

export function Screen({ children, className = '', wide = false }: { children: ReactNode; className?: string; wide?: boolean }) {
  return <main className={`mx-auto w-full ${wide ? 'max-w-[45rem]' : 'max-w-xl'} flex-1 px-4 py-6 ${className}`}>{children}</main>
}

/** Error/incorrect banner: crimson only as a filled strip and icon disc (never thin lines), always with an icon and a label. */
export function Alert({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div role="alert" className="overflow-hidden rounded-xl bg-surface">
      <div className="h-2 bg-danger" />
      <div className="flex gap-3 p-4">
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-danger text-on-danger"><XIcon className="size-4" /></span>
        <div><p className="font-semibold">{title}</p>{children && <div className="text-text-muted">{children}</div>}</div>
      </div>
    </div>
  )
}

/** Something couldn't load: say so plainly and offer another go. */
export function LoadError({ title, message, onRetry }: { title: string; message: string; onRetry: () => void }) {
  return (
    <div className="space-y-3">
      <Alert title={title}>{message}</Alert>
      <Button className="w-full" onClick={onRetry}>Try again</Button>
    </div>
  )
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-3xl border-2 border-border/30 bg-surface p-4 shadow-card ${className}`}>{children}</section>
}
export const linkButton = 'raised grid min-h-12 place-items-center rounded-2xl px-5 text-center font-extrabold uppercase tracking-wide'

/** A drawn coin: the emoji is missing on older devices. */
export const Coin = () => (
  <svg viewBox="0 0 24 24" className="inline-block size-[1.15em] align-[-0.2em]" aria-hidden>
    <circle cx="12" cy="12" r="11" fill="var(--sunny)" stroke="var(--coral)" strokeWidth="2" /><path d="M12 6.5l1.6 3.4 3.7.4-2.8 2.5.8 3.7-3.3-1.9-3.3 1.9.8-3.7-2.8-2.5 3.7-.4z" fill="var(--surface)" />
  </svg>
)
