// 3D lettering generated in Blender (blender/scripts/textes.py). Vertices are normalised int16: multiply by `unit`.
const BASE='type/';
export async function loadType(gl,fetcher=fetch){
 const [head,bin]=await Promise.all([fetcher(BASE+'type.json').then(ok).then(r=>r.json()),fetcher(BASE+'type.bin').then(ok).then(r=>r.arrayBuffer())]);
 const buffer=(target,data)=>{const b=gl.createBuffer();gl.bindBuffer(target,b);gl.bufferData(target,data,gl.STATIC_DRAW);};
 return Object.fromEntries(Object.entries(head.sets).map(([set,items])=>[set,Object.fromEntries(Object.entries(items).map(([key,m])=>{
  const vao=gl.createVertexArray();gl.bindVertexArray(vao);buffer(gl.ARRAY_BUFFER,new Uint8Array(bin,m.v,m.n*12));
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.SHORT,true,12,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.BYTE,true,12,8);
  buffer(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(bin,m.i,m.m));gl.bindVertexArray(null);
  return [key,{width:m.width,unit:head.unit,draw(){gl.bindVertexArray(vao);gl.drawElements(gl.TRIANGLES,m.m,gl.UNSIGNED_SHORT,0);}}];}))]));
}
export const ok=r=>{if(!r.ok)throw Error(`${r.url} : ${r.status}`);return r;};
