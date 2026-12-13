import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { readFileSync, writeFileSync } from 'node:fs'
import { Shape } from '../src/components/Canvas'
import { DEFAULTS } from '../src/data'
import { KINDS } from '../src/components/MemoryPanel'
const rgb = JSON.parse(readFileSync('public/index.json', 'utf8')).meta.paletteRgb
const sheet = <svg xmlns="http://www.w3.org/2000/svg" width="1100" height="910" viewBox="0 0 1100 910">
  <rect width="1100" height="910" fill="#f3f0e8" />
  <text x="32" y="42" fontFamily="Georgia" fontSize="26" fill="#242521">RETRACE / Illustrated memory studies</text>
  <text x="32" y="68" fontFamily="Arial" fontSize="12" fill="#606058">Search-box proportions · 32px icons · wide and narrow human figures</text>
  {KINDS.map(({kind,label},i) => {
    const x=32+(i%4)*267, y=94+Math.floor(i/4)*221
    const d=DEFAULTS[kind], scale=Math.min(224/(d.w*400),152/(d.h*300))
    const w=d.w*400*scale, h=d.h*300*scale
    return <g key={kind}>
      <rect x={x} y={y} width="240" height="201" fill="#faf8f3" stroke="#c7c5bb" />
      <svg x={x+(240-w)/2} y={y+12+(152-h)/2} width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
        <Shape e={{kind,x:w/800,y:h/600,w:w/400,h:h/300,color:['person','house','car'].includes(kind)?'red':undefined}} rgb={rgb}/>
      </svg>
      <text x={x+12} y={y+186} fontFamily="Arial" fontSize="13" fill="#242521">{label}</text>
      <svg x={x+190} y={y+164} width="36" height="28" viewBox="0 0 400 300"><Shape e={{kind,x:.5,y:.5,w:.85,h:.9}} rgb={rgb}/></svg>
    </g>
  })}
  <g transform="translate(833 536)">
    <rect width="240" height="201" fill="#faf8f3" stroke="#c7c5bb" />
    <rect x="12" y="20" width="150" height="95" fill="none" stroke="#c7c5bb" strokeDasharray="3 3"/>
    <Shape e={{kind:'person',x:87/400,y:67.5/300,w:150/400,h:95/300,color:'blue'}} rgb={rgb}/>
    <rect x="188" y="20" width="28" height="144" fill="none" stroke="#c7c5bb" strokeDasharray="3 3"/>
    <Shape e={{kind:'person',x:202/400,y:92/300,w:28/400,h:144/300}} rgb={rgb}/>
    <text x="12" y="186" fontFamily="Arial" fontSize="13" fill="#242521">People / aspect ratios</text>
  </g>
  <text x="32" y="790" fontFamily="Georgia" fontSize="20" fill="#242521">A few details, carefully remembered.</text>
  <text x="32" y="816" fontFamily="Arial" fontSize="12" fill="#606058">Thin ink contours, natural fills and clear silhouettes. Original search boxes are preserved.</text>
</svg>
writeFileSync('preview/shapes.svg',renderToStaticMarkup(sheet))
writeFileSync('preview/shapes.html',`<!doctype html><html><body style="margin:0">${renderToStaticMarkup(sheet)}</body></html>`)
console.log('Wrote preview/shapes.svg and preview/shapes.html')
