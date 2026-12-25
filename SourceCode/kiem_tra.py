"""Tự kiểm tra ngoại tuyến trong bộ nhớ, không mở dịch vụ, không ghi lịch sử trên máy."""
import json,sys,subprocess,shutil
from pathlib import Path
from unittest.mock import patch
from uuid import UUID
from datetime import datetime
import sepay_live as live
import cai_dat as setup
from giong import am

def ok(x):
    if not x:raise ValueError('Kết quả kiểm tra chưa đúng.')
def deny(fn):
    try:fn()
    except live.Problem:return
    raise ValueError('Chưa loại được mẫu sai.')
def uid(i):return str(UUID(int=i))
def offline():
    root=setup.ROOT
    a,n=uid(5),'001234567890'
    t=1800000000
    def row(i,at,amount,**over):
        r=dict(id=uid(i),bank_account_id=a,account_number=n,bank_brand_name='MBBank',
               transfer_type='in',transaction_date=datetime.fromtimestamp(at,live.VN).strftime('%Y-%m-%d %H:%M:%S'),
               amount_in=amount,amount_out=0)
        return {**r,**over}
    class Memory:
        rows=[]
        def transactions(self,key,cursor=None,first=False):
            ok(key==a)
            return iter(self.rows[:1] if first else self.rows)
    m=Memory()
    with patch.object(live.time,'time',return_value=t) as timer:
        store=live.Ledger(':memory:',a,n)
        db=store.db
        def snapshot():return db.execute('select count(*),coalesce(sum(amount),0),coalesce(sum(pending),0) from samples').fetchone()
        m.rows=[row(40,t-100,50000)]
        ok(store.poll(m)==None and snapshot()==(0,0,0))
        timer.return_value=t+10
        m.rows=[row(40,t-100,50000),row(41,t+2,100000),row(42,t+2,20000),row(43,t+3,150000)]
        ok(store.poll(m)==(3,0) and snapshot()==(3,270000,3))
        ok(store.poll(m)==(0,0) and snapshot()==(3,270000,3))
        print('OK   Bỏ qua lịch sử cũ, không cộng trùng. Ba khoản mới được 270.000 đ.')
        for extra in [dict(transfer_type='out'),dict(amount_out=1),dict(amount_in=-1),dict(amount_in=True),
                      dict(amount_in=0),dict(amount_in=3.5),dict(is_test=True),dict(environment='sandbox'),
                      dict(account_number='123456789'),dict(bank_account_id=uid(1)),dict(bank_brand_name='ACB'),
                      dict(id='TEST-100000'),dict(currency='USD'),dict(transaction_date='err')]:
            m.rows=[row(44,t+3,1),row(45,t+4,5000,**extra)]
            deny(lambda:store.poll(m))
            ok(snapshot()==(3,270000,3))
            ok(db.execute('select cursor from origin').fetchone()==(uid(43),))
        m.rows=[row(43,t+3,150001)]
        deny(lambda:store.poll(m))
        deny(lambda:live.number('0000000001'))
        print('OK   Chặn dữ liệu thử, tiền đi, sai tài khoản và số tiền bất thường.')
        timer.return_value=t+150
        m.rows=[row(44,t+10,1000),row(45,t+140,1000000000)]
        ok(store.poll(m)==(2,2))
        store.session=t+151
        m.rows=[row(46,t+148,30000)]
        ok(store.poll(m)==(1,1))
        db.close()
        m.rows=[]
        x=live.Ledger(':memory:',a,n)
        ok(x.poll(m)==None and x.poll(m)==(0,0))
        x.db.close()
        print('OK   Không xếp đọc khoản trước phiên, quá hạn hoặc quá giới hạn.')
        class Pages(live.API):
            def __init__(self):pass
            def get(self,name,p):
                def result(rows,more=False):
                    return dict(status='success',data=rows,meta=dict(pagination=dict(current_page=p['page'],has_more=more)))
                if name=='bank-accounts':
                    item=dict(id=a,account_number=n,active=1,bank_bin='970422',connection_type='api',va_only=False)
                    return result([item,{**item,'active':0},{**item,'va_only':True},{**item,'bank_bin':'000000'}])
                ok(name=='transactions' and p['bank_account_id']==a and p['transfer_type']=='in')
                if p['transaction_date_sort']=='desc':
                    ok(p['per_page']==1)
                    return result([row(40,t-100,50000)])
                ok(p['since_id']==uid(40) and p['transaction_date_sort']=='asc')
                return result([row(40+p['page'],t+2,10000)],p['page']==1)
        pages=Pages()
        ok(list(pages.accounts())==[(a,n)])
        ok(len(list(pages.transactions(a,first=True)))==1)
        ok(len(list(pages.transactions(a,uid(40))))==2)
        print('OK   Chọn tài khoản MB chính, lấy đủ hai trang mô phỏng.')
    ok(am.sentence(2000)=='Giao dịch thành công, đã nhận hai nghìn đồng.')
    ok(am.sentence(2000,1)=='Nghe lại giao dịch, đã nhận hai nghìn đồng.')
    ok(am.sentence(2000,2)=='Tổng số tiền hôm nay nhận được là hai nghìn đồng.')
    ok(am.sentence(100000)=='Giao dịch thành công, đã nhận một trăm nghìn đồng.')
    ok(am.sentence(270000,2)=='Tổng số tiền hôm nay nhận được là hai trăm bảy mươi nghìn đồng.')
    ok(am.sentence(0,2)=='Hôm nay chưa có giao dịch.')
    ok(am.sentence(1200000000,2).endswith('một tỷ hai trăm triệu đồng.'))
    print('OK   Lời đọc V14.3 cho khoản mới, nghe lại và tổng ngày.')
    node=shutil.which('node')
    if not node:raise RuntimeError('Cần Node.js đã dùng cho V13.')
    subprocess.run([node,'--no-warnings','-e',"require('node:sqlite');new Function(require('./Node-RED/ghep-trang').desktop)"],check=True,cwd=root)
    ok('last4[]="7890"' in setup.qr(n))
    ok(live.HOST=='userapi.sepay.vn')
    ok('esp_mqtt_client_subscribe' not in (root/'Mau-ESP32/src/network.h').read_text(encoding='utf-8'))
    print('OK   Node.js, SQLite, mã Dashboard và bộ tạo QR tại máy.')
    if sys.platform=='win32':
        if not shutil.which('node-red.cmd'):raise RuntimeError('Chưa thấy node-red.cmd trên PATH.')
        p=am.CACHE/('python%d%d'%sys.version_info[:2])/'READY'
        if not p.is_file() or not (am.CACHE/am.MODEL).is_file():raise RuntimeError('Chưa thấy bộ giọng dùng với V13. Xem BAT-DAU.txt.')
        print('OK   Đã tìm thấy Node-RED và bộ giọng trên laptop.')
    print('ĐẠT KIỂM TRA NGOẠI TUYẾN. Chưa kiểm tra kết nối ngân hàng, QR thực tế hay loa.')
if __name__=='__main__':
    try:offline()
    except Exception as e:
        print('Chưa đạt.',type(e).__name__,str(e));sys.exit(1)
