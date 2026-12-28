(()=>{
const box=document.querySelector('.atlas')
if(!box)return
const get=s=>box.querySelector(s),all=s=>Array.from(box.querySelectorAll(s))
const notice='本圖為產品運用示意圖，實際部署請依各單位現場環境、設備規格及資安政策進行規劃與討論。'
const models={}
function model(key,title,headline,question,plan){
const nodes={},edges=[],modes=[]
const node=(id,x,y,name,desc,kind='base')=>{nodes[id]={id,x,y,name,desc,kind}}
const edge=(a,b,kind='main',route='line')=>edges.push({a,b,kind,route})
const chain=(ids,kind='main')=>ids.split(' ').forEach((id,i,arr)=>{if(i)edge(arr[i-1],id,kind)})
const mode=(label,title,desc,focus='',state='')=>modes.push({label,title,desc,focus:focus.split(' '),state})
const loop=(row,tool='Allot',desc='DPI・QoS')=>{
node('b',1,row,'Niagara','旁路交換器','ni')
node('a',0,row,tool,desc,'al')
edge('b','a','inline','out');edge('a','b','inline','back')
}
const bypass=(tool='Allot')=>mode('維護旁路','只略過 '+tool,'假設已核准 Fail-open，Niagara 會在維護時讓流量直接通過。'+tool+' 的處理暫停，防火牆仍在主線。切換時間與連線影響須實測。','','fail')
const npb=(row,label='IDS / NDR',fn='異常偵測')=>{
node('n',2,row,'Cubro NPB','過濾與分送','cu');node('s',2,row+1,label,fn,'tool');edge('n','s','copy')
}
const sources=(items,target)=>items.forEach(([name,desc],i)=>{node('w'+i,i,0,name,desc,'source');edge('w'+i,target,'main','join')})
const ends=(row,items,from='c')=>items.forEach(([name,desc],i)=>{node('z'+i,i,row,name,desc,'end');edge(from,'z'+i,'main','split')})
const fw=(row)=>node('f',1,row,'邊界防火牆','NGFW / IPS','fw')
const core=(row,name)=>node('c',1,row,name,'核心交換器')
plan({node,edge,chain,mode,loop,bypass,npb,sources,ends,fw,core})
models[key]={title,headline,question,nodes,edges,modes}
}
model('finance','金融業','分行交易與辦公流量共用鏈路','分行專線在哪裡解密？交易系統與辦公流量是否真的共用瓶頸？',({node,edge,chain,mode,loop,bypass,npb,sources,ends,fw,core})=>{
sources([['網際網路','對外服務'],['金融專線','清算與交易'],['分行連線','SD-WAN']],'b')
loop(1);fw(2);core(3,'總行骨幹');chain('b f c')
npb(1,'金融 SOC','IDS / NDR');edge('b','n','copy');edge('c','n','copy','outer')
ends(4,[['辦公網段','行政終端'],['交易專區','臨櫃・ATM'],['資料中心','核心帳務']])
mode('交易尖峰','優先處理分行交易','分行流量經 Niagara 導入 Allot。若共用鏈路壅塞，可依可辨識的交易類別調整優先順序。核心端另以內網防火牆隔離交易區。','w2 b a f c z1 z2')
mode('監控分流','比對邊界與內部流量','邊界 TAP 與核心 SPAN 提供封包副本。Cubro 依監控工具需求分送，協助判斷延遲出現在分行線路或資料中心。','','copy')
bypass()
})
model('health','醫療院所','醫療影像傳輸與門診作業','影像是否只在院內流動？跨院區鏈路與院內核心應分別在哪裡取樣？',({node,edge,chain,mode,loop,bypass,npb,sources,ends,fw,core})=>{
sources([['網際網路','網路掛號'],['健保 VPN','健保申報'],['分院專線','跨院傳輸']],'b')
loop(1);fw(2);core(3,'院內骨幹');chain('b f c')
npb(1,'院內監控','NDR / APM');edge('b','n','copy');edge('c','n','copy','outer')
node('p',0,3,'影像系統','PACS','end');edge('c','p')
node('i',1,4,'醫材隔離','內網防火牆','fw');node('m',1,5,'醫療設備','CT / MRI','end')
chain('m i c')
node('d',2,4,'醫療系統','HIS / EMR','end');edge('c','d','main','split')
node('t',0,4,'臨床終端','門診・護理','end');edge('c','t','main','split')
mode('院內影像','院內影像不必繞到外網','以 CT 影像送往 PACS 為例，資料通過醫材隔離區及院內核心。若瓶頸在這段路徑，調整出口 Allot 並不會直接改善。','m i c p')
mode('跨院傳輸','跨院才經過共用出口','分院傳入影像時，可在可辨識的流量範圍內設定優先權。醫材與病歷系統仍須分區控管。','w2 b a f c p')
mode('監控分流','限定醫療資料的監看範圍','院內核心提供鏡像流量，Cubro 將核准的資料送到指定工具。先確認個資最小化、工具存取權限及留存政策。','','copy')
bypass()
})
model('campus','大專院校','多出口校園的選課尖峰','校外與宿舍選課是否經過相同設備？先確認 TANet 路由、校務伺服器位置與認證方式。',({node,edge,chain,mode,loop,bypass,npb,sources,ends,fw,core})=>{
sources([['商用光纖','主要出口'],['備援光纖','待命線路'],['TANet','學術網路']],'f')
fw(1);loop(2);core(3,'校園骨幹');chain('f b c')
npb(1,'校園 SOC','IDS / NDR');edge('b','n','copy','corner');edge('c','n','copy','outer')
ends(4,[['教學研究','教室・圖書館'],['學生宿舍','有線・Wi-Fi'],['校務機房','選課・認證']])
node('t',0,3,'行政辦公','教職員網段','end');edge('c','t')
mode('校外選課','外部請求先過防火牆','校外連線經多線閘道與防火牆，再由 Niagara 導入 Allot。若共用出口壅塞，可讓選課服務優先通行。備援線路在此情境待命。','w0 f b a c z2')
mode('宿舍選課','校內連線可能不經出口','校內路由直接通往校務系統時，應檢查宿舍上行、核心、認證及伺服器。圖中僅示範這條校內路徑。','z1 c z2','internal')
mode('監控分流','同時觀察出口與校內流量','邊界流量副本和核心交換器的 SPAN 送入 Cubro，再交給校園監控工具比對異常。','','copy')
bypass()
})
model('chip','半導體','廠區生產網路的被動監測','哪些機台與控制器不允許中斷？安裝 TAP 前須確認光功率、維護時段與產線變更流程。',({node,edge,chain,mode,npb})=>{
node('it',0,0,'企業 IT','辦公與 ERP','source');node('dm',1,0,'工業 DMZ','資料交換區','fw')
node('fw',1,1,'分區防火牆','IT / OT 邊界','fw');node('ot',1,2,'廠區骨幹','OT 核心')
node('tap',1,3,'Niagara TAP','被動光分路','ni');node('line',1,4,'產線交換器','機台網段','end')
node('plc',0,4,'設備控制器','PLC','end');node('mes',0,2,'製造系統','MES','end')
chain('it dm fw ot tap line plc');edge('ot','mes')
npb(2,'OT 監控','協定分析');edge('tap','n','copy','corner');edge('ot','n','copy')
node('lab',2,0,'Xena','隔離測試網','al');node('dut',2,1,'待測設備','實驗室驗證','end');edge('lab','dut','lab')
mode('生產通訊','監控工具位於產線之外','示範製造系統與機台網段之間的鏈路。Niagara TAP 提供副本，分析工具不串入控制路徑。Allot 不安排在本例機台控制迴路。','ot tap line plc mes','factory')
mode('被動監測','把副本送往 OT 監控工具','Cubro 匯聚 TAP 與骨幹鏡像，依產線網段過濾後交給 OT 工具。監控工具故障不需切換產線主路徑。','','copy')
mode('隔離測試','測試流量留在實驗室','使用 Xena 在獨立測試環境驗證待測設備的吞吐與延遲。示意圖中實驗室與產線沒有連線。','lab dut','lab')
})
model('telecom','電信營運商','5G 用戶面與骨幹流量分送','要觀察 N3 的 GTP-U 還是 N6 的一般 IP？確認光纖規格、雙向峰值與探針容量。',({node,edge,chain,mode})=>{
node('ue',0,0,'手機 / IoT','行動終端','source');node('gn',1,0,'5G 基地台','gNodeB')
node('tap',1,1,'Niagara TAP','N3 光纖取樣','ni');node('upf',1,2,'UPF','用戶面轉送')
node('al',1,3,'Allot','N6 流量管理','al');node('fw',1,4,'電信邊界','NGFW / NAT','fw');node('net',0,4,'外部網路','Internet','end')
chain('ue gn tap upf al fw net')
node('n',2,1,'Cubro NPB','GTP-U 分流','cu');node('p1',2,2,'探針 A','用戶群 A','tool');node('p2',2,3,'探針 B','用戶群 B','tool')
edge('tap','n','copy');edge('n','p1','copy');edge('n','p2','copy','viaRight')
node('noc',2,4,'NOC / SOC','分析結果','tool');edge('p2','noc','report');edge('p1','noc','report','viaLeft')
mode('行動上網','用戶資料經 UPF 送往外網','基地台經 N3 傳送 GTP-U 封包。UPF 轉送至 N6 後，Allot 執行應用辨識與流量政策，再通過電信邊界。圖中省略控制面。','ue gn tap upf al fw net')
mode('隧道分流','同一用戶的封包送到同一探針','Niagara 光纖 TAP 取得 N3 副本。支援 GTP 的 Cubro NPB 可依內層位址分流給探針，再由探針輸出分析結果。實際能力依型號與授權。','','copy')
mode('追蹤用戶 A','只追蹤一組用戶流量','此處聚焦用戶群 A 的副本路徑，探針 B 仍可服務其他群組。監控中心接收的是分析結果。','tap n p1 noc','probe')
})
model('public','政府機關','線上申辦與內網分區維護','哪些設備可核准旁路？哪些服務故障時必須阻斷？先確認對外入口及內網授權邊界。',({node,edge,chain,mode,loop,bypass,npb,fw})=>{
node('u',1,0,'民眾連線','外部網路','source');fw(1);loop(2);chain('u f b')
node('waf',1,3,'網站防護','WAF','fw');node('web',1,4,'申辦入口','DMZ 網站','end');chain('b waf web')
node('i',0,4,'內網防火牆','限定 API','fw');node('db',0,5,'機關內網','業務系統','end');chain('web i db')
npb(2,'機關 SOC','IDS / NDR');edge('b','n','copy');edge('web','n','copy','outer')
mode('線上申辦','外部請求先到公開服務區','民眾連線經防火牆、頻寬政策與 WAF 抵達申辦入口。只有核准的後端請求可通過內網防火牆。','u f b a waf web')
mode('後端存取','分開檢查網站與內網服務','申辦網站透過受限 API 存取業務系統，外部使用者不直接連入內網。','web i db')
mode('監控分流','觀察申辦服務的兩側','將邊界與 DMZ 交換器的流量副本交給 Cubro，再依核准範圍分送給偵測設備。','','copy')
bypass()
})

const entries=Object.entries(models),$=get
let key=models[location.hash.slice(1)]?location.hash.slice(1):box.dataset.start||'finance',selected=0,paused=matchMedia('(prefers-reduced-motion: reduce)').matches
const icons={base:'M2 6h20v12H2ZM6 11h2m2 0h2m2 0h2M6 15h12',ni:'M2 8h19l-4-4M22 16H3l4 4',al:'M3 18V9m6 9V5m6 13v-7m6 7V3',fw:'M12 2 3 6v6q0 6 9 10 9-4 9-10V6ZM8 12l3 3 5-6',cu:'M2 12h8l5-7h6M10 12l5 7h6M10 12h11',tool:'M2 16h4l4-11 4 13 3-8 2 6h3',source:'M6 18a5 5 0 0 1 0-10 6 6 0 0 1 12 1 4.5 4.5 0 0 1 0 9Z',end:'M2 4h20v13H2ZM12 17v4M7 21h10'}
function plot(){
const {nodes,edges,modes}=models[key],m=modes[selected],small=$('.map').clientWidth<600
const dx=small?152:264,dy=small?109:107,r=small?66:100,h=small?35:36,ox=dx/2,oy=dy/2,W=dx*3,H=(1+Math.max(...Object.values(nodes).map(n=>n.y)))*dy
const pos=id=>[ox+nodes[id].x*dx,oy+nodes[id].y*dy]
const active=id=>m.state==='copy'?edges.some(e=>['copy','report'].includes(e.kind)&&[e.a,e.b].includes(id)):m.state==='fail'?id!=='a':m.focus.includes(id)
let paths=edges.map(({a,b,kind,route})=>{
let [x,y]=pos(a),[u,v]=pos(b)
if(m.state==='internal'&&a==='c'&&b==='z1'){[x,y,u,v]=[u,v,x,y]}
if(m.state==='factory'&&b==='mes'){[x,y,u,v]=[u,v,x,y]}
let direction=Math.sign(u-x),vertical=Math.sign(v-y),mid=(v+y)/2
let d=y===v?'M'+(x+direction*r)+' '+y+'H'+(u-direction*r):'M'+x+' '+(y+vertical*h)+'V'+(v-vertical*h)
if(x!==u&&y!==v)d='M'+x+' '+(y+vertical*h)+'V'+mid+'H'+u+'V'+(v-vertical*h)
if(route==='join'&&x!==u)d='M'+x+' '+(y+h)+'V'+mid+'H'+(u-direction*r*.62)+'V'+(v-h)
if(route==='split'&&x!==u)d='M'+(x+direction*r*.62)+' '+(y+h)+'V'+mid+'H'+u+'V'+(v-h)
if(route==='corner')d='M'+(x+r)+' '+(y-10)+'H'+((x+u)/2)+'V'+v+'H'+(u-r)
if(route==='corner'&&key==='chip')d='M'+(x+r)+' '+y+'H'+((x+u)/2)+'V'+(v+23)+'H'+(u-r)
if(route==='outer')d='M'+(x+r)+' '+y+'H'+(W-4)+'V'+v+'H'+(u+r)
if(route==='viaRight')d='M'+(x+r)+' '+y+'H'+(W-4)+'V'+v+'H'+(u+r)
if(route==='viaLeft')d='M'+(x-r)+' '+y+'H'+(x-dx/2)+'V'+v+'H'+(u-r)
if(route==='out'||route==='back')d='M'+(x+direction*r)+' '+(y+(route==='out'?-13:13))+'H'+(u-direction*r)
if(m.state==='fail'&&kind==='inline')return ''
if(m.state==='fail'&&(a==='b'||b==='b')&&kind==='main')kind='fail'
let on=active(a)&&active(b)
if(m.state==='copy')on=['copy','report'].includes(kind)
if(key==='campus'&&a==='w1')on=false
return '<g class="trace '+kind+(on?'':' low')+'"><path d="'+d+'" marker-end="url(#tip-'+kind+')"/>'+(on?'<path class="moving" d="'+d+'"/>':'')+'</g>'
}).join('')
const blocks=Object.values(nodes).map(n=>{
const [x,y]=pos(n.id),isOff=n.id==='a'&&m.state==='fail',fail=n.id==='b'&&m.state==='fail'
return `<g class="device ${n.kind} ${active(n.id)?'':'low'} ${fail?'byp':''}" transform="translate(${x} ${y})"><rect x="-${r}" y="-${h}" width="${2*r}" height="${2*h}" rx="11"/>${small?'':'<path class="glyph" transform="translate(-86 -13)" d="'+icons[n.kind]+'"/>'}<text x="${small?0:14}" y="-4">${n.name}</text><text x="${small?0:14}" y="20">${isOff?'維護中':fail?'旁路通行':n.desc}</text></g>`
}).join('')
const colors={main:'#60aeff',inline:'#67baff',copy:'#28e5cc',report:'#c3a6ff',lab:'#c3a6ff',fail:'#ffbd54'}
const defs=Object.entries(colors).map(([k,color])=>`<marker id="tip-${k}" markerUnits="userSpaceOnUse" markerWidth="9" markerHeight="10" refX="9" refY="5" orient="auto"><path fill="${color}" d="M0 0L9 5 0 10Z"/></marker>`).join('')
$('.map').innerHTML=`<svg role="img" aria-label="${models[key].title}，${m.title}" viewBox="0 0 ${W} ${H}"><defs>${defs}</defs>${paths}${blocks}</svg>`
}
function select(i){
selected=i
const m=models[key].modes[i]
all('.switches button').forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
$('.summary').innerHTML='<span>0'+(i+1)+'　/　'+m.label+'</span><h3>'+m.title+'</h3><p>'+m.desc+'</p>'
box.dataset.mode=m.state
plot()
}
function choose(id){
key=id
const m=models[key]
all('.sectors button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.id===key))
$('.headline').textContent=m.headline
if(location.pathname.endsWith('/network.html')){get('.returnCase').href='case-'+key+'.html';get('.returnCase').textContent='查看'+m.title+'案例與相關產品 →'}
$('.question').textContent=m.question
$('.switches').innerHTML=m.modes.map(v=>'<button type="button" data-mode="'+v.state+'">'+v.label+'</button>').join('')
all('.switches button').forEach((b,i)=>b.onclick=()=>select(i))
$('.extra').textContent=key==='chip'?'實驗室測試':key==='telecom'?'分析結果':'維護旁路'
$('.extra').classList.toggle('purple',key==='chip'||key==='telecom')
select(0)
}
box.innerHTML=`<div class="sectors" role="group" aria-label="選擇產業">${entries.map(([id,m])=>'<button type="button" data-id="'+id+'">'+m.title+'</button>').join('')}</div><div class="topic"><h2 class="headline"></h2><button type="button" class="play"></button></div><div class="switches" role="group" aria-label="選擇流量情境"></div><div class="stage"><div class="screen"><div class="map"></div><div class="keys"><span>業務流量</span><span>監控副本</span><span class="extra"></span></div></div><div class="side"><div class="summary" aria-live="polite"></div><div class="ask"><b>現場規劃討論</b><p class="question"></p></div><button class="next" type="button">下一個情境　→</button></div></div><p class="notice">${notice} 亮線標示本次觀察路徑，箭頭僅顯示示範方向，暗線不代表服務中斷。</p>`
all('.sectors button').forEach(b=>b.onclick=()=>{if(location.pathname.split('/').pop().startsWith('case-')&&b.dataset.id!==key){location.href='case-'+b.dataset.id+'.html';return}choose(b.dataset.id);location.hash=key})
window.addEventListener('hashchange',()=>{const id=location.hash.slice(1);if(models[id]&&key!==id)choose(id)})
$('.next').onclick=()=>select((selected+1)%models[key].modes.length)
function pause(){box.classList.toggle('still',paused);$('.play').textContent=paused?'▷　播放動畫':'Ⅱ　暫停動畫'}
$('.play').onclick=()=>{paused=!paused;pause()}
if(location.pathname.endsWith('/network.html'))box.insertAdjacentHTML('beforeend','<a class="btn returnCase"></a>')
choose(key);pause()
let size=$('.map').clientWidth
new ResizeObserver(()=>{let w=$('.map').clientWidth;if(w!==size){size=w;plot()}}).observe($('.map'))
})()
