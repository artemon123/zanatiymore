// Copyright (c) 2026 Лачихин Артем Андреевич. Все права защищены. См. LICENSE.
// Одна шкала для HTML-страницы и React. Время сеансов передаётся по Москве.
customElements.define('sea-day',class extends HTMLElement {
  static observedAttributes=['bars','date']
  constructor(){super();this.attachShadow({mode:'open'})}
  attributeChangedCallback(){if(this.isConnected)this.draw()}
  connectedCallback(){this.draw()}
  disconnectedCallback(){clearInterval(this.timer)}
  draw(){
    clearInterval(this.timer)
    const day=this.getAttribute('date')
    const start=Date.parse(day+'T00:00:00+03:00')
    if(!Number.isFinite(start))return
    const minute=s=>(Date.parse(s+'+03:00')-start)/60000
    const root=this.shadowRoot
    root.innerHTML=`<style>
      :host{display:block;margin:10px 0;font:13px system-ui;color:#effaff}
      .scroll{height:184px;overflow:auto;scrollbar-width:thin;border-radius:12px;background:#061e43}
      .scale{margin:14px 8px 14px 51px;height:1440px;position:relative;border-left:2px solid #67e5dd;
        background:repeating-linear-gradient(#a7cfff40 0 1px,transparent 1px 60px)}
      span,b,i{position:absolute}span{right:calc(100% + 6px);transform:translateY(-50%);color:#abcef3}
      b{box-sizing:border-box;padding:0 6px;background:#5442ab;border:1px solid #b1a3ff;border-radius:6px;overflow:hidden}
      i{left:-3px;right:0;border-top:2px solid #ff856f;text-align:right;font-style:normal;pointer-events:none}
      em{background:#a23531;padding:1px 4px;font-style:normal;border-radius:4px}
      p{margin:4px 0}
    </style><p></p><div tabindex="0" role="region" aria-label="График занятий по Москве" class="scroll"><div class="scale"></div></div>`
    const scale=root.querySelector('.scale')
    function add(tag,top,label){
      const el=document.createElement(tag)
      el.style.top=top+'px';el.textContent=label;scale.append(el);return el
    }
    for(let i=0;i<=24;i++)add('span',i*60,String(i).padStart(2,'0')+':00')
    const lanes=[],blocks=[]
    for(const pair of (this.getAttribute('bars')||'').split(',')){
      const [a,b]=pair.split('/')
      if(!a||!b)continue
      const top=Math.max(0,minute(a)),bottom=Math.min(1440,minute(b))
      if(!(bottom>top))continue
      let col=lanes.findIndex(end=>end<=top)
      if(col<0)col=lanes.length
      lanes[col]=bottom
      const el=add('b',top,a.slice(11,16)+' – '+b.slice(11,16))
      el.title=el.textContent;el.style.height=(bottom-top)+'px'
      blocks.push({el,col,top})
    }
    for(const {el,col} of blocks){
      el.style.left=(col*100/lanes.length)+'%';el.style.width=(100/lanes.length)+'%'
    }
    const line=add('i',0,''),label=document.createElement('em')
    line.append(label)
    const tick=()=>{
      const now=new Date(),m=(now.getTime()-start)/60000
      const clock=now.toLocaleTimeString('ru',{timeZone:'Europe/Moscow',hour:'2-digit',minute:'2-digit'})
      root.querySelector('p').textContent=day.split('-').reverse().join('.')+' · Сейчас '+clock+' МСК'
      line.hidden=m<0||m>=1440;line.style.top=m+'px';label.textContent=clock
      return line.hidden?blocks[0]?.top||0:m
    }
    const scroll=root.querySelector('.scroll')
    const position=tick()
    const first=blocks[0]?.top??0
    scroll.scrollTop=(line.hidden||position<first-100||position>Math.max(...lanes)+80?first:position)-40
    if(!line.hidden){
      const now=document.createElement('button')
      now.textContent='К текущему времени'
      now.style.cssText='color:#a7fff5;background:none;border:none;cursor:pointer;text-decoration:underline'
      now.onclick=()=>{scroll.scrollTop=tick()-80}
      root.prepend(now)
    }
    this.timer=setInterval(tick,15000)
  }
})

if(location.pathname.startsWith('/spb/zanyatiya/')){
  const track=(kind,label)=>fetch('/api/v1/events',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({kind,label})}).catch(()=>{})
  track('page','card')
  try{
    if(!sessionStorage.getItem('sea.visit')){
      sessionStorage.setItem('sea.visit','1')
      track('visit','site')
    }
  }catch{}
}
