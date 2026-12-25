'use strict';
// Hai giao diện được dựng từ cùng một bộ tệp. Dữ liệu và cấu hình không nằm trong HTML.
const fs=require('node:fs'), path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,'giao-dien',file),'utf8');
const font=read('inter.css'),css=read('kieu.css'),html=read('trang.html');
const csvSeparator=process.env.LOA_CSV_SEPARATOR===';'?';':',';
const main=read('dieu-khien.js').replace('__CSV_SEPARATOR__',csvSeparator),lib=read('thu-vien.js');
const shadowCss=css.replaceAll(':root[data-theme=night]',':host([data-theme=night])')
 .replaceAll(':root',':host').replace('body{margin:0;',':host{margin:0;');
const parts={__FONT__:JSON.stringify(font),__HTML__:JSON.stringify('<style>'+shadowCss+'</style>'+html),__MAIN__:main};
const desktop=lib+'\n'+read('khoi-tao.js').replace(/__FONT__|__HTML__|__MAIN__/g,key=>parts[key]);
const mobile='<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'+
 '<title>Loa Chuyển Khoản</title><link rel="icon" href="data:,"><style>'+font+css+'</style></head><body>'+html+
 '<script>'+lib+'\n</script><script>(()=>{const host=document.body,root=document;\n'+main+'\n})();</script></body></html>';
module.exports={desktop,mobile};
