
'use strict';
const inDashboard=root!==document;
const $=id=>root.getElementById(id);
const shapes={left:"M15 5l-7 7 7 7",right:"M9 5l7 7-7 7",
 speaker:'M7 2h10a2.5 2.5 0 0 1 2.5 2.5v15A2.5 2.5 0 0 1 17 22H7a2.5 2.5 0 0 1-2.5-2.5v-15A2.5 2.5 0 0 1 7 2ZM12 6h.01M16 14a4 4 0 1 1-8 0 4 4 0 1 1 8 0Z',
 monitorPulse:'M4 3h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM12 17v4m-4 0h8M5.5 10H9l2-4 2.5 8 2-4h3',
 chartBars:'M3 3v15a2 2 0 0 0 2 2h16M8 15v-5m5 5V4m5 11V8',
 history:'M3 5v5h5M3.3 10a9 9 0 1 1 1 7M12 7.5V14l3.5 2',
 wallet:'M19 8V5a2 2 0 0 0-2.4-2L5 5.5A2.5 2.5 0 0 0 3 8v10a3 3 0 0 0 3 3h13a2 2 0 0 0 2-2V10a2 2 0 0 0-2-2H5.5A2.5 2.5 0 0 1 3.4 7M21 12h-4a2.5 2.5 0 1 0 0 5h4M17.6 14.5h.1',
 seal:'M6 5h12a3 3 0 0 1 3 3v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a3 3 0 0 1 3-3M8 3v4m8-4v4M3 10h18m-12 5 2 2 4-4',
 rise:'M2 17l7-7 4 4 9-9m-6 0h6v6',fall:'M2 7l7 7 4-4 9 9m-6 0h6v-6',done:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M7.5 12l3 3 6-6',
 moon:'M20.5 13A8.6 8.6 0 0 1 11 3.5a9 9 0 1 0 9.5 9.5z',adjust:'M3 6h5m4 0h9M3 17h9m4 0h5M12 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0m4 11a2 2 0 1 1-4 0 2 2 0 1 1 4 0',up:'M5 17 18 4M6 4h12v12',down:'M5 5l13 13M6 18h12V6',
 alert:'M12 8v5m0 4v.1M10.3 4a2 2 0 0 1 3.4 0l8 14a2 2 0 0 1-1.7 3H4a2 2 0 0 1-1.7-3Z',
 
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0M15 15l6 6',
 sync:'M4 11a8 8 0 0 1 14-5l2 2M20 3v5h-5M20 13a8 8 0 0 1-14 5l-2-2M4 21v-5h5',
 wave:'M3 10v4m4-8v12m5-16v20m5-15v10m4-7v4',
 incoming:'M17 7 7 17M7 7v10h10M22 12a10 10 0 1 1-10-10',
 calendar:'M6 5h12a3 3 0 0 1 3 3v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a3 3 0 0 1 3-3M8 3v4m8-4v4M3 11h18',
 phone:'M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2M11 18h2',
 clock:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 6v6l4 2',
 replay:'M3 11a9 9 0 1 1 2 7M3 5v6h6M11 9l5 3-5 3z',
 sound:'M3 9h4l5-4v14l-5-4H3zM15.8 8.5a5 5 0 0 1 0 7M18.7 5.5a9.2 9.2 0 0 1 0 13',
 minus:'M5 12h14',plus:'M5 12h14m-7-7v14',x:'M6 6l12 12M6 18 18 6',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',

 download:'M12 3v12m-5-5 5 5 5-5M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3',
 wifi:'M2 8a16 16 0 0 1 20 0M5.5 12a10 10 0 0 1 13 0M9 16a4.5 4.5 0 0 1 6 0M12 20h.01',
 mqtt:'M4 5h6v5H4zM14 15h6v5h-6zM14 7h3v5M10 17H7v-4',
 mic:'M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0ZM5 10v1a7 7 0 0 0 14 0v-1M12 18v4m-3 0h6',
 exit:'M10 4H4v16h6M9 12h12m-5-5 5 5-5 5',arrow:'M18 6 6 18M6 7v11h11',
 info:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 11v5m0-9v.3'
};
const icon=k=>'<svg class="ico" aria-hidden="true" viewBox="0 0 24 24"><path d="'+shapes[k]+'"/></svg>';
root.querySelectorAll('[data-icon]').forEach(el=>el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon)));
for(let i=0;i<62;i++){
 const x=i*6.3, env=(c,w)=>Math.exp(-Math.pow((x-c)/w,2));
 const h=6+(54*env(118,24)+158*env(204,33)+84*env(269,24)+41*env(333,15))*(.72+.28*Math.sin(i*2.02));
 $('bars').innerHTML+='<rect x="'+x+'" y="'+(125-h/2)+'" rx="2" width="3.6" height="'+h+'" style="--delay:-'+(i*17%67)/100+'s"/>';
}
for(let i=0;i<14;i++){
 let k=i-6.5;
 $('lines').innerHTML+='<path opacity=".19" stroke-width=".8" d="M0 '+(124+k*3)+' C 85 '+(156+k*9)+' 112 '+(80-k*4)+' 183 '+(119+k*10)+' S 285 '+(166-k*11)+' 396 '+(95+k*6)+'"/>';
}
const fmt=v=>new Intl.NumberFormat('vi-VN').format(v)+' đ';
const vn=(t,opt)=>new Date(t).toLocaleString('vi-VN',{...opt,timeZone:'Asia/Ho_Chi_Minh'});
const clock=t=>vn(t,{hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
const date=t=>vn(t,{day:'2-digit',month:'2-digit',year:'numeric'});
let state=null,token='',toastId,tracking=null,slide=false,locked=false,page=0,lastRender='',failed=false;
const modes=[...$('modes').children], labels=['Tự động','Thấp','Vừa','Cao'];
try{token=sessionStorage.getItem('loa-v14-token')||''}catch{}
function toast(s){$('toast').textContent=s;$('toast').hidden=false; clearTimeout(toastId);toastId=setTimeout(()=>$('toast').hidden=true,3300)}
function setVol(v){
 $('volVal').textContent=v===undefined?'—':v+'%';
 $('vol').value=v||0;$('vol').style.setProperty('--fill',(v||0)+'%');
}
const DAY=86400000,TZ=25200000;
const midnight=ms=>Math.floor((ms+TZ)/DAY)*DAY-TZ;
const iso=ms=>new Date(ms+TZ).toISOString().slice(0,10);
const monthIndex=ms=>{const d=new Date(ms+TZ);return d.getUTCFullYear()*12+d.getUTCMonth()};
const monthStart=m=>Date.UTC(Math.floor(m/12),m%12,1)-TZ;
const totalOf=items=>items.reduce((s,x)=>s+x.amount,0);
let cursor=null,period=0,chosen=[],label='',filename='',exporting=false;
let cache=[],seq=0,runId='';
async function hydrate(s){
 const auth=token;
 if(s.instance!==runId){seq=0;cache=[];runId=s.instance;lastRender='';page=0}
 const more=[];
 let end=seq;
 while(end<s.rev){
  const res=await request('history?after='+end);
  if(auth!==token||res.instance!==runId||!res.rows.length||res.rows[0].seq<=end)throw Error('Mở lại lịch sử.');
  if(!res.rows.every(t=>/^LIVE-[0-9a-f]{24}$/i.test(t.id)&&Number.isSafeInteger(t.at)&&Number.isSafeInteger(t.amount)))throw Error('Dữ liệu không hợp lệ.');
  more.push(...res.rows);end=res.rows.at(-1).seq;
 }
 if(more.length){
  cache=more.concat(cache).sort((a,b)=>b.at-a.at||b.seq-a.seq);
  seq=end;
 }
 s.txs=cache;s.rev=seq;return s;
}
const periods=[...$('period').children];
function interval(){
 const day=cursor??midnight(Date.now()),mo=monthIndex(day);
 let start=day,stop=day+DAY,span=3600000;
 if(period===1){start=day-((new Date(day+TZ).getUTCDay()+6)%7)*DAY;stop=start+7*DAY;span=DAY}
 if(period===2){start=monthStart(mo);stop=monthStart(mo+1);span=DAY}
 if(period===3){
  const xs=state.txs,m=monthIndex(xs.at(-1)?.at??day),end=monthIndex(xs[0]?.at??day);
  const step=Math.ceil((end-m+1)/12);
  return {start:monthStart(m),stop:monthStart(end+1),name:'Tất cả thời gian',
    count:Math.ceil((end-m+1)/step),index:t=>Math.floor((monthIndex(t)-m)/step),
    text:i=>{const a=m+i*step,b=Math.min(end,a+step-1),str=j=>date(monthStart(j)).slice(3);
     return [str(a)+(step>1&&a!==b?' – '+str(b):''),'T'+(a%12+1)]}};
 }
 const name=period===0?date(day):period===1?date(start).slice(0,5)+' – '+date(stop-1):'Tháng '+date(start).slice(3);
 return {start,stop,name,count:(stop-start)/span,index:t=>Math.floor((t-start)/span),
  text:i=>period===0?[String(i).padStart(2,'0')+':00 – '+String(i).padStart(2,'0')+':59',i+'h']:
  [date(start+i*DAY),period===1?['T2','T3','T4','T5','T6','T7','CN'][i]:String(i+1)]};
}
function barChart(r){
 const bins=Array.from({length:r.count},()=>({amount:0,n:0}));
 for(const t of chosen){const b=bins[r.index(t.at)];b.n++;b.amount+=t.amount}
 const peak=Math.max(...bins.map(x=>x.amount));
 const plot=$('plot');plot.replaceChildren();
 const step=r.count>24?5:r.count>12?4:r.count>8?2:1;
 let selected;
 function select(b,txt){selected?.classList.remove('focus');selected=b;b.classList.add('focus');$('barInfo').textContent=txt}
 bins.forEach(({amount,n},i)=>{
  const [full,short]=r.text(i),note=full+'  ·  '+n+' giao dịch  ·  '+fmt(amount);
  const b=document.createElement('button'),bar=document.createElement('i'),cap=document.createElement('small');
  b.setAttribute('aria-label',note);b.title=note;bar.style.height=(amount?Math.max(4,80*amount/peak):0)+'%';
  if(!amount)bar.className='zero';
  if(i%step===0)cap.textContent=short;
  b.append(bar,cap);b.onfocus=b.onmouseenter=b.onclick=()=>select(b,note);plot.append(b);
  if(peak&&peak===amount&&!selected)select(b,note);
 });
 if(!peak)$('barInfo').textContent='Chưa có giao dịch trong khoảng này.';
}
function slotOf(t){return t&&t.amount<=999999999&&state?.online&&!failed?0:-1}
function addReplay(row,t){
 const slot=slotOf(t);
 if(slot<0)return;
 const button=document.createElement('button');
 button.disabled=!state.device?.audio||!state.device?.volume||state.device?.busy||locked||state.pending;
 button.className='again';button.type='button';
 const title='Nghe lại '+fmt(t.amount)+' lúc '+clock(t.at);
 button.title=title;button.setAttribute('aria-label',title);
 button.innerHTML=icon('replay')+'<span>Nghe lại</span>';
 button.onclick=()=>action('replay',slot,t);
 row.appendChild(button);
}
function historyView(){
 if(!state.instance&&failed){
   $('sumCash').textContent='—';$('countCash').textContent='Đang chờ V14';
   $('summary').textContent='Chưa lấy được lịch sử từ laptop.';
   $('rows').replaceChildren();return;
 }
 const today=midnight(Date.now()),day=cursor??today;
 const key=[state.instance,state.rev,state.txs.length,page,period,day,today,state.online&&!failed,JSON.stringify(state.device?.slots)].join('|');
 if(lastRender===key)return;
 lastRender=key;
 const r=interval();
 periods.forEach((el,i)=>{el.classList.toggle('on',i===period);el.setAttribute('aria-pressed',String(i===period))});
 $('calendar').hidden=period===3;
 $('day').value=iso(day);$('day').max=iso(today);
 $('periodLabel').textContent=r.name;$('prev').disabled=r.start<=Date.UTC(2025,0,1)-TZ;
 $('later').disabled=r.stop>today;$('today').hidden=period===0&&day===today;
 label=r.name;filename=period===3?'Tat-ca':(['Ngay-','Tuan-','Thang-'][period]+iso(r.start).slice(0,period===2?7:10));
 const filter=readFilters();
 $('filterHint').hidden=!filter.error;$('filterHint').textContent=filter.error;
 const toggle=$('showAll');
 toggle.textContent=period===3?'Quay lại':'Xem tất cả';
 toggle.classList.toggle('returning',period===3);
 toggle.title=period===3?'Quay lại '+(previousHistory?.name??'hôm nay'):'Xem tất cả giao dịch, không áp dụng bộ lọc';
 $('reset').disabled=!filter.used;
 chosen=filter.error?[]:state.txs.filter(t=>t.at>=r.start&&t.at<r.stop&&filter.pass(t));
 if(filter.used){label+=' · Đã lọc';filename+='-Loc'}
 const items=chosen,total=totalOf(items),size=6;
 const max=Math.max(1,Math.ceil(items.length/size));page=Math.max(0,Math.min(max-1,page));
 $('sumCash').textContent=fmt(total);
 $('countCash').textContent=items.length+' giao dịch'+(filter.used?"  ·  Đã lọc":period===3?"  ·  Tất cả":"");
 $('summary').innerHTML=label+' &nbsp;·&nbsp; '+items.length+' giao dịch &nbsp;·&nbsp; <b>'+fmt(total)+'</b>';
 barChart(r);insights(chosen);
 $('excel').disabled=exporting||!items.length;
 $('rows').innerHTML=items.slice(page*size,page*size+size).map(x=>
   '<div class="item" title="'+x.id+'"><div class="iconbox">'+icon('arrow')+'</div><div><b>Tiền vào'+(x.source==='csv'?' · CSV':'')+'</b><span class="small">'+clock(x.at)+' &nbsp;·&nbsp; '+date(x.at)+'</span></div><span class="ref">'+x.id+'</span><span class="amount">+'+fmt(x.amount)+'</span></div>').join('')||
   '<div class="emptyList"><div class="iconbox">'+icon('incoming')+'</div><b>Chưa có tiền vào</b>'+(state.txs.length?'Kiểm tra khoảng thời gian hoặc bộ lọc.':'Đang chờ giao dịch mới từ tài khoản MB đã liên kết.')+'</div>';
 const shown=items.slice(page*size,page*size+size);
 $('rows').querySelectorAll('.item').forEach((row,i)=>addReplay(row,shown[i]));
 $('pages').hidden=max===1;$('page').textContent='Trang '+(page+1)+' / '+max;
 $('back').disabled=page===0;$('next').disabled=page+1===max;
}
const historyFields=['query','source','low','high'].map($);
let previousHistory=null;
function fillHistoryFilters(values=[]){
 historyFields.forEach((field,i)=>{field.value=values[i]??''});
}
function reloadHistory(){
 lastRender='';
 if(state)historyView();
}
function rerange(){page=0;reloadHistory()}
function selectPeriod(next,clearFilters=false){
 if(next===3&&period!==3){
  // Lưu lựa chọn, không sao chép dữ liệu giao dịch.
  previousHistory={period,cursor,page,name:label,day:midnight(Date.now()),
   values:historyFields.map(field=>field.value)};
 }else if(next!==3)previousHistory=null;
 if(clearFilters)fillHistoryFilters();
 period=next;
 rerange();
}
periods.forEach((el,i)=>el.onclick=()=>selectPeriod(i));
$('today').onclick=()=>{cursor=null;selectPeriod(0)};
$('showAll').onclick=()=>{
 if(period!==3){selectPeriod(3,true);return}
 const saved=previousHistory;
 if(!saved){cursor=null;selectPeriod(0);return}
 previousHistory=null;
 period=saved.period;
 cursor=saved.cursor??(saved.day===midnight(Date.now())?null:saved.day);
 page=saved.page;
 fillHistoryFilters(saved.values);
 reloadHistory();
};

$('day').onchange=()=>{if($('day').value&&$('day').validity.valid){cursor=$('day').valueAsNumber-TZ;rerange()}};
$('day').onclick=()=>{try{$('day').showPicker()}catch{}};
function move(inc){
 const r=interval();
 cursor=Math.max(Date.UTC(2025,0,1)-TZ,Math.min(midnight(Date.now()),inc>0?r.stop:r.start-DAY));rerange();
}
$('prev').onclick=()=>move(-1);$('later').onclick=()=>move(1);

function render(){
 const s=state,d=s.device,ok=s.online&&!failed,enabled=ok&&!locked&&!s.pending;
 $('app').hidden=false;$('login').hidden=true;
 $('phone').disabled=failed;
 $('date').textContent=date(Date.now());$('phone').hidden=!s.local||!s.allowPhone;$('leave').hidden=s.local;
 deviceStatus();
 const t=s.txs[0];$('money').classList.toggle('empty',!t);
 $('hero').classList.toggle('long',!!t&&t.amount>=10000000);
 $('hero').classList.toggle('playing',!!(ok&&d.busy));
 if($('money').dataset.latest!==(t?.id||'')){
 $('money').dataset.latest=t?.id||'';
 $('money').innerHTML=t?'<em>+</em>'+fmt(t.amount).split(' ')[0]+' <small>đ</small>':'Chưa có giao dịch';
 }
 $('when').textContent=t?clock(t.at)+'  ·  '+date(t.at):'Chưa có giao dịch';tickClock();
 if(!s.instance&&failed){
   $('money').textContent='Đang chờ V14';
   $('money').dataset.latest='pending';
   $('when').textContent='Mở 2-Khoi-dong.cmd để kết nối lại';
 }
 $('playLabel').textContent=ok&&d.busy?'Đang đọc…':'Nghe lại';
 $('replay').disabled=!enabled||!t||slotOf(t)<0||!d.volume||!d.audio||d.busy;
 if(!t||!ok)$('replay').title='Cần loa trực tuyến và có giao dịch.';
 else $('replay').title=!d.volume?'Tăng âm lượng trước khi nghe lại.':slotOf(t)<0?'Khoản này vượt giới hạn đọc.':'Đọc lại số tiền gần nhất';
 if(!slide&&!locked)setVol(d?.volume);
 $('minus').disabled=!enabled||d.volume===0;$('plus').disabled=!enabled||d.volume===100;$('vol').disabled=!enabled;
 paintLux();
 modes.forEach((b,i)=>{b.classList.toggle('on',d?.mode===i);b.setAttribute('aria-pressed',String(d?.mode===i));b.disabled=!enabled});
 dailyView(s,d,enabled,ok);
 historyView();
 $('rows').querySelectorAll('.again').forEach(btn=>{
   btn.disabled=!enabled||!d.volume||!d.audio||d.busy;
 });
}
$('next').onclick=()=>{page++;historyView()};$('back').onclick=()=>{page--;historyView()};
const headings=['Mã giao dịch','Thời gian nhận (UTC+7)','Số tiền (VND)','Chế độ'];
const liveMode='SePay Live';
function download(data,name,type){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type}));
 a.download='Loa-MB-Live-'+name;document.body.appendChild(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
$('excel').onclick=async()=>{
 if(!chosen.length||exporting)return;
 const items=chosen,rangeName=label,file=filename+'.xlsx';
 exporting=true;$('excel').disabled=true;
 try{
  const wb=new ExcelJS.Workbook();wb.creator='Loa MB V14';
  const sheet=wb.addWorksheet('Giao dịch MB',{views:[{state:'frozen',ySplit:5,showGridLines:false}],
   pageSetup:{paperSize:9,orientation:'landscape',fitToPage:true,fitToHeight:0,fitToWidth:1,printTitlesRow:'1:5'}});
  [48,29,25,19].forEach((n,i)=>sheet.getColumn(i+1).width=n);
  const cash='#,##0" đ"',end=items.length+5;
  function style(row,bg,fg,bold=false,h=24,sz=11){
    row.height=h;
    for(let i=1;i<=4;i++){
      const c=row.getCell(i);
      c.font={name:'Calibri',size:sz,bold,color:{argb:'FF'+fg}};
      c.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF'+bg}};
      c.alignment={vertical:'middle',indent:1,horizontal:i===3?'right':'left'};
    }
  }
  sheet.mergeCells('A1:D1');sheet.mergeCells('A2:D2');
  style(sheet.getRow(1),'102E41','FFFFFF',true,34,16);sheet.getCell('A1').value='LOA MB   /   Lịch sử giao dịch MB';
  style(sheet.getRow(2),'E6F4F3','285465',false,25);sheet.getCell('A2').value=rangeName+'    •    Giờ Việt Nam (UTC+7)    •    '+'SePay Live';
  const top=sheet.getRow(3);top.values=['Số giao dịch đang hiển thị',{formula:'SUBTOTAL(103,A6:A'+end+')',result:items.length},{formula:'SUBTOTAL(109,C6:C'+end+')',result:totalOf(items)},'Tổng tiền'];
  style(top,'D4F4EA','086659',true,31,13);top.getCell(3).numFmt=cash;
  sheet.getRow(4).height=7;
  sheet.getRow(5).values=headings;style(sheet.getRow(5),'126D68','FFFFFF',true,27);
  items.forEach((x,i)=>{
    const row=sheet.addRow([x.id,new Date(x.at+TZ),x.amount,liveMode]);
    style(row,i%2?'F0F6F8':'FAFCFD','203D50');row.getCell(2).numFmt='dd/mm/yyyy hh:mm:ss';
    row.getCell(3).numFmt=cash;row.getCell(3).font={name:'Calibri',size:11,bold:true,color:{argb:'FF08786A'}};
  });
  sheet.autoFilter='A5:D'+end;
  sheet.headerFooter.oddFooter='&LLoa MB   /   SePay Live&R&P / &N';
  download(await wb.xlsx.writeBuffer(),file,'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  toast('Đã tạo Excel cho '+items.length+' giao dịch.');
 }catch(e){toast('Không tạo được Excel. Thử chọn khoảng thời gian ngắn hơn.');console.error(e)}
 finally{exporting=false;$('excel').disabled=!chosen.length}
};
async function request(name,data){
 const headers={'x-loa':'14','x-loa-token':token};
 const opt={headers,cache:'no-store',signal:AbortSignal.timeout(3300)};
 if(data){opt.method='POST';headers['content-type']='application/json';opt.body=JSON.stringify(data)}
 const r=await fetch('/loa/'+name,opt),body=await r.json();
 if(r.status===401)showLogin();
 if(!r.ok)throw Error(body.error||'Chưa thực hiện được.');
 return body;
}
function showLogin(){
 forgetView();
 state=null;cache=[];runId='';seq=0;chosen=[];lastRender='';tracking=null;locked=slide=false;
 token='';try{sessionStorage.removeItem('loa-v14-token')}catch{}
 $('app').hidden=true;$('login').hidden=false;
 $('connection').classList.add('off');$('status').textContent='Chưa ghép';
 $('phone').hidden=true;$('leave').hidden=true;$('code').value='';
}
function done(note){if(!state)return;
 locked=false;tracking=null;slide=false;render();toast(note);
}
const statusText=['','Đã nhận lệnh','Loa đang đọc. Vui lòng chờ một chút.','Đang đồng bộ dữ liệu hoặc chờ đồng hồ loa. Thử lại sau.','Âm lượng đang bằng 0.','Loa chưa sẵn sàng phát.','Lệnh không hợp lệ.','Chưa nhận được xác nhận. Kiểm tra trạng thái loa.'];
async function refresh(){
 if(!host.isConnected)return;
 if(!$('login').hidden){setTimeout(refresh,1100);return}
 try{
  const sentToken=token;const s=await request('state?lux='+lastLight+'&run='+lightSession);if(sentToken!==token)return;await hydrate(s);if(sentToken!==token)return;failed=false;
  if(!s.online)slide=false;
  state=s;absorb(s);
  if(tracking){
    const found=s.results.find(i=>i.id===tracking.id);
    if(found)done(found.status===1?tracking.note:statusText[found.status]);
  }
  if(pinActive&&$('phonePopup').open&&s.paired>oldCount&&s.open===false){$('phonePopup').close();toast('Đã ghép điện thoại.')}
 }catch(e){
  if(!$('login').hidden)return;
  if(!inDashboard&&(!state||failed)){
    showLogin();$('loginError').textContent='Mất kết nối. Mở Kết nối điện thoại trên laptop để ghép lại.';return;
  }
  failed=true;
  state=state||{online:false,txs:[],local:true};
 }finally{
  if($('login').hidden&&state){
    if(tracking&&Date.now()>tracking.until)done(statusText[7]);
    render();
  }
  setTimeout(refresh,$('login').hidden?(locked?220:900):2800);
 }
}
async function action(op,value,tx){
 if(!state?.online||failed||locked||state.pending)return;
 if((op==='today'||op==='replay')&&(!state.device.volume||state.device.busy||!state.device.audio))return;
 if(op==='replay'&&(!tx||value<0||slotOf(tx)!==value))return toast('Loa vừa cập nhật. Hãy chọn lại giao dịch.');
 const note={volume:'Loa đã đặt âm lượng '+value+'%.',mode:'Đã chọn độ sáng '+labels[value]+'.',
   replay:'Loa đã nhận yêu cầu nghe lại.',today:'Loa đã nhận yêu cầu đọc tổng hôm nay.'}[op];
 locked=true;render();
 try{
   const r=await request('action',{op,value,tx:tx?.id,amount:tx?.amount});
   tracking={id:r.id,note,until:Date.now()+6200};
 }catch(e){done(e.message)}
}
$('vol').oninput=()=>{slide=true;setVol(+$('vol').value)};
$('vol').onchange=()=>{slide=false;action('volume',+$('vol').value)};
$('vol').onpointercancel=()=>{slide=false;render()};
$('minus').onclick=()=>action('volume',Math.max(0,state.device.volume-10));
$('plus').onclick=()=>action('volume',Math.min(100,state.device.volume+10));
modes.forEach((b,i)=>b.onclick=()=>action('mode',i));
$('replay').onclick=()=>{const t=state.txs[0];action('replay',slotOf(t),t)};
$('leave').onclick=async()=>{try{await request('phone',{logout:true})}catch{} showLogin()};
$('pairForm').onsubmit=async e=>{
 e.preventDefault();$('pairBtn').disabled=true;
 try{
   const r=await request('pair',{pin:$('code').value});
   token=r.token;try{sessionStorage.setItem('loa-v14-token',token)}catch{}
   state=await hydrate(await request('state?lux=0'));absorb(state);failed=false;$('loginError').textContent='';render();
 }catch(err){$('loginError').textContent=err.message}
 finally{$('pairBtn').disabled=false}
};
let timer,oldCount=0,pinActive=false,pairRequest=0;
function explain(t){
 $('help').hidden=true;$('pairStatus').hidden=false;$('pairStatus').textContent=t;
}
function qr(){
 const q=qrcode(0,'M');q.addData($('addresses').value);q.make();
 $('qr').innerHTML=q.createSvgTag(4,16);
}
$('addresses').onchange=qr;
async function phone(){
 if(!inDashboard||!state?.local)return;
 if(!$('phonePopup').open)$('phonePopup').showModal();
 const id=++pairRequest;
 const active=()=>id===pairRequest && $('phonePopup').open;
 clearInterval(timer);pinActive=false;
 explain('Đang tạo mã…');
 try{
   let x=await request('phone',{});
   for(let i=0;active()&&x.starting&&i<15;i++){
     await new Promise(resolve=>setTimeout(resolve,100));
     if(!active())return;
     x=await request('phone',{wait:true});
   }
   if(!active())return;
   if(x.starting)throw Error('Không mở được kết nối. Đóng cửa sổ ghép rồi thử lại.');
   oldCount=x.count;pinActive=true;
   if(!x.urls.length){explain('Không tìm thấy địa chỉ mạng riêng. Hãy kiểm tra kết nối Wi-Fi của laptop.');return}
   $('help').hidden=false;$('pairStatus').hidden=true;
   $('addresses').replaceChildren(...x.urls.map(url=>new Option(url,url)));qr();
   $('pin').textContent=x.pin;$('renew').hidden=true;
   $('unlink').hidden=x.count===0;
   const stop=Date.now()+120000;
   clearInterval(timer);
   function tick(){
     const left=Math.max(0,Math.ceil((stop-Date.now())/1000));
     $('timer').textContent=left?'Còn '+left+' giây':'Mã đã hết hạn';
     if(!left){clearInterval(timer);$('renew').hidden=false;$('pin').textContent='—'}
   }
   tick();timer=setInterval(tick,1000);
 }catch(e){if(active())explain(e.message)}
}
$('phone').onclick=$('renew').onclick=phone;
$('closePhone').onclick=()=>$('phonePopup').close();
$('phonePopup').onclose=()=>{
 ++pairRequest;clearInterval(timer);$('pin').textContent='';$('qr').replaceChildren();
 pinActive=false;request('phone',{cancel:true}).catch(()=>{});
};
$('unlink').onclick=async()=>{
 try{await request('phone',{revoke:true});$('phonePopup').close();toast('Đã ngắt các điện thoại.')}
 catch(e){explain(e.message)}
};
// Tìm trong kỳ đang xem. Chỉ chấp nhận số nguyên VND và dấu phân nhóm.
function readFilters(){
 const text=$('query').value.trim().toLowerCase(),source=$('source').value;
 const a=$('low').value.trim(),b=$('high').value.trim();
 const parse=s=>/^(?:\d+|\d{1,3}(?:[., ]\d{3})+)$/.test(s)?Number(s.replace(/[., ]/g,'')):NaN;
 const lo=a?parse(a):0,hi=b?parse(b):Infinity,asCash=parse(text);
 let error='';
 if(!Number.isSafeInteger(lo)||(b&&!Number.isSafeInteger(hi)))error='Nhập số đồng nguyên, ví dụ 125.000.';
 else if(lo>hi)error='Số tiền tối thiểu phải nhỏ hơn hoặc bằng mức tối đa.';
 return {used:!!(text||a||b||source),error,pass:t=>(!source||source===t.source)&&lo<=t.amount&&t.amount<=hi&&
   (!text||t.id.toLowerCase().includes(text)||t.amount===asCash)};
}
for(const field of historyFields)field.oninput=rerange;
$('reset').onclick=()=>{fillHistoryFilters();rerange()};
$('speakDaily').onclick=()=>action('today',0);
function dailyView(s,d,enabled,ok){
 const v=s.daily,svc=failed?null:s.services;
 $('openSeal').disabled=!v||failed||!svc?.bank;
 $('speakDaily').disabled=!enabled||!svc?.bank||!d.clock||!v||!d.volume||!d.audio||d.busy||!!d.sync;
 $('live').hidden=!ok||!d.busy;
 $('live').textContent=ok&&d.busy?'Đang đọc'+(d.queued?' · '+d.queued+' chờ':''):'';
 const issues=[];
 if(ok)for(const [k,label] of [['lostInput','tràn hàng nhận'],['lostSync','tràn hàng đồng bộ'],['lostVoice','tràn hàng đọc'],['failedVoice','lỗi phát']]){
  if(d[k])issues.push(d[k]+' '+label);
 }
 $('issues').hidden=!issues.length;
 const issueText=issues.length?'Từ lần bật loa gần nhất có '+issues.join(', ')+'. Đối chiếu lịch sử với SePay Live.':'';
 if($('issues').textContent!==issueText)$('issues').textContent=issueText;
 if(!v)return;
 daySummary(v);
}
function daySummary(v){
 const cash=fmt(v.total);
 $('dailyCash').textContent=cash.slice(0,-2);
 const unit=document.createElement('small');
 unit.textContent=' đ';
 $('dailyCash').append(unit);
 $('dailyCash').dataset.size=cash.length>15?'xl':cash.length>12?'lg':'md';
 $('dailyNumber').textContent=v.n.toLocaleString('vi-VN');
 $('dayReceipts').setAttribute('aria-label','Xem '+$('dailyN').textContent+' hôm nay');
 if($('receiptDetails').open)fillReceiptList(v);
 $('prevCash').textContent=fmt(v.prev.total);
 const diff=v.total-v.prev.total,tag=$('dayChange');
 tag.hidden=!v.prev.total;
 if(v.prev.total){
  const pc=Math.abs(diff/v.prev.total*100);
  tag.className=diff<0?'down':diff>0?'up':'equal';
  tag.innerHTML=icon(diff<0?'fall':diff>0?'rise':'minus');
  tag.append(!diff?'Bằng nhau':(diff>0?'Tăng ':'Giảm ')+(pc<.1?'<0,1':pc.toLocaleString('vi-VN',{maximumFractionDigits:1}))+'%');
 }
 const status=$('lastSeal');
 status.className=v.changed?'changed':v.saved?'saved':'';
 const msg=v.changed?'Có giao dịch mới sau khi chốt':v.saved?'Đã chốt lúc '+clock(v.saved.savedAt):'';
 if(status.textContent!==msg){
  status.innerHTML=msg?icon(v.changed?'alert':'done')+'<span>'+msg+'</span>':'';
 }
}
function fillReceiptList(v){
 const list=$('receiptList');
 const key=[v.day,state.rev,v.n,v.total].join('/');
 if(list.dataset.key===key)return;
 list.dataset.key=key;
 $('receiptDate').textContent=v.day.split('-').reverse().join('/');
 $('receiptCount').textContent=$('dailyN').textContent;
 $('receiptCash').textContent=fmt(v.total);
 const items=state.txs.filter(t=>iso(t.at)===v.day).sort((a,b)=>b.at-a.at);
 $('receiptEmpty').hidden=items.length>0;
 list.replaceChildren(...items.map(t=>{
  const entry=document.createElement('li');
  entry.innerHTML='<span class="iconbox">'+icon('arrow')+'</span><div><time></time><small></small></div><strong></strong>';
  const time=entry.querySelector('time');
  time.dateTime=new Date(t.at).toISOString();
  time.textContent=clock(t.at);
  entry.querySelector('small').textContent=t.id;
  entry.querySelector('strong').textContent='+'+fmt(t.amount);
  return entry;
 }));
}
$('dayReceipts').onclick=()=>{
 if(!state?.daily)return;
 fillReceiptList(state.daily);
 $('receiptDetails').showModal();
 $('receiptList').scrollTop=0;
};
let sealRequest=0,currentSeal=null;
function paintSeal(v){
 currentSeal=v;
 $('sealBody').hidden=false;
 $('sealSum').textContent=fmt(v.total);
 $('sealCount').textContent=v.n.toLocaleString('vi-VN');
 $('sealPeak').textContent=v.n?fmt(v.peak):'—';
 $('sealMin').textContent=v.n && Number.isSafeInteger(v.minimum)?fmt(v.minimum):'—';
 $('snapshots').hidden=!v.snapshots?.length;
 $('sealHistory').replaceChildren();
 for(const item of v.snapshots||[]){
   const line=document.createElement('div');
   line.textContent=clock(item.savedAt)+' '+date(item.savedAt)+'  ·  '+item.n+' giao dịch  ·  '+fmt(item.total);
   $('sealHistory').append(line);
 }
 $('saveSeal').disabled=!v.n||!!v.saved&&!v.changed;
 $('saveSeal').textContent=!v.n?'Chưa có giao dịch':v.changed?'Lưu bản chốt mới':v.saved?'Đã chốt':'Lưu bản chốt';
 $('sealInfo').className='warn';
 $('sealInfo').textContent=v.changed?'Đã phát sinh thêm giao dịch. Bản chốt trước vẫn được lưu.':
   !state?.online?'Loa đang ngoại tuyến. Chỉ tính dữ liệu đã lưu trên máy.':
   state.device?.lostSync||state.device?.lostInput||state.warning?'Kiểm tra cảnh báo đồng bộ trước khi chốt.':'';
}
async function loadSeal(){
 const id=++sealRequest,day=$('sealDay').value;
 currentSeal=null;$('snapshots').open=false;$('sealBody').hidden=true;$('saveSeal').disabled=true;
 $('saveSeal').textContent='Lưu bản chốt';$('sealInfo').className='warn';
 if(!day||!$('sealDay').validity.valid){$('sealInfo').textContent='Chọn ngày hợp lệ đến hôm nay.';return}
 $('sealInfo').textContent='Đang lấy số liệu…';
 try{
  const v=await request('summary?day='+encodeURIComponent(day));
  if(id===sealRequest)paintSeal(v);
 }catch(e){if(id===sealRequest)$('sealInfo').textContent=e.message}
}
$('sealDay').onchange=loadSeal;
$('openSeal').onclick=()=>{
 $('sealDay').max=$('sealDay').value=state.daily.day;
 $('closeSheet').showModal();loadSeal();
};
$('exitSeal').onclick=()=>$('closeSheet').close();
$('closeSheet').onclose=()=>{sealRequest++;currentSeal=null};
$('saveSeal').onclick=async()=>{
 if(!currentSeal||$('saveSeal').disabled)return;
 const {day,n,total}=currentSeal,id=++sealRequest;
 $('saveSeal').disabled=true;
 try{
  const v=await request('close',{day,n,total});
  if(id!==sealRequest)return;
  paintSeal(v);
  $('sealInfo').className='';$('sealInfo').textContent='Đã lưu bản chốt trên laptop.';
  if(state?.daily.day===day){state.daily=v;render()}
 }catch(e){
   if(id!==sealRequest)return;
   $('sealInfo').textContent=e.message;
   $('saveSeal').textContent='Đóng và mở lại để cập nhật';
 }
};

// Giao diện dùng chung
const html=inDashboard?host:document.documentElement;
const scroller=inDashboard?document.body:window;
const pad=n=>String(n).padStart(2,'0');
const localHour=t=>new Date(t+TZ).getUTCHours();
const slotLabel=h=>pad(h)+':00 – '+pad(h)+':59';
const nav=[...root.querySelectorAll('nav button')];
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
for(const b of nav)b.onclick=()=>{
 const behavior=reduced.matches?'instant':'smooth';
 if(b.dataset.go==='overview')scroller.scrollTo({top:0,behavior});
 else $(b.dataset.go).scrollIntoView({block:'start',behavior});
};
function mark(){
 let ix=0;
 nav.forEach((b,i)=>{if($(b.dataset.go).getBoundingClientRect().top<=root.querySelector('header').offsetHeight+38)ix=i});
 if((inDashboard?document.body.scrollTop:window.scrollY)+innerHeight>=(inDashboard?document.body:html).scrollHeight-3)ix=nav.length-1;
 nav.forEach((b,i)=>b.setAttribute('aria-current',String(ix===i)));
}
scroller.addEventListener('scroll',mark,{passive:true});
root.querySelectorAll('dialog').forEach(el=>{
 el.addEventListener('click',e=>{if(e.target===el){const r=el.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)el.close()}});
});
for(const b of root.querySelectorAll('[data-dismiss]'))b.onclick=()=>b.closest('dialog').close();
function theme(night,remember=false){
 html.dataset.theme=night?'night':'day';
 if(inDashboard){
  const st=document.documentElement.style;
  st.setProperty('--loa-bg',night?'#0a1721':'#f1f6f6');
  st.setProperty('--loa-ink',night?'#ecf5f8':'#112f40');
  document.documentElement.dataset.theme=html.dataset.theme;
 }
 const b=$('theme');b.innerHTML=icon(night?'sun':'moon');
 b.title=night?'Bật giao diện sáng':'Bật giao diện tối';
 b.setAttribute('aria-label',b.title);b.setAttribute('aria-pressed',String(night));
 if(remember)try{localStorage.setItem('loamb14-view',html.dataset.theme)}catch{}
}
try{html.dataset.theme=localStorage.getItem('loamb14-view')||'day'}catch{}
theme(html.dataset.theme==='night');
$('theme').onclick=()=>theme(html.dataset.theme!=='night',true);
function tickClock(){
 const t=Date.now(),tx=state?.txs[0];
 $('nowVN').textContent=clock(t);
 $('date').textContent=date(t);
 const delta=tx?Math.max(0,Math.floor((t-tx.at)/1000)):0;
 $('age').textContent=!tx?'':delta<10?'Vừa xong':delta<60?delta+' giây trước':delta<3600?Math.floor(delta/60)+' phút trước':delta<86400?Math.floor(delta/3600)+' giờ trước':Math.floor(delta/86400)+' ngày trước';
}
function insights(items){
 const bins=Array(24).fill(0);
 let lo=Infinity,hi=0;
 for(const t of items){
   lo=Math.min(t.amount,lo);hi=Math.max(t.amount,hi);
   bins[localHour(t.at)]++;
 }
 const peak=Math.max(...bins),tied=bins.flatMap((n,h)=>n===peak&&n?[h]:[]);
 $('highest').textContent=items.length?fmt(hi):'—';
 $('lowest').textContent=items.length?fmt(lo):'—';
 $('peakTime').disabled=!peak;
 $('peakTime').textContent=!peak?'—':tied.length>1?tied.length+' khung giờ':slotLabel(tied[0]);
 $('peakCount').textContent=!peak?'Chưa có dữ liệu':tied.length>1?peak+' giao dịch mỗi giờ':peak+' giao dịch';
 $('hourScope').textContent=label+' · '+items.length+' giao dịch';
 $('hoursDetail').replaceChildren();
 bins.forEach((n,h)=>{
  if(!n)return;
  const row=document.createElement('div');
  row.className=n===peak?'peak':'';
  row.innerHTML='<span>'+slotLabel(h)+'</span><i style="--w:'+n/peak*100+'%"></i><b>'+n+'</b>';
  $('hoursDetail').appendChild(row);
 });
}
$('peakTime').onclick=()=>$('hourReport').showModal();
let recentKey=null;
function showActivity(rows){
 const view=rows.slice(0,7);
 const key=JSON.stringify(view);
 if(key===recentKey)return;
 const list=$('recent'),items=document.createDocumentFragment();
 for(const a of view){
  const li=document.createElement('li');
  const kind=Object.prototype.hasOwnProperty.call(shapes,a.kind)?a.kind:'clock';
  li.innerHTML=icon(kind)+'<span></span><time></time>';
  li.querySelector('span').textContent=a.text;
  const el=li.querySelector('time');
  el.textContent=clock(a.at);el.title=date(a.at);
  items.append(li);
 }
 if(!view.length){
  const li=document.createElement('li');
  li.className='noActivity';li.textContent='Chưa có hoạt động trong phiên này.';
  items.append(li);
 }
 list.replaceChildren(items);
 recentKey=key;
}
// Đồ thị được dựng theo thời gian thực tế của mẫu, bỏ qua các quãng mất dữ liệu.
let minutes=1,samples=[],points=[],activeIndex=null;
const durationButtons=[...$('dur').children];
for(const b of durationButtons)b.onclick=()=>{
 minutes=+b.dataset.min;
 for(const other of durationButtons){other.classList.toggle('on',other===b);other.setAttribute('aria-pressed',String(other===b))}
 clearProbe();drawLux();
};
function paintLux(){
 const x=samples.at(-1),ok=!failed&&!!x&&Date.now()-x.received<7500&&Date.now()-x.at<16000;
 $('nativeInfo').textContent=ok?'Độ rọi hiện tại và biểu đồ 5 phút gần nhất.':'Đang chờ số đo mới từ ESP32.';
 $('nativeLux').classList.toggle('waiting',!ok);
 const v=ok?x.lx:null;
 $('sensor').classList.toggle('waiting',!ok);
 $('luxSource').textContent=ok?'MQTT ESP32 · '+clock(x.at):'Chờ dữ liệu MQTT';
 const reading=ok?v.toLocaleString('vi-VN'):'—';
 $('lux').textContent=reading;
 const direct=state?.online&&!failed?state.device?.lux:null;
 $('controlLux').textContent=ok?reading+' lx':direct!=null?'Nội bộ · '+direct.toLocaleString('vi-VN')+' lx':'— lx';
 const max=[500,1000,2000,5000,10000,20000,50000,100000,1000000].find(n=>n>=v)||1000000;
 const percent=ok?Math.max(0,Math.min(1,v/max)):0;
 $('meterLux').setAttribute('aria-label',ok?'Độ rọi môi trường '+reading+' lx':'Chờ dữ liệu BH1750');
 $('lux').setAttribute('font-size',reading.length>6?'26':'36');
 $('arc').setAttribute('stroke',v<40?'#3179b3':v<350?'#079781':'#dd8722');
 $('topLux').textContent=max.toLocaleString('vi-VN');
 $('arc').setAttribute('stroke-dasharray',100*percent+' 100');
 $('arc').style.opacity=$('pinLux').style.opacity=ok?'1':'0';
 $('pinLux').setAttribute('transform','rotate('+(180*percent)+' 210 201)');
 $('readAt').textContent=ok?'':'Cập nhật lần cuối '+(x?clock(x.at):'—');
}
function drawLux(){
 const w=$('chart').clientWidth,h=$('chart').clientHeight;if(!w||!h)return;
 const end=Date.now(),span=minutes*60000,start=end-span;
 const rows=samples.filter(p=>p.at>=start&&p.at<=end);
 const svg=$('trendLux'),left=rows.some(p=>p.lx>=100000)?68:rows.some(p=>p.lx>=1000)?48:33,right=18,bottom=h-25,top=10;
 svg.setAttribute('viewBox','0 0 '+w+' '+h);
 let maxY=10;
 for(const e of rows)maxY=Math.max(maxY,e.lx);
 const mid=maxY/4,scale=10**Math.floor(Math.log10(mid));
 const step=([1,1.25,1.5,2,2.5,3,4,5,6,7.5,8,10].find(v=>v*scale>=mid)||10)*scale;
 const sx=t=>left+(w-left-right)*(t-start)/span,sy=lx=>bottom-(bottom-top)*lx/(step*4);
 points=rows.map(e=>({x:sx(e.at),y:sy(e.lx),...e}));
 const usable=w-left-right;
 const n=minutes===1?(usable<258?2:usable<344?3:usable<510?4:6):(w<370?3:w<560?4:6);
 let g='<defs><linearGradient id="area" x1="0" y1="0" x2="0" y2="1"><stop stop-color="var(--green)" stop-opacity=".23"/><stop offset="1" stop-color="var(--green)" stop-opacity=".015"/></linearGradient></defs>';
 for(let i=0;i<5;i++){
  const y=sy(i*step);
  g+='<path d="M'+left+' '+y+'H'+(w-right)+'" stroke="var(--grid)"/><text x="'+(left-8)+'" y="'+(y+4)+'" text-anchor="end">'+(i*step).toLocaleString('vi-VN')+'</text>';
 }
 for(let i=0;i<=n;i++){
  const t=start+i/n*span,x=sx(t);
  const v=clock(t).slice(0,minutes===1||(minutes===5&&w>395)?8:5);
  g+='<text x="'+(i===0?left:i===n?w-right:x)+'" y="'+(h-4)+'" text-anchor="'+(i===0?'start':i===n?'end':'middle')+'">'+v+'</text>';
 }
 let part=[];
 function path(){
   if(!part.length)return;
   const first=part[0],last=part.at(-1);
   const data='M'+part.map(p=>p.x.toFixed(1)+' '+p.y.toFixed(1)).join('L');
   g+='<path fill="url(#area)" d="'+data+'V'+bottom+'H'+first.x+'Z"/><path fill="none" stroke="var(--green)" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" d="'+data+'"/>';
   if(part.length===1)g+='<circle cx="'+first.x+'" cy="'+first.y+'" r="2.5" fill="var(--green)"/>';
   part=[];
 }
 for(const p of points){
   if(part.length&&(p.gap||p.at-part.at(-1).at>7500))path();
   part.push(p);
 }
 path();
 const last=points.at(-1);
 if(last)g+='<circle cx="'+last.x+'" cy="'+last.y+'" r="4" stroke="var(--paper)" stroke-width="2" fill="var(--green)"/>';
 svg.innerHTML=g;
 $('chart').setAttribute('aria-valuemax',String(Math.max(0,points.length-1)));
 $('chart').setAttribute('aria-valuenow',String(Math.max(0,points.length-1)));
 $('chart').setAttribute('aria-valuetext',last?clock(last.at)+' · '+last.lx+' lx':'Chưa có dữ liệu');
 $('emptyLux').hidden=!!last;
 if(activeIndex!==null)probe(activeIndex);
}
function probe(ix){
 if(!points.length)return clearProbe();
 activeIndex=Math.max(0,Math.min(points.length-1,ix));
 const e=points[activeIndex],bar=$('probe'),tip=$('tipLux');
 bar.hidden=tip.hidden=false;bar.style.left=e.x+'px';
 tip.textContent=clock(e.at)+' · '+e.lx+' lx';
 tip.style.left=Math.max(0,Math.min(e.x-tip.offsetWidth*.5,$('chart').clientWidth-tip.offsetWidth))+'px';
 tip.style.top=Math.max(0,e.y-41)+'px';
 $('chart').setAttribute('aria-valuenow',String(activeIndex));
 $('chart').setAttribute('aria-valuetext',tip.textContent);
}
function clearProbe(){activeIndex=null;$('probe').hidden=$('tipLux').hidden=true}
function pointer(e){
 const x=e.clientX-$('chart').getBoundingClientRect().left;
 let j=0;
 points.forEach((p,i)=>{if(Math.abs(x-p.x)<Math.abs(x-points[j].x))j=i});
 probe(j);
}
$('chart').onpointermove=$('chart').onpointerdown=pointer;
$('chart').onpointerleave=$('chart').onblur=clearProbe;
$('chart').onkeydown=e=>{
 if(!['Home','End','ArrowLeft','ArrowRight'].includes(e.key))return;
 e.preventDefault();
 probe(e.key==='Home'?0:e.key==='End'?points.length-1:(activeIndex??points.length-1)+(e.key==='ArrowRight'?1:-1));
};
const chartObserver=new ResizeObserver(()=>{drawLux();mark()});chartObserver.observe($('chart'));

// Cập nhật các mẫu đã xác thực từ Node-RED. Laptop và điện thoại nhận cùng dữ liệu.
let lightSession='',lastLight=0;
function absorb(s){
 if(s.instance!==lightSession){
  lightSession=s.instance;lastLight=0;samples=[];clearProbe();
 }
 let changed=false;
 for(const x of s.light||[]){
  if(!Number.isSafeInteger(x.at)||x.at<=lastLight||!Number.isSafeInteger(x.lx)||x.lx<0||x.lx>=1000000||!Number.isSafeInteger(x.received))continue;
  lastLight=x.at;
  samples.push(x);changed=true;
 }
 while(samples.length&&(samples[0].at<Date.now()-3600000||samples.length>3601))samples.shift();
 if(changed)drawLux();
}
function forgetView(){
 for(const dialog of root.querySelectorAll('dialog[open]'))dialog.close();
 samples=[];lastLight=0;lightSession='';previousHistory=null;cursor=null;period=page=0;
 clearProbe();fillHistoryFilters();showActivity([]);
 $('rows').replaceChildren();$('receiptList').replaceChildren();delete $('receiptList').dataset.key;
 $('money').textContent='—';delete $('money').dataset.latest;
 $('dayReceipts').disabled=true;
}
function serviceStatus(id,value){
 const el=$(id);
 const next=value===true?'Đã kết nối':value===false?'Mất kết nối':'Đang chờ';
 const tone=value===true?'ok':value===false?'warn':'pending';
 if(el.className!==tone)el.className=tone;
 if(el.textContent!==next)el.textContent=next;
}
function deviceStatus(){
 const s=state,d=s.device,ok=s.online&&!failed;
 // Đánh giá MQTT ở cả loa và laptop. SePay vẫn có thể hoạt động khi loa mất mạng.
 const svc=failed?null:s.services;
 const speaker=failed?null:ok?true:s.lastSeen?false:null;
 const mqtt=ok&&d.mqtt===true&&svc?.mqtt===true;
 serviceStatus('speakerState',speaker);
 serviceStatus('mqttState',mqtt?true:(speaker===false||svc?.mqtt===false||(ok&&d.mqtt===false))?false:null);
 serviceStatus('sepayState',svc?.bank);

 const live=ok&&d.clock&&!d.storageIssue&&s.services?.bank;
 $('connection').classList.toggle('off',!live);
 $('status').textContent=failed?'Mất kết nối':!ok?'Chờ loa':!d.clock?'Chờ giờ ESP32':d.storageIssue?'Lỗi lưu':!live?'Chờ SePay':'MB ····'+s.services.account;
 const activity=!ok?'Mất kết nối':!d.audio?'Lỗi âm thanh':!d.volume?'Tắt tiếng':d.busy?'Đang đọc':!live?'Đang chờ':'Sẵn sàng';
 $('operating').textContent=activity;
 $('operating').dataset.tone=(!ok||!d.audio)?'alert':!d.volume?'mute':d.busy?'read':'ready';
 const latest=samples.at(-1);
 const warning=failed?'Dashboard mất kết nối với laptop. Kiểm tra cửa sổ V14. Trang đang thử lại.':
 s.warning||(!ok?'Chưa kết nối với ESP32. Kiểm tra nguồn loa và Wi-Fi. Trang sẽ tự kết nối lại.':
 !d.clock?'Chờ ESP32 đồng bộ giờ qua Internet.':
 d.storageIssue?'Loa báo lỗi bộ nhớ. Kiểm tra Serial Monitor trước khi ngắt nguồn.':
 !d.audio?'Loa báo lỗi âm thanh. Kiểm tra Serial Monitor.':
 !d.voice?'Lần phát trước bị gián đoạn. Kiểm tra dịch vụ giọng nói rồi nhấn Nghe lại.':
 !s.services?'Đang chờ trạng thái dịch vụ. Hãy kiểm tra cửa sổ V14 trên laptop.':
 !s.services.bank?'SePay Live chưa sẵn sàng. Kiểm tra cửa sổ V14.':
 !mqtt?'Chưa có MQTT cho cảm biến. Giao dịch MB dùng mạng nội bộ.':
 !latest||Date.now()-latest.received>7500?'Đang chờ số đo BH1750 qua MQTT.':'');
 const banner=$('notice');
 banner.hidden=!warning;
 if(banner.textContent!==warning){
  banner.replaceChildren();
  if(warning){
   banner.innerHTML=icon('alert')+'<span></span>';
   banner.querySelector('span').textContent=warning;
  }
 }
 $('dayReceipts').disabled=!s.daily;
 if(!s.daily)$('openSeal').disabled=true;
 showActivity(s.activity||[]);
}
// Chính các nút Gauge và Chart trong flow vẫn có thể xem trên laptop.
let widgetObserver;
if(inDashboard){
 const attach=()=>{
  for(const [id,name] of [['002c','gauge'],['002d','chart']]){
   const card=host.querySelector('md-card[node-id="ba1750ca01ab'+id+'"]');
   if(card&&card.slot!==name)card.slot=name;
  }
 };
 widgetObserver=new MutationObserver(attach);widgetObserver.observe(host,{childList:true});attach();
 $('luxBadge').disabled=false;
 $('luxBadge').title='Xem Gauge và Chart gốc của Node-RED';
 $('luxBadge').setAttribute('aria-haspopup','dialog');
 $('luxBadge').onclick=()=>{
  $('nativeLux').showModal();
  requestAnimationFrame(()=>{
   window.dispatchEvent(new Event('resize'));
   const svg=host.querySelector('[slot="gauge"] svg');
   if(!svg||svg.hasAttribute('viewBox'))return;
   const rect=svg.getBBox();
   if(rect.width>30)svg.setAttribute('viewBox',[rect.x-8,rect.y-10,rect.width+16,rect.height+17].join(' '));
  });
 };
}
let drawAt=0;
const ticker=setInterval(()=>{
 if(!host.isConnected){
  clearInterval(ticker);widgetObserver?.disconnect();chartObserver.disconnect();
  scroller.removeEventListener('scroll',mark);return;
 }
 if(!state||!$('login').hidden)return;
 tickClock();paintLux();
 if(Date.now()-drawAt>1900){drawLux();drawAt=Date.now()}
},1000);
paintLux();tickClock();mark();
refresh();
