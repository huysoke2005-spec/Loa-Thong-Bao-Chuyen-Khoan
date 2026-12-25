"""Khởi chạy V14 Live, giữ token trong tiến trình Python."""
import cai_dat as setup
from sepay_live import API, Ledger, require, Problem, Retry
from pathlib import Path
import ctypes as ct
from ctypes import wintypes as wt
import hashlib
import http.client
import json
import os
import re
import shutil
import socket
import subprocess
import sys
import threading
import time

ROOT = Path(__file__).resolve().parent
URL = 'http://127.0.0.1:1890/ui/'
TITLES = {'voice':'Giọng tiếng Việt', 'flow':'Node-RED V14 và Dashboard'}
PORTS = [(1882,False,'Ghép điện thoại'),(19168,True,'Loa ESP32'),
         (1881,False,'Node-RED cũ'),(1890,False,'Node-RED Dashboard'),
         (19167,False,'Giọng'),(19167,True,'Giọng')]

# Dữ liệu chỉ được ghi khi chủ máy chọn Y. Dùng phạm vi tài khoản Windows.
class Blob(ct.Structure):
    _fields_ = [('size', wt.DWORD), ('ptr', ct.c_void_p)]

def protect(data, decode=False):
    buf=ct.create_string_buffer(data)
    src=Blob(len(data),ct.addressof(buf))
    out=Blob()
    api=ct.WinDLL('crypt32',use_last_error=True)
    fn=api.CryptUnprotectData if decode else api.CryptProtectData
    fn.argtypes=[ct.POINTER(Blob),ct.c_void_p,ct.c_void_p,ct.c_void_p,ct.c_void_p,wt.DWORD,ct.POINTER(Blob)]
    fn.restype=wt.BOOL
    try:
        if not fn(ct.byref(src),None,None,None,None,1,ct.byref(out)):
            raise Problem('Windows chưa mở được khóa. Chạy 3-Quen-token.cmd rồi nhập lại.')
        return ct.string_at(out.ptr,out.size)
    finally:
        ct.memset(buf,0,len(buf))
        if out.ptr:
            ct.memset(out.ptr,0,out.size)
            ct.windll.kernel32.LocalFree(ct.c_void_p(out.ptr))

def vault():
    label=hashlib.sha256(str(ROOT).casefold().encode('utf-8')).hexdigest()[:20]
    return Path(os.environ['LOCALAPPDATA'])/'Loa-MB-V14-Live'/(label+'.dpapi')

# Hộp thoại Win32 dùng ô mật khẩu chuẩn, không cần cài Tk hay thư viện khác.
# Windows xử lý dán khi người dùng nhấn Dán hoặc Ctrl+V trong ô.
# Không đọc khay nhớ tạm khi mở cửa sổ. Không gửi khóa qua dòng lệnh.
import struct

_KEY, _STATUS, _PASTE, _CLEAR = 101, 102, 103, 104
_LIMIT = 2048

def _template():
    def utf(s):
        return (s+'\0').encode('utf-16-le')
    # DLGTEMPLATE và DLGITEMTEMPLATE, căn lề DWORD cho từng điều khiển.
    # Mã lớp chuẩn Win32: 0x80 BUTTON, 0x81 EDIT, 0x82 STATIC.
    tab=0x10000
    controls=[
        (0x82, 201,  12,  9, 310, 13, 0, 0, 'API Token của SePay Live (API Access)'),
        (0x82, 202,  12, 25, 310, 13, 0, 0, 'Sao chép riêng giá trị API Token rồi bấm Dán. Ký tự được che.'),
        (0x81, _KEY, 12, 43, 211, 18, tab|0x20|0x80, 0x200, ''),  # ES_PASSWORD | ES_AUTOHSCROLL
        (0x80, _PASTE, 228, 42, 45, 20, tab, 0, '&Dán'),
        (0x80, _CLEAR, 278, 42, 44, 20, tab, 0, '&Xóa'),
        (0x82, _STATUS, 12, 67, 310, 23, 0, 0, 'Chưa nhập khóa.'),
        (0x82, 203, 12, 93, 310, 11, 0, 0, 'Chỉ nhập API Token. Không nhập OTP hoặc mật khẩu ngân hàng.'),
        (0x80, 2, 204, 112, 53, 19, tab, 0, 'Hủy'),
        (0x80, 1, 262, 112, 60, 19, tab|1, 0, '&Tiếp tục'),
    ]
    head=struct.pack('<IIHhhhh',0x80C808C0,0,len(controls),0,0,334,141)
    data=bytearray(head+b'\0'*4+utf('Loa MB V14   •   Nhập API Token')+struct.pack('<H',10)+utf('Segoe UI'))
    for cls,num,x,y,w,h,flags,ex,title in controls:
        data.extend(b'\0'*(-len(data)%4))
        data.extend(struct.pack('<IIhhhhHHH',0x50000000|flags,ex,x,y,w,h,num,0xFFFF,cls))
        data.extend(utf(title)+b'\0\0')
    return bytes(data)

def _check_text(raw):
    key=raw.strip()
    if not key:
        return None,'Ô đang trống. Sao chép lại API Token rồi bấm Dán.'
    if len(raw)>_LIMIT:
        return None,'Nội dung quá dài. Chỉ sao chép giá trị API Token.'
    if any(not c.isprintable() for c in key):
        return None,'Có ký tự ẩn hoặc xuống dòng. Hãy sao chép riêng API Token.'
    if all(c in '*•●·…' for c in key):
        return None,'Bạn đã dán dấu che. Hãy dùng nút sao chép khóa trong SePay Live.'
    return key,None

def _handle_dialog(ui, result, hwnd, msg, wp, lp):
    def note(text):
        ui.SetDlgItemTextW(hwnd,_STATUS,text)
    def finish(ok):
        ui.SetDlgItemTextW(hwnd,_KEY,'')
        ui.EndDialog(hwnd,ok)
        return 1
    if msg==0x110:  # WM_INITDIALOG
        edit=ui.GetDlgItem(hwnd,_KEY)
        if not edit or not ui.SendMessageW(edit,0xD2,0,0):  # EM_GETPASSWORDCHAR
            result['error']=True
            return finish(0)
        ui.SendMessageW(edit,0xC5,_LIMIT+1,0)  # EM_SETLIMITTEXT
        ui.SetForegroundWindow(hwnd)
        return 1
    if msg==0x10:  # WM_CLOSE
        return finish(0)
    if msg!=0x111:  # WM_COMMAND
        return 0
    code,num=(wp>>16)&0xffff,wp&0xffff
    edit=ui.GetDlgItem(hwnd,_KEY)
    if num==_KEY and code==0x300:  # EN_CHANGE
        n=ui.GetWindowTextLengthW(edit)
        if n>_LIMIT:
            note('Nội dung quá dài. Chỉ sao chép giá trị API Token.')
        elif n:
            note('Đã nhập '+str(n)+' ký tự. Chưa kiểm tra với SePay.')
        else:
            note('Chưa nhập khóa.')
        return 1
    if code!=0:
        return 0
    if num==2:
        return finish(0)
    if num in (_PASTE,_CLEAR):
        ui.SetDlgItemTextW(hwnd,_KEY,'')
        ui.SetFocus(edit)
        if num==_PASTE:
            ui.SendMessageW(edit,0x302,0,0)  # WM_PASTE trong ô mật khẩu
            if not ui.GetWindowTextLengthW(edit):
                note('Chưa dán được. Sao chép lại API Token rồi thử Ctrl+V trong ô.')
        return 1
    if num==1:
        buf=ct.create_unicode_buffer(_LIMIT+2)
        try:
            ui.GetDlgItemTextW(hwnd,_KEY,buf,len(buf))
            key,err=_check_text(buf.value)
        finally:
            ct.memset(ct.addressof(buf),0,ct.sizeof(buf))
        if err:
            ui.SetFocus(edit)
            ui.SendMessageW(edit,0xB1,0,-1)  # EM_SETSEL
            note(err)
            return 1
        result['key']=key
        return finish(1)
    return 0

def _ask_key():
    ui=ct.WinDLL('user32',use_last_error=True)
    handle,word,signed=wt.HWND,ct.c_size_t,ct.c_ssize_t
    proc_t=ct.WINFUNCTYPE(signed,handle,wt.UINT,word,signed)
    def bind(name,ret,*args):
        fn=getattr(ui,name)
        fn.argtypes=args
        fn.restype=ret
    bind('DialogBoxIndirectParamW',signed,wt.HINSTANCE,ct.c_void_p,handle,proc_t,signed)
    bind('EndDialog',wt.BOOL,handle,signed)
    bind('SetForegroundWindow',wt.BOOL,handle)
    bind('SetFocus',handle,handle)
    bind('GetDlgItem',handle,handle,ct.c_int)
    bind('GetWindowTextLengthW',ct.c_int,handle)
    bind('SetDlgItemTextW',wt.BOOL,handle,ct.c_int,wt.LPCWSTR)
    bind('GetDlgItemTextW',wt.UINT,handle,ct.c_int,wt.LPWSTR,ct.c_int)
    bind('SendMessageW',signed,handle,wt.UINT,word,signed)
    kernel=ct.WinDLL('kernel32',use_last_error=True)
    kernel.GetModuleHandleW.argtypes=[wt.LPCWSTR]
    kernel.GetModuleHandleW.restype=wt.HINSTANCE
    template=ct.create_string_buffer(_template())
    result={}
    @proc_t
    def proc(hwnd,msg,wp,lp):
        try:
            return _handle_dialog(ui,result,hwnd,msg,wp,lp)
        except BaseException:
            result['error']=True
            ui.EndDialog(hwnd,0)
            return 1
    rc=ui.DialogBoxIndirectParamW(kernel.GetModuleHandleW(None),template,None,proc,0)
    if rc==-1 or result.get('error'):
        raise Problem('Chưa mở được ô nhập có che ký tự. Đã dừng. Chạy lại trong phiên Windows có giao diện.')
    if rc!=1 or not result.get('key'):
        raise Problem('Đã hủy nhập khóa. Chưa mở dịch vụ nào.')
    return result.pop('key')


def preflight():
    for command in ('node.exe','node-red.cmd'):
        if not shutil.which(command):
            raise Problem('Thiếu '+command+'. Kiểm tra PATH trên laptop đã chạy loa.')
    test=subprocess.run(['node.exe','--no-warnings','-e',"require('node:sqlite');if(+process.versions.node.split('.')[0]<22)process.exit(1)"],
                        stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    if test.returncode:raise Problem('Cần Node.js có node:sqlite. Hãy dùng Node.js 24 như trên laptop chạy V13.')
    busy=[]
    for port,udp,name in PORTS:
        with socket.socket(socket.AF_INET,socket.SOCK_DGRAM if udp else socket.SOCK_STREAM) as sock:
            if hasattr(socket,'SO_EXCLUSIVEADDRUSE'):
                sock.setsockopt(socket.SOL_SOCKET,socket.SO_EXCLUSIVEADDRUSE,1)
            try:
                sock.bind(('127.0.0.1' if port in (1881,1890) else '0.0.0.0',port))
            except OSError:
                # Sau khi đổi bản, kết nối HTTP có thể còn ở TIME_WAIT.
                # Kiểm tra bộ lắng nghe cục bộ trước khi kết luận có cửa sổ cũ.
                if not udp and port in (1881,1882,1890):
                    with socket.socket(socket.AF_INET,socket.SOCK_STREAM) as probe:
                        probe.settimeout(.45)
                        if probe.connect_ex(('127.0.0.1',port))!=0:
                            continue
                busy.append(name+' ('+('UDP ' if udp else 'TCP ')+str(port)+')')
    if busy:
        raise Problem('Cổng đang bận. Kiểm tra các cửa sổ sau rồi chạy lại\n  '+'\n  '.join(busy)+
          '\nDừng riêng bản cũ bằng Ctrl+C. Nếu bạn vừa dừng, đợi một lúc rồi thử lại. V14 chưa mở dịch vụ nào.')


def candidates(name):
    parents=[ROOT.parent,ROOT.parent.parent,Path.home()/'Downloads',Path.home()/'Desktop']
    return [folder for p in parents for folder in (p/name/name,p/name)]

def select_folder(name,check,extra):
    def valid(d):
        return all((d/f).is_file() for f in check)
    found=next((p for p in extra+candidates(name) if valid(p)),None)
    print('\n'+name+'  •  Cần '+check[0])
    if found:print('  '+str(found))
    while True:
        line=input(('Enter để chọn, hoặc dán đường dẫn khác' if found else 'Dán đường dẫn thư mục')+' (Q để hủy) > ').strip().strip('"')
        if line.lower()=='q':raise Problem('Đã hủy. Giữ nguyên các thư mục cũ.')
        if line:
            p=Path(os.path.expandvars(line)).expanduser()
            choices=[p,p/name,p/name/name]
            if p.name.lower() in ('rieng','du-lieu'):choices.append(p.parent)
            choice=next((x for x in choices if x.is_absolute() and valid(x)),None)
        else:choice=found
        if choice:return choice.resolve()
        print('Chưa thấy tệp cần thiết. Chọn thư mục đã giải nén và dùng trên laptop.')
 
def node(script,*args):
    return subprocess.run(['node.exe','--no-warnings',script,*map(str,args)],cwd=ROOT).returncode

def install(dirs):
    script='Node-RED/thu-vien.js'
    if not node(script,*dirs):return
    print('Chuẩn bị thư viện Dashboard 3.6.6. Có thể cần Internet trong lần đầu.')
    if not shutil.which('npm.cmd'):raise Problem('Thiếu npm.cmd. Kiểm tra bộ cài Node.js.')
    shell=Path(os.environ['SystemRoot'])/'System32'/'cmd.exe'
    args='npm.cmd ci --prefer-offline --ignore-scripts --no-fund --no-audit --omit=dev'
    rc=subprocess.run([str(shell),'/d','/c',args],cwd=ROOT/'Node-RED').returncode
    if rc or node(script):raise Problem('Chưa cài được Dashboard. Kiểm tra Internet rồi chạy lại 2-Khoi-dong.cmd.')

def browser():
    for key in ['LOCALAPPDATA','ProgramFiles','ProgramFiles(x86)']:
        if not os.environ.get(key):continue
        exe=Path(os.environ[key])/'CocCoc'/'Browser'/'Application'/'browser.exe'
        if exe.is_file():
            try:
                subprocess.Popen([str(exe),URL],stdin=subprocess.DEVNULL,stdout=subprocess.DEVNULL,
                    stderr=subprocess.DEVNULL,creationflags=subprocess.CREATE_NEW_PROCESS_GROUP)
                return
            except OSError:pass
    print('Dán đường dẫn Dashboard ở trên vào Cốc Cốc.')

# Mỗi dịch vụ có một tiến trình bao riêng. Windows dọn cả cây tiến trình đó
# khi bộ bao kết thúc. Trình duyệt và dịch vụ mở từ trước nằm ngoài nhóm.
class Limits(ct.Structure):
    _fields_=[('perProcess',ct.c_longlong),('perJob',ct.c_longlong),('flags',wt.DWORD),
              ('minWork',ct.c_size_t),('maxWork',ct.c_size_t),('maxProcs',wt.DWORD),
              ('affinity',ct.c_size_t),('priority',wt.DWORD),('schedule',wt.DWORD)]
class Extended(ct.Structure):
    _fields_=[('basic',Limits),('io',ct.c_ulonglong*6),('memory',ct.c_size_t*4)]

def own_job():
    k=ct.WinDLL('kernel32',use_last_error=True)
    create=k.CreateJobObjectW
    create.argtypes=[ct.c_void_p,wt.LPCWSTR]
    create.restype=wt.HANDLE
    configure=k.SetInformationJobObject
    configure.argtypes=[wt.HANDLE,ct.c_int,ct.c_void_p,wt.DWORD]
    assign=k.AssignProcessToJobObject
    assign.argtypes=[wt.HANDLE,wt.HANDLE]
    job=create(None,None)
    limits=Extended()
    limits.basic.flags=0x2000  # JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE
    if not job or not configure(job,9,ct.byref(limits),ct.sizeof(limits)) or not assign(job,wt.HANDLE(-1)):
        raise Problem('Không tạo được nhóm tiến trình Windows.')
    # Handle không thừa kế. Windows đóng handle khi tiến trình bao thoát.
    return job

def command(name):
    if name=='voice':
        return [sys.executable,'-B','-u','giong/maychu.py','mo'],ROOT
    else:
        program='node-red.cmd'
        args=r'--userDir "%CD%" --settings "%CD%\settings.js" flows.json'
        cwd=ROOT/'Node-RED'
    app=shutil.which(program)
    if not app:
        raise Problem('Thiếu '+program)
    # cmd /s /c gỡ cặp dấu nháy ngoài cùng. Không nội suy dữ liệu bí mật vào lệnh.
    shell=Path(os.environ['SystemRoot'])/'System32'/'cmd.exe'
    cmd='"'+str(shell)+'" /d /v:off /s /c ""'+app+'" '+args+'"'
    return cmd,cwd

def runner(name):
    own_job()
    cmd,cwd=command(name)
    return subprocess.call(cmd,cwd=cwd,stdin=subprocess.DEVNULL)

def dashboard():
    conn=http.client.HTTPConnection('127.0.0.1',1890,timeout=1.5)
    try:
        conn.request('GET','/loa/state',headers={'x-loa':'14'})
        r=conn.getresponse()
        data=json.loads(r.read(65536))
        if not (r.status==200 and data.get('version')==14 and data.get('local') is True):return False
        conn.request('GET','/ui/')
        r=conn.getresponse()
        return r.status==200 and b'dashboard' in r.read(300000).lower()
    except (OSError,ValueError,http.client.HTTPException,AttributeError):
        return False
    finally:
        conn.close()

def csv_separator():
    # Chỉ đọc dấu phân cách danh sách của tài khoản Windows đang chạy V14.
    try:
        import winreg
        with winreg.OpenKey(winreg.HKEY_CURRENT_USER, r'Control Panel\International') as key:
            value, _ = winreg.QueryValueEx(key, 'sList')
            if value in (',', ';'):
                return value
    except (ImportError, OSError):
        pass
    return ','


class Service:
    def __init__(self,name):
        self.name=name
        self.title=TITLES[name]
        self.ready=threading.Event()
        self.connected=threading.Event()
        self.problem=''
        self.udp=False
        self.phone=False
        env=dict(os.environ,PYTHONUTF8='1',NO_COLOR='1')
        env.pop('SEPAY_TEST_SECRET',None)
        if name=='flow':
            env['LOA_CSV_SEPARATOR']=csv_separator()
        self.proc=subprocess.Popen([sys.executable,'-B','-u',str(ROOT/'chay.py'),'--run',name],
            cwd=ROOT,env=env,stdin=subprocess.DEVNULL,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,
            creationflags=subprocess.CREATE_NEW_PROCESS_GROUP)
        threading.Thread(target=self.observe,daemon=True).start()

    def observe(self):
        # Không chuyển nhật ký thô, URL nhận sự kiện hay nội dung khóa ra màn hình.
        tail=''
        while True:
            raw=self.proc.stdout.read1(4096)
            if not raw:break
            lines=(tail+raw.decode('utf-8','replace')).splitlines(keepends=True)
            tail=''
            for part in lines:
                if not part.endswith(('\r','\n')):
                    tail=part[-512:]
                else:
                    self.parse(part)
        if tail:self.parse(tail)

    def parse(self,line):
        s=re.sub(r'\x1b\[[0-9;]*[A-Za-z]','',line).strip().lower()
        if 'eaddrinuse' in s or 'winerror 10048' in s:
            self.problem='Cổng đang bận. Kiểm tra lại các cửa sổ cũ.'
        if self.name=='voice' and 'san sang' in s and '19167' in s:
            self.ready.set()
        if self.name=='flow':
            if 'loa_phone_error' in s:self.problem='Không mở được cổng ghép điện thoại 1882.'
            if 'loa_phone_ok' in s:self.phone=True
            if 'udp listener' in s and '19168' in s:self.udp=True
            if 'started flows' in s:self.ready.set()
            if 'loa_mqtt_on' in s:self.connected.set()
            if 'loa_mqtt_off' in s or 'disconnected' in s:self.connected.clear()
            if 'missing node types' in s or 'waiting for missing types' in s:
                self.problem='Thiếu thành phần Node-RED. Kiểm tra thư viện Dashboard.'
    def check(self):
        if self.problem:
            raise Problem(self.title+' • '+self.problem)
        if self.proc.poll() is not None:
            hint={'voice':'Kiểm tra Wi-Fi và bộ Piper đã dùng trên laptop.',
                  'flow':'Kiểm tra các cổng 1890, 1882, 19168 và thư mục Du-lieu.',
                  }
            raise Problem(self.title+' đã dừng. '+hint[self.name])
    def close(self):
        if self.proc.poll() is None:
            try:
                self.proc.terminate()
                self.proc.wait(4)
            except (OSError,subprocess.TimeoutExpired):
                if self.proc.poll() is None:print('Kiểm tra lại cửa sổ '+self.title+'.')

