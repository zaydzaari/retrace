import { newElement, spawnX } from '../data'
import type { ColorName, Detail, Element, Kind } from './types'

/**
 * Turns a spoken or typed memory ("me and my mother at the beach, she wore red, a tree on the left")
 * into canvas elements. Simple keyword rules, English and Japanese, no AI service: it runs offline
 * and the user sees and can correct everything it understood on the canvas.
 */

const PERSON_EN = ['me', 'i', 'myself', 'mother', 'mom', 'mum', 'mama', 'father', 'dad', 'papa', 'grandmother', 'grandma', 'granny',
  'grandfather', 'grandpa', 'sister', 'brother', 'son', 'daughter', 'wife', 'husband', 'friend', 'baby', 'child', 'kid', 'girl',
  'boy', 'man', 'woman', 'person', 'aunt', 'uncle', 'cousin', 'grandson', 'granddaughter', 'teacher', 'lady', 'guy']
const PAIR_EN = ['parents', 'grandparents', 'couple', 'twins']
const PLURAL_EN: Record<string, string> = { people: 'person', children: 'child', kids: 'kid', friends: 'friend', girls: 'girl', boys: 'boy', men: 'man', women: 'woman', sisters: 'sister', brothers: 'brother', babies: 'baby', cousins: 'cousin' }
const PERSON_JA = ['おばあちゃん', 'おじいちゃん', 'お母さん', 'お父さん', 'おかあさん', 'おとうさん', '祖母', '祖父', '母', '父', '私', 'わたし', '僕', 'ぼく',
  '息子', '娘', '兄', '姉', '弟', '妹', '友達', '友だち', '赤ちゃん', '子供', '子ども', '妻', '夫', '孫', '先生', 'ママ', 'パパ']
const PAIR_JA = ['両親', '祖父母', '夫婦']

const SCENE: [Kind, string[], string[]][] = [
  ['tree', ['tree', 'trees', 'forest', 'woods', 'cherry blossom', 'cherry blossoms', 'sakura'], ['木', '森', '桜', '林']],
  ['house', ['house', 'home', 'our house', 'cottage'], ['家', 'いえ']],
  ['building', ['building', 'buildings', 'city', 'temple', 'shrine', 'school', 'station', 'shop', 'store', 'church', 'tower'], ['建物', 'ビル', '寺', '神社', '学校', '駅', '店', '街']],
  ['mountain', ['mountain', 'mountains', 'hill', 'hills'], ['山', '丘']],
  ['water', ['sea', 'ocean', 'water', 'lake', 'river', 'beach', 'harbour', 'harbor', 'port', 'pool'], ['海', '川', '湖', '水', '港', '浜', 'プール']],
  ['sand', ['sand', 'beach', 'sandy'], ['砂', '浜', 'ビーチ']],
  ['sky', ['sky', 'clouds', 'cloud', 'sunset'], ['空', '雲', '夕日']],
  ['grass', ['grass', 'field', 'lawn', 'park', 'meadow', 'garden'], ['草', '芝', '公園', '庭', '野原', '田んぼ']],
  ['road', ['road', 'street', 'path', 'sidewalk'], ['道', '道路', '通り']],
  ['car', ['car', 'truck', 'van'], ['車', 'くるま']],
]
const COLOR: [ColorName, string[], string[]][] = [
  ['red', ['red'], ['赤']], ['orange', ['orange'], ['オレンジ', '橙']], ['yellow', ['yellow'], ['黄']],
  ['green', ['green'], ['緑']], ['blue', ['blue', 'navy'], ['青', '紺']], ['purple', ['purple', 'violet'], ['紫']],
  ['pink', ['pink'], ['ピンク', '桃色']], ['brown', ['brown', 'beige'], ['茶']], ['black', ['black'], ['黒']],
  ['white', ['white'], ['白']], ['gray', ['gray', 'grey'], ['灰', 'グレー']],
]
const NUM: Record<string, number> = { no: 0, zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8 }
// Japanese people counters stand on their own: 三人 = three people
const JA_COUNT: Record<string, number> = { '一人': 1, 'ひとり': 1, '二人': 2, 'ふたり': 2, '三人': 3, '四人': 4, '五人': 5, '六人': 6, '七人': 7, '八人': 8 }
// words that contain a misleading shorter word: 赤ちゃん (baby) is not red (赤), 家族 (family) is not a house (家)
const MASK = ['家族', '家の中']
const OBJECT: Kind[] = ['tree', 'house', 'building', 'car']
const NEG = /\b(no|without|not any|not a)\s+(\w+\s+)?$/
const LEFT = ['left', '左'], RIGHT = ['right', '右'], MIDDLE = ['middle', 'centre', 'center', '真ん中', '中央']
const UNSURE = ['i think', 'maybe', 'probably', 'not sure', 'perhaps', 'might', 'たぶん', '多分', 'かも', '気がする']
const SURE = ['definitely', 'for sure', 'i am sure', "i'm sure", 'clearly', 'certainly', '絶対', '確か', 'はっきり']
const PRONOUN = ['she', 'he', 'her', 'his', 'they', 'wore', 'wearing', 'dressed', '彼女', '彼']
// "I think" is how sure someone is, not a person in the photo
const NOT_PERSON = ['i think', 'i remember', 'i believe', 'i guess', 'i know', "i'm sure", 'i am sure', "i'm not sure", 'i am not sure']
// the same relative mentioned twice is one person ("me and my mother ... my mother wore red")
const SAME: string[][] = [
  ['me', 'i', 'myself', '私', 'わたし', '僕', 'ぼく'], ['mother', 'mom', 'mum', 'mama', '母', 'お母さん', 'おかあさん', 'ママ'],
  ['father', 'dad', 'papa', '父', 'お父さん', 'おとうさん', 'パパ'], ['grandmother', 'grandma', 'granny', '祖母', 'おばあちゃん'],
  ['grandfather', 'grandpa', '祖父', 'おじいちゃん'], ['wife', '妻'], ['husband', '夫'], ['sister'], ['brother'], ['son', '息子'], ['daughter', '娘'],
  ['aunt'], ['uncle'], ['teacher', '先生'], ['兄'], ['姉'], ['弟'], ['妹'],
]
const who = (w: string) => SAME.findIndex(g => g.includes(w))
const INDOOR = ['inside', 'indoors', 'living room', 'kitchen', 'bedroom', 'room', 'restaurant', '室内', '部屋', '家の中', '居間', '台所']

type Hit = { at: number; word: string }
const isJa = (w: string) => /[^\x00-\x7f]/.test(w)
/** All positions of a word: English on word boundaries, Japanese as substrings. */
function find(text: string, words: string[]): Hit[] {
  const out: Hit[] = []
  for (const w of words) {
    const re = isJa(w) ? new RegExp(w, 'g') : new RegExp(`\\b${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'g')
    for (const m of text.matchAll(re)) out.push({ at: m.index!, word: w })
  }
  // a longer word wins over a shorter one at the same place ("grandmother" over "mother", "お母さん" over "母")
  return out.sort((a, b) => a.at - b.at || b.word.length - a.word.length)
    .filter((h, i, all) => !all.some((o, j) => j !== i && o.at <= h.at && o.at + o.word.length >= h.at + h.word.length && o.word.length > h.word.length))
}
const has = (text: string, words: string[]) => find(text, words).length > 0

export interface Described { elements: Element[]; details: Detail[]; understood: string[] }

export function describe(input: string): Described {
  let text = ` ${input.toLowerCase().replace(/black[- ]and[- ]white|b&w|白黒|モノクロ/g, ' bwphoto ')} `
  const details: Detail[] = []
  if (text.includes('bwphoto')) details.push({ key: 'bw', value: true, confidence: 0.9 })
  if (has(text, INDOOR)) details.push({ key: 'env', value: 'indoor', confidence: 0.8 })
  else if (find(text, SCENE.flatMap(s => [...s[1], ...s[2]])).length) details.push({ key: 'env', value: 'outdoor', confidence: 0.7 })
  text = text.replace(/bwphoto/g, ' ')

  const people: Element[] = [], scenery: Element[] = []
  const named = new Map<number, Element>()
  const clauses = text.split(/[,.;!?、。！？\n]| and | with | next to | while /)
  for (const raw of clauses) {
    const clause = NOT_PERSON.reduce((c, w) => c.replaceAll(w, ' '.repeat(w.length)), raw)
    const conf = has(raw, UNSURE) ? 0.4 : has(raw, SURE) ? 1 : 0.8
    const pos = has(clause, LEFT) ? 0.22 : has(clause, RIGHT) ? 0.78 : has(clause, MIDDLE) ? 0.5 : undefined
    const here: { el: Element; at: number }[] = []

    // people: "two people", "my parents", "me", "母"
    const jaCount = find(clause, Object.keys(JA_COUNT)).map(h => ({ ...h, n: JA_COUNT[h.word] }))
      .concat([...clause.matchAll(/([0-9]{1,2})人/g)].map(m => ({ at: m.index!, word: m[0], n: Math.min(12, +m[1]) })))
    const counted = jaCount.concat(find(clause, Object.keys(NUM)).map(h => ({ ...h, n: NUM[h.word] })))
      .concat([...clause.matchAll(/\b([0-9]{1,2})\b/g)].map(m => ({ at: m.index!, word: m[1], n: Math.min(12, +m[1]) })))
    const plural = find(clause, Object.keys(PLURAL_EN))
    const pairs = find(clause, [...PAIR_EN, ...PAIR_JA])
    const inside = (h: Hit, spans: Hit[]) => spans.some(s => s.at <= h.at && h.at + h.word.length <= s.at + s.word.length && s !== h)
    // 祖父母 (grandparents) is one pair, not 祖父 + 母 as well
    const singles = find(clause, [...PERSON_EN, ...PERSON_JA]).filter(h => !inside(h, pairs))
    const spans = [...singles, ...pairs, ...find(clause, MASK)]
    const add = (at: number, word?: string) => {
      const g = word ? who(word) : -1
      const known = g >= 0 ? named.get(g) : undefined
      if (known) { if (!here.some(t => t.el === known)) here.push({ el: known, at }); return }
      const el: Element = { ...newElement('person', spawnX('person', people.length)), confidence: conf, pos: 'free' }
      people.push(el)
      here.push({ el, at })
      if (g >= 0) named.set(g, el)
    }
    if (jaCount.length || (counted.length && (plural.length || singles.length))) for (let i = 0; i < counted[0].n; i++) add(counted[0].at)
    else {
      for (const h of singles) add(h.at, h.word)
      for (const h of pairs) { add(h.at); add(h.at) }
      if (!singles.length && !pairs.length && plural.length) { add(plural[0].at); add(plural[0].at) }
    }

    // scenery
    for (const [kind, en, ja] of SCENE) {
      // skip words inside other words (家 in 家族) and negated ones ("no trees", "without a car")
      const h = find(clause, [...en, ...ja]).find(x => !inside(x, spans) && !NEG.test(clause.slice(0, x.at)))
      if (!h) continue
      const same = scenery.filter(s => s.kind === kind)
      // a second tree or house is new only when it is somewhere else ("a tree on the left and a tree on the right")
      const another = OBJECT.includes(kind) && pos !== undefined && same.length > 0 && same.every(s => s.pos === 'x' && Math.abs(s.x - pos) > 0.2)
      if ((same.length && !another) || (kind === 'house' && scenery.some(s => s.kind === 'building'))) continue
      const el: Element = { ...newElement(kind, kind === 'tree' || kind === 'house' || kind === 'car' || kind === 'building' ? spawnX(kind, 0) : 0.5), confidence: conf, pos: 'free' }
      scenery.push(el)
      here.push({ el, at: h.at })
    }

    // colour: goes to the nearest person (or house/car) in this clause, else to the last person mentioned
    for (const c of find(clause, COLOR.flatMap(c => [...c[1], ...c[2]])).filter(c => !inside(c, spans))) {
      const name = COLOR.find(x => x[1].includes(c.word) || x[2].includes(c.word))![0]
      const targets = here.filter(t => t.el.kind === 'person' || t.el.kind === 'house' || t.el.kind === 'car')
      const near = targets.sort((a, b) => Math.abs(a.at - c.at) - Math.abs(b.at - c.at))[0]?.el
        ?? (has(clause, PRONOUN) || !here.length ? people[people.length - 1] : undefined)
      if (near && !near.color) { near.color = name; near.confidence = Math.min(near.confidence, conf) }
    }

    // position: "on the left" moves what this clause is about, or the last person for "she was on the left"
    if (pos !== undefined) {
      const wide = (k: Kind) => k === 'sky' || k === 'water' || k === 'sand' || k === 'grass' || k === 'road'
      const els = here.length ? here.map(t => t.el) : people.slice(-1)
      const objects = els.filter(el => !wide(el.kind))
      objects.forEach((el, i) => { el.x = Math.min(0.9, Math.max(0.1, pos + (i - (objects.length - 1) / 2) * 0.12)); el.pos = 'x' })
      // sea, sky, grass... "on the left" becomes the left part of the picture
      for (const el of els.filter(el => wide(el.kind))) {
        if (pos !== 0.5) el.w = Math.min(el.w, 0.45)
        el.x = Math.min(1 - el.w / 2, Math.max(el.w / 2, pos))
        el.pos = 'x'
      }
    }
  }

  const elements = [...scenery, ...people]
  const understood = [
    ...(people.length ? [`${people.length} ${people.length === 1 ? 'person' : 'people'}`] : []),
    ...people.filter(p => p.color).map(p => `${p.color} clothing`),
    ...scenery.map(s => (s.color ? `${s.color} ${s.kind}` : s.kind)),
    ...details.filter(d => d.key === 'bw').map(() => 'black and white'),
    ...details.filter(d => d.key === 'env' && d.value === 'indoor').map(() => 'indoors'),
  ]
  return { elements, details, understood }
}
