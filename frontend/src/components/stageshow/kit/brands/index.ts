// Wayfare copy of the Stageshow kit: the brand-logo registry is left empty
// (no third-party marks are shown in the app, and its artwork loaded through
// a bundler pattern Next does not use).
export type BrandAsset = {
  name: string
  category: 'Payments' | 'Banks' | 'Apps' | 'Crypto'
  light: string
  dark: string
  tileArtwork?: string
  tileBackground?: string
  proportion: number
  scale: number
}

export const brandMarks: Record<string, BrandAsset> = {}

export type BrandName = string
