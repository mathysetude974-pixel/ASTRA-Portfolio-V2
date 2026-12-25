// Graphics profiles, first guess for the visitor's machine, and resolution that follows the measured frame time.
export const PROFILES={
 ultra:{lamps:true,label:'Ultra',dpr:2,msaa:4,texture:2048,anisotropy:16,shadow:4096,ao:14,rays:18,bloom:true,reflection:.6,reflectEvery:1,grass:{count:90000,range:17},petals:1100,koi:16,ferns:150,hillTrees:680,terrainStep:1,lod:1.5,detail:true},
 eleve:{lamps:true,label:'Élevé',dpr:1.5,msaa:4,texture:2048,anisotropy:8,shadow:4096,ao:9,rays:12,bloom:true,reflection:.5,reflectEvery:1,grass:{count:55000,range:14},petals:800,koi:14,ferns:120,hillTrees:560,terrainStep:1,lod:1.1,detail:true},
 moyen:{lamps:true,label:'Moyen',dpr:1.25,msaa:4,texture:1024,anisotropy:4,shadow:2048,ao:6,rays:0,bloom:true,reflection:.35,reflectEvery:2,grass:{count:24000,range:10},petals:450,koi:10,ferns:70,hillTrees:380,terrainStep:2,lod:.65,detail:true},
 faible:{lamps:false,label:'Faible',dpr:1,msaa:2,texture:512,anisotropy:2,shadow:1024,ao:0,rays:0,bloom:false,reflection:0,reflectEvery:1,grass:null,petals:200,koi:6,ferns:0,hillTrees:220,terrainStep:4,lod:.3,detail:false}};
export const ORDER=['faible','moyen','eleve','ultra'];
// First guess from the GPU name; the adaptive resolution corrects it afterwards.
export function guessProfile(gpu='',mobile=false,cores=8){
 if(/swiftshader|llvmpipe|basic render|software/i.test(gpu))return 'faible';
 if(mobile)return /apple|adreno \(tm\) (7[3-9]|8)|immortalis|mali-g7[1-9]/i.test(gpu)&&cores>=6?'moyen':'faible';
 if(/rtx|radeon (rx )?(6[6-9]|[79]\d)\d\d|apple m\d+ (pro|max|ultra)|arc.{0,6}[ab][57]/i.test(gpu))return 'eleve';
 if(/apple m\d|gtx|radeon|geforce|quadro|iris|arc/i.test(gpu))return 'moyen';
 return cores>=8&&!/intel/i.test(gpu)?'moyen':'faible';}
export const gpuName=gl=>{const e=gl.getExtension('WEBGL_debug_renderer_info');return e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):String(gl.getParameter(gl.RENDERER)||'');};
// Render scale between .6 and 1. A level that proved too slow is not tried again before a while.
export function createScaler(target=1000/57){
 let scale=1,mean=target,frames=0,ceiling=1,good=0,low=0;
 return {get scale(){return scale;},get mean(){return mean;},
  // True when even the lowest resolution is too slow: the profile itself must go down.
  get stuck(){return low>=4;},
  reset(){scale=ceiling=1;mean=target;frames=good=low=0;},
  frame(ms){if(!(ms>0)||ms>250)return scale;mean+=(ms-mean)*.07;if(++frames<40)return scale;frames=0;
   if(mean>target*1.18){good=0;if(scale<=.6)low++;else{ceiling=Math.max(.6,scale-.1);scale=Math.max(.6,+(scale*Math.max(.8,Math.sqrt(target/mean))).toFixed(2));}}
   else{low=0;if(++good>=20){good=0;ceiling=1;}if(good>=4&&scale<ceiling)scale=Math.min(ceiling,+(scale+.06).toFixed(2));}
   return scale;}};}
