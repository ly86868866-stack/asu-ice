/* DNF Universe • official third awakening illustrations.
   Assign by stable character key, including same-name male/female jobs.
   The page only prefetches banner renditions, never the large originals. */
(()=>{
  'use strict'
  const tone={
    R01:['ffd6e2','af2b5c'],
    R02:['f9ddad','994607'],
    R03:['fbd6ad','a73a13'],
    R04:['ffd2be','b52024'],
    R05:['e3d6f6','5341a7'],
    R06:['c5d6ff','3849c0'],
    R07:['dbcafc','7035ac'],
    R08:['f2d5c5','933627'],
    R09:['ffc8c8','ab102d'],
    R10:['bedffe','1450b6'],
    R11:['fce4ab','895009'],
    R12:['f6cddc','9c204c'],
    R13:['badfff','084aba'],
    R14:['dbcffd','6033b0'],
    R15:['ffced6','ac1436'],
    R16:['e0cdff','7034b5'],
    R17:['bce9f7','056980'],
    R18:['bce6ff','0453b4'],
    R19:['f5c9d9','96194a'],
    R20:['f9dfb3','95500e'],
    R21:['c7d9ff','2643ad'],
    R22:['cdd7ff','3743b3'],
    R23:['fccbd4','ab1239'],
    R24:['bdebf8','00677b'],
    R25:['c0deff','134db0'],
    R26:['ffd4c9','ae3925'],
    R27:['e3c8f9','832284'],
    R28:['ffdcaf','a43d09'],
    R34:['ffd2ba','ac271e'],
    R35:['eccbfa','912290']
  }
  const reduced=matchMedia('(prefers-reduced-motion:reduce)')
  function art(r){
    if(!r||!Object.hasOwn(tone,r.id))return null
    const id=r.id,file=id+'.webp?art=19'
    return {
      id,face:'records/faces/'+file,
      label:(id==='R01'?'剑帝':r.job.split('·').at(-1))+'海报',
      title:r.job+'  ·  '+r.name,
      url:'records/covers/'+file,full:'records/posters/'+file,type:'image/webp'
    }
  }
  function attach(stage,controls,strip){
    const cache=new Map(),queue=new Set()
    let stopped=false,ticket=0,busy=0,animation,observer,retry,choice
    // Let the real height of the analytics area set the portrait viewport.
    // This also tracks two-line headings and shorter mobile browser windows.
    let tracked
    const layout=new ResizeObserver(()=>{
      const card=strip.closest('.fc-paper')
      if(!card||!stage.isConnected)return
      const article=card.closest('.fc-article')
      if(tracked!==card){tracked=card;layout.observe(card);layout.observe(article)}
      const edge=card.getBoundingClientRect().top-stage.getBoundingClientRect().top+article.scrollTop
      stage.style.setProperty('--visual-edge',Math.round(edge)+'px')
    })
    function load(a,priority){
      const found=cache.get(a.url)
      if(found&&!found.image.isConnected){
        if(priority==='high')found.image.fetchPriority='high'
        cache.delete(a.url);cache.set(a.url,found)
        return found.ready
      }
      const image=new Image()
      image.decoding='async';image.fetchPriority=priority;image.src=a.url
      const ready=image.decode().then(()=>image,()=>{
        if(cache.get(a.url)?.image===image)cache.delete(a.url)
        return null
      })
      cache.set(a.url,{image,ready})
      if(cache.size>8)cache.delete(cache.keys().next().value)
      return ready
    }
    // Warm only visible choices and limit concurrent background fetches.
    function drain(){
      while(!stopped&&queue.size&&busy<2){
        const unit=queue.values().next().value
        queue.delete(unit)
        const a=unit.art
        if(!a||choice?.id===a.id||cache.has(a.url))continue
        busy++
        load(a,'low').finally(()=>{busy--;drain()})
      }
    }
    function watch(units,rows){
      layout.observe(stage)
      observer?.disconnect();queue.clear()
      if(!('IntersectionObserver' in window)||navigator.connection?.saveData)return
      observer=new IntersectionObserver(entries=>{
        for(const e of entries)e.isIntersecting?queue.add(e.target):queue.delete(e.target)
        drain()
      },{root:strip})
      units.forEach((b,i)=>{b.art=art(rows[i]);observer.observe(b)})
    }
    function select(row){
      const a=choice=art(row),seq=++ticket
      clearTimeout(retry)
      const button=controls.querySelector('.ar-poster')
      if(button&&a){
        button.lastChild.nodeValue=a.label
        button.title=a.title+' · '+a.label
      }
      const frame=stage.querySelector('.ar-window')
      if(!frame||!a)return
      const dialog=frame.closest('dialog')
      function color(){
        const [mist,ink]=tone[a.id]
        dialog.style.setProperty('--mist','#'+mist)
        dialog.style.setProperty('--glacier','#'+ink)
      }
      if(frame.lastElementChild?.getAttribute('src')===a.url){
        frame.lastElementChild.alt=a.title;frame.lastElementChild.dataset.role=a.id;color();return
      }
      async function reveal(attempt){
        const image=await load(a,'high')
        if(stopped||seq!==ticket||!frame.isConnected)return
        if(!image){
          if(attempt<2)retry=setTimeout(()=>reveal(attempt+1),700*(attempt+1))
          return
        }
        color()
        // Hold the old composition underneath until the new image is opaque.
        // Speed up an interrupted dissolve without ever cutting to a blank frame.
        animation?.updatePlaybackRate(3)
        image.className='fc-media fc-landscape'
        image.alt=a.title;image.dataset.role=a.id
        frame.append(image)
        const finish=()=>{
          if(!frame.contains(image))return
          while(image.previousSibling)image.previousSibling.remove()
          if(frame.lastChild===image)animation=null
        }
        if(reduced.matches){finish();return}
        animation=image.animate([{opacity:0},{opacity:1}],{
          duration:590,easing:'cubic-bezier(.3,.04,.18,1)'
        })
        animation.onfinish=finish
      }
      reveal(0)
    }
    return {select,watch,dispose(){
      stopped=true;layout.disconnect();observer?.disconnect();queue.clear();cache.clear();clearTimeout(retry)
      stage.querySelectorAll('.ar-window img').forEach(n=>n.getAnimations().forEach(a=>a.cancel()))
    }}
  }
  window.AsuPosters={art,attach}
})()
