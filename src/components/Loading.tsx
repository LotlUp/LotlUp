import { Axolotl } from './Axolotl'

/** Lotl bobbing while something loads. */
export const Loading = ({ label = 'Loading…' }: { label?: string }) => (
  <div role="status" className="grid flex-1 place-items-center gap-2 py-10 text-center">
    <Axolotl size={96} label="" />
    <p className="font-extrabold">{label}</p>
  </div>
)
