// Moon gate: through the opening one already sees the real beach, from the matching point of view.
import * as THREE from 'three';
import {uniforms} from './chunks.js';
import {GATE,heightAt} from './layout.js';
import {worldGLSL,ENTRY} from '../beach.js';
export function createPassage(beachUniforms){
 const material=new THREE.ShaderMaterial({name:'passage',glslVersion:THREE.GLSL3,uniforms:{...beachUniforms,clock:uniforms.uTime,uCam:{value:new THREE.Vector3()},uGlow:{value:0}},side:THREE.DoubleSide,
  vertexShader:`out vec3 vWorld;out vec2 vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vWorld=w.xyz;vP=position.xy;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`in vec3 vWorld;in vec2 vP;layout(location=0) out vec4 outColor;uniform float clock,uGlow;uniform vec3 uCam;
  ${worldGLSL}
  const float C=${Math.cos(GATE.yaw).toFixed(6)},S=${Math.sin(GATE.yaw).toFixed(6)};
  vec3 turn(vec3 v){return vec3(v.x*C+v.z*S,v.y,-v.x*S+v.z*C);}
  void main(){vec3 rd=normalize(turn(vWorld-cameraPosition)),ro=turn(vWorld-uCam)+vec3(0.,0.,${ENTRY.toFixed(1)});
   // The ray starts on the disc itself, so nothing on the garden side can show through.
   if(ro.y<.02)discard;
   vec3 c=renderWorld(ro,rd,clock);float r=length(vP)/${GATE.r.toFixed(2)},veil=smoothstep(.62,1.,r);c=mix(c,vec3(1.35,.78,.40),veil*(.30+.25*uGlow));outColor=vec4(c*1.12,1.);}`});
 const mesh=new THREE.Mesh(new THREE.CircleGeometry(GATE.r+.03,72),material),y=heightAt(GATE.x,GATE.z)-.06;mesh.position.set(GATE.x,y+1.62,GATE.z);mesh.rotation.y=-GATE.yaw;mesh.layers.set(1);material.uniforms.uCam.value.set(GATE.x,y,GATE.z);mesh.name='passage';
 return mesh;}
