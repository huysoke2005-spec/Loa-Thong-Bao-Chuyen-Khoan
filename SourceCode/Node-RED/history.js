'use strict';
const { DatabaseSync } = require('node:sqlite');
const path = require('node:path');
const fs = require('node:fs');
const tag=/^LIVE-[a-f0-9]{24}$/;
const VN=25200000;
function open(folder,onSample=()=>{}){
 const db=new DatabaseSync(path.join(folder,'live.sqlite'));
 db.exec('PRAGMA busy_timeout=1200; PRAGMA trusted_schema=OFF; PRAGMA synchronous=FULL;');
 const config=require('../Rieng/Du-lieu/ghep.json');
 if(!/^[a-f0-9]{64}$/.test(config.account)||db.prepare('SELECT account FROM origin WHERE id=1').get()?.account!==config.account)throw Error('Sai tài khoản Live');
 const next=db.prepare('SELECT id,amount,at FROM samples WHERE pending=1 AND at>=? ORDER BY seq LIMIT 1');
 const ack=db.prepare('UPDATE samples SET pending=0 WHERE id=? AND amount=? AND at=? AND pending=1');
  const latest=db.prepare('SELECT coalesce(max(seq),0) n FROM samples');
  const get=db.prepare('SELECT amount,at FROM samples WHERE id=?');
  const rows=db.prepare('SELECT seq,id,at,amount,source FROM samples WHERE seq>? ORDER BY seq LIMIT 1000');
  let shown=latest.get().n;
  function notices(){
    const rev=latest.get().n;
    if(rev!==shown){
     const v=db.prepare('SELECT amount FROM samples WHERE seq>? ORDER BY seq DESC LIMIT 7').all(shown);
     for(const row of v.reverse())onSample(row);
     shown=rev;
    }
    return rev;
  }
  const DAY=86400000;
  const dayOf=t=>new Date(t+VN).toISOString().slice(0,10);
  const summary='SELECT count(*) n,coalesce(sum(amount),0) total,coalesce(max(amount),0) peak';
  const inDay=' FROM samples WHERE at>=? AND at<?';
  const sum=db.prepare(summary+inDay);
  const sealSummary=db.prepare(summary+',coalesce(min(amount),0) minimum'+inDay);
  const last=db.prepare('SELECT n,total,savedAt FROM closures WHERE day=? ORDER BY seq DESC LIMIT 1');
  const snapshots=db.prepare('SELECT n,total,savedAt FROM closures WHERE day=? ORDER BY seq DESC LIMIT 10');
  const seal=db.prepare('INSERT INTO closures(day,n,total,savedAt) VALUES(?,?,?,?)');
  function daily(day=dayOf(Date.now()),detail=false){
    if(typeof day!=='string'||!/^\d{4}-\d\d-\d\d$/.test(day)||day<'2025-01-01'||day>dayOf(Date.now()))throw Error('Chọn ngày hợp lệ đến hôm nay.');
    const t=Date.parse(day+'T00:00:00+07:00');
    if(!Number.isFinite(t)||dayOf(t)!==day)throw Error('Ngày không hợp lệ.');
    const current=(detail?sealSummary:sum).get(t,t+DAY),prev=sum.get(t-DAY,t),saved=last.get(day)||null;
    return {day,...current,prev,saved,changed:!!saved&&(current.n!==saved.n||current.total!==saved.total),
      snapshots:detail?snapshots.all(day):undefined};
  }
  function closeDay({day,n,total}){
    db.exec('BEGIN IMMEDIATE');
    try{
      const v=daily(day);
      if(day!==v.day||v.n!==n||v.total!==total)throw Error('Số liệu đã thay đổi. Mở lại bảng chốt để kiểm tra.');
      if(!n)throw Error('Chưa có giao dịch để chốt.');
      if(!v.saved||v.changed)seal.run(day,n,total,Date.now());
      const result=daily(day,true);
      db.exec('COMMIT');return result;
    }catch(e){if(db.isTransaction)db.exec('ROLLBACK');throw e}
  }
  return {
    daily,closeDay,
    exists(id){return !!get.get(id)},
    match(id,amount){return typeof id==='string'&&tag.test(id)&&Number.isSafeInteger(amount)&&get.get(id)?.amount===amount},
    confirm(items){
       for(const t of items){
         if(!tag.test(t.id))return false;
         const a=get.get(t.id);
         if(!a||a.amount!==t.amount||a.at!==t.at)return false;
       }
       for(const t of items)ack.run(t.id,t.amount,t.at);
       return true;
    },
    next(){return next.get(Date.now()-120000)},
    read(after){return {rev:latest.get().n,rows:rows.all(after)}},
    info(){return {rev:notices(),warning:''}},
    close(){db.close()}
  };
}
module.exports={open};
