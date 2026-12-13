export type Cls = 'sky' | 'tree' | 'building' | 'mountain' | 'water' | 'grass' | 'road' | 'sand' | 'indoor'
export type Kind = 'person' | 'car' | 'tree' | 'house' | 'building' | 'mountain' | 'water' | 'sky' | 'grass' | 'road' | 'sand'
export type ColorName =
  | 'red' | 'orange' | 'yellow' | 'green' | 'blue' | 'purple' | 'pink' | 'brown' | 'black' | 'white' | 'gray'
export type Lab = [number, number, number]

/** Centre-based box, all values 0-1 of the image. */
export interface Box { x: number; y: number; w: number; h: number }
export interface DetectedPerson extends Box { color?: ColorName; lab?: Lab }

export interface Attrs {
  env: 'indoor' | 'outdoor'
  background: string
  peopleBucket: string
  hasWater: boolean
  hasMountain: boolean
  hasTrees: boolean
  hasBuildings: boolean
  bw: boolean
}
export type AttrKey = keyof Attrs

export interface Photo {
  id: string
  w: number
  h: number
  bw: boolean
  /** per class: COLS*ROWS digits 0-9, row-major, coverage in tenths-ish (digit/9) */
  grid: Partial<Record<Cls, string>>
  cover: Partial<Record<Cls, number>>
  people: DetectedPerson[]
  cars: Box[]
  colors: { building?: ColorName; buildingLab?: Lab }
  attrs: Attrs
  credit: { title: string; author: string; license: string; url: string }
  src: string
}

export interface Meta { cols: number; rows: number; palette: Record<ColorName, Lab>; paletteRgb: Record<ColorName, [number, number, number]> }
export interface Archive { meta: Meta; photos: Photo[] }

/** Something the user placed on the canvas. */
export interface Element extends Box {
  id: string
  kind: Kind
  color?: ColorName
  confidence: number // 0-1
  /** from a sentence: 'free' = where it was is unknown, 'x' = only left/right/middle is known. Dragging clears it. */
  pos?: 'free' | 'x'
}
/** An answer to a question, e.g. env = outdoor. */
export interface Detail { key: AttrKey; value: string | boolean; confidence: number }

export interface Memory {
  elements: Element[]
  details: Detail[]
  /** part ids switched off by the user (recovery) */
  ignored: string[]
}

/** One scored piece of evidence for one photo. */
export interface Part { id: string; label: string; s: number; weight: number; confidence: number }
export interface Scored { photo: Photo; score: number; parts: Part[] }

export interface ScoreOptions { mode?: 'mean' | 'product'; useConfidence?: boolean }
