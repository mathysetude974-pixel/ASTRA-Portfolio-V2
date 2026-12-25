const LEVEL=.70;
// One pre-rendered stereo cue: no real-time synthesis on the render thread.
export function createIntroAudio(makeAudio=()=>new Audio('audio/big-bang.mp3')){
 let media=null, muted=false, generation=0, active=false, failed=false, elapsed=0;
 try {media=makeAudio();media.preload='auto';media.volume=LEVEL;media.loop=false;media.load?.();}catch{media=null;}
 async function preload(){if(!media||typeof URL.createObjectURL!=='function')return;const r=await fetch('audio/big-bang.mp3');if(!r.ok)throw Error('Big Bang audio indisponible');const blob=await r.blob();media.src=URL.createObjectURL(blob);media.load?.();}
 function stop(){generation++;active=false;failed=false;elapsed=0;if(!media)return;try{media.pause();media.currentTime=0;}catch{}}
 function start(){stop();active=true;if(!media){failed=true;return;}const token=generation;try{const result=media.play();result?.catch?.(()=>{if(token===generation)failed=true;});}catch{failed=true;}}
 function toggle(){muted=!muted;if(media)media.muted=muted;return muted;}
 function pause(){if(media)try{media.pause();}catch{}}
 function resume(time){if(!media||time>=14)return;try{media.currentTime=time;media.play()?.catch?.(()=>{});}catch{}}
 // During the opening, media playback is the reference clock. Frame stalls must
 // not extend the intro; unavailable audio falls back to elapsed wall time.
 function sync(time,dt,duration=14){
  elapsed+=Math.max(0,dt);
  if(!active||failed||!media||typeof media.readyState!=='number')return Math.min(duration,time+Math.max(0,dt));
  if(media.ended)return duration;
  if(media.readyState>=2&&!media.paused&&Number.isFinite(media.currentTime))return Math.min(duration,Math.max(time,media.currentTime));
  // Allow a short startup buffer, then fail open if playback never starts.
  if(time===0&&elapsed<1.5)return 0;
  if(time===0){failed=true;try{media.pause();}catch{};return Math.min(duration,elapsed);}
  // Once playback is underway, buffering freezes both timelines together.
  return time;
 }
 function volume(v){if(media)media.volume=LEVEL*Math.max(0,Math.min(1,v));}
 return {volume,preload,start,stop,toggle,pause,resume,sync};
}
