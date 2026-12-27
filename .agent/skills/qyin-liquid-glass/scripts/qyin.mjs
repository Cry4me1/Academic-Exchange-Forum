#!/usr/bin/env node
/*! Qyin Liquid Glass 3.0.0 | Copyright (c) 2026 Qyin24 | MIT */
// Optional local source copier. No network, dependencies, source-code rewriting or shell commands.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';

// The containing project may mark all .js files as ES modules or CommonJS.
async function portable(){
  const api=await import('../assets/web/recipe.js');
  return api.default??globalThis.QyinRecipe;
}
const home = fileURLToPath(new URL('../', import.meta.url));
const version = '3.0.0', manifest = 'qyin-runtime.json';
const components = ['button','tabs','slider','switch','surface','recipe'];
const platforms = ['web','view','compose','android'];
const read = file => fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');
const source = name => read(path.join(home,name));
const digest = text => createHash('sha256').update(text).digest('hex');
const json = o => JSON.stringify(o,null,2)+'\n';
const check = (ok,msg) => { if (!ok) throw Error(msg) };
const help = `Qyin Liquid Glass 3.0.0
  node scripts/qyin.mjs copy web|view|compose|android <folder> [button,tabs,slider,switch,surface,recipe] [--light] [--upgrade] [--dry-run]
  node scripts/qyin.mjs inspect <folder>
  node scripts/qyin.mjs remove <folder> [button,tabs,slider,switch,surface,recipe] [--apply]
  node scripts/qyin.mjs inline <input.html> <new.html> [button,tabs,slider,switch,surface,recipe] [--light]
  node scripts/qyin.mjs preview <settings.json> <new.html>
  node scripts/qyin.mjs recipe <recipe.json> [scene type key [light|dark]]
  node scripts/qyin.mjs map <recipe.json> <targets.json> [light|dark]
  node scripts/qyin.mjs check
Use an independent runtime folder. Copy adds components without touching host code.
Use <!-- qyin:runtime --> once, before mounting controls, in an inline template.`;

function select(s){
  if(s==null||s==='all')return components;
  const list=s.split(',');
  check(list.every(x=>components.includes(x)),'Unknown component. Use button,tabs,slider,switch,surface,recipe');
  return components.filter(c=>list.includes(c));
}
function files(platform,parts,light){
  check(platforms.includes(platform),'Unknown platform');
  check(platform==='web'||!light,'--light is for web only. Set GlassStyle.Quality.LIGHT on Android.');
  const result=new Map();
  if(!parts.length)return result;
  const wants=name=>parts.includes(name);
  const track=wants('slider')||wants('switch');
  const add=(name,src)=>result.set(name,source(src));
  add('LICENSE-MIT.txt','LICENSE-MIT');
  if(parts.length===1&&wants('recipe')){
    if(platform==='web')add('recipe.js','assets/web/recipe.js');
    else for(const name of ['Style','Recipe'])add('Glass'+name+'.java','assets/android/core/Glass'+name+'.java');
    return result;
  }
  if(platform==='web'){
    for(const name of ['glass.css','core.js',...light?[]:['optics.js'],
        ...wants('recipe')?['recipe.js']:[],...wants('surface')?['surface.js']:[],
        ...wants('button')?['button.js']:[],...wants('tabs')?['tabs.js']:[],
        ...track?['track.js']:[],...wants('slider')?['slider.js']:[],...wants('switch')?['switch.js']:[]])
      add(name,'assets/web/'+name);
  }else{
    for(const name of ['Style','Motion','Lens','Shader',...wants('recipe')?['Recipe']:[],...track?['Rail']:[],...wants('tabs')?['Strip']:[]])
      add('Glass'+name+'.java','assets/android/core/Glass'+name+'.java');
    if(platform!=='compose'){
      for(const name of ['Frame',...track?['Track']:[],...parts.filter(n=>n!=='recipe').map(n=>n[0].toUpperCase()+n.slice(1))])
        add('Glass'+name+'.java','assets/android/view/Glass'+name+'.java');
    }
    if(platform!=='view'){
      for(const name of ['State','Drag',...wants('surface')?['Surface']:[],...track?['Track']:[],...wants('button')?['Button']:[],...wants('tabs')?['Tabs']:[]])
        add('compose/Glass'+name+'.kt','assets/android/compose/Glass'+name+'.kt');
    }
  }
  return result;
}
function inline(html,parts,light){
  const token='<!-- qyin:runtime -->';
  check(html.split(token).length===2,'Expected exactly one '+token);
  check(!/<!--\s*qyin:begin\b/i.test(html)&&!/\bglobal\.QyinGlass\s*=\s*q;/.test(html)&&
    !/<script\b[^>]*\bsrc\s*=\s*['"][^'"]*(?:qyin|glass)[^'"]*\/core\.js[?#'"]/i.test(html),'Already has a runtime');
  const contents=files('web',parts,light);
  const scripts=[...contents.entries()].filter(([n])=>n.endsWith('.js')).map(([,s])=>s).join('\n');
  const block=['<!-- qyin:begin '+version+' '+parts.join(',')+' -->',
    ...contents.has('glass.css')?['<style>',contents.get('glass.css'),'</style>']:[],
    '<script>','/*!',contents.get('LICENSE-MIT.txt'),'*/',scripts.replace(/<\/script/gi,'<\\/script'),
    '</script>','<!-- qyin:end -->'].join('\n');
  return html.replace(token,()=>block);
}
function stat(file){return fs.lstatSync(file,{throwIfNoEntry:false})}
function safeDir(folder){
  const dir=path.resolve(folder);
  check(dir!==path.parse(dir).root,'Choose a dedicated project folder');
  for(let p=dir;;p=path.dirname(p)){
    const st=stat(p);
    check(!st||st.isDirectory()&&!st.isSymbolicLink(),'Refusing redirected or invalid directory '+p);
    if(p===path.dirname(p))break;
  }
  return dir;
}
function soleFile(file){
  const st=stat(file);
  check(!st||st.isFile()&&st.nlink===1&&!st.isSymbolicLink(),'Refusing linked or invalid file '+file);
  return !!st;
}
function newHtml(file,html){
  check(/\.html?$/i.test(file),'Expected an HTML output');
  safeDir(path.dirname(file));check(!stat(file),'Output exists. Pick a new file.');
  fs.mkdirSync(path.dirname(file),{recursive:true});
  fs.writeFileSync(file,html,{flag:'wx'});
  console.log('Created',file);
}
function load(dir){
  const name=path.join(dir,manifest);
  if(!soleFile(name))return null;
  const m=JSON.parse(read(name));
  check(m.name==='qyin-liquid-glass' && /^\d+\.\d+\.\d+(?:-rc\.\d+)?$/.test(m.version) &&
    platforms.includes(m.platform) && typeof m.light==='boolean' && Array.isArray(m.components) &&
    m.components.length && new Set(m.components).size===m.components.length &&
    Object.keys(m).every(k=>['name','version','platform','light','components','files'].includes(k)) &&
    m.components.every(c=>components.includes(c)) &&
    m.files && typeof m.files==='object' && !Array.isArray(m.files),'Invalid Qyin manifest');
  const legal=files(m.platform,m.components,m.light);
  check(legal.size===Object.keys(m.files).length && [...legal.keys()].every(n=>
    Object.hasOwn(m.files,n)&&/^[a-f0-9]{64}$/.test(m.files[n])),'Unrecognized file set. Review manually.');
  return m;
}
function manage(command,folder,platform,requested,flags){
  const dir=safeDir(folder),old=load(dir);
  check(command==='copy'||old,'Runtime manifest not found');
  check(command!=='copy'||requested.length||old,'Cannot upgrade without a manifest');
  platform=platform||old.platform;
  check(!old||old.platform===platform,'Use a separate runtime directory for this platform');
  const remove=command==='remove',inspect=command==='inspect';
  const dry=inspect || flags.has('--dry-run') || (remove&&!flags.has('--apply'));
  const upgrading=flags.has('--upgrade');
  if(old&&upgrading){
    if(!flags.has('--light')&&old.light&&requested.length===0)flags.add('--light');
    const rank=v=>{const [main,rc]=v.split('-rc.');return [...main.split('.').map(Number),rc?Number(rc):Infinity]};
    const a=rank(old.version),b=rank(version);
    const first=a.findIndex((x,i)=>x!==b[i]);
    check(first<0||a[first]<b[first],'Use a matching or newer runtime. Downgrade manually from a backup.');
  }
  check(!old||old.version===version||upgrading||inspect,'Review the installed version before using --upgrade');
  const parts=components.filter(c=>remove?old.components.includes(c)&&!requested.includes(c):
      old?.components.includes(c)||requested.includes(c));
  const light=old?old.light&&(!upgrading||flags.has('--light')):flags.has('--light');
  const wanted=files(platform,parts,light),previous=old?files(platform,old.components,old.light):new Map();
  const list=[],conflicts=[],hashes={};
  for(const key of new Set([...previous.keys(),...wanted.keys()])){
    const file=path.join(dir,key);
    safeDir(path.dirname(file));
    const next=wanted.get(key);
    const existed=soleFile(file),actual=existed?digest(read(file)):null;
    if(next!=null)hashes[key]=digest(next);
    if(previous.has(key)){
      if(actual!==old.files[key])conflicts.push(key+' was changed or removed locally');
      else if(old.version===version && digest(previous.get(key))!==actual)conflicts.push(key+' differs from this release');
      else if(next==null)list.push(['remove',key]);
      else if(hashes[key]!==actual)list.push(['update',key]);
    }else if(existed)conflicts.push(key+' already exists outside Qyin');
    else list.push(['add',key]);
  }
  console.log(json({platform,installed:old?.version??null,available:version,components:parts,light,dry,list,conflicts}));
  check(!conflicts.length,'Stopped before writing. Keep local edits and merge manually.');
  if(dry)return;
  const note=path.join(dir,manifest);
  const next=parts.length?json({name:'qyin-liquid-glass',version,platform,components:parts,light,files:hashes}):null;
  if(!list.length&&old&&next===read(note))return;
  fs.mkdirSync(dir,{recursive:true});
  // Preflight every path. Roll back this invocation if a later write fails.
  const undo=[];
  function write(file,content){
    const was=soleFile(file)?fs.readFileSync(file):null;
    if(was===null && content===null)return;
    if(content!==null)fs.mkdirSync(path.dirname(file),{recursive:true});
    if(was!==null){
      if(content===null){fs.unlinkSync(file);undo.push(()=>fs.writeFileSync(file,was,{flag:'wx'}))}
      else{
        undo.push(()=>fs.writeFileSync(file,was));
        fs.writeFileSync(file,content);
      }
    }else{
      const fd=fs.openSync(file,'wx');
      undo.push(()=>fs.unlinkSync(file));
      try{fs.writeFileSync(fd,content)}finally{fs.closeSync(fd)}
    }
  }
  try{
    for(const [action,key] of list)write(path.join(dir,key),action==='remove'?null:wanted.get(key));
    write(note,next);
  }catch(error){
    const failures=[];
    for(const rollback of undo.reverse())try{rollback()}catch(e){failures.push(e.message)}
    check(!failures.length,'Restore failed, recover from backup: '+failures.join(', '));
    throw error;
  }
}

function preview(settings,destination){
  const input=JSON.parse(read(settings));
  check(input && typeof input==='object' && !Array.isArray(input),'Expected a settings object');
  const c={};
  for(const key of ['title','button','slider','toggle']){
    if(typeof input[key]==='string')c[key]=input[key].slice(0,70);
  }
  if(Array.isArray(input.tabs)&&input.tabs.length>=2&&input.tabs.length<=6&&input.tabs.every(x=>typeof x==='string'))
    c.tabs=input.tabs.map(x=>x.slice(0,30));
  for(const key of ['background','foreground','accent']){
    if(input[key]!=null){
      check(/^#[0-9a-f]{6}$/i.test(input[key]),'Expected a six-digit hex color for '+key);
      c[key]=input[key];
    }
  }
  if(input.image){
    const dir=safeDir(path.dirname(settings));
    check(typeof input.image==='string'&&/^[^/\\:]+\.(png|jpe?g|webp)$/i.test(input.image),
      'Use a PNG, JPG or WebP file next to the settings file');
    const image=path.join(dir,input.image);
    check(soleFile(image)&&stat(image).size<=8*1024*1024,'Expected a local image up to 8 MB');
    const data=fs.readFileSync(image);
    const ext=path.extname(image).slice(1).toLowerCase().replace(/^jpg$/,'jpeg');
    const ok=ext==='png'?data.subarray(0,8).toString('hex')==='89504e470d0a1a0a':
      ext==='jpeg'?data[0]===255&&data[1]===216&&data[2]===255:
      data.toString('ascii',0,4)==='RIFF'&&data.toString('ascii',8,12)==='WEBP';
    check(ok,'Unexpected image format');
    c.image='data:image/'+ext+';base64,'+data.toString('base64');
  }
  const allowed={reflection:['soft','subtle','crystal'],appearance:['persistent','interaction']};
  for(const [key,values] of Object.entries(allowed))if(input[key]!=null){
    check(values.includes(input[key]),'Unsupported '+key);
    c[key]=input[key];
  }
  if(input.material!=null){
    check(Number.isFinite(input.material)&&input.material>=0&&input.material<=1,'Use material in [0,1]');
    c.material=input.material;
  }
  const template=source('assets/preview/templates/controls.html');
  const text=JSON.stringify(c).replace(/</g,'\\u003c').replace(/>/g,'\\u003e').replace(/&/g,'\\u0026');
  newHtml(destination,inline(template.replace('/* qyin:settings */{}',()=>text),components,false));
}
async function main(args){
  const [command,...tail]=args;
  const flags=new Set(tail.filter(s=>s.startsWith('--')));
  const params=tail.filter(s=>!s.startsWith('--'));
  const [a,b,c]=params;
  if(!command||command==='--help'||command==='help')return console.log(help);
  const spans={copy:[2,3],inspect:[1,1],remove:[1,2],inline:[2,3],preview:[2,2],recipe:[1,5],map:[2,3],check:[0,0]};
  const options={copy:['--light','--dry-run','--upgrade'],inline:['--light'],remove:['--apply','--dry-run']};
  check(Object.hasOwn(spans,command)&&params.length>=spans[command][0]&&params.length<=spans[command][1]&&
    [...flags].every(flag=>options[command]?.includes(flag)),help);
  switch(command){
    case 'copy':return manage(command,b,a,!c&&flags.has('--upgrade')?[]:select(c),flags);
    case 'inspect':return manage(command,a,null,[],flags);
    case 'remove':return manage(command,a,null,select(b),flags);
    case 'inline':return newHtml(b,inline(read(a),select(c),flags.has('--light')));
    case 'preview':return preview(a,b);
    case 'recipe':{
      const tool=await portable(),config=tool.parse(read(a));
      check(params.length===1||params.length>=4,help);
      if(params.length===1)return console.log('OK · Qyin recipe ·',Object.keys(config.scenes).join(', '));
      check(Object.hasOwn(config.scenes,b),'Unmapped scene. Check target.');
      return console.log(json(tool.resolve(config,b,c,params[3],params[4])));
    }
    case 'map':{
      const tool=await portable(),config=tool.parse(read(a)),table=JSON.parse(read(b));
      check(!c||['dark','light'].includes(c),'Specify light or dark');
      tool.verifyTargets(config,table);
      const result={};
      for(const [scene,items] of Object.entries(table)){
        result[scene]={};
        for(const [id,type] of Object.entries(items))result[scene][id]=tool.resolve(config,scene,type,id,c);
      }
      return console.log(json(result));
    }
    case 'check':{
      for(const name of ['music','messages','reading']){
        (await portable()).parse(source('assets/presets/'+name+'.json'));
      }
      for(const platform of platforms)for(const part of components)files(platform,[part],false);
      const studio=source('assets/preview/GlassStudio.html');
      const contract=JSON.parse(source('assets/presets/defaults.json'));
      check(contract.version===version&&source('assets/web/core.js').includes("version:'"+version+"'")&&
        source('assets/android/core/GlassStyle.java').includes('VERSION = "'+version+'"'),'Version mismatch');
      for(const [name,content] of files('web',components,false))check(studio.includes(content.trim()),'Rebuild preview for '+name);
      for(const name of ['assets/preview/comparison.png','SKILL.md','LICENSE','README.md','assets/preview/templates/controls.html'])
        check(fs.statSync(path.join(home,name)).size>0,'Missing '+name);
      console.log('OK · Qyin Liquid Glass '+version+' · sources, presets and preview');
    }
  }
}
try{await main(process.argv.slice(2))}
catch(error){console.error('Qyin:',error.message);process.exitCode=1}
