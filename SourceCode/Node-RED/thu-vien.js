'use strict';
const fs=require('node:fs'),path=require('node:path');
function ready(){
 try{
  const packages=require('./package-lock.json').packages;
  return Object.keys(packages).filter(Boolean).every(dir=>require('./'+dir+'/package.json').version===packages[dir].version);
 }catch{return false}
}
function reuse(home){
 // Chỉ lấy thư viện trong danh sách đã khóa phiên bản. Không sao chép mã riêng và dữ liệu.
 const packages=require('./package-lock.json').packages;
 const list=Object.keys(packages).filter(Boolean);
 for(const dir of list){
   if(!/^node_modules\//.test(dir)||dir.includes('..'))throw Error();
   const item=path.join(home,dir);
   if(fs.lstatSync(item).isSymbolicLink()||JSON.parse(fs.readFileSync(path.join(item,'package.json'),'utf8')).version!==packages[dir].version)throw Error();
 }
 for(const dir of list.filter(x=>!x.slice(13).includes('node_modules/'))){
  const item=path.join(home,dir);
  fs.cpSync(item,path.join(__dirname,dir),{recursive:true,filter:src=>!fs.lstatSync(src).isSymbolicLink()&&path.basename(src)!=='.bin'});
 }
}

for(const dir of process.argv.slice(2)){
 if(ready())break;
 try{reuse(dir)}catch{}
}
if(!ready())process.exitCode=5;
