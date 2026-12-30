(()=>{
  'use strict'
  const {format:num,gain,spark,comparisons,shortDate}=window.AsuChart
  const el=(name,cls='',txt)=>{
    const n=document.createElement(name)
    if(cls)n.className=cls
    if(txt!=null)n.textContent=String(txt)
    return n
  }
  const div=(cls,txt)=>el('div',cls,txt)
  const btn=(txt,fn,cls='')=>{
    const b=el('button',cls,txt)
    b.type='button';b.onclick=fn;return b
  }
  const pad=n=>String(n).padStart(2,'0')
  const short=r=>r.job.split('·').at(-1)
  // The workbook carries the job, but may omit gender or support/DPS choice.
  // Zero opens all matching entries. Unknown jobs only link to the directory.
  const guideJobs={
    逐风者:50,帕拉丁:51,暗殿骑士:52,剑影:53,
    剑魂:1,狂战士:2,阿修罗:3,鬼泣:4,流浪武士:5,刃影:6,驭剑士:7,契魔者:8,
    气功师:0,散打:0,柔道家:0,街霸:0,枪炮师:0,漫游枪手:0,弹药专家:0,机械师:0,
    战斗法师:25,召唤师:26,元素师:27,魔道学者:28,蓝拳使者:0,除恶者:30,正义审判者:31,
    驱魔师:0,惩戒者:35,光明骑士:0,征战者:37,决战者:38,狩猎者:39,暗枪士:40,
    旅人:41,猎人:42,妖护使:43,奇美拉:44,缪斯:47,小魔女:48,协战师:49
  }
  function setGuide(link,job){
    const id=guideJobs[job],known=Number.isInteger(id)
    link.href='guide/#'+(!known?'directory':id===0?'search/'+encodeURIComponent(job):'role/'+id)
    link.textContent=known?'职业配装 ↗':'配装目录 ↗'
    link.setAttribute('aria-label',!known?'查看配装目录':job+'职业配装'+(id===0?'，选择性别或玩法':''))
  }
  function identity(r){
    const line=div('ar-job')
    line.append(el('span','ar-id',r.name),el('span','ar-level','Lv.'+r.level))
    return line
  }
  const recorded=r=>Number.isFinite(r.fame)
  const fameText=r=>recorded(r)?num(r.fame):'未记录'
  const total=r=>recorded(r)?r.fame-r.values.find(Number.isFinite):null
  const descending=(a,b)=>a===b?0:a===null?1:b===null?-1:b-a
  const byFame=(a,b)=>descending(a.fame,b.fame)
  // Match the workbook's shared ranks, leaving missing observations unranked.
  function rank(rows,r,metric){
    const score=metric(r)
    if(score===null)return '—'
    return pad(1+rows.filter(other=>(metric(other)??-Infinity)>score).length)
  }
  const fame=r=>r.fame
  const dateText=d=>d.replaceAll('-','.')
  const relativeTo=(date,asOf)=>date?'较 '+shortDate(date,asOf):'较上次'
  function changeCell(value,baseDate,asOf){
    const cell=el('td',value>0?'up':value<0?'down':'',gain(value))
    if(baseDate)cell.append(el('small','ar-base',relativeTo(baseDate,asOf)))
    return cell
  }
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const motion=()=>reduced.matches?'instant':'smooth'
  const headshot=(r,cls='')=>{
    const image=el('img',cls)
    image.alt=r.name+' · '+r.job
    image.draggable=false
    image.src='records/portraits/'+r.id+'.png'
    return image
  }
  // Rank cells use one image with an intrinsic layout size. Keep the
  // decorative frame only in the profile and the horizontal roster.
  function closeup(r,ranking=false){
    const a=window.AsuPosters.art(r)
    if(!a)return headshot(r)
    const image=el('img')
    image.dataset.role=a.id
    image.alt=r.name+' · '+r.job
    image.draggable=false
    image.decoding='async'
    if(ranking){
      image.width=44
      image.height=48
      image.onerror=()=>image.replaceWith(headshot(r))
      image.src=a.face
      return image
    }
    const frame=el('span','ar-face')
    image.onerror=()=>frame.replaceWith(headshot(r))
    image.src=a.face
    frame.append(image)
    return frame
  }
  let current,request,version='',notice='',active=null,board=null,role='',mode=0
  function valid(d){
    const {rows,dates}=d
    return rows?.length>0&&dates?.length>0&&d.date===dates.at(-1)&&
      dates.every((s,i)=>Number.isFinite(Date.parse(s))&&(!i||dates[i-1]<s))&&
      rows.some(recorded)&&new Set(rows.map(r=>r.id)).size===rows.length&&
      rows.every(r=>/^R\d+$/.test(r.id)&&r.values?.length===dates.length&&
        r.values.every(n=>n===null||(Number.isSafeInteger(n)&&n>=0))&&r.fame===r.values.at(-1))
  }
  async function read(){
    if(request)return request
    request=(async()=>{
      try{
        const minute=Math.floor(Date.now()/60000)
        const response=await fetch('records/dnf.json?series=1&minute='+minute,{cache:'no-store',credentials:'same-origin'})
        if(!response.ok)throw Error()
        const data=await response.json()
        if(!valid(data))throw Error()
        const key=JSON.stringify(data)
        if(key===version&&!notice)return
        // Compute the baseline per character, including when an older feed
        // supplies yesterday's date and an empty delta for a missing day.
        const bases=new Set()
        for(const row of data.rows){
          row.changes=comparisons(data.dates,row.values)
          const last=row.changes.at(-1)
          row.delta=last?.delta??null
          row.previousDate=last?.date??null
          row.previous=last?.value??null
          if(last)bases.add(last.date)
        }
        data.previousDate=bases.size===1?[...bases][0]:null
        data.comparable=bases.size>0
        data.rows.sort(byFame)
        current=data;version=key;notice=''
      }catch{notice=current?'刷新失败，显示上次读取的记录':'暂时无法读取名望记录'}
      finally{request=null}
      if(active?.root.isConnected)active.build()
      if(board?.root.isConnected)board.draw()
    })()
    return request
  }
  function dispose(){
    active?.stop();active=null;board=null
  }
  // Native swipe on touch devices. A mouse can drag or scroll the portrait ribbon.
  function ribbon(strip,rail){
    let dragging=null,suppress=false
    const sync=()=>{
      const max=strip.scrollWidth-strip.clientWidth
      rail.hidden=max<1
      rail.value=max>0?strip.scrollLeft/max*1000:0
      rail.style.setProperty('--handle',Math.min(100,100*strip.clientWidth/Math.max(1,strip.scrollWidth))+'%')
      strip.classList.toggle('has-left',strip.scrollLeft>4)
      strip.classList.toggle('has-right',max-strip.scrollLeft>4)
    }
    const ro=new ResizeObserver(()=>{
      const item=strip.querySelector('[aria-pressed=true]')
      if(item)strip.scrollLeft=item.offsetLeft-strip.clientWidth*.5+item.offsetWidth*.5
      sync()
    })
    ro.observe(strip)
    strip.addEventListener('scroll',sync,{passive:true})
    strip.addEventListener('wheel',e=>{
      if(e.ctrlKey||Math.abs(e.deltaX)>=Math.abs(e.deltaY))return
      const max=strip.scrollWidth-strip.clientWidth
      if(max<1||e.deltaY>0&&strip.scrollLeft>=max-1||e.deltaY<0&&strip.scrollLeft<=0)return
      e.preventDefault();strip.scrollLeft+=e.deltaY*(e.deltaMode?20:1)
    },{passive:false})
    strip.addEventListener('click',e=>{if(suppress){e.preventDefault();e.stopPropagation();suppress=false}},true)
    strip.onpointerdown=e=>{
      suppress=false
      if(e.pointerType==='mouse'&&e.button===0)dragging={start:e.clientX,left:strip.scrollLeft}
    }
    strip.onpointermove=e=>{
      if(!dragging||!e.buttons)return
      const dx=dragging.start-e.clientX
      if(!suppress&&Math.abs(dx)<5)return
      suppress=true
      strip.setPointerCapture(e.pointerId)
      strip.scrollLeft=dragging.left+dx
    }
    strip.onpointerup=strip.onpointercancel=strip.onlostpointercapture=()=>dragging=null
    rail.oninput=()=>strip.scrollLeft=Number(rail.value)/1000*(strip.scrollWidth-strip.clientWidth)
    return {sync,stop:()=>ro.disconnect()}
  }
  function dossier(r,display,hide){
    const root=el('section','asu-board ar-sheet'),header=div('asu-head')
    root.setAttribute('aria-label',r.name+'角色档案')
    const title=div('asu-stamp','DNF   /   角色档案'),back=btn('×',hide)
    back.setAttribute('aria-label','关闭角色档案')
    header.append(title,back)
    const intro=div('ar-bio'),text=div('ar-biography'),frame=div('ar-portrait')
    frame.append(closeup(r))
    const toggle=btn('游戏截图',()=>{
      const ingame=toggle.getAttribute('aria-pressed')!=='true'
      frame.replaceChildren(ingame?headshot(r):closeup(r))
      toggle.setAttribute('aria-pressed',String(ingame))
      toggle.textContent=ingame?'职业头像':'游戏截图'
    },'ar-source')
    toggle.setAttribute('aria-pressed','false')
    header.insertBefore(toggle,back)
    const handle=el('h2','',r.job)
    text.append(handle,identity(r),el('strong','',fameText(r)),div('ar-info','累计提升  '+gain(total(r))))
    intro.append(frame,text)
    const data=div('ar-detail'),table=el('table'),head=el('thead'),names=el('tr'),body=el('tbody')
    for(const field of ['日期','名望','较上次','当日排名'])names.append(el('th','',field))
    head.append(names);table.append(head,body);data.append(table)
    for(let i=current.dates.length-1;i>=0;i--){
      const v=r.values[i],row=el('tr'),change=r.changes[i]
      const entries=current.rows.map(other=>other.values[i]).filter(Number.isFinite)
      const rank=entries.filter(n=>n>v).length+1
      row.append(el('td','',shortDate(current.dates[i],current.date)),
        el('td','',v==null?'未记录':num(v)),changeCell(change?.delta,change?.date,current.date),
        el('td','',v==null?'—':pad(rank)+' / '+entries.length))
      body.append(row)
    }
    root.append(header,intro,data,div('asu-note',dateText(current.dates[0])+'  —  '+dateText(current.date)))
    display(root,'rankings')
  }
  const poster=()=>window.AsuPosters.art(current?.rows.find(r=>r.id===role)??current?.rows[0])
  function summary(controls,line,display,hide,backdrop){
    dispose()
    const root=div('asu-snapshot'),stamp=el('span','ar-date')
    root.setAttribute('aria-label','角色名望记录')
    const guide=el('a','ar-guide')
    setGuide(guide,'')
    line.removeAttribute('aria-hidden')
    line.append(stamp,guide)
    const stats=div('ar-stats'),profile=div('ar-profile'),chartTools=div('ar-tools')
    const status=div('ar-loading','正在读取名望记录…')
    status.setAttribute('role','status')
    const info=div('ar-info'),graph=div('ar-plot'),strip=div('ar-strip')
    const dock=div('ar-dock'),dockHead=div('ar-dockhead'),count=el('span','ar-count')
    const caption=div('ar-caption','角色阵容')
    caption.append(count);dockHead.append(caption,controls)
    strip.setAttribute('role','group');strip.setAttribute('aria-label','切换角色')
    const rail=el('input','ar-rail');rail.type='range';rail.min=0;rail.max=1000;rail.value=0
    rail.setAttribute('aria-label','滚动角色列表')
    dock.append(dockHead,strip,rail)
    const stage=div('ar-visual')
    const tab1=btn('名望走势',()=>switchMode(0)),tab2=btn('名望增量',()=>switchMode(1))
    chartTools.append(tab1,tab2,info)
    stage.append(profile,chartTools,graph)
    root.append(status,stats,stage,dock)
    const chart=window.AsuChart.attach(graph)
    const scrolling=ribbon(strip,rail)
    const posters=window.AsuPosters.attach(backdrop,controls,strip)
    let selected,units=[],frame
    function switchMode(n){
      mode=n
      tab1.setAttribute('aria-pressed',String(!n));tab2.setAttribute('aria-pressed',String(!!n))
      if(!selected)return
      const moves=selected.changes.filter(Boolean).map(c=>c.delta)
      info.textContent=n?'最高增量  '+gain(moves.length?Math.max(...moves):null):'累计  '+gain(total(selected))
      const first=selected.values.findIndex(Number.isFinite)
      info.title=n?'每次和该角色上一次有记录的名望比较':!recorded(selected)?'当日未记录':'相对 '+dateText(current.dates[first])+' 首次记录'
      chart.draw(selected,current.dates,n)
    }
    function select(id,scroll=true){
      const index=Math.max(0,current.rows.findIndex(r=>r.id===id))
      const r=selected=current.rows[index];role=r.id
      setGuide(guide,short(r).trim())
      posters.select(r)
      const portrait=btn('',()=>dossier(r,display,hide),'ar-portrait'),label=div('ar-identity'),metric=div('ar-metric')
      portrait.setAttribute('aria-label','查看'+r.name+'的角色档案')
      portrait.title='查看角色图和每日记录'
      portrait.append(closeup(r))
      const lens=el('span','ar-lens')
      lens.innerHTML='<svg viewBox="0 0 18 18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="7" cy="7" r="4.9"/><path d="m10.5 10.5 5.5 5.5M4.5 7h5M7 4.5v5"/></svg>'
      portrait.append(lens)
      const name=div('ar-who')
      name.append(el('b','',r.job),el('span','ar-rank',recorded(r)?'#'+rank(current.rows,r,fame):''))
      label.append(name,identity(r))
      const change=div('ar-daily')
      if(r.previousDate){
        change.append(el('span','',relativeTo(r.previousDate,current.date)+' '),el('b',r.delta>0?'up':r.delta<0?'down':'',gain(r.delta)))
      }else change.textContent=recorded(r)?'首次记录':'暂无对比'
      metric.append(el('strong','',fameText(r)),change)
      metric.setAttribute('aria-label','当前名望 '+fameText(r)+' '+change.textContent)
      profile.replaceChildren(portrait,label,metric)
      count.textContent=pad(index+1)+' / '+current.rows.length
      for(const [i,b] of units.entries()){
        b.setAttribute('aria-pressed',String(i===index))
        b.tabIndex=i===index?0:-1
      }
      if(scroll&&!reduced.matches){
        for(const n of [portrait,label,metric]){
          n.animate([{opacity:.3,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:310,easing:'ease-out'})
        }
      }
      const unit=units[index]
      if(unit)strip.scrollTo({left:unit.offsetLeft-strip.clientWidth*.5+unit.offsetWidth*.5,behavior:scroll?motion():'instant'})
      switchMode(mode)
    }
    function build(){
      stage.hidden=stats.hidden=!current
      status.hidden=!!current&&!notice
      status.textContent=notice||'正在读取名望记录…'
      if(!current){status.append(btn('重新加载',read));return}
      const {rows,date}=current
      const today=rows.filter(recorded),missing=rows.length-today.length
      stamp.textContent=dateText(date)
      if(missing)stamp.append(el('span','','· '+missing+' 人未记录'))
      const avg=Math.round(today.reduce((s,r)=>s+r.fame,0)/today.length)
      const improved=current.comparable?today.filter(r=>r.delta>0).length+' 人':'—'
      const facts=[['最高名望',num(today[0].fame)],['平均名望',num(avg)],[relativeTo(current.previousDate,date)+' 提升',improved]]
      stats.replaceChildren(...facts.map(([title,value])=>{
        const cell=div('ar-stat')
        cell.append(el('span','',title),el('strong','',value))
        return cell
      }))
      units=rows.map((r,i)=>{
        const b=btn('',()=>select(r.id),'ar-unit')
        b.setAttribute('aria-label','查看'+r.name+'，'+r.job+(recorded(r)?'':'，当日未记录'))
        b.title=r.name+' · '+r.job+' · '+fameText(r)
        const image=el('span','ar-art')
        image.append(closeup(r))
        b.append(image,el('span','ar-jobname',short(r)),el('small','ar-unit-id',r.name))
        b.onkeydown=e=>{
          const n={ArrowLeft:i-1,ArrowRight:i+1,Home:0,End:rows.length-1}[e.key]
          if(n==null)return
          e.preventDefault()
          const j=Math.max(0,Math.min(rows.length-1,n))
          select(rows[j].id)
          units[j].focus({preventScroll:true})
        }
        return b
      })
      strip.replaceChildren(...units)
      posters.watch(units,rows)
      cancelAnimationFrame(frame)
      frame=requestAnimationFrame(()=>{
        if(!root.isConnected)return
        select(role,false);scrolling.sync()
      })
    }
    active={root,build,selectFromTable:id=>{
      mode=0
      select(id)
      const article=root.closest('.fc-article')
      if(article){
        const delta=profile.getBoundingClientRect().top-article.getBoundingClientRect().top
        if(delta<0||graph.getBoundingClientRect().bottom>article.getBoundingClientRect().bottom)
          article.scrollBy({top:delta-10,behavior:motion()})
      }
    },stop:()=>{posters.dispose();chart.dispose();scrolling.stop();cancelAnimationFrame(frame)}}
    build();read()
    return root
  }
  function show(display,hide){
    const root=el('section','asu-board'),header=div('asu-head')
    root.setAttribute('aria-label','地下城与勇士名望排行')
    const back=btn('×',()=>{board=null;hide()})
    back.setAttribute('aria-label','关闭名望排行')
    const name=div(),stamp=div('asu-stamp')
    name.append(stamp,el('h2','','名望排行'))
    header.append(name,back)
    const tools=div('asu-tools'),input=el('input')
    input.type='search';input.placeholder='搜索角色或职业';input.setAttribute('aria-label',input.placeholder)
    let sort=0
    const buttons=['名望','增量','累计'].map((label,i)=>btn(label,()=>{sort=i;scroll.scrollTop=0;draw()}))
    tools.append(...buttons,input)
    const scroll=div('asu-scroll'),table=el('table'),head=el('thead'),body=el('tbody')
    const fields=el('tr')
    for(const title of ['#','职业 / ID','走势','名望','较上次'])fields.append(el('th','',title))
    head.append(fields);table.append(head,body);scroll.append(table)
    const note=div('asu-note')
    note.setAttribute('role','status')
    root.append(header,tools,scroll,note)
    function draw(){
      buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===sort)))
      if(!current){note.textContent=notice||'正在读取…';return}
      const {rows,date,previousDate}=current
      stamp.textContent='DNF  /  '+dateText(date)
      const metric=sort===2?total:r=>r.delta
      const list=sort?rows.slice().sort((a,b)=>descending(metric(a),metric(b))||byFame(a,b)):rows
      fields.lastChild.textContent=sort===2?'累计提升':relativeTo(previousDate,date)
      const match=input.value.trim().toLowerCase()
      let count=0
      body.replaceChildren()
      list.forEach(r=>{
        const alias=r.job.endsWith('流浪武士')?' 剑帝 剑豪':''
        if(!(r.name+' '+r.job+alias).toLowerCase().includes(match))return
        count++
        const row=el('tr'),name=el('td'),history=el('td','ar-mini')
        row.classList.toggle('ar-here',r.id===role)
        const pick=()=>{board=null;hide();active?.selectFromTable(r.id)}
        const item=btn('',null,'ar-picker')
        item.setAttribute('aria-label','查看'+r.name+'的名望走势')
        const text=el('span')
        text.append(el('b','',r.job),el('small','',r.name))
        item.append(closeup(r,true),text);name.append(item)
        history.innerHTML=spark(r.values)
        const value=metric(r)
        const baseDate=sort!==2&&!previousDate?r.previousDate:null
        row.append(el('td','',rank(rows,r,sort?metric:fame)),name,history,el('td','',fameText(r)),changeCell(value,baseDate,date))
        row.onclick=pick
        body.append(row)
      })
      const basis=sort===2?'按各角色首次记录计算':previousDate?'对比 '+dateText(previousDate):current.comparable?'与各角色上次记录对比':'暂无可比记录'
      note.textContent=notice||(!count?'没有匹配的角色':(match?'匹配 '+count+' / ':'共 ')+rows.length+' 个角色   ·   '+basis)
    }
    input.oninput=()=>{scroll.scrollTop=0;draw()}
    board={root,draw};display(root,'rankings');draw();read()
  }
  function refresh(){if(!document.hidden&&active?.root.isConnected)read()}
  document.addEventListener('visibilitychange',refresh)
  window.addEventListener('focus',refresh)
  setInterval(refresh,45000)
  window.AsuFame={show,summary,dispose,poster}
})()
