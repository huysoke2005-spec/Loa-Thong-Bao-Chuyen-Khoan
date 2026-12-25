"""Lời đọc V14.3. Dùng bộ đọc số và định dạng âm thanh của V14 Live."""
import io
import math
import wave
import os
import sys
import json
import hashlib
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
RATE=16000
LIMIT=13000
MAX_SECS=25
MODEL="vi_VN-vais1000-medium.onnx"
SHA="0567643f67b8329a46b3f0b549befc58e1e7e21ef558677768068d23a41d8471"
CACHE=Path(os.environ.get("LOCALAPPDATA",Path.home()))/"LoaMB-Test"/"piper-1.3.0"
WORDS='không một hai ba bốn năm sáu bảy tám chín mười mươi mốt tư lăm trăm linh nghìn triệu đồng'.split()+['đã nhận']
def tokens(v):
    if type(v)!=int or not 1<=v<=999999999:
        raise ValueError('So tien khong hop le')
    out=[20]
    for unit,scale in ((1000000,18),(1000,17),(1,None)):
        x=v//unit%1000
        if not x: continue
        h,t,d=x//100,(x//10)%10,x%10
        if h or v>=unit*1000:
            out.extend((h,15))
        if t>=2: out.extend((t,11))
        elif t: out.append(10)
        elif d and out[-1]==15: out.append(16)
        if d:
            if t>=2 and d==1: out.append(12)
            elif t>=2 and d==4: out.append(13)
            elif t and d==5: out.append(14)
            else: out.append(d)
        if scale: out.append(scale)
    return tuple(out+[19])

def say(seq):
    return ' '.join(WORDS[k] for k in seq)

def rate_convert(y,source):
    # Bộ lọc sinc cửa sổ Blackman, giữ biên độ DC, chặn tín hiệu ngoài dải.
    import numpy as np
    if source==RATE: return y.copy()
    if not 16000<=source<=48000: raise ValueError('Tan so lay mau khong ho tro')
    frames=round(len(y)*RATE/source)
    dest=np.empty(frames,dtype=float)
    radius=40
    offsets=np.arange(-radius+1,radius+1)
    bandwidth=2*6940/source
    for start in range(0,frames,2048):
        at=np.arange(start,min(frames,start+2048))*source/RATE
        where=np.floor(at).astype(np.int64)[:,None]+offsets
        u=where-at[:,None]
        win=.42+.5*np.cos(math.pi*u/radius)+.08*np.cos(2*math.pi*u/radius)
        weights=np.sinc(u*bandwidth)*win
        samples=y[np.clip(where,0,len(y)-1)]
        dest[start:start+len(at)]=(samples*weights).sum(axis=1)/weights.sum(axis=1)
    return dest

def prepare(audio):
    """Giữ giọng và cao độ từ Piper, chỉ cắt im lặng, đổi tần số và cân mức."""
    import numpy as np
    with wave.open(io.BytesIO(audio),'rb') as f:
        if f.getnchannels()!=1 or f.getsampwidth()!=2: raise ValueError('Can mono PCM 16-bit')
        sr=f.getframerate()
        a=np.frombuffer(f.readframes(f.getnframes()),'<i2').astype(float)
    if len(a)<500 or np.max(np.abs(a))<300: raise ValueError('Mau am qua nho')
    a-=np.mean(a)
    active=np.flatnonzero(abs(a)>.012*np.max(abs(a)))
    if not active.size: raise ValueError('Mau am trong')
    a=a[max(0,active[0]-round(.009*sr)):active[-1]+round(.012*sr)+1]
    # Lọc DC và dải rất thấp dưới giọng nói để giảm tiếng ù.
    x=np.arange(-420,421)
    lpf=np.sinc(2*85*x/sr)*np.hanning(len(x))
    a-=np.convolve(np.pad(a,(420,420),'reflect'),lpf/lpf.sum(),'valid')
    a=rate_convert(a,sr)
    if not 900<=len(a)<=RATE*MAX_SECS: raise ValueError('Do dai am bat thuong')
    fade=np.sin(np.linspace(0,math.pi/2,112))**2
    a[:len(fade)]*=fade
    a[-len(fade):]*=fade[::-1]
    # Chọn hệ số trước khi chuyển sang int16. Không cắt cứng hoặc thay đổi cao độ.
    a*=min(2240/max(1,np.sqrt(np.mean(a*a))),LIMIT/max(1,np.max(abs(a))))
    return np.rint(a).astype('<i2')


def sentence(amount,kind=0):
    """Cùng mã lệnh với firmware V14. Mỗi lần nghe lại đều có lời dẫn."""
    if kind == 2:
        if type(amount) is not int or not 0 <= amount <= 9007199254740991:
            raise ValueError('Tổng ngoài phạm vi')
        if not amount:
            return 'Hôm nay chưa có giao dịch.'
        high,low=divmod(amount,10**9)
        part=lambda n:say(tokens(n)[1:-1])
        words=[]
        if high:words.extend([part(high),'tỷ'])
        if low:words.append(part(low))
        return 'Tổng số tiền hôm nay nhận được là '+' '.join(words)+' đồng.'
    if kind not in (0,1):
        raise ValueError('Loại thông báo không hợp lệ')
    lead = 'Giao dịch thành công' if kind == 0 else 'Nghe lại giao dịch'
    return lead+', đã nhận '+say(tokens(amount)[1:])+'.'


def load_voice():
    packages=CACHE/('python%d%d'%sys.version_info[:2])
    model=CACHE/MODEL
    cfg=CACHE/(MODEL+'.json')
    if not (packages/'READY').is_file() or not model.is_file() or not cfg.is_file():
        raise RuntimeError('Chưa tìm thấy Piper trên máy này. Hãy dùng đúng máy và bản Python đã dùng cho loa. Xem BAT-DAU.txt.')
    if hashlib.sha256(model.read_bytes()).hexdigest()!=SHA:
        raise RuntimeError('Mô hình VAIS1000 khác bản đã kiểm tra.')
    j=json.loads(cfg.read_bytes())
    if j['audio']['sample_rate']!=22050 or j['espeak']['voice']!='vi' or j['num_speakers']!=1:
        raise RuntimeError('Sai cấu hình giọng VAIS1000.')
    sys.path.insert(0,str(packages))
    from piper.voice import PiperVoice
    print('Đang mở giọng VAIS1000...',flush=True)
    return PiperVoice.load(str(model))

def render(voice,amount,kind=0):
    # Tổng hợp nguyên câu, giữ đúng ngữ điệu cho số tiền.
    text=sentence(amount,kind)
    mem=io.BytesIO()
    with wave.open(mem,'wb') as f:
        if hasattr(voice,'synthesize_wav'):
            voice.synthesize_wav(text,f)
        else:
            voice.synthesize(text,f)
    return prepare(mem.getvalue()).tobytes()

