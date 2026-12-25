// Compiles a native WebGL 2 program; errors carry the driver's own log.
export function program(gl,vertex,fragment){return finish(gl,...launch(gl,vertex,fragment));}
// Same, without freezing the page while the driver works (seconds for the beach on Windows).
export async function programAsync(gl,vertex,fragment){const job=launch(gl,vertex,fragment),x=gl.getExtension('KHR_parallel_shader_compile');if(x)while(!gl.isContextLost()&&!gl.getProgramParameter(job[0],x.COMPLETION_STATUS_KHR))await new Promise(r=>setTimeout(r,40));return finish(gl,...job);}
function launch(gl,vertex,fragment){
 const p=gl.createProgram(),make=(kind,source)=>{const s=gl.createShader(kind);gl.shaderSource(s,source);gl.compileShader(s);gl.attachShader(p,s);return s;};
 const shaders=[make(gl.VERTEX_SHADER,vertex),make(gl.FRAGMENT_SHADER,fragment)];gl.linkProgram(p);return [p,shaders];}
function finish(gl,p,shaders){
 if(!gl.getProgramParameter(p,gl.LINK_STATUS)){const log=shaders.map(s=>gl.getShaderInfoLog(s)).join('\n')+gl.getProgramInfoLog(p);throw Error('Programme graphique refusé : '+log);}
 shaders.forEach(s=>gl.deleteShader(s));return p;}
