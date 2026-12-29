// Fixed, authored SVG fragments only. Text equivalents stay beside each figure.
const line=(d,dash='')=>`<path d="${d}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-dasharray="${dash||'none'}"/>`;
const label=(x,y,t)=>`<text x="${x}" y="${y}" text-anchor="middle" fill="currentColor" font-size="13" font-weight="600">${t}</text>`;
const box=(x,y,t,w=74,active=false)=>`<rect x="${x-w/2}" y="${y-15}" width="${w}" height="30" rx="8" stroke="currentColor" fill="${active?'var(--ink-wash)':'var(--panel)'}"/>`+label(x,y+5,t);
const chain=(a,b,c)=>box(43,56,a)+line('M80 56h17l-5 -5m5 5-5 5')+box(140,56,b,78,true)+line('M179 56h18l-5 -5m5 5-5 5')+box(237,56,c);
const drawings={
  values:box(56,56,'1,250',76)+line('M94 56h32V27h39m-39 29v29h39')+box(216,27,'1,250',93)+box(216,85,'1,500',93,true)+label(215,59,'+ 250'),
  arc:box(64,30,'Controller',94)+box(220,30,'Service',84)+box(144,88,'Closure',84,true)+line('M111 30h65l-6 -5m6 5-6 5M220 45v43h-32l6 -5m-6 5 6 5M102 88H64V47l-5 6m5 -6 5 6'),
  state:chain('Tap','State','View'),
  actors:box(47,32,'A · 100')+box(231,32,'A · 20',76,true)+line('M84 32h109','4 4')+label(138,22,'await')+line('M139 37v26')+box(139,80,'B spends 80',108),
  http:box(53,56,'Request',84)+line('M95 56h34V28h38m-38 28v28h38')+box(220,28,'200 · OK',98,true)+box(220,84,'503 · Retry?',105),
  outbox:chain('Save','Send','Receipt')+line('M140 71v21H43V72l-5 6m5 -6 5 6','4 3')+label(190,96,'same ID'),
  boundaries:box(140,27,'Repository',108,true)+line('M60 69V55h160v14M140 55V43l-5 6m5 -6 5 6')+box(60,85,'Fake',90)+box(220,85,'Network',90),
  security:line('M140 7l44 16v29q0 34-44 53-44-19-44-53V23Z')+line('M126 48V38a14 14 0 0 1 28 0v10')+box(140,60,'Key',50,true),
  testing:chain('Fixture','Failure','Assert'),
  performance:line('M15 88H264M195 14v82','4 3')+label(195,12,'deadline')+box(66,42,'Input',76)+box(145,74,'Render',94,true)+line('M104 42h41v16'),
  lead:chain('Intent','Ledger','Receipt')+line('M237 71v19H43V71','3 4')+label(138,106,'Reconcile')
};
export function lessonArt(id){
  return Object.hasOwn(drawings,id)?`<svg class="lesson-art" viewBox="0 0 280 112" aria-hidden="true" focusable="false" stroke-linejoin="round" stroke-linecap="round">${drawings[id]}</svg>`:'';
}

// Overlapping editor panes, kept separate from the factual module figures.
export const swiftMark=`<svg viewBox="0 0 200 140" class="lesson-art" aria-hidden="true">
  <g transform="rotate(10 127 61)">
    <rect x="76" y="15" width="109" height="94" rx="16" fill="var(--ink-wash)" stroke="currentColor" stroke-width="1.6"/>
    <path d="M96 35h34m8 0h23m-61 15h53m-12 16h23m-25 15h13" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>
  </g>
  <g transform="rotate(-8 78 80)">
    <rect x="13" y="31" width="119" height="96" rx="16" fill="#db542b" stroke="#95351e" stroke-width="1.4"/>
    <path d="M13 53h119" stroke="#9c3519"/>
    <path d="M28 42h1m8 0h1m8 0h1" stroke="#fff0dd" stroke-width="5" stroke-linecap="round"/>
    <path d="M51 75 36 89l15 13m43-27 15 14-15 13M79 68l-13 41" stroke="white" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
  </g>
</svg>`;
