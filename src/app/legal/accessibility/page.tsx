import { Doc } from '@/components/Doc'
import { brand } from '@/config/brand'

export const metadata = { title: `Accessibility · ${brand.appName}` }

export default function Accessibility() {
  return (
    <Doc title="Accessibility">
      <p>We want every learner to be able to use {brand.appName}.</p>
      <h2>What works today</h2>
      <ul>
        <li>Lessons can be played with a keyboard: keys 1 to 4 pick an answer, and Tab and Enter work everywhere.</li>
        <li>Words and questions can be read aloud by your device. Younger learners also hear whether they were right.</li>
        <li>Controls have text labels, and right or wrong is shown with words and symbols, not only color.</li>
        <li>Light and dark themes follow your choice, and animations calm down when your device asks for less motion.</li>
      </ul>
      <h2>What we have not checked yet</h2>
      <p>There has been no formal accessibility audit and no full test with a screen reader. Questions that start with a sound need hearing, and picture questions need sight.</p>
      <h2>Tell us</h2>
      <p>If something gets in your way, write to {brand.supportEmail}.</p>
    </Doc>
  )
}
