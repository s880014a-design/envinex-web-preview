const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)]
const menu=$('#menu'),nav=$('nav')
function expand(open){
 nav.classList.toggle('open',open)
 menu.setAttribute('aria-expanded',String(open))
 menu.setAttribute('aria-label',open?'關閉選單':'導覽選單')
 menu.textContent=open?'×':'☰'
}
menu.onclick=()=>{const open=!nav.classList.contains('open');expand(open);if(open)nav.querySelector('a').focus({preventScroll:true})}
document.addEventListener('click',e=>{if(!menu.contains(e.target))expand(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){expand(false);menu.focus()}})
document.addEventListener('focusin',e=>{if(!e.target.closest('header'))expand(false)})
matchMedia('(min-width:1101px)').addEventListener('change',()=>expand(false))
matchMedia('(orientation:landscape)').addEventListener('change',()=>expand(false))
if($('#search')){
const input=$('#search')
let g=Number(new URLSearchParams(location.search).get('group')??-1)
if(!all('[data-g]').some(b=>+b.dataset.g===g))g=-1
function filter(){
let n=0
all('[data-group]').forEach(el=>{
el.hidden=(g!==-1&&+el.dataset.group!==g)||!(el.textContent+el.dataset.desc).toLowerCase().includes(input.value.trim().toLowerCase())
if(!el.hidden)n++})
$('#count').textContent=n?'共 '+n+' 項產品':'找不到相符產品，請更換關鍵字或分類。'
all('[data-g]').forEach(b=>{b.classList.toggle('on',+b.dataset.g===g);b.setAttribute('aria-pressed',+b.dataset.g===g)})}
input.oninput=filter
all('[data-g]').forEach(b=>b.onclick=()=>{g=+b.dataset.g;filter()})
filter()
if(location.hash==='#search')input.focus()
}
if($('canvas')){
let slide=0
const slides=[['ENVINEX TECHNOLOGY','網路測試與','資安整合專家','從高速乙太網路測試到流量管理與資安防護，<br>協助企業驗證網路效能，掌握關鍵流量。','product.html'],['NETWORK VISIBILITY','掌握流量','看清網路全貌','整合封包擷取、分流與旁路備援，<br>讓監控工具接收真正需要的資料。','product.html?group=0'],['ETHERNET TESTING','高速乙太網','效能驗證','從實體層訊號到應用層流量，<br>重現網路負載，驗證設備的承載能力。','product.html?group=1']]
all('.pager button').forEach((b,i)=>b.onclick=()=>{
slide=(slide+(i?1:2))%3
const [en,h,k,p,u]=slides[slide]
$('#eyebrow').textContent=en;$('#headline').innerHTML=h+'<br><em>'+k+'</em>';$('#intro').innerHTML=p;$('.actions a').href=u;$('.pager b').textContent='0'+(slide+1);$('.pager i').style.setProperty('--step',(slide+1)*100/3+'%');draw()})
function draw(){
const c=$('canvas'),ctx=c.getContext('2d'),w=c.clientWidth,h=c.clientHeight,d=Math.min(devicePixelRatio,2)
c.width=w*d;c.height=h*d
if(w<=720)ctx.setTransform(w*d/850,0,0,260*d/600,-w*d*.58,(h-262)*d)
else ctx.setTransform(w*d/1400,0,0,h*d/600,0,0)
let seed=45+slide
function r(){seed=seed*16807%2147483647;return seed/2147483647}
ctx.globalCompositeOperation='lighter'
function glow(x,y,size,color,alpha){
let g=ctx.createRadialGradient(x,y,0,x,y,size)
g.addColorStop(0,'rgba('+color+','+alpha+')');g.addColorStop(1,'rgba('+color+',0)')
ctx.fillStyle=g;ctx.fillRect(x-size,y-size,size*2,size*2)}
glow(1050,325,360,'0,64,240',.35)
for(let j=0;j<900;j++){
let x=520+r()*900,y=r()*600
glow(x,y,1+r()**5*8,'46,156,255',r()*.62)}
for(let j=0;j<650;j++){
let k=r()-.5,z=r(),a=430+k*400,b=655+k*490,m=40+k*120+slide*80,t=210+k*690+Math.sin(k*6)*100
const color=z>.84?'102,64,248':z>.49?'0,209,255':'10,80,251'
const start=.06+.54*r(),end=.57+r()*.51
const point=u=>[380+1150*u,a*(1-u)**3+3*b*(1-u)**2*u+3*m*(1-u)*u*u+t*u**3+Math.sin(7*u+z*1.1)*65+z*55]
let g=ctx.createLinearGradient(450,0,1390,0)
for(let [s,opacity] of [[0,0],[.24,.03],[.55,.27],[.84,.08],[1,.22]])g.addColorStop(s,'rgba('+color+','+opacity+')')
ctx.strokeStyle=g;ctx.lineWidth=.35+r()**6*2.6;ctx.beginPath()
for(let u=start;u<end;u+=.009)ctx.lineTo(...point(u))
ctx.stroke()
let [x,y]=point(end)
let size=1+r()**4*4
glow(x,y,size*6,color,.32);glow(x,y,size,'154,238,255',.96)
if(j%4===0){let u=.32+r()*.61;for(let l=0;l<9;l++)glow(...point(u+l*.002),1+l*.12,color,.07*l)}
}
}
let timer,sw=0,sh=0
const repaint=()=>{const c=$('canvas');if(sw===c.clientWidth&&sh===c.clientHeight)return;sw=c.clientWidth;sh=c.clientHeight;clearTimeout(timer);timer=setTimeout(draw,100)}
window.addEventListener('resize',repaint)
if(window.ResizeObserver)new ResizeObserver(repaint).observe($('.hero'))
sw=$('canvas').clientWidth;sh=$('canvas').clientHeight;draw()
}