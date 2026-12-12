'use strict';
const fs=require('fs'),path=require('path');
const read=n=>fs.readFileSync(path.join(__dirname,'web',n),'utf8');
const out=read('index.html').replace('<link rel="stylesheet" href="./ui.css">',()=>'<style>'+read('ui.css')+'</style>').replace(/<script src="([\w.]+)"><\/script>/g,(_,f)=>'<script>\n'+read(f).replace(/<\/script/gi,'<\\/script')+'\n</script>')+'\n<!--\n'+read('THREE-LICENSE.txt')+'\n-->';
fs.writeFileSync(path.join(__dirname,'极昼突袭.html'),out);
console.log('Standalone',Buffer.byteLength(out),'bytes');
