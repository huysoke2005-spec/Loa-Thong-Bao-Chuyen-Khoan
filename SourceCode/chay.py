import os, sys, time, shutil, json, subprocess, http.client, sqlite3, threading
from pathlib import Path
import may_tinh as win
import cai_dat as setup
from sepay_live import API, Ledger, Problem, Retry, require
ROOT=setup.ROOT
def credential():
    f=win.vault()
    saved=f.is_file()
    if saved:
        print('Dùng API Token Live đã lưu riêng cho tài khoản Windows này.')
        token=win.protect(f.read_bytes(),True).decode()
    else:
        print('Dán API Token Live trong hộp có che ký tự. Nếu không thấy hộp, nhấn Alt+Tab.')
        token=win._ask_key()
    api=API(token)
    uid,num=setup.select(api)
    print('Đã đối chiếu MB ••••'+num[-4:]+' với SePay Live.')
    if not saved and input('Máy cá nhân • Lưu API Token bằng Windows DPAPI cho lần sau? [y/N] > ').lower().strip()=='y':
        f.parent.mkdir(parents=True,exist_ok=True)
        with f.open('xb') as stream:stream.write(win.protect(token.encode()))
        print('Muốn bỏ khóa đã lưu, đóng V14 rồi mở 3-Quen-token.cmd.')
    return api,uid,num

def build():
    exe=Path.home()/'.platformio/penv/Scripts/platformio.exe'
    cmd=str(exe) if exe.is_file() else shutil.which('pio.exe')
    if cmd:
        print('Biên dịch thử bằng PlatformIO. Bước này không nạp lên loa.')
        require(subprocess.run([cmd,'run'],cwd=setup.ESP).returncode==0,'Biên dịch chưa thành công. Mở Rieng\\ESP32 trong PlatformIO, chọn Build. Giữ kín tệp cấu hình và khóa.')
    print('Dự án riêng ở',setup.ESP)
    print('Trong VS Code, mở đúng thư mục trên. Chọn PlatformIO → Upload, không dùng Erase Flash.')
    print('Sau khi nạp, TFT báo CHO MB. Quét QR bằng app ngân hàng để kiểm tra đúng tên, số tài khoản và MB, chưa chuyển tiền.')
    print('Nếu đúng, chạy 2-Khoi-dong.cmd. Nếu sai, dừng lại, không sử dụng QR.')
def prepare():
    if setup.PRIVATE.exists():
        print('Đã có dự án V14. Giữ nguyên dữ liệu và khóa ghép.')
        build();return
    old=win.select_folder('Loa-MB-V13',['Du-lieu/ban-v13.json','Node-RED/package-lock.json'],[])
    esp=win.select_folder('ESP32',['include/wifi_config.h','include/broker_config.h','platformio.ini'],[p/'rieng/ESP32' for p in win.candidates('Dashboard-Loa-MB')])
    require(all(a!=ROOT and a not in ROOT.parents and ROOT not in a.parents for a in (old,esp)),'Đặt V14 ở thư mục mới ngoài V13 và ESP32 cũ.')
    win.install([old/'Node-RED'])
    api,uid,num=credential()
    # Xác nhận có thể đọc API giao dịch trước khi tạo dự án riêng.
    probe=Ledger(':memory:',uid,num)
    try:probe.poll(api)
    finally:probe.db.close()
    print('SePay Live phản hồi đúng định dạng. Chưa ghi giao dịch hay nạp firmware.')
    setup.save(esp,uid,num)
    build()
def state():
    c=http.client.HTTPConnection('127.0.0.1',1890,timeout=1.5)
    try:
        c.request('GET','/loa/state',headers={'x-loa':'14'})
        r=c.getresponse()
        if r.status==200:return json.loads(r.read(65536))
    except (OSError,ValueError,http.client.HTTPException):pass
    finally:c.close()
    return {}
def run(phone):
    require(setup.DATA.is_dir(),'Chạy 1-Chuan-bi.cmd trước.')
    win.install([])
    if phone:
        print('Dashboard điện thoại dùng HTTP trong mạng LAN riêng. Có thể xem dữ liệu thật và điều khiển loa.')
        require(input('Chỉ tiếp tục trên Wi-Fi riêng đáng tin cậy. Mở ghép điện thoại? [y/N] > ').lower().strip()=='y','Đã hủy.')
    os.environ['LOA_PHONE']='1' if phone else '0'
    api,uid,num=credential()
    f=setup.DATA/'trang-thai.json'
    f.unlink(missing_ok=True)
    db=Ledger(setup.DATA/'live.sqlite',uid,num)
    new=db.poll(api) is None
    print('Đã đặt mốc cho lần đầu. Bỏ qua lịch sử trước mốc.' if new else 'Đã kiểm tra phần lịch sử phát sinh lúc tắt máy. Không tự phát lại khoản cũ.')
    running=[]
    def alive():
        for s in running:s.check()
    def heartbeat(ok):
        tmp=f.with_suffix('.tmp')
        tmp.write_text(json.dumps(dict(at=int(time.time()*1000),bank=ok,mqtt=flow.connected.is_set(),voice=voice.ready.is_set())),encoding='ascii')
        for i in range(6):
            try:tmp.replace(f);break
            except PermissionError:
                if i==5:raise
                time.sleep(.04)
    try:
        voice=win.Service('voice');running.append(voice)
        flow=win.Service('flow');running.append(flow)
        until=time.monotonic()+110
        while True:
            alive()
            if voice.ready.is_set() and flow.ready.is_set() and flow.udp and (not phone or flow.phone) and win.dashboard():break
            require(time.monotonic()<until,'Không khởi động được Dashboard hoặc Piper. Xem BAT-DAU.txt.')
            time.sleep(.5)
        print('Dashboard  '+win.URL+'   •   Ctrl+C để đóng phiên')
        win.browser()
        ready=None; delay=0; lastOK=0; previous='';checkAccount=time.monotonic()+180
        while True:
            alive()
            if time.monotonic()>=delay:
                try:
                    if time.monotonic()>=checkAccount:
                        require((uid,num) in set(api.accounts()),'Tài khoản MB không còn hoạt động trên SePay. Tạm dừng.')
                        checkAccount=time.monotonic()+180
                    count,silent=db.poll(api) or (0,0)
                    if count:print('Đã ghi',count,'khoản vào từ SePay.',('Chỉ lưu lịch sử %d khoản do đã cũ hoặc vượt giới hạn.'%silent) if silent else '')
                    delay=time.monotonic()+3;lastOK=time.monotonic();previous=''
                except Problem as ex:
                    lastOK=0;delay=time.monotonic()+ex.wait
                    if previous!=str(ex):print(ex);previous=str(ex)
            bank=lastOK>0 and time.monotonic()-lastOK<9
            heartbeat(bank)
            st=state()
            d=st.get('device') or {}
            note=('Chờ SePay Live.' if not bank else 'Đợi ESP32 V14. Kiểm tra Wi-Fi, firmware, tường lửa và nguồn.' if not st.get('online') else
                'Đợi đồng hồ ESP32 đồng bộ.' if not d.get('clock') else 'Kiểm tra âm lượng, bộ nhớ hoặc âm thanh.' if not d.get('audio') or not d.get('volume') or d.get('storageIssue') or not d.get('voice') else
                'Đợi loa xác nhận lịch sử.' if d.get('sync') else
                'SẴN SÀNG • MB ••••'+num[-4:]+' • Chỉ nhận khoản tiền vào mới. Đối chiếu app MB khi sử dụng.')
            if note!=ready:print(note);ready=note
            time.sleep(.6)
    finally:
        for s in reversed(running):s.close()
        f.unlink(missing_ok=True);db.db.close()

def main(arg):
    if arg=='check':
        subprocess.run([sys.executable,'-B','kiem_tra.py'],check=True);return
    require(os.name=='nt','Dùng Windows trên máy đã chạy V13.')
    if arg=='--run' and len(sys.argv)==3 and sys.argv[2] in win.TITLES:sys.exit(win.runner(sys.argv[2]))
    if arg=='forget':
        if win.vault().is_file() and input('Bỏ bản lưu API Token V14 trên Windows? [y/N] > ').lower().strip()=='y':
            win.vault().unlink();print('Đã bỏ bản lưu. Muốn thu hồi token, vào API Access trên SePay.')
        return
    win.preflight()
    print('LOA MB   •   V14 LIVE   •   TÀI KHOẢN THẬT   •   Chỉ đọc giao dịch')
    if arg=='setup':prepare()
    elif arg in ('run','phone'):run(arg=='phone')
if __name__=='__main__':
    try:main(sys.argv[1])
    except (KeyboardInterrupt,EOFError):print('Đã dừng.');sys.exit(1)
    except Problem as e:print('DỪNG •',e);sys.exit(1)
    except Exception as e:
        print('Đã dừng •',type(e).__name__,'• Kiểm tra cài đặt, quyền ghi và kết nối. Không xoá dữ liệu.');sys.exit(1)
