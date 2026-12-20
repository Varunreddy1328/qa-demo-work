const strokes = {
  flow: 'M4 3h5v5H4zM15 16h5v5h-5zM4 16h5v5H4zM6.5 8v8M6.5 12h11v4',
  sheet: 'M5 3h10l4 4v14H5z M14 3v5h5 M9 12h6m-6 4h5',
  layers: 'M2 7 12 2 22 7 12 12z M2 12l10 5 10-5M2 17l10 5 10-5',
  report: 'M4 3v17h17 M9 15v-4m5 4V7m5 8v-5',
  cases: 'M4 5h2v2H4zM10 6h10M4 11h2v2H4zM10 12h10M4 17h2v2H4zM10 18h10',
  lab: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  sim: 'M3 14l2-6a3 3 0 0 1 3-2h8a3 3 0 0 1 3 2l2 6v5H3z M5 12h14 M7 16h1m8 0h1 M5 19v2m14-2v2',
  agents:
    'M5 8h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2Z M12 8V4m-2 0h4 M8 13v2m8-2v2 M1 12v4m22-4v4',
  code: 'm7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16',
  check: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M7.8 12l2.8 2.8 5.7-5.7',
  fail: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9l6 6m-6 0 6-6',
  down: 'm6 9 6 6 6-6',
  play: 'm6 4 13 8-13 8Z',
  bug: 'M8 8h8a2 2 0 0 1 2 2v5a6 6 0 0 1-12 0v-5a2 2 0 0 1 2-2Z M9 8V6a3 3 0 0 1 6 0v2M3 6l3 4m15-4-3 4M2 13h4m12 0h4M3 20l3-4m15 4-3-4m-6-3v8',
  download: 'M12 3v12m-5-5 5 5 5-5M3 16v3a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-3',
  inspect:
    'M3 5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z M14 3v18 M6 8h4m-4 4h2',
  close: 'M6 6l12 12M18 6 6 18',
  search: 'M17.5 10.5a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5L21 21',
  copy: 'M9 9h12v12H9zM15 6V3H3v12h3',
  clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
  list: 'M9 5h12M9 12h12M9 19h12M3 5h1m-1 7h1m-1 7h1',
  reset: 'M3 11a9 9 0 1 1 2.7 7M3 4v7h7',
  github:
    'M9 22v-4.1c-3.6.8-4.2-1.6-4.2-1.6-.6-1.5-1.5-1.9-1.5-1.9-1.1-.8.1-.8.1-.8 1.3.1 2 1.4 2 1.4 1.2 2.1 3.4 1.5 4.2 1.2.1-.9.5-1.5.9-1.8-3.2-.4-6.5-1.6-6.5-7a5.4 5.4 0 0 1 1.5-3.8 5.1 5.1 0 0 1 .1-3.7s1.2-.4 4 1.5a14 14 0 0 1 7.2 0C19.6-.5 20.8 0 20.8 0a5.1 5.1 0 0 1 .1 3.7 5.4 5.4 0 0 1 1.5 3.8c0 5.4-3.3 6.6-6.5 7 .5.5 1 1.4 1 2.7V22',
}
export const icon = (name, size = 18) =>
  `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="${name === 'play' ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${strokes[name]}"/></svg>`

// The stack mirrors the four groups of live assertions. Each edge has its own result colour.
export function stack(states) {
  const colors = ['#61ffcc', '#4ddcfd', '#9e90fc', '#659afa'].map((c, i) => (states[i] ? c : '#ff7d82'))
  const plate = 'M143 5Q150 1 157 5L267 58Q278 64 267 70L157 124Q150 128 143 124L33 70Q22 64 33 58Z'
  const grid = Array.from(
    { length: 13 },
    (_, i) => `<path d="M${i * 17 - 56} 0l270 135M${i * 17 + 152} 0l-270 135"/>`,
  ).join('')
  const traces = Array.from({ length: 18 }, (_, i) => {
    const x = i % 2 ? 1 : -1,
      y = 50 + ((i * 39) % 145),
      dx = 70 + ((i * 19) % 101)
    return `<g transform="translate(150 ${y}) scale(${x} 1)" stroke="${colors[i % 4]}" opacity="${0.17 + (i % 4) * 0.055}"><path d="M0 0l${dx} ${dx / 2}h45l44 22h70"/><circle cx="${dx + 45}" cy="${dx / 2}" r="2" fill="${colors[i % 4]}"/></g>`
  }).join('')
  return `<svg class="stack" viewBox="-66 -8 432 262" fill="none" aria-hidden="true">
 <defs><filter id="bloom" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="10"/></filter>
 <clipPath id="tile"><path d="${plate}"/></clipPath>
 ${colors.map((c, i) => `<linearGradient id="g${i}" x2="0.9" y2="0.6"><stop stop-color="${c}" stop-opacity=".44"/><stop offset=".6" stop-color="${c}" stop-opacity=".05"/><stop offset="1" stop-color="${c}" stop-opacity=".36"/></linearGradient>`).join('')}
 </defs>
 <g stroke-width=".8">${traces}</g>
 <g opacity=".38" stroke-dasharray="3 4" stroke="#98dfd6"><path d="M28 24v164M272 24v164M150 -15v280M88 11v215M212 11v215"/></g>
 ${[3, 2, 1, 0]
   .map(
     (i) => `<g transform="translate(0 ${10 + i * 34})" stroke="${colors[i]}">
 <path d="${plate}" stroke-width="7" filter="url(#bloom)" opacity=".44"/>
 <path d="${plate}" transform="translate(0 7)" fill="#0a1720" stroke-opacity=".7"/>
 <path d="M28 64v7M272 64v7M150 126v7" stroke-width="2"/>
 <path d="${plate}" fill="${i ? '#101c2b' : '#0e332d'}" fill-opacity=".9"/>
 <path d="${plate}" fill="url(#g${i})" stroke-width="1.8"/>
 <g clip-path="url(#tile)" stroke-width=".5" opacity=".27">${grid}</g>
 <path d="${plate}" transform="translate(17 7) scale(.887)" stroke-dasharray="2 4" opacity=".6"/>
 <path d="M53 80l82 40M165 120l82-40" stroke-width="2" stroke-linecap="round" opacity=".95"/>
 <g fill="${colors[i]}"><circle cx="150" cy="126" r="2.4"/><circle cx="269" cy="64" r="3"/><circle cx="31" cy="64" r="3"/></g>
 </g>`,
   )
   .join('')}
 <g transform="translate(150 74) scale(1 .62) rotate(-12)" stroke="${colors[0]}" stroke-width="4"><path d="M0-48 Q15-36 45-33 V-10 Q45 27 0 50 Q-45 27-45-10V-33Q-15-36 0-48Z" fill="#113b35"/><path d="${states.every(Boolean) ? 'M-20-3l14 16 28-32' : 'M-15-16l30 32m0-32-30 32'}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" stroke="${states.every(Boolean) ? '#91ffe0' : '#ff9393'}"/></g>
 <g class="scanner" transform="translate(0 10)"><path d="${plate}" stroke="#b6ffe6" stroke-width="2"/></g>
 </svg>`
}
