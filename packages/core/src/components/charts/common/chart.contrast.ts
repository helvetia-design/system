/** Contrast a data label needs against the fill it sits on (WCAG 1.4.3). */
export const TEXT_CONTRAST = 4.5

export type RgbColor = [number, number, number]

const HEX = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i
const RGB = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/i
const SRGB = /^color\(\s*srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+%?))?\s*\)$/i

const isOpaque = (alpha: string | undefined): boolean =>
  alpha === undefined || (alpha.endsWith('%') ? parseFloat(alpha) >= 100 : parseFloat(alpha) >= 1)

/**
 * Reads an opaque color as written in hex or as the browser computes it (`rgb()`, `color(srgb …)`).
 * Returns `undefined` for anything else, such as an unresolved `var()` on the server or a translucent color.
 */
export const parseCssColor = (color: string): RgbColor | undefined => {
  const text = color.trim()
  const hex = HEX.exec(text)?.[1]
  if (hex) {
    const short = hex.length <= 4
    const channel = (index: number) =>
      parseInt(short ? hex[index] + hex[index] : hex.slice(index * 2, index * 2 + 2), 16)
    const hasAlpha = hex.length === 4 || hex.length === 8
    return hasAlpha && channel(3) < 255 ? undefined : [channel(0), channel(1), channel(2)]
  }
  const rgb = RGB.exec(text)
  if (rgb) return isOpaque(rgb[4]) ? [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])] : undefined
  const srgb = SRGB.exec(text)
  if (srgb) return isOpaque(srgb[4]) ? [Number(srgb[1]) * 255, Number(srgb[2]) * 255, Number(srgb[3]) * 255] : undefined
  return undefined
}

const getLuminance = (color: RgbColor): number => {
  const [r, g, b] = color.map(channel => {
    const value = channel / 255
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** WCAG contrast ratio of two colors, from 1 to 21. */
export const getContrast = (a: RgbColor, b: RgbColor): number => {
  const [lighter, darker] = [getLuminance(a), getLuminance(b)].sort((x, y) => y - x)
  return (lighter + 0.05) / (darker + 0.05)
}

/**
 * Which of the text colors reads best on `fill`, by its key. Returns `undefined` when a color cannot be read
 * or none reaches `TEXT_CONTRAST`, so the caller keeps the text off the fill.
 */
export const pickTextTone = <T extends string>(fill: string, tones: Record<T, string>): T | undefined => {
  const background = parseCssColor(fill)
  if (!background) return undefined
  let best: T | undefined
  let bestContrast = TEXT_CONTRAST
  for (const tone of Object.keys(tones) as T[]) {
    const text = parseCssColor(tones[tone])
    const contrast = text ? getContrast(background, text) : 0
    if (contrast >= bestContrast) {
      best = tone
      bestContrast = contrast
    }
  }
  return best
}
