import { blob, disc } from './cut.ts'
import { mix, palette } from './palette.ts'
import { Pip } from './Pip.tsx'
import { Hill, Pine } from './scenery.tsx'

/** The Home Screen icon: Pip in the snow at dusk. Run `npm run icons` after changing it. Opaque and square: iPadOS rounds the corners. */
export function Icon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="100%" height="100%">
      <rect width={512} height={512} fill={mix('night', 'dusk', 0.35)} />
      <Hill points={[[-40, 190], [140, 150], [330, 200], [560, 150]]} fill={mix('dusk', 'night', 0.12)} />
      <g fill={palette.snow}>
        <path d={disc(250, 240, 236, 3, 0.02)} opacity={0.14} />
        <path d={disc(250, 240, 186, 5, 0.02)} opacity={0.2} />
      </g>
      <Pine x={62} y={420} scale={1.05} seed={3} />
      <Pine x={468} y={400} scale={0.85} seed={5} />
      <Hill points={[[-40, 420], [120, 384], [280, 400], [560, 372]]} fill={palette.snow} />
      <Pip x={244} y={446} scale={1.95} />
      <path d={blob([[-30, 470], [100, 440], [230, 452], [380, 436], [550, 456], [560, 560], [-40, 560]])} fill="#ffffff" />
    </svg>
  )
}
