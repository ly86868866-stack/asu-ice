const clamp=x=>Math.min(1,Math.max(0,x))

// Integrate velocity in short steps. A reversal sheds momentum quickly,
// while a long flight across several sculptures has room to gain speed.
function follow(target,dt,progress,speed){
  while(dt>0){
    const h=Math.min(dt,1/120),gap=target-progress
    const limit=(.304+.036*clamp((progress-.22)/.12))+.7*(1-Math.exp(-4*Math.max(0,Math.abs(gap)-.34)))
    const goal=limit*Math.tanh(7.25*gap/limit)
    const rate=speed*gap<0?48:22
    const decay=Math.exp(-rate*h)
    const step=goal*h+(speed-goal)*(1-decay)/rate
    if(Math.abs(gap)<.00002||gap*(gap-step)<=0)return {progress:target,speed:0}
    progress=clamp(progress+step)
    speed=goal+(speed-goal)*decay
    dt-=h
  }
  return {progress,speed}
}

export function glide(ui,still){
  const stops=ui.slots
  const range=()=>Math.max(1,document.documentElement.scrollHeight-innerHeight)
  let length=range()
  const position=()=>clamp(scrollY/length)
  let physical=position(),target=physical,held=false,intent=0
  let deadline=performance.now()+150

  function landing(bias){
    for(let i=1;i<stops.length;i++){
      const a=stops[i-1],b=stops[i]
      if(target<=b)return (target-a)/(b-a)<.5-(i===1?.298:.258)*bias?a:b
    }
    return 1
  }
  // Keep the exact camera target separate from rounded page pixels.
  function sync(){
    scrollTo({top:target*length,behavior:'instant'})
    physical=position()
  }
  ui.seek=point=>{
    target=clamp(point)
    intent=0
    deadline=stops.includes(target)?0:performance.now()+150
    sync()
    return true
  }
  // Start the first frame at the DNF crystals, with native scroll in sync.
  if(location.hash==='#dnf')ui.seek(stops[1])

  function resize(){
    const next=range()
    if(next===length)return
    length=next
    if(held||ui.modal||ui.pass)physical=position()
    else sync()
  }

  // Use native deltas, including trackpad and touch inertia. When the
  // user reverses, discard any untravelled lead in the old direction.
  addEventListener('scroll',()=>{
    if(ui.modal||ui.pass)return
    if(range()!==length)resize()
    const y=position(),delta=y-physical
    physical=y
    if(!delta)return
    const lead=target-ui.scroll
    if(!still.matches&&lead*delta<0&&Math.abs(lead)>.012&&Math.abs(delta)*length>2)target=ui.scroll
    target=clamp(target+delta)
    intent=Math.max(-1,Math.min(1,intent+delta*60))
    deadline=performance.now()+150
  },{passive:true})
  function fingers(e){
    held=e.touches.length>0
    if(!held&&deadline)deadline=performance.now()+150
  }
  for(const type of ['touchstart','touchend','touchcancel'])addEventListener(type,fingers,{passive:true})
  addEventListener('floedialog',e=>{
    held=false
    if(!e.detail.open){length=range();ui.seek(target)}
  })
  addEventListener('keydown',e=>{
    if(ui.modal||ui.pass||e.defaultPrevented||e.ctrlKey||e.altKey||e.metaKey)return
    if(e.key!=='ArrowDown'&&e.key!=='ArrowUp')return
    e.preventDefault()
    if(e.repeat&&Math.abs(target-ui.scroll)>.04)return
    const dir=e.key==='ArrowDown'?1:-1
    const order=dir>0?stops:[...stops].reverse()
    ui.seek(order.find(p=>dir*(p-ui.scroll)>.043)??(dir>0?1:0))
  })
  function read(){
    if(deadline&&!held&&!ui.modal&&!ui.pass&&performance.now()>=deadline)ui.seek(landing(intent))
    return still.matches?landing(0):target
  }
  return {read,resize,follow}
}
