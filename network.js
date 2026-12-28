const net=document.querySelector('#network')
if(net){
const msg={normal:[net.querySelector('h3').textContent,net.querySelector('p').textContent],
copy:['監控分流｜分析工具接收副本','Cubro TAP 複製通過鏈路的封包，NPB 依工具需求過濾並分送給 NDR、IDS 或封包分析工具。正式流量仍沿主線前往核心交換器。'],
fail:['模擬旁路｜Allot 維護或心跳異常','本例採用 Fail-open。Niagara 略過 Allot，流量仍通過防火牆。此時 Allot 的頻寬政策暫停生效，Cubro 仍可複製流量供監控。']}
const controls=net.querySelectorAll('button[data-mode]')
function change(mode){
net.dataset.mode=mode
controls.forEach(b=>b.setAttribute('aria-pressed',String(mode===b.dataset.mode)))
net.querySelector('h3').textContent=msg[mode][0]
net.querySelector('p').textContent=msg[mode][1]
}
controls.forEach(b=>b.onclick=()=>change(b.dataset.mode))
const hold=document.querySelector('#hold')
function paused(value){net.classList.toggle('paused',value);hold.textContent=value?'播放動畫':'暫停動畫'}
paused(matchMedia('(prefers-reduced-motion: reduce)').matches)
hold.onclick=()=>paused(!net.classList.contains('paused'))
}
