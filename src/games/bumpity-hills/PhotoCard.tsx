import { memo } from 'react'
import { blob, slab } from '../../art/cut.ts'
import { palette } from '../../art/palette.ts'
import { PaperArt } from '../../art/PaperArt.tsx'
import { flat, paper, placed, type Art } from '../../art/sheets.ts'
import { PAINTS, RIVAL_CAR, splatArt, wholeCar } from './art/cars.ts'
import { archArt } from './art/props.ts'
import { PLACES } from './art/places.ts'
import type { Photo } from './saved.ts'
import { FRIENDS } from './sim/sim.ts'
import type { TrackId } from './sim/track.ts'

function picture(id: TrackId, { car, paint, muddy, order }: Photo): Art {
  const c = PLACES[id]
  const friends = order.filter((n) => n > 0)
  return [
    paper(slab(-208, -158, 416, 326, 4), palette.snow, 4),
    flat(slab(-190, -140, 380, 262, 2, 0.004), c.sky[2] ?? palette.haze),
    flat('M-190 -20Q-80 -62 20 -34Q110 -8 190 -44L190 122L-190 122Z', c.vergeLight),
    ...placed(archArt(true), 6, 6, { scale: 0.44 }),
    flat('M-190 22Q0 14 190 22L190 104Q0 96 -190 104Z', c.edge),
    flat('M-190 28Q0 20 190 28L190 98Q0 90 -190 98Z', c.road),
    // First home is on the right, waiting for the others.
    ...friends.flatMap((n, i) => {
      const who = FRIENDS[n - 1] ?? 'duck'
      return placed(wholeCar(RIVAL_CAR[who], palette.snow, who, 'happy'), 122 - i * 122, 46, { scale: 0.46 })
    }),
    ...placed([...wholeCar(car, PAINTS[paint] ?? palette.berry, 'kitten', 'happy'), ...(muddy ? placed(splatArt(c.splat), 0, 0, { scaleX: car === 'teacup' ? 0.7 : 0.9, scaleY: 1 }) : [])], order[0] === 0 ? 34 : -30, 94, { scale: 0.88 }),
    paper(blob([[-26, -168], [24, -172], [28, -150], [-22, -146]]), palette.honey, 1),
  ]
}

/** What Pip's camera saw, about 420 by 330 round 0,0. */
export const PhotoCard = memo(function PhotoCard({ id, photo }: { id: TrackId; photo: Photo }) {
  return (
    <g data-photo={id}>
      <PaperArt art={picture(id, photo)} />
    </g>
  )
})
