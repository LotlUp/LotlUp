'use client'
import { useLayoutEffect, useState } from 'react'

/** A form's "working…" flag. Next keeps hidden pages alive, so it is cleared on the way out: otherwise coming back
 *  finds the button still disabled. */
export function useBusy() {
  const [busy, setBusy] = useState(false)
  useLayoutEffect(() => () => setBusy(false), [])
  return [busy, setBusy] as const
}
