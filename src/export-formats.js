import {Player} from './player.js';

export function downloadBlob(blob,name){
  const url=URL.createObjectURL(blob),link=document.createElement('a');
  link.href=url;link.download=name;document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}

// Capture the same sanitized player used in the editor at its native canvas size.
export async function exportDocument(html,format,{onProgress=()=>{},shouldContinue=()=>true}={}){
  const [{toPng}]=await Promise.all([import('html-to-image')]);
  const host=document.createElement('div');
  host.style.cssText='position:fixed;left:0;top:0;width:1920px;height:1080px;z-index:-2147483647;pointer-events:none;overflow:hidden';
  document.body.append(host);
  let player;
  try{
    player=new Player(host,html);
    const freeze=document.createElement('style');
    freeze.textContent='*,*::before,*::after{animation-delay:0s!important;animation-duration:.001s!important;transition:none!important;caret-color:transparent!important}';
    player.root.prepend(freeze);
    await document.fonts.ready;
    let pdf,ppt;
    if(format==='pdf'){
      const {jsPDF}=await import('jspdf');
      pdf=new jsPDF({orientation:'landscape',unit:'pt',format:[960,540],compress:true});
    }else if(format==='pptx'){
      const {default:PptxGenJS}=await import('pptxgenjs');
      ppt=new PptxGenJS();ppt.layout='LAYOUT_WIDE';ppt.author='Slide Atelier';
    }else throw new Error('不支持的导出格式');
    for(let i=0;i<player.count;i++){
      if(!shouldContinue())throw new Error('导出已取消');
      player.go(i);onProgress(i+1,player.count);
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      await Promise.all([...player.root.querySelectorAll('img')].map(img=>img.decode?.().catch(()=>{})||Promise.resolve()));
      const png=await toPng(host,{width:1920,height:1080,pixelRatio:1,skipFonts:true,cacheBust:false});
      if(pdf){if(i)pdf.addPage([960,540],'landscape');pdf.addImage(png,'PNG',0,0,960,540,undefined,'FAST');}
      else {const slide=ppt.addSlide();slide.addImage({data:png,x:0,y:0,w:13.333333,h:7.5});}
    }
    return pdf?pdf.output('blob'):await ppt.write({outputType:'blob'});
  }finally{player?.destroy();host.remove();}
}
