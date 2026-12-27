/*! Qyin Liquid Glass 3.0.0 | Copyright (c) 2026 Qyin24 | MIT */
// Optional portable styles. No selectors, callbacks, photos or device state in a recipe.
(function(root){
  'use strict';
  const types=['button','tabs','slider','switch','surface'];
  const rules={
    tabMode:['smooth','lens','original'],tabIconScale:[1,1.2],tabTextScale:[1,1.15],tabMask:true,tabAccent:true,
    contentMotion:['auto','follow','subtle','fixed'],
    reflection:['crystal','soft','subtle'],appearance:['persistent','interaction'],
    quality:['auto','high','standard','light'],nesting:['blend','through','inherit'],
    glint:true,ambient:true,reduceMotion:true,
    clarity:[0,1],smoothing:[0,1],material:[0,1],damping:[.65,1.5],follow:[.35,2],release:[.35,2],
    thickness:[0,2],refraction:[0,2],frost:[0,2],opacity:[0,2],
    elasticity:[0,2],stretch:[0,2],shine:[0,2]
  };
  function check(ok,key){if(!ok)throw new TypeError('Invalid Qyin recipe · '+key)}
  const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
  const name=k=>typeof k==='string'&&/^[A-Za-z][A-Za-z0-9_-]{0,63}$/.test(k)&&!own(Object.prototype,k)&&k!=='prototype';
  function keys(o,allowed,path){
    check(o && typeof o==='object' && !Array.isArray(o) && [null,Object.prototype].includes(Object.getPrototypeOf(o)),path);
    const ks=Object.keys(o);check(ks.length<=256,path);
    for(const k of ks)check(allowed?allowed.includes(k):name(k),path+'.'+k);
    return ks;
  }
  function style(o,path,theme=true){
    const allowed=Object.keys(rules);if(theme)allowed.push('dark','light');
    for(const k of keys(o,allowed,path)){
      const v=o[k],r=rules[k];
      if(!r){style(v,path+'.'+k,false);continue}
      check(r===true ? typeof v==='boolean' : typeof r[0]==='string' ? r.includes(v)
        : Number.isFinite(v)&&v>=r[0]&&v<=r[1],path+'.'+k);
    }
  }
  function validate(o){
    keys(o,['schema','defaults','scenes'],'root');
    check(o.schema===3,'schema');style(o.defaults,'defaults');
    for(const id of keys(o.scenes,null,'scenes')){
      const s=o.scenes[id];keys(s,['defaults','groups','items'],id);
      style(s.defaults,id+'.defaults');
      for(const t of keys(s.groups,types,id+'.groups'))style(s.groups[t],id+'.'+t);
      for(const key of keys(s.items,null,id+'.items')){
        const entry=s.items[key],path=id+'.'+key;
        keys(entry,['type','style'],path);check(types.includes(entry.type),path+'.type');
        style(entry.style,path);
      }
    }
    return o;
  }
  function parse(text){
    check(typeof text==='string' && text.length<=262144,'length');
    return validate(JSON.parse(text.replace(/^\uFEFF/,'')));
  }
  // Resolve only values the author supplied. A missing item inherits its group.
  function resolve(o,scene,type,id,theme='light'){
    check(name(scene)&&name(id)&&types.includes(type)&&['light','dark'].includes(theme),'target');
    const s=o.scenes[scene],item=s?.items[id],result={};
    check(!item||item.type===type,scene+'.'+id+'.type');
    for(const layer of [o.defaults,s?.defaults,s?.groups[type],item?.style]){
      if(layer)for(const src of [layer,layer[theme]])if(src)for(const k of Object.keys(src))
        if(own(rules,k))result[k]=src[k];
    }
    return result;
  }
  function verifyTargets(o,targets){
    validate(o);
    for(const scene of keys(targets,null,'targets')){
      for(const key of keys(targets[scene],null,'targets.'+scene)){
        check(types.includes(targets[scene][key]),'invalid target '+scene+'.'+key);
      }
    }
    for(const [scene,s] of Object.entries(o.scenes)){
      check(own(targets,scene),'unmapped '+scene);
      for(const [id,v] of Object.entries(s.items))
        check(own(targets[scene],id)&&targets[scene][id]===v.type,'unmapped '+scene+'.'+id);
      for(const t of Object.keys(s.groups))
        check(Object.values(targets[scene]).includes(t),'unmapped '+scene+'.'+t);
    }
    return o;
  }
  const api={parse,resolve,validate,verifyTargets,types,rules};
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.QyinRecipe=api;
})(globalThis);
