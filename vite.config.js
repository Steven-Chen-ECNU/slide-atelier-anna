import {defineConfig} from 'vite';
import {copyFileSync,mkdirSync} from 'node:fs';
export default defineConfig({
 base:'./',
 build:{outDir:'bundle',emptyOutDir:true},
 plugins:[{name:'license-notices',writeBundle(){
  mkdirSync('bundle/licenses',{recursive:true});
  for(const [src,dst] of [['vendor/open-design/LICENSE','open-design.txt'],['vendor/frontend-slides/LICENSE','frontend-slides.txt'],['vendor/open-design/design-templates/guizang-ppt/LICENSE','guizang.txt'],['THIRD_PARTY_NOTICES.md','NOTICES.txt']]){
   copyFileSync(src,'bundle/licenses/'+dst);
  }
 }}]
});
