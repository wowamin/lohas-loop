// Derive review PNGs and a portable interactive HTML from the same scene code.
// Outputs are intentionally separate from the existing world-layout audit.
import { build } from 'esbuild';
import { mkdir,writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createRequire } from 'node:module';
import sharp from 'sharp';
const cwd=process.cwd(), temp=resolve(cwd,'.test-artifacts/greybox-export');
await mkdir(temp,{recursive:true});
const shared={bundle:true,write:false,absWorkingDir:cwd,jsx:'automatic',define:{'import.meta.env':'{}','process.env.NODE_ENV':'"production"'}};
const renderer=await build({...shared,platform:'node',format:'cjs',packages:'external',stdin:{resolveDir:cwd,loader:'tsx',contents:`
  import React from 'react';
  import {renderToStaticMarkup} from 'react-dom/server';
  import Drawing,{initialLayers} from './src/world/debug/GreyboxDrawing.tsx';
  import {createGreyboxGeometry,renderGreybox} from './src/world/debug/greyboxModel.ts';
  const geometry=createGreyboxGeometry();
  export const make=(view,selected)=>renderToStaticMarkup(<Drawing frame={renderGreybox(geometry,view,selected)} selected={selected} layers={initialLayers}/>);
`}});
const rendererPath=resolve(temp,'render.cjs');
await writeFile(rendererPath,renderer.outputFiles[0].contents);
const {make}=createRequire(import.meta.url)(rendererPath);
for(const [view,id] of [['top','xinying'],['oblique','xinying'],['site','yuguang-community-center']]){
  const svg=make(view,id);if(!svg.includes('data-greybox-building')||svg.includes('NaN'))throw Error('invalid projection');
  await writeFile(resolve(temp,`${view}.svg`),svg);
  await sharp(Buffer.from(svg),{density:120}).resize(1500,1000).png().toFile(resolve(temp,`${view}.png`));
}
const portable=process.argv[2];
if(portable){
  const app=await build({...shared,platform:'browser',format:'iife',minify:true,outdir:temp,loader:{'.png':'dataurl'},stdin:{resolveDir:cwd,loader:'tsx',contents:`
    import React from 'react';import {createRoot} from 'react-dom/client';
    import GreyboxWorld from './src/world/debug/GreyboxWorld.tsx';
    createRoot(document.getElementById('root')).render(<GreyboxWorld standalone/>);
  `}});
  const js=app.outputFiles.find(f=>f.path.endsWith('.js')).text.replace(/<\/script/gi,'<\\/script');
  const css=app.outputFiles.find(f=>f.path.endsWith('.css')).text;
  const html=`<!doctype html><html lang="zh-Hant"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>樂活狂飆｜世界灰模</title><style>html,body{margin:0;min-height:100%;background:#f1f3ef} ${css}</style></head><body><div id="root"></div><script>${js}</script></body></html>`;
  await writeFile(resolve(portable),html);
}
console.log('Generated deterministic greybox review views in '+temp);
