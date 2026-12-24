export function welcome(){
 return `<section class="welcome">
  <div class="welcome-copy">
   <div class="welcome-kicker"><span></span> SLIDE ATELIER / STUDIO</div>
   <h1>让每个想法<br>成为精彩演示</h1>
   <p>从一句话开始，规划内容、选择视觉风格，创作属于你的 AI 演示。</p>
   <button class="welcome-start" data-action="start">开始创作 <span aria-hidden="true">→</span></button>
  </div>
  <div class="welcome-art" aria-hidden="true">
   <svg viewBox="0 0 560 460" xmlns="http://www.w3.org/2000/svg">
    <defs>
     <pattern id="atelier-grid" width="28" height="28" patternUnits="userSpaceOnUse"><path d="M28 0H0V28" fill="none" stroke="#cbd8c2" stroke-opacity=".22" stroke-width="1"/></pattern>
     <linearGradient id="atelier-sheet" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fffdf0"/><stop offset="1" stop-color="#dce8d2"/></linearGradient>
     <linearGradient id="atelier-disc" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f6b17c"/><stop offset="1" stop-color="#d66d50"/></linearGradient>
    </defs>
    <rect width="560" height="460" rx="20" fill="url(#atelier-grid)"/>
    <circle cx="290" cy="219" r="165" fill="none" stroke="#98b197" stroke-opacity=".35"/>
    <circle cx="290" cy="219" r="135" fill="none" stroke="#98b197" stroke-opacity=".25" stroke-dasharray="3 7"/>
    <g class="art-layer art-back">
     <path d="M104 174L338 104 475 178 241 249Z" fill="#618773" stroke="#a0b79d"/>
     <path d="M104 174v10l137 75 234-71v-10l-234 71Z" fill="#476c59"/>
    </g>
    <g class="art-layer art-mid">
     <path d="M88 139L325 68 469 146 231 218Z" fill="#a7bb91" stroke="#d3ddbc"/>
     <path d="M88 139v10l143 78 238-72v-9l-238 72Z" fill="#829c76"/>
    </g>
    <g class="art-layer art-front">
     <path d="M79 101L320 29 470 110 230 183Z" fill="url(#atelier-sheet)" stroke="#fff9df" stroke-width="2"/>
     <path d="M79 101v10l151 82 240-73v-10l-240 73Z" fill="#c8d9bd"/>
     <g transform="matrix(1,-.3,1.35,.73,104,103)">
      <path d="M12 12h70" stroke="#416753" stroke-width="3"/>
      <path d="M12 25h104M12 34h83" stroke="#698672" stroke-width="3" stroke-linecap="round"/>
      <path d="M13 57h78M13 65h58" stroke="#9aab90" stroke-width="2" stroke-linecap="round"/>
      <circle cx="167" cy="39" r="24" fill="url(#atelier-disc)"/>
      <path d="M167 15v48M143 39h48" stroke="#f7c294" stroke-width="1" opacity=".7"/>
     </g>
    </g>
    <g class="art-spark" fill="#f0c77e"><path d="M457 48l3 10 10 3-10 3-3 10-3-10-10-3 10-3Z"/><circle cx="487" cy="84" r="3"/><circle cx="67" cy="193" r="4"/></g>
    <path d="M111 318h338" stroke="#adc1a5" stroke-opacity=".5"/>
    <g fill="#d5e1ca" font-family="system-ui,sans-serif" font-size="11" letter-spacing="2">
     <text x="111" y="343">01 / BRIEF</text><text x="239" y="343">02 / DESIGN</text><text x="369" y="343">03 / DECK</text>
    </g>
   </svg>
  </div>
 </section>`;
}
