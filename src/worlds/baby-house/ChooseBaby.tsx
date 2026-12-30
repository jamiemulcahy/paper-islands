import { memo, useState } from 'react'
import { blob, disc } from '../../art/cut.ts'
import { mix, palette } from '../../art/palette.ts'
import { Paper } from '../../art/Paper.tsx'
import { Halo } from '../../art/scenery.tsx'
import { SoundButton, StartButton } from '../../core/frame.tsx'
import { BLEED } from '../../core/geometry.ts'
import { Guide } from '../../core/guide.tsx'
import { HintHand, useHint } from '../../core/hints.tsx'
import { Stage } from '../../core/stage.tsx'
import { Tap } from '../../core/tap.tsx'
import { lines } from './lines.ts'
import { Baby, type Arms, type Mood } from './shared/Baby.tsx'
import { useAfter, useFeeling } from './shared/feeling.ts'
import { keep, LOOKS } from './shared/saved.ts'

const placeOf = (i: number) => ({ x: 450 + (i % 3) * 420, y: i < 3 ? 470 : 880 })
/** No two are doing the same thing. */
const DOING: readonly { mood: Mood; arms: Arms }[] = [{ mood: 'happy', arms: 'out' }, { mood: 'calm', arms: 'down' }, { mood: 'raspberry', arms: 'down' }, { mood: 'yawn', arms: 'out' }, { mood: 'happy', arms: 'up' }, { mood: 'surprise', arms: 'down' }]

/** Six babies on a picnic blanket. The one she touches is hers, until she wants another. */
export function ChooseBaby({ onChosen }: { onChosen(): void }) {
  const [chosen, setChosen] = useState<number | null>(null)
  const hint = useHint(chosen === null ? 'choose' : null, lines.choose)
  const baby = useFeeling('happy')
  useAfter(chosen !== null, 1500, onChosen)
  return (
    <>
      <Stage backdrop={<Picnic />}>
        {LOOKS.map((look, i) => {
          const { x, y } = placeOf(i)
          const mine = chosen === i
          return (
            <g key={i} transform={`translate(${x} ${y})`} className="fade" style={{ opacity: chosen === null || mine ? 1 : 0.3 }}>
              <g className="fade" style={{ opacity: mine || hint.phase === 'glow' ? 1 : 0 }}>
                <Halo x={0} y={-150} r={210} strength={1.5} />
              </g>
              <Tap
                label={`Baby ${i + 1}`}
                disabled={chosen !== null}
                hit={{ x: -190, y: -345, width: 380, height: 370 }}
                onTap={() => {
                  setChosen(i)
                  keep({ look: i })
                  baby.feel('giggle', { ms: 1500, sound: 'giggle', move: 'bounce' })
                }}
              >
                <g transform="scale(0.8)">
                  <Baby
                    look={look}
                    under="vest"
                    mood={mine ? baby.mood : (DOING[i]?.mood ?? 'calm')}
                    arms={mine ? 'up' : (DOING[i]?.arms ?? 'down')}
                    bounces={mine ? baby.bounces : 0}
                    outfit={{ bottom: { style: 'frills', tint: i } }}
                  />
                </g>
              </Tap>
            </g>
          )
        })}
        <Guide x={150} y={640} scale={0.95} hint={hint} pose={chosen !== null ? 'happy' : hint.phase === 'show' ? 'point' : 'watch'} hops={chosen === null ? 0 : 1} />
        <HintHand hint={hint} from={{ x: placeOf(1).x + 20, y: placeOf(1).y - 170 }} />
      </Stage>
      <StartButton />
      <SoundButton />
    </>
  )
}

const Picnic = memo(function Picnic() {
  const grass = mix('moss', 'honey', 0.22)
  const cloth = mix('berry', 'snow', 0.62)
  const check = mix('berry', 'snow', 0.42)
  return (
    <g>
      <rect {...BLEED} fill={grass} />
      <path d={Array.from({ length: 90 }, (_, i) => { const [x, y] = [-600 + ((i * 367) % 2800), -700 + ((i * 541) % 2400)]; return `M${x} ${y}L${x + 6} ${y - 26}L${x + 12} ${y}ZM${x + 16} ${y}L${x + 26} ${y - 20}L${x + 28} ${y}Z` }).join('')} fill={mix(grass, 'pine', 0.25)} />
      <Paper d={blob([[196, 96], [860, 70], [1540, 100], [1570, 520], [1540, 960], [860, 984], [190, 956], [166, 520]])} fill={cloth} lift={6} />
      <path d={[330, 610, 890, 1170, 1450].map((x) => `M${x - 28} 92L${x + 28} 92L${x + 28} 966L${x - 28} 966Z`).join('') + [230, 500, 770].map((y) => `M186 ${y - 28}L1550 ${y - 28}L1550 ${y + 28}L186 ${y + 28}Z`).join('')} fill={check} opacity={0.4} />
      {[[90, 860], [70, 330], [1586, 420]].map(([x = 0, y = 0], i) => (
        <g key={y}>
          <path d={[0, 1, 2, 3, 4].map((n) => disc(x + Math.cos(n * 1.257) * 20, y + Math.sin(n * 1.257) * 20, 15, n + i)).join('')} fill={i % 2 ? palette.honey : palette.snow} />
          <path d={disc(x, y, 11, 3)} fill={palette.ginger} />
        </g>
      ))}
    </g>
  )
})
