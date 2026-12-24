import {defineConfig} from 'vite';
import {copyFileSync,mkdirSync,readFileSync,readdirSync,existsSync} from 'node:fs';
import {join} from 'node:path';
export default defineConfig({
 base:'./',
 build:{outDir:'bundle',emptyOutDir:true},
 plugins:[{name:'license-notices',writeBundle(){
  mkdirSync('bundle/licenses',{recursive:true});
  for(const [src,dst] of [['vendor/open-design/LICENSE','open-design.txt'],['vendor/frontend-slides/LICENSE','frontend-slides.txt'],['vendor/open-design/design-templates/guizang-ppt/LICENSE','guizang.txt'],['THIRD_PARTY_NOTICES.md','NOTICES.txt']]){
   copyFileSync(src,'bundle/licenses/'+dst);
  }
  const lock=JSON.parse(readFileSync('package-lock.json','utf8'));
  for(const [path,info] of Object.entries(lock.packages)){
    if(!path.startsWith('node_modules/') || info.dev || !existsSync(path))continue;
    const name=path.replace(/^node_modules\//,'').replace(/[^a-zA-Z0-9_-]/g,'-');
    for(const file of readdirSync(path)){
      if(!/^(licen[cs]e|notice|copyright)([._-].*)?$/i.test(file))continue;
      const target='bundle/licenses/npm/'+name;mkdirSync(target,{recursive:true});
      copyFileSync(join(path,file),join(target,file.replace(/[^a-zA-Z0-9._-]/g,'_')+'.txt'));
    }
  }
 }}]
});
