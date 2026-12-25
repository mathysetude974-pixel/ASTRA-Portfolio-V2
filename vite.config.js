import fs from 'node:fs';
import {defineConfig} from 'vite';
// Works placed by the author (public/photos/01.jpg…) are listed at build time: no request is sent for a missing one.
const images=Object.fromEntries(['photos','design','web','creative'].map(d=>[d,fs.existsSync('public/'+d)?fs.readdirSync('public/'+d).flatMap(f=>/^0(\d)\.jpg$/.exec(f)?.[1]??[]).map(Number):[]]));
export default defineConfig({base:'./',define:{ASTRA_IMAGES:JSON.stringify(images)},build:{target:'es2022',assetsInlineLimit:0,chunkSizeWarningLimit:900},server:{port:5180,strictPort:true}});
