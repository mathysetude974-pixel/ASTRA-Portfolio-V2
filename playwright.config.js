import {defineConfig} from '@playwright/test';
// Real browsers on the built site. The GPU is used when there is one (channel chrome).
const gpu=['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist'];
export default defineConfig({testDir:'e2e',timeout:60000,workers:2,fullyParallel:true,reporter:[['list']],outputDir:'test-results',
 use:{baseURL:'http://127.0.0.1:4180',viewport:{width:1280,height:720}},webServer:{command:'node server.mjs 4180',url:'http://127.0.0.1:4180',reuseExistingServer:true},
 projects:[{name:'chrome',use:{channel:'chrome',launchOptions:{args:gpu}}},{name:'edge',grep:/@tous/,use:{channel:'msedge',launchOptions:{args:gpu}}}]});
