'use strict';
const {createDecipheriv}=require('node:crypto');
const {topic,key}=require('../Rieng/Du-lieu/ghep.json');
if(!/^loa-mb\/lab\/[a-f0-9]{32}\/lux$/.test(topic)||!/^[a-f0-9]{64}$/.test(key))throw Error('Cấu hình MQTT lux không hợp lệ.');
const secret=Buffer.from(key,'hex');
function read(packet){
  if(!Buffer.isBuffer(packet)||packet.length!==36)return null;
  try{
    const iv=packet.subarray(0,12);
    const decipher=createDecipheriv('aes-256-gcm',secret,iv);
    decipher.setAAD(Buffer.from(topic));
    decipher.setAuthTag(packet.subarray(20));
    const clear=Buffer.concat([decipher.update(packet.subarray(12,20)),decipher.final()]);
    const at=1000*clear.readUInt32BE(0), lx=clear.readUInt32BE(4);
    return lx<1000000 && Math.abs(Date.now()-at)<=10000 ? {at,lx} : null;
  }catch{return null}
}
module.exports={topic,read};
