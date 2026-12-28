import { SnowFoot } from '../../art/scenery.tsx'
import { useStore } from '../../core/index.ts'
import { HeapRow, Holes, Hull, Inner, Runners, Settled, SNOW_AT } from './art/Sleigh.tsx'
import { rebuild } from './logic.ts'
import { savedSleigh } from './saved.ts'

/** So the barn knows not to show another one inside. */
export const kept = { isOut: () => savedSleigh.get().finished !== null, subscribe: savedSleigh.subscribe }

/** Her sleigh, packed, standing by the barn. Drawn on 0,0, about 240 wide. */
export default function Keepsake() {
  const { finished } = useStore(savedSleigh)
  if (!finished) return null
  const [first, second, last] = rebuild(finished)
  return (
    <g data-keepsake="pack-the-sleigh">
      <g transform={`translate(10 0) scale(0.225) translate(-780 ${-SNOW_AT})`}>
        <Runners />
        <Inner />
        {first && <HeapRow load={first} row={0} />}
        {second && <HeapRow load={second} row={1} />}
        <Hull />
        {last && (
          <>
            <Holes load={last} />
            <Settled load={last} />
          </>
        )}
      </g>
      <g transform="translate(12 4)">
        <SnowFoot width={190} />
      </g>
    </g>
  )
}
