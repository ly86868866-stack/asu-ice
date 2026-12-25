(() => {
  'use strict'
  const $=s=>document.querySelector(s)
  const body=document.body,head=$('header'),sky=$('.skyfx'),btn=$('#motion')
  const reduce=matchMedia('(prefers-reduced-motion: reduce)'),key='kiritoo.book.motion'
  let enabled=false,choice,visible=true,loop=0,last=0,elapsed=0
  try{choice=localStorage.getItem(key)}catch{}
  function setMotion(){
    enabled=choice==null?!reduce.matches:choice==='on'
    body.classList.toggle('atlasfx',enabled)
    btn.setAttribute('aria-pressed',String(enabled))
    btn.title=enabled?'关闭特效':'开启特效'
    sky.hidden=!enabled
    if(!enabled)body.querySelectorAll('.flares').forEach(x=>x.remove())
    handle()
  }
  btn.onclick=()=>{
    choice=enabled?'off':'on'
    try{localStorage.setItem(key,choice)}catch{}
    setMotion()
  }
  reduce.addEventListener?.('change',setMotion)
  window.addEventListener('storage',e=>{if(e.key===key){choice=e.newValue;setMotion()}})
  // Capped canvas confined to the header. All coordinates below are CSS pixels.
  const ctx=sky.getContext('2d')
  const tau=Math.PI*2,home=body.classList.contains('runs')
  let width,height,cx,cy,sprites=[],mx=.5,my=.5,px=.5,py=.5
  const tones=['#92e8ff','#b4bbff','#fff8ce','#ffcc8a']
  function resize(){
    width=head.clientWidth;height=head.clientHeight
    const ratio=Math.min(1.65,devicePixelRatio||1,1900/width)
    sky.width=Math.round(width*ratio);sky.height=Math.round(height*ratio)
    ctx?.setTransform(ratio,0,0,ratio,0,0)
    const dial=$('.dial')?.getBoundingClientRect(),area=head.getBoundingClientRect()
    cx=dial?dial.x+dial.width/2-area.x:width*.62
    cy=dial?dial.y+dial.height/2-area.y:height*.52
    let seed=739
    const rng=()=>((seed=seed*16807%2147483647)/2147483647)
    sprites=Array.from({length:Math.min(154,Math.floor(width*height/2900)+22)},(_,i)=>({
      x:rng()*width,y:rng()*height,z:.15+rng()*.85,s:rng()*tau,color:tones[i%4],shard:home&&i%13===7
    }))
    if(enabled&&ctx)draw()
  }
  function star(x,y,r,color,a){
    ctx.fillStyle=color;ctx.globalAlpha=a
    ctx.fillRect(x-r*.48,y-r*.48,r,r)
    if(r<1.35)return
    ctx.globalAlpha=a*.44
    ctx.fillRect(x-3*r,y-.45,r*6,.9);ctx.fillRect(x-.45,y-2*r,.9,r*4)
    ctx.globalAlpha=a*.12;ctx.beginPath();ctx.arc(x,y,2.2*r,0,tau);ctx.fill()
  }
  function facet(x,y,z,t,color){
    const r=z*11+3,w=r*(.18+Math.abs(Math.cos(t))*.21)
    ctx.save();ctx.translate(x,y);ctx.rotate(.45+Math.sin(t)*.46)
    ctx.beginPath();ctx.moveTo(0,-r);ctx.lineTo(w,0);ctx.lineTo(0,r);ctx.lineTo(-w,0);ctx.closePath()
    ctx.strokeStyle=color;ctx.globalAlpha=.55;ctx.lineWidth=.85;ctx.stroke()
    ctx.globalAlpha=.23;ctx.fillStyle=color;ctx.fill()
    ctx.beginPath();ctx.moveTo(0,-r);ctx.lineTo(w,0);ctx.lineTo(0,r*.6);ctx.fillStyle='#fff';ctx.globalAlpha=.57;ctx.fill()
    ctx.restore()
  }
  function draw(){
    const t=elapsed
    ctx.clearRect(0,0,width,height)
    px+=(mx-px)*.09;py+=(my-py)*.09
    const dx=(px-.5)*30,dy=(py-.5)*17
    ctx.globalCompositeOperation='lighter'
    const veil=ctx.createRadialGradient(cx+dx*2,cy+dy,0,cx+dx*2,cy+dy,Math.max(175,height*1.15))
    veil.addColorStop(0,'#428cff55');veil.addColorStop(.46,'#243dd333');veil.addColorStop(1,'#151eff00')
    ctx.globalAlpha=.76+.16*Math.sin(t*1.4);ctx.fillStyle=veil;ctx.fillRect(0,0,width,height)
    if(home){
      // Several mutually inclined elliptical tracks. Tracers arc behind the figure.
      for(let k=0;k<3;k++){
        const a=-.38+k*.26+.04*Math.sin(t*.35+k),rx=Math.min(width*.43,460-k*45),ry=height*(.23+k*.07)
        const u=t*(.34+.09*k)+2.2*k
        ctx.save();ctx.translate(cx+dx*.4,cy+dy);ctx.rotate(a)
        const line=ctx.createLinearGradient(-rx,0,rx,0)
        for(const [offset,c] of [[0,'#4198ff00'],[.24,'#7bddff70'],[.5,'#aea4ff55'],[.83,'#ffd58980'],[1,'#fabb5d00']])line.addColorStop(offset,c)
        ctx.globalAlpha=.7;ctx.strokeStyle=line;ctx.lineWidth=1
        ctx.beginPath();ctx.ellipse(0,0,rx,ry,0,0,tau);ctx.stroke()
        for(let i=0;i<15;i++){
          ctx.beginPath();ctx.globalAlpha=(15-i)*.045;ctx.strokeStyle=tones[k];ctx.lineWidth=1.5
          ctx.ellipse(0,0,rx,ry,0,u-(i+1)*.025,u-i*.025);ctx.stroke()
        }
        star(rx*Math.cos(u),ry*Math.sin(u),3,tones[k],.98)
        ctx.restore()
      }
    }
    for(const s of sprites){
      const x=(s.x+dx*s.z+width+t*3*s.z)%width
      const y=(s.y+dy*s.z+height-t*(2+s.z*6)%height+height)%height
      if(s.shard&&x>width*.39)facet(x,y,s.z,t*.63+s.s,s.color)
      else star(x,y,.48+s.z*1.52,s.color,(.5+.44*Math.sin(s.s+t*(.5+s.z)))*s.z)
    }
    for(let i=0;i<(home?3:1);i++){
      const p=(t+i*2.65)%7.95/1.43
      if(p>1)continue
      const x=width*(.56+.193*i)-height*.95*p,y=height*(-.08+1.16*p)
      const tail=ctx.createLinearGradient(x,y,x+92,y-112)
      tail.addColorStop(0,tones[i]);tail.addColorStop(1,'#6773ff00')
      ctx.globalAlpha=Math.sin(p*Math.PI)*.84;ctx.strokeStyle=tail;ctx.lineWidth=1.4
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+92,y-112);ctx.stroke()
      star(x,y,2,tones[i],.9)
    }
    ctx.globalAlpha=1
  }
  function frame(now){
    if(now-last>=1000/(width<650?24:32)){
      elapsed+=Math.min((now-last)*.001,.08)
      last=now;draw()
    }
    loop=requestAnimationFrame(frame)
  }
  function handle(){
    cancelAnimationFrame(loop)
    body.classList.toggle('paused',document.hidden)
    body.classList.toggle('sleephead',!visible)
    if(!ctx)return
    if(!enabled){ctx.clearRect(0,0,width,height);return}
    if(visible&&!document.hidden&&!$('dialog[open]')){last=performance.now();loop=requestAnimationFrame(frame)}
  }
  if('ResizeObserver' in window)new ResizeObserver(resize).observe(head)
  else window.addEventListener('resize',resize)
  if('IntersectionObserver' in window)new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;handle()}).observe(head)
  document.addEventListener('visibilitychange',handle)
  window.addEventListener('pagehide',()=>cancelAnimationFrame(loop))
  window.addEventListener('pageshow',handle)
  head.addEventListener('pointermove',e=>{
    if(!enabled||e.pointerType==='touch')return
    const r=head.getBoundingClientRect()
    mx=(e.clientX-r.x)/width;my=(e.clientY-r.y)/height
  })
  head.addEventListener('pointerleave',()=>{mx=my=.5})
  document.addEventListener('pointermove',e=>{
    if(!enabled||e.pointerType==='touch')return
    const card=e.target.closest('.task,.mat')
    if(!card)return
    const r=card.getBoundingClientRect()
    card.style.setProperty('--px',e.clientX-r.x+'px')
    card.style.setProperty('--py',e.clientY-r.y+'px')
  },{passive:true})
  document.addEventListener('pointerout',e=>{
    const card=e.target.closest('.task,.mat')
    if(card&&!card.contains(e.relatedTarget)){card.style.removeProperty('--px');card.style.removeProperty('--py')}
  })
  function flare(item){
    if(!enabled||!item?.animate)return
    const b=item.getBoundingClientRect(),node=document.createElement('div')
    node.className='flares';node.setAttribute('aria-hidden','true')
    node.style.cssText='pointer-events:none;position:fixed;z-index:8;left:'+(b.x+b.width/2)+'px;top:'+(b.y+b.height/2)+'px'
    body.append(node)
    for(let i=0;i<12;i++){
      const p=node.appendChild(document.createElement('i'))
      p.style.cssText='position:absolute;background:'+tones[i%4]+';width:3px;height:6px;box-shadow:0 0 5px currentColor'
      const theta=i*30,d=23+(i%4)*9
      p.animate([{opacity:1,transform:`rotate(${theta}deg) translateY(6px)`},{opacity:0,transform:`rotate(${theta}deg) translateY(${d}px) scale(.1)`}],{duration:580,easing:'ease-out',fill:'forwards'})
    }
    setTimeout(()=>node.remove(),650)
  }
  document.addEventListener('change',e=>{if(e.target.matches('[data-task]:checked'))flare(e.target)})
  document.addEventListener('click',e=>{
    const hit=e.target.closest('#nav button,.golevel')
    if(hit)flare(hit.querySelector('svg,b')||hit)
  })
  // Filtering should never replay panel entrances on every keystroke.
  body.addEventListener('input',e=>{
    if(e.target.matches('#q,#fame'))body.classList.add('filtering')
  },true)
  body.addEventListener('click',e=>{
    if(e.target.closest('[data-view],[data-set],[data-where],#motion'))body.classList.remove('filtering')
  },true)
  resize();setMotion()

  const movies={"michael":{"name":"米歇尔","img":"assets/raid/michael-judgment.png","list":[["BV161sX6UEUg",1,"普通速通 · 进图与推进顺序","我才是璀璨","2026.11.01","04:55","普通"],["BV1vmJ469EX2",1,"改版后困难流程与带队思路","DNF雪雾","2026.10.16","01:51","困难"],["BV1DkpU67Eqr",1,"审判 · 地图机制与路线","白面酋长L","2026.10.15","06:00","审判"],["BV1DkpU67Eqr",2,"审判 · 新增机制拆解","白面酋长L","2026.10.15","08:07","审判"],["BV194YM6aEyN",1,"单人 · 门槛名望角色实战","九龍出雲","2026.09.10","07:06","单人"],["BV1YPYT6bE3E",1,"匹配 · 流程与跨队支援","南城Lacie","2026.09.10","03:04","匹配"],["BV1irYT6PEFu",1,"米歇尔攻坚战基本介绍","八爪鱼fishly","2026.09.10","03:34","普通"],["BV1irYT6PEFu",2,"普通一阶段介绍","八爪鱼fishly","2026.09.10","01:32","普通"],["BV1irYT6PEFu",3,"普通一阶段小游戏图","八爪鱼fishly","2026.09.10","01:38","普通"],["BV1irYT6PEFu",4,"【增伤/精英】崩坏天使路西法","八爪鱼fishly","2026.09.10","00:39","普通"],["BV1irYT6PEFu",5,"【增伤/精英】生命之埃露米娅","八爪鱼fishly","2026.09.10","02:23","普通"],["BV1irYT6PEFu",6,"【增伤/精英】失光者派瑟恩","八爪鱼fishly","2026.09.10","01:26","普通"],["BV1irYT6PEFu",7,"【增伤/精英】驭使者安琪","八爪鱼fishly","2026.09.10","01:12","普通"],["BV1irYT6PEFu",8,"【BOSS】天域之传音吉布莉","八爪鱼fishly","2026.09.10","02:48","普通"],["BV1irYT6PEFu",9,"【BOSS】希望之低语雷米尔","八爪鱼fishly","2026.09.10","02:51","普通"],["BV1irYT6PEFu",10,"【BOSS】公正之天平拉贵尔","八爪鱼fishly","2026.09.10","02:15","普通"],["BV1irYT6PEFu",11,"【BOSS】灵魂之引导沙利叶","八爪鱼fishly","2026.09.10","03:04","普通"],["BV1irYT6PEFu",12,"普通二阶段介绍","八爪鱼fishly","2026.09.10","01:36","普通"],["BV1irYT6PEFu",13,"【射箭】天域之门维斯佩拉","八爪鱼fishly","2026.09.10","01:10","普通"],["BV1irYT6PEFu",14,"【BOSS】真理之火花乌列尔","八爪鱼fishly","2026.09.10","02:40","普通"],["BV1irYT6PEFu",15,"【BOSS】治愈之拥拉斐尔","八爪鱼fishly","2026.09.10","02:56","普通"],["BV1irYT6PEFu",16,"【BOSS】崩塌之圣者米歇尔","八爪鱼fishly","2026.09.10","04:24","普通"],["BV1irYT6PEFu",17,"普通三阶段介绍","八爪鱼fishly","2026.09.10","01:42","普通"],["BV1irYT6PEFu",18,"【特殊/精英】失落者鲁塔列尔","八爪鱼fishly","2026.09.10","01:02","普通"],["BV1irYT6PEFu",19,"【BOSS】颠倒之真理乌列尔","八爪鱼fishly","2026.09.10","03:15","普通"],["BV1irYT6PEFu",20,"【BOSS】痛苦之触拉斐尔","八爪鱼fishly","2026.09.10","02:11","普通"],["BV1irYT6PEFu",21,"【BOSS】遮蔽之正义米迦勒","八爪鱼fishly","2026.09.10","04:54","普通"],["BV1irYT6PEFu",22,"【BOSS】堕落之使徒米歇尔","八爪鱼fishly","2026.09.10","09:44","普通"],["BV1irYT6PEFu",23,"困难模式介绍","八爪鱼fishly","2026.09.10","03:08","困难"],["BV1irYT6PEFu",24,"【困难BOSS变化】真理之火花乌列尔","八爪鱼fishly","2026.09.10","00:53","困难"],["BV1irYT6PEFu",25,"【困难BOSS变化】治愈之手拉斐尔","八爪鱼fishly","2026.09.10","00:40","困难"],["BV1irYT6PEFu",26,"【困难BOSS变化】崩塌之圣者米歇尔","八爪鱼fishly","2026.09.10","00:53","困难"],["BV1irYT6PEFu",27,"【困难BOSS变化】颠倒之真理乌列尔","八爪鱼fishly","2026.09.10","00:56","困难"],["BV1irYT6PEFu",28,"【困难BOSS变化】痛苦之触拉斐尔","八爪鱼fishly","2026.09.10","01:08","困难"],["BV1irYT6PEFu",29,"【困难BOSS变化】遮蔽之正义米迦勒","八爪鱼fishly","2026.09.10","03:03","困难"],["BV1irYT6PEFu",30,"【困难BOSS变化】堕落之使徒米歇尔","八爪鱼fishly","2026.09.10","01:48","困难"],["BV1irYT6PEFu",31,"【困难最终BOSS】洞悉真相者","八爪鱼fishly","2026.09.10","06:19","困难"],["BV1irYT6PEFu",32,"审判模式介绍","八爪鱼fishly","2026.09.10","04:11","审判"],["BV1irYT6PEFu",33,"【审判BOSS变化】崩塌之圣者米歇尔","八爪鱼fishly","2026.09.10","04:32","审判"],["BV1irYT6PEFu",34,"【审判BOSS变化】堕落之使徒米歇尔","八爪鱼fishly","2026.09.10","02:43","审判"],["BV1irYT6PEFu",35,"【审判BOSS变化】洞悉真相者","八爪鱼fishly","2026.09.10","00:36","审判"]]},"diregie":{"name":"狄瑞吉","img":"assets/raid/diregie-hard.png","list":[["BV1pmi9B2EgT",20,"普通 · 一阶段路线","八爪鱼fishly","2026.01.08","02:37","普通"],["BV1pmi9B2EgT",21,"普通 · 二阶段路线","八爪鱼fishly","2026.01.08","03:13","普通"],["BV1jgcfzyEA8",1,"困难与噩梦 · 通关流程和注意事项","DNF老闫","2026.03.11","06:12","困难/噩梦"],["BV1wewJzUEkT",1,"困难二阶段 · 贝尔迪破防","DNF人生如戏唱","2026.03.13","00:32","困难"],["BV1T3czzGEFG",1,"噩梦模式 · 基本流程","八爪鱼fishly","2026.03.12","01:56","噩梦"],["BV1b3irBXEh2",1,"单人和匹配 · 通关流程","DNF凛月","2026.01.04","00:53","单人/匹配"],["BV1pmi9B2EgT",1,"基本介绍","八爪鱼fishly","2026.01.08","02:40","普通"],["BV1pmi9B2EgT",2,"实验体厄雷迪（一阶段拉尔戈增伤怪）","八爪鱼fishly","2026.01.08","00:40","普通"],["BV1pmi9B2EgT",3,"管理者贝尔迪（一阶段萝布乐增伤怪）","八爪鱼fishly","2026.01.08","00:31","普通"],["BV1pmi9B2EgT",4,"呢喃的拉蒂纳（一阶段玛赫纳瓦增伤怪）","八爪鱼fishly","2026.01.08","01:03","普通"],["BV1pmi9B2EgT",5,"满覆无信拉尔戈（一阶段精英怪）","八爪鱼fishly","2026.01.08","03:48","普通"],["BV1pmi9B2EgT",6,"扭曲欲信萝布乐（一阶段精英怪）","八爪鱼fishly","2026.01.08","02:06","普通"],["BV1pmi9B2EgT",7,"崩坏狂信玛赫纳瓦（一阶段精英怪）","八爪鱼fishly","2026.01.08","03:49","普通"],["BV1pmi9B2EgT",8,"无情之塞加普（一阶段BOSS）","八爪鱼fishly","2026.01.08","04:33","普通"],["BV1pmi9B2EgT",9,"傲慢威信塞加普（一阶段BOSS）","八爪鱼fishly","2026.01.08","03:01","普通"],["BV1pmi9B2EgT",10,"纠结的邪念：悲鸣（二阶段小BOSS）","八爪鱼fishly","2026.01.08","04:12","普通"],["BV1pmi9B2EgT",11,"纠结的邪念：灾祸（二阶段小BOSS）","八爪鱼fishly","2026.01.08","02:03","普通"],["BV1pmi9B2EgT",12,"纠结的邪念：终结（二阶段小BOSS）","八爪鱼fishly","2026.01.08","04:23","普通"],["BV1pmi9B2EgT",13,"愚昧之霍斯迪格（二阶段泥巴怪）","八爪鱼fishly","2026.01.08","01:23","普通"],["BV1pmi9B2EgT",14,"黑色瘟疫狄瑞吉（狄瑞吉基本形态）","八爪鱼fishly","2026.01.08","02:35","普通"],["BV1pmi9B2EgT",15,"吞噬悲鸣的愤怒（狄瑞吉融合形态）","八爪鱼fishly","2026.01.08","03:19","普通"],["BV1pmi9B2EgT",16,"引发灾祸的躯体（狄瑞吉融合形态）","八爪鱼fishly","2026.01.08","02:12","普通"],["BV1pmi9B2EgT",17,"宣告终结的本能（狄瑞吉融合形态）","八爪鱼fishly","2026.01.08","04:54","普通"],["BV1pmi9B2EgT",18,"流淌邪恶之血者（狄瑞吉最终形态）","八爪鱼fishly","2026.01.08","05:09","普通"],["BV1pmi9B2EgT",19,"各种小怪（一二阶段小怪）","八爪鱼fishly","2026.01.08","01:46","普通"]]},"msl":{"name":"末世录 · 天之印","img":"assets/weeklyboss/msl-e049fe65966.webp","list":[["BV1DrGD68ES8",1,"末世录基本介绍","八爪鱼fishly","2026.05.28","01:50","总览"],["BV1DrGD68ES8",2,"自由的依卡（一/二阶段难度）","八爪鱼fishly","2026.05.28","07:07","依卡"],["BV1DrGD68ES8",3,"真诚的皮克图姆（全难度通用）","八爪鱼fishly","2026.05.28","03:17","皮克图姆"],["BV1DrGD68ES8",4,"流泪的布莉丝（全难度通用）","八爪鱼fishly","2026.05.28","03:04","布莉丝"],["BV1DrGD68ES8",5,"虔诚的索科尔斯（全难度通用）","八爪鱼fishly","2026.05.28","04:52","索科尔斯"],["BV1DrGD68ES8",6,"终末之刃洛佩斯（二阶段难度）","八爪鱼fishly","2026.05.28","06:43","洛佩斯"],["BV1DrGD68ES8",7,"末世录三阶段基本介绍","八爪鱼fishly","2026.05.28","00:46","总览"],["BV1DrGD68ES8",8,"自由的依卡（三阶段难度/绝地反击难度）","八爪鱼fishly","2026.05.28","01:38","依卡"],["BV1DrGD68ES8",9,"终末之刃洛佩斯（三阶段难度/绝地反击难度）","八爪鱼fishly","2026.05.28","13:01","洛佩斯"],["BV1coVu6AEgG",1,"洛佩斯 · 绝地反击实战解说","小徐烦烦","2026.05.30","12:12","洛佩斯"],["BV1coVu6AEgG",2,"洛佩斯 · 机制补充与细节","小徐烦烦","2026.05.30","01:40","洛佩斯"],["BV1coVu6AEgG",3,"洛佩斯 · 二层机制解法","小徐烦烦","2026.05.30","00:51","洛佩斯"],["BV1oEux6tERC",1,"末世录 · 机制教学","DNF十三a","2026.08.07","26:48","总览"]]}}
  const cinema=document.createElement('dialog')
  cinema.id='cinema'
  cinema.setAttribute('aria-labelledby','movieTitle')
  cinema.innerHTML=`<div class="cinebar">
    <h2 id="movieTitle">视频攻略</h2><button type="button" aria-label="关闭视频" autofocus>×</button></div>
    <div class="movieTabs"></div><div class="cinelayout">
      <div class="screen"><div id="play"></div><div id="credit"></div></div>
      <div class="catalog"><div class="movieFilter"><label for="movieMode">筛选</label><select id="movieMode"></select></div><div id="episodes"></div></div>
    </div>
    <p class="cinenote">点播放加载哔哩哔哩播放器。若无法播放，请打开原视频。早期视频供辨认机制，路线和门槛以游戏内为准。</p>`
  body.append(cinema)
  const tabs=$('.movieTabs'),screen=$('#play'),credit=$('#credit'),list=$('#episodes'),select=$('#movieMode')
  let group,mode,selected
  const act=(item,index)=>item.map((v,i)=>index(v,i)).join('')
  const linkFor=([id,p])=>'https://www.bilibili.com/video/'+id+'/?p='+p
  function showEpisode(i,load){
    selected=i
    const {img,name,list:episodes}=movies[group],v=episodes[i]
    const [id,p,title,author,date,time,tag]=v
    list.querySelectorAll('button').forEach(n=>n.setAttribute('aria-pressed',String(Number(n.dataset.episode)===i)))
    if(load){
      const frame=document.createElement('iframe')
      frame.src='https://player.bilibili.com/player.html?bvid='+id+'&p='+p+'&page='+p+'&autoplay=0&danmaku=0'
      frame.title=title;frame.allowFullscreen=true
      frame.referrerPolicy='strict-origin-when-cross-origin'
      frame.allow='fullscreen; picture-in-picture'
      screen.replaceChildren(frame)
    }else{
      screen.innerHTML=`<button type="button" class="launch" aria-label="播放${name}视频"><img src="${img}" alt=""><i></i><span>${time}</span></button>`
    }
    credit.innerHTML=`<h3>${title}</h3><div><span>${author}　·　${date}　·　${time}</span>
       <a target="_blank" rel="noopener noreferrer" href="${linkFor(v)}">B 站原视频 ↗</a></div>`
    if(load&&innerWidth<801)cinema.scrollTop=0
  }
  function filterMovies(){
    mode=select.value
    const rows=movies[group].list.map((row,i)=>[row,i]).filter(([[,,,,,,tag]])=>mode==='全部'||tag.split('/').includes(mode))
    list.innerHTML=act(rows,([[id,p,title,author,date,time,tag],i])=>`<button type="button" data-episode="${i}">
      <span><small>${tag} · ${author}</small><b>${title}</b></span><time>${time}</time></button>`)
    list.scrollTop=0
    showEpisode(rows[0][1],false)
  }
  function showGroup(k,match){
    group=k
    tabs.innerHTML=act(Object.entries(movies),([id,x])=>`<button type="button" data-filmtab="${id}" aria-pressed="${id===k}">${x.name}</button>`)
    const options=['全部',...new Set(movies[k].list.flatMap(v=>v[6].split('/')))]
    select.innerHTML=act(options,o=>`<option>${o}</option>`)
    select.value=options.find(o=>match?.includes(o))||'全部'
    select.setAttribute('aria-label',k==='msl'?'按领主筛选':'按难度筛选')
    filterMovies()
    cinema.scrollTop=0
  }
  select.onchange=filterMovies
  document.addEventListener('click',e=>{
    const trigger=e.target.closest('[data-films]')
    if(!trigger)return
    showGroup(trigger.dataset.films,trigger.dataset.mode)
    cinema.showModal()
  })
  cinema.addEventListener('click',e=>{
    const button=e.target.closest('button')
    if(e.target===cinema){
      const r=cinema.getBoundingClientRect()
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)cinema.close()
    }
    if(!button)return
    if(button.matches('.cinebar button'))cinema.close()
    else if(button.dataset.filmtab)showGroup(button.dataset.filmtab)
    else if('episode' in button.dataset)showEpisode(Number(button.dataset.episode),true)
    else if(button.matches('.launch'))showEpisode(selected,true)
  })
  cinema.addEventListener('close',()=>screen.replaceChildren())
  document.addEventListener('keydown',e=>{if(cinema.open)e.stopPropagation()},true)
  window.addEventListener('hashchange',()=>{if(cinema.open)cinema.close()})
  const observer=new MutationObserver(handle)
  document.querySelectorAll('dialog').forEach(el=>observer.observe(el,{attributes:true,attributeFilter:['open']}))
})()
