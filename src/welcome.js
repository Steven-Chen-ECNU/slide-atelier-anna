// Original SVG illustration. The wave is deterministic and requires no assets.
function waveBars(){
 return Array.from({length:84},(_,i)=>{
  const x=12+i*14, envelope=.32+.68*Math.sin(Math.PI*i/83)**2;
  const h=Math.round((22+58*Math.abs(Math.sin(i*.43)))*envelope);
  return `<rect class="wave-bar" x="${x}" y="${300-h/2}" width="4" height="${h}" rx="2" style="--delay:${(-i*.085).toFixed(2)}s;--speed:${(2.6+(i%5)*.18).toFixed(2)}s"/>`;
 }).join('');
}
export function welcome(){
 return `<section class="welcome">
  <svg class="welcome-wave" viewBox="0 0 1200 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
   <defs><linearGradient id="wave-ink"><stop stop-color="#8ab8a2" stop-opacity=".1"/><stop offset=".45" stop-color="#92c5aa"/><stop offset=".75" stop-color="#e8b279"/><stop offset="1" stop-color="#a5c5a4"/></linearGradient></defs>
   <g fill="url(#wave-ink)">${waveBars()}</g>
  </svg>
  <div class="welcome-copy">
   <div class="welcome-kicker"><span></span> SLIDE ATELIER / STUDIO</div>
   <h1>让每个想法<br>成为精彩演示</h1>
   <p>从一句话开始，规划内容、选择视觉风格，创作属于你的 AI 演示。</p>
   <button class="welcome-start" data-action="start">开始创作 <span aria-hidden="true">→</span></button>
  </div>
  <div class="welcome-art" aria-hidden="true">
   <div class="art-parallax">
   <svg viewBox="0 0 560 460" xmlns="http://www.w3.org/2000/svg">
    <defs>
     <pattern id="atelier-grid" width="26" height="26" patternUnits="userSpaceOnUse"><path d="M26 0H0V26" fill="none" stroke="#c5d9bc" stroke-opacity=".19"/></pattern>
     <linearGradient id="atelier-paper" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fffbea"/><stop offset="1" stop-color="#dbe7ce"/></linearGradient>
     <linearGradient id="atelier-glow"><stop stop-color="#ffc27e"/><stop offset="1" stop-color="#d76c4e"/></linearGradient>
    </defs>
    <rect x="20" y="18" width="520" height="410" rx="18" fill="url(#atelier-grid)" opacity=".65"/>
    <g class="orbit-lines" fill="none" stroke="#a9c5a9" stroke-opacity=".48">
     <ellipse cx="282" cy="218" rx="235" ry="134" transform="rotate(-23 282 218)" stroke-dasharray="4 9"/>
     <ellipse cx="282" cy="218" rx="201" ry="166" transform="rotate(24 282 218)" stroke-opacity=".3"/>
    </g>
    <g class="slide-layer layer-three">
     <g transform="translate(132 166) rotate(-12 155 90)">
      <rect y="8" width="306" height="172" rx="7" fill="#557760"/>
      <rect width="306" height="172" rx="7" fill="#92ab83" stroke="#b5c8a4"/>
      <path d="M20 145h266" stroke="#4e7057" stroke-width="2"/>
     </g>
    </g>
    <g class="slide-layer layer-two">
     <g transform="translate(108 119) rotate(-12 155 90)">
      <rect y="7" width="306" height="172" rx="7" fill="#6f8e6b"/>
      <rect width="306" height="172" rx="7" fill="#b8cda5" stroke="#d4e1c4"/>
      <path d="M20 28h90M20 40h58M20 145h266" stroke="#688666" stroke-width="2" stroke-linecap="round"/>
     </g>
    </g>
    <g class="slide-layer layer-one">
     <g transform="translate(84 71) rotate(-12 155 90)">
      <rect y="7" width="306" height="172" rx="7" fill="#a7bea0"/>
      <rect width="306" height="172" rx="7" fill="url(#atelier-paper)" stroke="#fffbe4" stroke-width="2"/>
      <path d="M20 24h51" stroke="#427058" stroke-width="3"/>
      <path d="M20 49h115M20 61h91" stroke="#305845" stroke-width="5" stroke-linecap="round"/>
      <path d="M20 83h92M20 94h67" stroke="#789273" stroke-width="2.5" stroke-linecap="round"/>
      <circle cx="224" cy="77" r="36" fill="url(#atelier-glow)"/>
      <path d="M224 41v36h36" fill="none" stroke="#f9d2a1" stroke-width="2"/>
      <path d="M20 142h266" stroke="#a5b49a"/>
      <g fill="#52745c"><rect x="20" y="151" width="38" height="3" rx="1.5"/><rect x="269" y="151" width="17" height="3" rx="1.5"/></g>
     </g>
    </g>
    <g class="art-spark" fill="#f1bd7f"><path d="M445 49l3 10 10 3-10 3-3 10-3-10-10-3 10-3Z"/><circle cx="475" cy="103" r="3"/><circle cx="64" cy="208" r="4"/></g>
    <path d="M110 345h339" stroke="#a9c5a9" stroke-opacity=".65"/>
    <g fill="#d5e1ca" font-family="system-ui,sans-serif" font-size="11" letter-spacing="2">
     <text x="110" y="369">01 / BRIEF</text><text x="235" y="369">02 / DESIGN</text><text x="370" y="369">03 / DECK</text>
    </g>
   </svg>
   </div>
  </div>
 </section>`;
}
export function bindWelcomeMotion(){
 const hero=document.querySelector('.welcome');
 if(!hero||matchMedia('(prefers-reduced-motion: reduce)').matches||!matchMedia('(pointer: fine)').matches)return;
 const art=hero.querySelector('.art-parallax');
 let frame=0,x=0,y=0;
 const update=()=>{frame=0;art.style.setProperty('--px',x+'px');art.style.setProperty('--py',y+'px');};
 const queue=()=>{if(!frame)frame=requestAnimationFrame(update);};
 hero.addEventListener('pointermove',e=>{
  const r=hero.getBoundingClientRect();x=((e.clientX-r.left)/r.width-.5)*18;y=((e.clientY-r.top)/r.height-.5)*12;queue();
 });
 hero.addEventListener('pointerleave',()=>{x=0;y=0;queue();});
}
