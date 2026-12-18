import { Doc } from '@/components/Doc'
import { brand } from '@/config/brand'

export const metadata = { title: `Terms · ${brand.appName}` }

export default function Terms() {
  return (
    <Doc title="Terms of use" draft>
      <ul>
        <li>Children under 13 use {brand.appName} only through a profile set up by a parent or guardian.</li>
        <li>Keep your password to yourself. You are responsible for the profiles on your account.</li>
        <li>Coins and items are game rewards. They have no money value and cannot be bought or sold.</li>
        <li>Don’t try to break, overload or misuse the service.</li>
        <li>The service is provided as it is, and may change.</li>
      </ul>
      <p>Publisher name, address, governing law and liability terms still need to be added. Contact: {brand.supportEmail}</p>
    </Doc>
  )
}
