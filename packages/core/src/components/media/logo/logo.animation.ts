import { flatten } from 'lottie-colorify'
import type { AnimationItem } from 'lottie-web/build/player/lottie_light_html'
import Lottie from 'lottie-web/build/player/lottie_light_html'
import { LogoAnimationData } from './logo.data'

// lottie-web completes animationData in place, so each animation gets its own copy of the cached data.
const flattenedData = new Map<string, unknown>()

const animationDataFor = (color: string) => {
  if (!flattenedData.has(color)) {
    flattenedData.set(color, flatten(color, LogoAnimationData(color)))
  }
  return structuredClone(flattenedData.get(color))
}

export const animate = (el: HTMLElement, color: string, loop = false): AnimationItem => {
  return Lottie.loadAnimation({
    container: el,
    renderer: 'svg',
    loop: loop,
    autoplay: true,
    animationData: animationDataFor(color),
    rendererSettings: {
      viewBoxOnly: true,
      viewBoxSize: '80 80 980 980',
      preserveAspectRatio: 'xMidYMid slice',
    },
  })
}
