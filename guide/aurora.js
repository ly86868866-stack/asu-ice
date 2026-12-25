(() => {
  'use strict'
  const html=document.documentElement, switcher=document.getElementById('fx')
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  const key='kiritoo.book.motion'
  let preference=null, release=null
  try{preference=localStorage.getItem(key)}catch{}
  const active=()=>preference==null?!motion.matches:preference==='on'
  function sync(){
    const enabled=active()
    switcher.hidden=false
    switcher.setAttribute('aria-pressed',String(enabled))
    switcher.title=enabled?'关闭特效':'开启特效'
    html.classList.toggle('effects',enabled)
  }
  function update(){
    sync()
    mount(document.getElementById('page'))
  }
  switcher.onclick=()=>{
    preference=active()?'off':'on'
    try{localStorage.setItem(key,preference)}catch{}
    update()
  }
  motion.addEventListener('change',()=>{preference=null;try{localStorage.removeItem(key)}catch{}update()})
  sync()

  const tau=Math.PI*2, cos=Math.cos, sin=Math.sin
  const palettes=[
    ['#88dcff','#4484cc'],['#ffb891','#c65946'],['#a2caff','#5169ac'],
    ['#bba5ff','#7252b3'],['#ffbeda','#be6299'],['#abf1eb','#348b9d'],
    ['#ffe6a6','#c99758']
  ]
  // A fixed constellation per profession keeps the composition stable on resize.
  function mount(page){
    release?.()
    release=null
    const hero=page.querySelector('.hero')
    if(!hero)return
    const id=Number(hero.dataset.profession)
    const palette=({50:5,51:6,52:3,53:2})[id]??((id-1)%palettes.length)
    const [light,tint]=palettes[palette]
    hero.style.setProperty('--light',light)
    hero.style.setProperty('--tint',tint)
    const canvas=hero.querySelector('canvas'),ctx=canvas.getContext('2d')
    if(!ctx||!active())return
    let seed=id*1637+91
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
    const dust=Array.from({length:68},()=>({x:rand(),y:rand(),v:.014+rand()*.046,k:rand()*tau,r:.35+rand()**3*1.75}))
    const shards=[
      [.51,.68,10,.4],[.58,.19,7,-.51],[.92,.14,9,.58],[.963,.53,13,.27],
      [.62,.85,5,-.34],[.405,.105,4,.35],[.90,.74,5,.68],[.53,.35,3,-.27]
    ]
    const blockers=[...document.querySelectorAll('dialog')]
    let frame=0,visible=false,previous=0,elapsed=0,w=0,h=0,aimX=0,aimY=0,dx=0,dy=0
    const resize=()=>{
      w=canvas.clientWidth;h=canvas.clientHeight
      const scale=Math.min(2,window.devicePixelRatio||1)
      canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale)
      ctx.setTransform(scale,0,0,scale,0,0)
    }
    function star(x,y,r,color){
      ctx.fillStyle=color
      ctx.beginPath()
      for(let i=0;i<8;i++){
        const a=i*tau/8,d=i%2?r*.17:r
        ctx.lineTo(x+cos(a)*d,y+sin(a)*d*1.58)
      }
      ctx.closePath()
      ctx.fill()
    }
    // Project a rotating hexagonal bipyramid. Alternate facets catch the key light.
    function shard(x,y,r,tilt,t){
      ctx.save()
      ctx.translate(x,y)
      ctx.rotate(tilt+.19*sin(t*.77))
      const ring=[]
      for(let i=0;i<6;i++){
        const a=i*tau/6+t
        const z=sin(a)
        ring.push([r*.47*cos(a),r*(.18*z+.08),z])
      }
      for(let i=0;i<6;i++){
        const a=ring[i],b=ring[(i+1)%6]
        if(a[2]+b[2]<0)continue
        for(const pole of [-1,1]){
          const facing=(a[0]+b[0])/(.94*r)
          const lit=Math.max(0,Math.min(1,.38-.27*pole-.37*facing))
          ctx.globalAlpha=.26+lit*.58
          ctx.fillStyle=lit>.73?'white':lit>.44?light:tint
          ctx.strokeStyle='#effcff';ctx.lineWidth=.45
          ctx.beginPath();ctx.moveTo(0,r*pole);ctx.lineTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.closePath();ctx.fill();ctx.stroke()
        }
      }
      ctx.restore()
    }
    // Two counter-rotating engraved arcs frame the artwork, clear of the face.
    function dial(t){
      ctx.save()
      const r=Math.min(h*.61,w*.225)
      ctx.translate(.759*w+dx*6,.48*h+dy*4)
      ctx.rotate(-.36+t*.027)
      const arc=(radius,a,b,color,line)=>{
        ctx.beginPath();ctx.arc(0,0,r*radius,a,b);ctx.strokeStyle=color;ctx.lineWidth=line;ctx.stroke()
      }
      for(let i=0;i<8;i++){
        const a=i*tau/8
        arc(1,a+.035,a+tau/8-.035,light+'73',.8)
        arc(1.035,a+.11,a+.58,'#fbe4af78',.85)
        ctx.save();ctx.rotate(a);ctx.translate(0,-r)
        ctx.strokeStyle='#ffe6aab8';ctx.lineWidth=.85
        ctx.beginPath();ctx.moveTo(0,-7);ctx.lineTo(3.2,0);ctx.lineTo(0,7);ctx.lineTo(-3.2,0);ctx.closePath();ctx.stroke()
        ctx.restore()
      }
      ctx.rotate(-t*.071)
      for(let i=0;i<112;i++){
        ctx.rotate(tau/112);ctx.fillStyle=i%7?light+'66':'#ffe8b5bb'
        ctx.fillRect(-.5,-r*.966,1,i%7?2.7:8)
      }
      for(let i=0;i<3;i++){
        const a=t*.27+tau*i/3
        const x=cos(a)*r,y=sin(a)*r
        for(let j=0;j<12;j++)arc(1,a-.046*(j+1),a-.046*j,'rgba(208,242,255,'+(.7-j*.061)+')',1.3)
        ctx.shadowBlur=9;ctx.shadowColor=light;star(x,y,i===0?6:4,'#fff9db');ctx.shadowBlur=0
      }
      ctx.restore()
    }
    function draw(now){
      if(previous&&now-previous<31){frame=requestAnimationFrame(draw);return}
      elapsed+=Math.min(.065,previous?(now-previous)*.001:0)
      previous=now
      const t=elapsed
      dx+=(aimX-dx)*.11;dy+=(aimY-dy)*.11
      ctx.clearRect(0,0,w,h)
      ctx.globalCompositeOperation='lighter'
      dial(t)
      for(const p of dust){
        const x=w*p.x+sin(t*.42+p.k)*11+dx*p.r*5
        const y=h*((p.y+1-(t*p.v)%1)%1)+dy*p.r*3
        if(x<w*.43&&y>h*.13&&y<h*.92)continue
        const f=(sin(t*1.44+p.k)+1)/2
        ctx.globalAlpha=(.2+.65*f)*Math.min(1,Math.max(0,Math.min(y,h-y)/26))
        const color=p.k>3.7?'#ffe2a5':light
        if(p.r>1.33)star(x,y,p.r*(1+f),color)
        else{ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,p.r,0,tau);ctx.fill()}
      }
      ctx.globalAlpha=1
      for(const [x,y,r,angle] of shards){
        if(w<600&&x<.56)continue
        const phase=t*.72+x*13
        shard(x*w+sin(phase)*5+dx*r*.7,y*h+cos(phase)*8+dy*r*.8,r*Math.min(1,w/550),angle,phase)
      }
      frame=requestAnimationFrame(draw)
    }
    function play(){
      cancelAnimationFrame(frame);previous=0
      if(visible&&!document.hidden&&!blockers.some(d=>d.open))frame=requestAnimationFrame(draw)
    }
    function move(e){
      if(e.pointerType==='touch')return
      const rect=hero.getBoundingClientRect()
      aimX=(e.clientX-rect.left)/w*2-1
      aimY=(e.clientY-rect.top)/h*2-1
    }
    function reset(){aimX=aimY=0}
    const bounds=new ResizeObserver(resize)
    const watch=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;play()})
    const dialogs=new MutationObserver(play)
    resize();bounds.observe(hero);watch.observe(hero)
    blockers.forEach(dialog=>dialogs.observe(dialog,{attributes:true,attributeFilter:['open']}))
    hero.addEventListener('pointermove',move)
    hero.addEventListener('pointerleave',reset)
    document.addEventListener('visibilitychange',play)
    release=()=>{
      visible=false;cancelAnimationFrame(frame)
      watch.disconnect();bounds.disconnect();dialogs.disconnect()
      hero.removeEventListener('pointermove',move)
      hero.removeEventListener('pointerleave',reset)
      document.removeEventListener('visibilitychange',play)
      ctx.clearRect(0,0,w,h)
    }
  }
  window.Aurora={mount}
})()
