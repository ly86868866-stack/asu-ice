(()=>{
const q=s=>document.querySelector(s),motion=matchMedia('(prefers-reduced-motion:reduce)'),marks=q('#marks'),sound=q('#sound'),wind=q('#wind')
const skip=q('#skip'),hintText=q('#hint')
const guideStyle=document.createElement('link')
guideStyle.rel='stylesheet'
guideStyle.href='guide/entry.css?v=54'
document.head.append(guideStyle)
const guide=document.createElement('a')
guide.href='guide/'
guide.className='guide-home'
guide.innerHTML='<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linejoin="round" stroke-linecap="round"><path d="M12 6.2C9.4 4.4 5.8 4 2 4.9v14c3.8-.9 7.4-.5 10 1.3 2.6-1.8 6.2-2.2 10-1.3v-14c-3.8-.9-7.4-.5-10 1.3Zm0 0v14M18 4.5v7l-1.8-1.2-1.7 1.2V5.1"/></svg>配装手册'
q('#bar .options').prepend(guide)
const runs=document.createElement('a')
runs.href='guide/runs.html'
runs.className='fallback-runs'
runs.textContent='刷图攻略 ↗'
q('#experience').append(runs)
runs.hidden=true
const labels=[...marks.children],links=[...document.querySelectorAll("nav button")],slots=[0,.34,.56,.78,1];let index=-2
let toastTimer,loading=true
const sat=x=>Math.max(0,Math.min(1,x))
function curve(a,b,p){const u=sat((p-a)/(b-a));return u*u*(3-2*u)}
const experience=q('#experience')
function optics(p,out){
  // Pull the callouts in with the outer shell. The navigation and the
  // reading controls occupy the same corners, so stagger their visibility.
  const returning=out!=null
  const flight=returning?1-curve(.105,.905,out):curve(.06,.56,p)
  const spread=flight*flight
  experience.style.setProperty('--chrome',returning?curve(.29,.713,out):1-curve(.085,.44,p))
  const stretch=innerWidth<innerHeight ? .235 : .435
  marks.style.scale=String(1+(returning ? stretch*(1-out)**3 : spread*.37))
  if(flight>0){
    // Opposite colour tails follow the two callouts away from the lens.
    const d=flight*10
    marks.style.filter='blur('+spread*3.4+'px) drop-shadow('+d+'px '+d+'px 1px #ffccb68a) drop-shadow('+(-d)+'px '+(-d)+'px 1px #9bf2ff87)'
  }else marks.style.filter='none'
  window.FloeContent.paint(p,curve,out)
}
const api=window.Floe={slots,hover:-1,modal:false,scroll:0,pass:null,
  toast(msg){clearTimeout(toastTimer);q('#toast').textContent=msg;q('#toast').style.opacity=1;toastTimer=setTimeout(()=>q('#toast').style.opacity=0,1950)},
  ready(){loading=false;document.body.classList.add('ready');if(q('#experience').classList.contains('fallback')){q('#experience').classList.remove('fallback');runs.hidden=true;refresh();document.body.style.removeProperty('height');api.update(0,0);q('#toast').style.opacity=0}},
  fallback(){api.ready();marks.inert=false;document.querySelector('#marks').style.removeProperty('opacity');q('#experience').classList.add('fallback');runs.hidden=false;refresh();api.toast('三维模式不可用，已切换至简洁浏览');document.body.style.height='100svh'},
  view(i,zoom=false){
    if(api.modal||api.pass)return
    if(i===0&&zoom&&!experience.classList.contains('fallback')){
      location.assign(guide.href)
      return
    }
    const through=zoom&&!motion.matches&&!loading&&!experience.classList.contains('fallback')
    if(through){
      // Absorb any still-pending wheel deltas at the exact displayed pose.
      go(api.scroll)
      api.pass={source:i,p:0,anchor:api.scroll,leaving:null}
      optics(0)
    }
    window.FloeContent.open(i,through)
  },
  leave(done){
    const pass=api.pass
    if(!pass||motion.matches){done();return}
    pass.leaving=done
    // Escape before we have crossed the surface retraces the partial
    // approach. From the chamber, use a dedicated pullback instead.
    if(pass.p>=.628)pass.out=0
  },
  advanceFrame(dt){
    const pass=api.pass
    if(!pass)return 0
    if(pass.out!=null){
      pass.out=motion.matches?1:sat(pass.out+dt/1.12)
      optics(pass.p,pass.out)
      if(pass.out===1)pass.p=0
    }else{
      const from=pass.p
      pass.p=motion.matches?(pass.leaving?0:1):sat(from+(pass.leaving?-dt/1.08:dt/1.96))
      if(from!==pass.p)optics(pass.p)
    }
    if(pass.p===0&&pass.leaving){
      go(pass.anchor)
      pass.leaving()
    }
    return pass.p
  },
  jump:i=>go(slots[i+1]),
  update(t,a,id=-1,labelY=0){
    if(q('#experience').classList.contains('fallback'))return
    marks.style.opacity=a
    const drift=innerWidth<innerHeight ? .032 : .066
    marks.style.transform=a>0&&labelY?'translate3d(0,'+(drift*100*Math.tanh(labelY/drift))+ '%,0)':'none'
    if(marks.inert!==(a<.57))marks.inert=a<.57
    q('.meter').style.setProperty('--f',String(t))
    if(index!==id){
      index=id
      labels.forEach((el,n)=>{el.classList.toggle("now",n===index);links[n].classList.toggle("here",index===n)})
      q('#experience').classList.toggle('viewing',id>=0)
    }
    const end=t>.956
    const obscured=Math.max(0,Math.min(1,(t-.077)/.067,(.305-t)/.082))
    const loss=obscured*obscured*(3-2*obscured)
    skip.style.opacity=String(1-.96*loss)
    if(!api.pass)experience.style.setProperty('--chrome',String(1-loss))
    skip.classList.toggle('fold',end)
    const hint=end?'返回冰屋':id<0?'滚动探索':'下一个'
    if(hintText.textContent!==hint)hintText.textContent=hint
  }
}
function refresh(){
  q('#marks').querySelectorAll('button').forEach((el,i)=>{
    let {title,count}=window.FloeContent.getSummary(i);
    if(!el.querySelector('em')){
      const span=document.createElement('span'),cta=document.createElement('em')
      span.className="callout";el.prepend(span);el.append(cta)
      cta.textContent="点击查看"
    }
    el.querySelector('span').textContent=['DNF','JOURNAL','PROJECTS','PROFILE'][i]; el.querySelector('small').textContent=title;
    if(i===0){
      const fallback=experience.classList.contains('fallback')
      el.querySelector('b').textContent=fallback?'每日名望':'职业配装手册'
      el.querySelector('small').textContent=fallback?title:'53 种玩法 · 12 套装备'
      el.setAttribute('aria-label',fallback?'查看每日名望':'进入职业配装手册')
    }else el.setAttribute('aria-label',el.querySelector('b').textContent+'，'+count+' 条，'+title)
  })
}
refresh();addEventListener('floechange',refresh)
addEventListener('floedialog',e=>{
  api.modal=e.detail.open;api.hover=-1
  if(!api.modal&&api.pass){
    api.pass=null
    marks.style.removeProperty('filter')
    marks.style.removeProperty('scale')
    experience.style.removeProperty('--chrome')
  }
})
document.querySelectorAll('[data-go]').forEach(b=>{
  const i=Number(b.dataset.go),isLabel=b.parentNode===marks
  b.onclick=()=>api.view(i,isLabel)
  b.onpointerenter=()=>{api.hover=i};b.onpointerleave=()=>{api.hover=-1}
})
// The renderer handles all easing, including navigation keys and interrupted gestures.
function go(point){
  if(api.seek?.(point))return
  scrollTo({top:point*(document.documentElement.scrollHeight-innerHeight),behavior:'instant'})
}
function advance(dir){
  const stops=dir>0?slots:[...slots].reverse()
  go(stops.find(t=>dir*(t-api.scroll)>.043)??0)
}
skip.onclick=()=>advance(1)
q('.brand').onclick=()=>go(0)
q('#manage').onclick=()=>{if(!api.modal)window.FloeContent.manage()}
addEventListener('keydown',e=>{
  if(api.modal||e.metaKey||e.altKey||e.ctrlKey)return
  if(e.key==='Escape')go(0)
  if(e.key==='ArrowRight'||e.key==='ArrowLeft')advance(e.key==='ArrowRight'?1:-1)
})
wind.volume=.56
function syncSound(){
  const on=!wind.paused&&!wind.ended
  sound.title=on?'关闭环境音':'开启环境音'
  sound.setAttribute('aria-pressed',String(on))
  q('#soundState').textContent=on?'开':'关'
}
for(const name of ['playing','pause','ended','error'])wind.addEventListener(name,syncSound)
sound.onclick=async()=>{
  if(!wind.paused)wind.pause()
  else try{await wind.play()}catch(e){if(e.name!=='AbortError')api.toast('环境音未能播放')}
  syncSound()
}
syncSound()
setTimeout(()=>{if(loading)api.fallback()},17000)
})();
