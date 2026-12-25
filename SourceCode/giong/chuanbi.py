import socket, ipaddress, re
import am
PORT = 19167

def lan(ip):
    a=ipaddress.IPv4Address(ip)
    return any(a in ipaddress.ip_network(net) for net in ('192.168.0.0/16','10.0.0.0/8','172.16.0.0/12'))

def addresses():
    # Lấy địa chỉ của máy. Không cần truy cập Internet để đọc câu.
    found=[]
    try:
        with socket.socket(socket.AF_INET,socket.SOCK_DGRAM) as s:
            s.connect(('192.0.2.1',PORT))  # Chỉ hỏi hệ điều hành về tuyến, không gửi gói.
            found.append(s.getsockname()[0])
    except OSError:pass
    try:
        found.extend(socket.gethostbyname_ex(socket.gethostname())[2])
    except OSError:pass
    return list(dict.fromkeys(ip for ip in found if lan(ip)))

def setup():
    import json
    key=json.loads((am.ROOT/'Rieng'/'Du-lieu'/'ghep.json').read_text(encoding='utf-8'))['voice']
    if not re.fullmatch('[a-f0-9]{64}',key):raise ValueError('Kiểm tra ghép giọng V14.')
    if not addresses():raise RuntimeError('Cần Wi-Fi riêng cùng mạng với loa.')
    return key.encode('ascii')
