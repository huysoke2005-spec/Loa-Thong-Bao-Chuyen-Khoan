"""Tạo dự án riêng cho đúng một tài khoản. Không đổi dự án cũ."""
from pathlib import Path
import binascii, json, hashlib, secrets, os, shutil, subprocess, tempfile
from sepay_live import require, Problem, number, binding

ROOT=Path(__file__).resolve().parent
PRIVATE=ROOT/'Rieng'
DATA=PRIVATE/'Du-lieu'
ESP=PRIVATE/'ESP32'
def qrdata(num):
    def tag(id,value):return id+('%02d'%len(value))+value
    route=tag('00','970422')+tag('01',number(num))
    bank=tag('00','A000000727')+tag('01',route)+tag('02','QRIBFTTA')
    raw='000201010211'+tag('38',bank)+'53037045802VN6304'
    return raw+'%04X'%binascii.crc_hqx(raw.encode('ascii'),65535)
def qr(num):
    s=subprocess.run(['node',str(ROOT/'tao-qr.cjs')],input=qrdata(num).encode('ascii'),capture_output=True,timeout=20)
    require(s.returncode==0,'Không tạo được QR. Kiểm tra Node.js.')
    n,bits=json.loads(s.stdout)
    require(21<=n<=65 and len(bits)==(n*n+7)//8)
    return '''#pragma once
#include <stdint.h>
namespace ScreenQR {
constexpr bool configured=true;
constexpr int side=%d;
constexpr char last4[]="%s";
constexpr uint8_t bits[]={%s};
inline bool dark(int x,int y){int k=y*side+x;return bits[k/8] & (128>>(k%%8));}
}
'''%(n,num[-4:],','.join(map(str,bits)))
def save(dir,uid,num):
    require(not PRIVATE.exists(),'Đã có thư mục Rieng. Không ghi đè, dùng 2-Khoi-dong.cmd.')
    w=dir/'include/wifi_config.h';b=dir/'include/broker_config.h'
    require(w.is_file() and b.is_file() and any(u in b.read_bytes() for u in (b'mqtts://broker.emqx.io:8883', b'mqtts://test.mosquitto.org:8886')),'Chọn đúng thư mục ESP32 V13 đang dùng.')
    require(ROOT!=dir and ROOT not in dir.parents and dir not in ROOT.parents,'Giải nén V14 ra thư mục mới, ngoài dự án cũ.')
    keys={k:secrets.token_hex(32) for k in ('dashboard','voice','key')}
    keys.update(account=binding(uid,num),tail=num[-4:],topic='loa-mb/lab/'+secrets.token_hex(16)+'/lux')
    h=qr(num)
    temp=Path(tempfile.mkdtemp(dir=ROOT,prefix='.cai-'))
    try:
        inc=temp/'ESP32/include'
        shutil.copytree(ROOT/'Mau-ESP32',temp/'ESP32',ignore=shutil.ignore_patterns('.pio','.vscode'))
        for f in (w,b):shutil.copyfile(f,inc/f.name)
        def put(name,txt):(inc/name).write_text('#pragma once\n'+txt+'\n',encoding='utf-8')
        put('giong_lan.h','constexpr char LOCAL_VOICE_KEY[]="'+keys['voice']+'";\nconstexpr char VOICE_IP_HINT[]="0.0.0.0";')
        put('dashboard_key.h','constexpr char DASHBOARD_KEY[]="'+keys['dashboard']+'";')
        put('lux_config.h','constexpr char LUX_TOPIC[]="'+keys['topic']+'";\nconstexpr uint8_t LUX_KEY[32]={'+','.join(map(str,bytes.fromhex(keys['key'])))+'};')
        put('mb_qr.h',h)
        (temp/'Du-lieu').mkdir()
        keys['qrhash']=hashlib.sha256((inc/'mb_qr.h').read_bytes()).hexdigest()
        (temp/'Du-lieu/ghep.json').write_text(json.dumps(keys),encoding='utf-8')
        (temp/'.gitignore').write_text('*\n')
        os.rename(temp,PRIVATE)
    finally:
        if temp.exists():shutil.rmtree(temp)
def select(api):
    items=list(api.accounts())
    require(items,'Chưa thấy tài khoản MB chính kết nối API Live. Vào Ngân hàng trên my.sepay.vn để kiểm tra kết nối MB cá nhân.')
    if PRIVATE.exists():
        cfg=json.loads((DATA/'ghep.json').read_text(encoding='utf-8'))
        items=[(u,n) for u,n in items if binding(u,n)==cfg['account'] and n[-4:]==cfg['tail']]
        require(len(items)==1,'Không tìm thấy đúng tài khoản MB đã ghép. Giữ nguyên thư mục Rieng.')
        require(hashlib.sha256((ESP/'include/mb_qr.h').read_bytes()).hexdigest()==cfg['qrhash'],'Tệp QR đã đổi. Dừng để kiểm tra.')
    else:
        print('Tài khoản MB chính đang hoạt động qua API trên SePay Live')
        for _,n in items: print('  MB ••••'+n[-4:])
        typed=input('Nhập đủ số tài khoản MB nhận tiền để đối chiếu tại máy, giữ số 0 đầu > ').strip()
        items=[(u,n) for u,n in items if n==typed]
        require(len(items)==1,'Số nhập chưa khớp duy nhất một tài khoản MB đang hoạt động.')
    return items[0]
