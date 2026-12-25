
;(function(){
 'use strict';
 const style=document.createElement('style');
 style.textContent=__FONT__;document.head.appendChild(style);
 document.documentElement.lang='vi';
 // MQTT có độ phân giải một giây. Tránh lặp nhãn mili giây lúc biểu đồ mới mở.
 // Chart.js thay thế toàn bộ mục time. Giữ cả parser, format và displayFormats.
 const scales=window.Chart?.scaleService;
 const defaults=scales?.getScaleDefaults?.('time')?.time;
 if(defaults)scales.updateScaleDefaults?.('time',{time:{...defaults,minUnit:'second'}});
 window.__loaMount=function mount(){
 const host=document.querySelector('ui-card-panel[node-id="ba1750ca01ab0003"] .nr-dashboard-cardcontainer');
 if(!host){setTimeout(mount,180);return}
 if(host.shadowRoot)return;
 const root=host.attachShadow({mode:'open'});
 root.innerHTML=__HTML__;
 __MAIN__
 };
 window.__loaMount();
})();
