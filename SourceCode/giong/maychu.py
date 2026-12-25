"""Gửi PCM qua mạng nội bộ cho ESP32 ghép đôi. Bản Live."""
from collections import OrderedDict, deque
import hashlib
import hmac
import os
import select
import socket
import struct
import sys
import time
import am
import chuanbi as cb

PORT=cb.PORT
BLOCK=2048
MAX_BYTES=am.RATE*2*am.MAX_SECS

def tag(key,data):
    return hmac.digest(key,data,hashlib.sha256)

def exact(sock,size):
    data=bytearray()
    deadline=time.monotonic()+3.0
    while len(data)<size:
        if time.monotonic()>deadline:raise TimeoutError('Hết thời gian nhận.')
        part=sock.recv(size-len(data))
        if not part:raise ConnectionError('Đã ngắt kết nối.')
        data+=part
    return bytes(data)

def packet(key,body):
    return body+tag(key,body)

def good(key,raw,n,kind):
    return len(raw)==n+32 and raw[:4]==kind and hmac.compare_digest(raw[n:],tag(key,raw[:n]))

def blocks(key,request,pcm):
    if not 1800<=len(pcm)<=MAX_BYTES or len(pcm)%2:raise ValueError('Âm thanh không đúng độ dài.')
    length=struct.pack('!I',len(pcm))
    yield length
    context=request[:24]+length
    for i,start in enumerate(range(0,len(pcm),BLOCK)):
        data=pcm[start:start+BLOCK].ljust(BLOCK,b'\0')
        yield data+tag(key,context+struct.pack('!I',i)+data)

class Speech:
    def __init__(self,voice,key):
        self.voice=voice
        self.key=key
        self.last=OrderedDict()
        self.seen=deque(maxlen=512)

    def generate(self,amount,kind):
        k=(amount,kind)
        if k not in self.last:
            self.last[k]=am.render(self.voice,amount,kind)
            if len(self.last)>32:self.last.popitem(last=False)
        self.last.move_to_end(k)
        return self.last[k]

    def reply(self,conn):
        conn.settimeout(3.0)
        req=exact(conn,56)
        kind={b'V14N':0,b'V14R':1,b'V14T':2}.get(req[:4])
        if kind is None or not good(self.key,req,24,req[:4]):return False
        nonce=req[4:16]
        if nonce in self.seen:return False
        amount=struct.unpack('!Q',req[16:24])[0]
        if kind==2:
            if amount>9007199254740991:return False
        elif not 1<=amount<=999999999:return False
        self.seen.append(nonce)
        t=time.monotonic()
        print('[LIVE] Đang tạo giọng.',flush=True)
        pcm=self.generate(amount,kind)
        conn.settimeout(8.0)
        for b in blocks(self.key,req,pcm):conn.sendall(b)
        print('Đã gửi nguyên câu tới ESP32 trong %.2f giây.'%(time.monotonic()-t),flush=True)
        return True

    def discover(self,udp):
        data,peer=udp.recvfrom(256)
        if cb.lan(peer[0]) and good(self.key,data,20,b'D14V'):
            udp.sendto(packet(self.key,b'A14V'+data[4:20]),peer)

def run():
    voice=am.load_voice()
    key=cb.setup()
    service=Speech(voice,key)
    with socket.socket(socket.AF_INET,socket.SOCK_STREAM) as server, socket.socket(socket.AF_INET,socket.SOCK_DGRAM) as udp:
        for s in (server,udp):
            if os.name=='nt' and hasattr(socket,'SO_EXCLUSIVEADDRUSE'):
                s.setsockopt(socket.SOL_SOCKET,socket.SO_EXCLUSIVEADDRUSE,1)
            s.bind(('0.0.0.0',PORT))
        server.listen(4)
        print('SAN SANG  |  LOA MB V14  |  TCP/UDP',PORT,flush=True)
        print('Giữ cửa sổ này mở. Chỉ dùng mạng riêng. Nhấn Ctrl+C để dừng.',flush=True)
        while True:
            ready,_,_=select.select([server,udp],[],[],0.5)
            try:
                if udp in ready:service.discover(udp)
                if server in ready:
                    conn,peer=server.accept()
                    with conn:
                        if cb.lan(peer[0]) and not service.reply(conn):
                            print('Đã bỏ qua yêu cầu không hợp lệ. Nếu đang thử loa, kiểm tra cấu hình ghép loa của V14.',flush=True)
            except (ConnectionError,TimeoutError,socket.timeout):pass
            except Exception as ex:
                print('Chưa gửi được âm thanh:',type(ex).__name__,str(ex),flush=True)

if __name__=='__main__':
    try:
        if sys.argv[1:]==['mo']:run()
        else:raise ValueError('Hãy dùng tệp CMD trong thư mục V14.')
    except (KeyboardInterrupt,EOFError):print('Đã dừng.')
    except Exception as e:
        print('LỖI:',type(e).__name__,str(e))
        print('Nếu cổng 19167 đang bận, chỉ mở một cửa sổ Khoi-dong.cmd.')
        sys.exit(1)
