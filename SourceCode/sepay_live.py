"""SePay API v2 production. Thu thập duy nhất bằng HTTPS GET, không mở webhook."""
from datetime import datetime, timedelta, timezone
from pathlib import Path
import hashlib, http.client, json, time, sqlite3, re, ssl
from email.utils import parsedate_to_datetime
from urllib.parse import urlencode
VN=timezone(timedelta(hours=7))
HOST='userapi.sepay.vn'
UUID=re.compile(r'[0-9a-fA-F]{8}(?:-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}')
class Problem(Exception):
    wait=8
class Retry(Problem):
    def __init__(self,wait):
        self.wait=max(5,int(wait))
        super().__init__('SePay giới hạn tốc độ. Chờ %d giây.'%self.wait)
def require(cond,msg='Phản hồi SePay không đúng định dạng. Tạm dừng đọc.'):
    if not cond:raise Problem(msg)
def ident(v):
    require(type(v)==str and UUID.fullmatch(v))
    return v.lower()
def number(s):
    require(type(s)==str and re.fullmatch('[0-9]{5,19}',s) and s!='0000000001',
            'Cần số tài khoản MB chính bằng chữ số. Không dùng số thử hay VA.')
    return s
def binding(uid,num):
    return hashlib.sha256(('MB:'+ident(uid)+':'+number(num)).encode()).hexdigest()
class API:
    def __init__(self,key):
        require(isinstance(key,str) and re.fullmatch('[!-~]{8,2048}',key),'Chỉ dán API Token Live, không kèm chữ Bearer.')
        self._key=key
        self.last=0
    def get(self,name,params):
        require(name in ('bank-accounts','transactions'))
        time.sleep(max(0,self.last+.55-time.monotonic()))
        self.last=time.monotonic()
        c=http.client.HTTPSConnection(HOST,timeout=10,context=ssl.create_default_context())
        try:
            c.request('GET','/v2/'+name+'?'+urlencode(params),headers={'Authorization':'Bearer '+self._key,'Accept':'application/json','User-Agent':'Loa-MB/14'})
            r=c.getresponse()
            if r.status in (401,403):raise Problem('SePay từ chối truy cập. Kiểm tra API Token Live và quyền tài khoản rồi mở lại.')
            if r.status==429:
                value=r.getheader('Retry-After','10')
                raise Retry(int(value) if re.fullmatch('[0-9]{1,8}',value) else 30)
            require(r.status==200,'SePay phản hồi HTTP %d. Không chuyển tiếp dữ liệu.'%r.status)
            if r.getheader('Date'):
                require(abs(parsedate_to_datetime(r.getheader('Date')).timestamp()-time.time())<90,'Đồng hồ laptop bị lệch. Đồng bộ giờ Windows rồi chạy lại.')
            data=r.read(2097153)
            require(len(data)<2097153)
            return json.loads(data)
        except (OSError,ValueError,http.client.HTTPException,OverflowError,TypeError) as e:
            raise Problem('Lỗi HTTPS, mạng hoặc dữ liệu SePay. Kiểm tra kết nối và giờ Windows.') from None
        finally:c.close()
    def pages(self,name,params,first=False):
        for i in range(1,501):
            r=self.get(name,{**params,'page':i,'per_page':1 if first else 100})
            require(type(r)==dict and r.get('status')=='success' and type(r.get('data'))==list)
            meta=r.get('meta');require(type(meta)==dict)
            p=meta.get('pagination')
            require(type(p)==dict and p.get('current_page')==i and type(p.get('has_more'))==bool)
            require(len(r['data'])<=100 and (not p['has_more'] or len(r['data'])>0))
            for row in r['data']:
                require(type(row)==dict);yield row
            if first or not p['has_more']:return
        raise Problem('Quá nhiều trang giao dịch. Giữ nguyên mốc để kiểm tra.')
    def accounts(self):
        for a in self.pages('bank-accounts',{'active':1}):
            if any(a.get(k) for k in ('is_test','test','sandbox','is_sandbox','is_demo','simulated')):continue
            if a.get('environment','production') not in ('production','live'):continue
            if str(a.get('bank_bin'))!='970422' or str(a.get('active'))!='1':continue
            if a.get('connection_type')!='api' or a.get('va_only') not in (False,0):continue
            n=a.get('account_number')
            if not isinstance(n,str) or not re.fullmatch('[0-9]{5,19}',n) or n=='0000000001':continue
            yield ident(a.get('id')),number(n)
    def transactions(self,uid,cursor=None,first=False):
        opts={'bank_account_id':ident(uid),'transfer_type':'in','transaction_date_sort':'desc' if first else 'asc'}
        if cursor:opts['since_id']=ident(cursor)
        return self.pages('transactions',opts,first)
def tx(row,uid,num):
    require(ident(row.get('bank_account_id'))==uid and row.get('account_number')==num,
            'Phản hồi không khớp tài khoản đã chọn. Không đọc và không ghi.')
    require(str(row.get('bank_brand_name','')).upper().replace(' ','') in ('MBBANK','MB','MBB'))
    require(row.get('transfer_type')=='in' and row.get('currency','VND')=='VND')
    require(type(row.get('amount_out')) is int and row['amount_out']==0)
    n=row.get('amount_in')
    require(type(n) is int and 1<=n<=9007199254740991)
    require(not any(row.get(k) for k in ('test','is_test','demo','sandbox','is_sandbox','is_demo','simulated','is_simulated')))
    require(row.get('environment','production') in ('live','production'))
    try:stamp=int(datetime.strptime(row['transaction_date'],'%Y-%m-%d %H:%M:%S').replace(tzinfo=VN).timestamp())
    except (KeyError,TypeError,ValueError):raise Problem('Ngày giao dịch không hợp lệ.') from None
    require(946684800<=stamp<=time.time()+30,'Thời gian giao dịch khác thường. Kiểm tra giờ laptop và SePay.')
    u=ident(row.get('id'))
    return (u,'LIVE-'+hashlib.sha256((uid+':'+u).encode()).hexdigest()[:24],stamp*1000,n)
class Ledger:
    def __init__(self,file,uid,num):
        self.uid,self.num=ident(uid),number(num)
        self.tag=binding(uid,num)
        self.db=db=sqlite3.connect(file,timeout=4)
        db.executescript("""
        PRAGMA trusted_schema=OFF;
        PRAGMA synchronous=FULL;
        CREATE TABLE IF NOT EXISTS origin (id INTEGER PRIMARY KEY CHECK(id=1), account TEXT NOT NULL, cursor TEXT, start INTEGER NOT NULL);
        CREATE TABLE IF NOT EXISTS samples (seq INTEGER PRIMARY KEY, id TEXT UNIQUE NOT NULL, at INTEGER NOT NULL,
          amount INTEGER NOT NULL CHECK(amount>0),source TEXT NOT NULL CHECK(source='sepay'), pending INTEGER NOT NULL);
        CREATE INDEX IF NOT EXISTS arrivals ON samples(pending, seq);
        CREATE INDEX IF NOT EXISTS by_date ON samples(at);
        CREATE TABLE IF NOT EXISTS closures(seq INTEGER PRIMARY KEY,day TEXT NOT NULL,n INTEGER NOT NULL,total INTEGER NOT NULL,
          savedAt INTEGER NOT NULL, UNIQUE(day,n,total));""")
        require(db.execute('PRAGMA quick_check').fetchone()==('ok',),'Không đọc được SQLite Live.')
        previous=db.execute('SELECT account FROM origin WHERE id=1').fetchone()
        require(previous is None or previous==(self.tag,),'Lịch sử Live thuộc tài khoản khác. Dừng để kiểm tra.')
        with db:
            db.execute('UPDATE samples SET pending=0 WHERE pending=1')
        self.session=int(time.time())+1
    def poll(self,api):
        h=self.db.execute('SELECT account,cursor,start FROM origin WHERE id=1').fetchone()
        if h is None:
            require(not self.db.execute('SELECT 1 FROM samples LIMIT 1').fetchone())
            r=next(iter(api.transactions(self.uid,first=True)),None)
            cursor=tx(r,self.uid,self.num)[0] if r is not None else None
            # Lần đầu chỉ lấy mốc. Giao dịch cùng giây khởi tạo được bỏ qua.
            start=int(time.time())+1
            with self.db:self.db.execute('INSERT INTO origin VALUES(1,?,?,?)',(self.tag,cursor,start))
            return None
        tag,cur,start=h
        require(tag==self.tag,'Sai tài khoản đã ghép với lịch sử Live.')
        batch=[tx(x,self.uid,self.num) for x in api.transactions(self.uid,cur)]
        now=int(time.time())
        count=silent=0
        with self.db:
            for u,key,at,n in batch:
                if at//1000<start:continue
                prev=self.db.execute('SELECT at,amount FROM samples WHERE id=?',(key,)).fetchone()
                if prev:
                    require(prev==(at,n),'Mã giao dịch trùng nhưng số liệu khác. Kiểm tra SePay.')
                    continue
                if u==cur:continue
                speak=int(at//1000>=self.session and now-at//1000<=120 and n<=999999999)
                self.db.execute("INSERT INTO samples(id,at,amount,source,pending) VALUES(?,?,?,'sepay',?)",(key,at,n,speak))
                count+=1;silent+=1-speak
            if batch:self.db.execute('UPDATE origin SET cursor=? WHERE id=1',(batch[-1][0],))
        return count,silent
