(() => {
  'use strict'
  const {sets,art,support}=window.DNF_BOOK
  const Kits=window.Kits
  const dialog=document.querySelector('#compare')
  const manual=document.querySelector('#copySheet')
  const icon=d=>`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${d}"/></svg>`
  const compareIcon=icon('M12 3v18M8 6H3v12h5M16 6h5v12h-5M6 10v4M18 10v4')
  const copyIcon=icon('M9 8h10a2 2 0 0 1 2 2v10a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Zm6-4V3H4a1 1 0 0 0-1 1v11h1')
  const openButton=`<button type="button" data-compare aria-haspopup="dialog">${compareIcon}配装对比</button>`
  const names=['A','B']
  const map=(items,fn)=>items.map(fn).join('')
  const oathOf=p=>p.free?p.flex:p.o
  function plans(role,labels){
    const items=[]
    function add([suit,oath],t,j,extra=null){
      const s=sets.findIndex(row=>row[0]===suit)
      const o=oath?sets.findIndex(row=>row[1]===oath):s
      items.push({suit,oath,s,o,free:!oath,t,j,extra,index:items.length,
        label:extra==null?labels[t]:'辅助套装',...Kits.settings(s)})
    }
    role.tiers.forEach((tier,t)=>tier.forEach((pair,j)=>add(pair,t,j)))
    if(items[0].free)for(const id of support){
      if(!items.some(item=>item.s===id))add([sets[id][0],null],0,0,id)
    }
    return items
  }
  function branches(role,plan){
    if(plan.free)return '辅助自选'
    const selected=role.recommend?.[plan.t+'/'+plan.j]?.[0]
    return sets[plan.o].slice(2)
      .filter((name,i)=>selected?selected.includes(i+1):name.startsWith('*'))
      .map(s=>s.replace('*','')).join(' / ')||'未标记'
  }
  function strip(plan){
    return `<button type="button" data-preview aria-haspopup="dialog" aria-label="查看${plan.suit}当前整套装备">
      <span class="activeName"><small>${plan.label} <i></i> 当前搭配</small>
        <strong>${plan.suit} <em>+</em> <span class="quickOath">${sets[oathOf(plan)][1]}</span></strong>
      </span>
      <span class="rack" aria-hidden="true"></span>
    </button>${openButton}`
  }
  const tools=()=>`<div class="gearTools">${openButton}<button type="button" data-copy disabled aria-live="polite">${copyIcon}<span>复制清单</span></button></div>`
  function checklist(role,p,kit){
    const line=x=>x.slot+'  ['+x.grade+'] '+x.name
    const weapons=role.weapons.map((alias,i)=>{
      const [name,type]=Kits.weapon(role,alias)
      const tag=role.source?(i<role.primary?'推荐 · ':'备选 · '):''
      return tag+name+(type?'（'+type+'）':'')
    })
    return [
      'KIRITOO · '+role.name+' / '+p.label,
      kit.pieces.length+' 件 · '+window.DNF_KIT.titles[p.s]+' + '+sets[kit.o][1]+(p.s!==kit.o?'（跨套）':''),
      ...kit.pieces.map(line),'',...kit.gems.map(line),
      p.free?'辅助誓约自选':(role.source?'攻略推荐分支 · ':'手册标记分支 · ')+branches(role,p),
      '', '武器备选（任选一把）',...weapons
    ].join('\n')
  }
  async function copy(role,plan,detail,button){
    const root=detail.querySelector('.kit')
    if(!root.contents)return
    const text=checklist(role,plan,root.contents)
    const request=root.request
    button.disabled=true
    try{
      await navigator.clipboard.writeText(text)
      if(!button.isConnected||request!==root.request)return
      button.querySelector('span').textContent='已复制'
      setTimeout(()=>{
        if(request!==root.request||!button.isConnected)return
        button.querySelector('span').textContent='复制清单'
        button.disabled=!root.contents
      },1600)
    }catch{
      if(!button.isConnected||!detail.open||request!==root.request)return
      button.disabled=!root.contents
      const field=manual.querySelector('textarea')
      field.value=text
      manual.showModal()
      field.focus();field.select()
    }
  }

  // The two columns keep independent version choices until one is applied.
  let state=null
  function select(p,side,key,caption,values,selected=p[key]){
    return `<label><span>${key==='plan'?p.label:caption}</span>
      <select data-side="${side}" data-key="${key}" aria-label="方案 ${names[side]} 的${caption}">${map(values,(text,i)=>
        `<option value="${i}"${i===selected?' selected':''}>${text}</option>`)}</select></label>`
  }
  function column(p,side){
    const o=oathOf(p)
    const tag=p.free?'自选':p.s!==o?'跨套':''
    const options=state.list.map(x=>x.label+' · '+x.suit+(x.s!==x.o?' + '+x.oath:''))
    return `<section class="path path${side}">
      <div class="pickName"><i>${names[side]}</i>${select(p,side,'plan','搭配',options,p.index)}</div>
      <div class="sigils"><img alt="" width="30" height="30" src="${art.icons[p.suit]}"><i></i>
        <img alt="" width="30" height="30" src="${art.icons[sets[o][1]]}"></div>
      <b>${p.suit}</b>
      <div class="contract">${sets[o][1]}${tag?' <em>'+tag+'</em>':''}</div>
      <small>${branches(state.role,p)}</small>
    </section>`
  }
  const variants=(p,i)=>`<div class="tuning">
    ${select(p,i,'armor','防具',Kits.variants.armor)}
    ${select(p,i,'jewel','首饰',Kits.variants.jewel)}
    ${p.free?select(p,i,'flex','誓约',sets.map(x=>x[1])):''}
    ${select(p,i,'grade','誓约品级',Kits.variants.grade)}
  </div>`
  function pairRows(left,right){
    return [...left.pieces,...left.gems].map((a,i)=>{
      const b=i<11?right.pieces[i]:right.gems[i-11]
      return {a,b,different:a.name!==b.name||a.grade!==b.grade}
    })
  }
  function cells(rows){
    const piece=x=>`<span><img src="${x.img}" width="28" height="28" alt=""><span><small>${x.grade}</small><b>${x.name}</b></span></span>`
    return map(rows,({a,b,different})=>`<div class="diffLine${different?' changed':''}">
      ${piece(a)}<i>${a.slot}</i>${piece(b)}</div>`)
  }
  function filter(){
    const {rows}=state
    const diff=rows.filter(x=>x.different)
    const gear=diff.filter(x=>x.a.i!=null).length
    const only=dialog.querySelector('[data-only]').checked
    dialog.querySelector('.compareCount').textContent=diff.length?
      '差异　装备 '+gear+' · 誓约与星蕴石 '+(diff.length-gear):'装备、誓约和星蕴石均相同'
    dialog.querySelector('.diffRows').innerHTML=only&&!diff.length?
      '<p class="same">这两套的装备名和品级完全相同。可以换一套搭配，或调整品级再对比。</p>':cells(only?diff:rows)
  }
  async function refresh(){
    const current=state, sequence=++current.sequence
    const result=dialog.querySelector('.diffRows')
    const only=dialog.querySelector('[data-only]')
    current.rows=null
    dialog.querySelectorAll('[data-adopt]').forEach((btn,i)=>{
      const name=current.pair[i].suit
      btn.textContent='采用 '+names[i]+' · '+name
      btn.disabled=true
    })
    only.disabled=true
    result.innerHTML=''
    dialog.querySelector('.compareCount').textContent='正在读取装备…'
    try{
      const [a,b]=await Promise.all(current.pair.map(Kits.load))
      if(state!==current||sequence!==state.sequence)return
      current.rows=pairRows(a,b)
      filter()
      only.disabled=false
      dialog.querySelectorAll('[data-adopt]').forEach(btn=>btn.disabled=false)
    }catch{
      if(state!==current||sequence!==state.sequence)return
      dialog.querySelector('.compareCount').textContent='装备数据暂不可用'
      result.innerHTML='<button type="button" data-reload>重新加载两套装备</button>'
    }
  }
  function open(role,list,plan,accept){
    const second=list.find(p=>p.index>plan.index&&p.s!==plan.s)||list.find(p=>p.s!==plan.s)||list[0]
    state={role,list,pair:[{...plan},{...second}],accept,sequence:0}
    dialog.innerHTML=`<div class="compareTop popHead"><h2 id="compareTitle">${role.name} · 配装对比</h2>
       <button type="button" data-close aria-label="关闭对比" autofocus>×</button></div>
      <div class="compareScroll">
        <div class="paths">${map(state.pair,column)}</div>
        <details class="versions">
          <summary>${plan.free?'调整品级与自选誓约':'调整两套品级'}</summary>
          <div>${map(state.pair,variants)}</div>
        </details>
        <div class="filterBar">
          <span class="compareCount" role="status"></span>
          <label><input type="checkbox" data-only>只看不同</label>
        </div>
        <div class="diffRows"></div>
        <p class="footnote">按名称和品级核对 11 件装备、誓约与两类星蕴石。武器独立选择。${plan.free?'辅助可自选誓约。':role.source?'分支按职业攻略标注。':'分支沿用手册标记。'}</p>
      </div>
      <div class="compareFoot">${map(names,(n,i)=>`<button type="button" data-adopt="${i}">采用 ${n} 方案</button>`)}</div>`
    dialog.showModal()
    refresh()
  }
  function close(){
    if(dialog.open)dialog.close()
    if(manual.open)manual.close()
    state=null
  }
  dialog.addEventListener('close',()=>{if(!dialog.open)state=null})
  dialog.addEventListener('change',e=>{
    if(!state)return
    const {side,key}=e.target.dataset
    if(key==null){if(state.rows)filter();return}
    const p=state.pair[side],v=e.target.selectedIndex
    if(key==='plan'){
      const next=state.list[v]
      Object.assign(p,{...next,armor:p.armor,jewel:p.jewel,grade:p.grade})
      const tune=dialog.querySelectorAll('.tuning')[side]
      tune.outerHTML=variants(p,side)
    }else p[key]=v
    if(key==='plan'||key==='flex'){
      const box=dialog.querySelector('.path'+side)
      box.outerHTML=column(p,Number(side))
      if(key==='plan')dialog.querySelector('.path'+side+' select').focus({preventScroll:true})
    }
    refresh()
  })
  dialog.addEventListener('click',e=>{
    const btn=e.target.closest('button')
    if(!btn||!state)return
    if('reload' in btn.dataset)refresh()
    else if('adopt' in btn.dataset&&state.rows){
      const {accept,pair}=state
      close()
      accept(pair[btn.dataset.adopt])
    }
  })
  for(const d of [dialog,manual])d.addEventListener('click',event=>{
    if(event.target!==d)return
    const box=d.getBoundingClientRect()
    if(event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom)d.close()
  })
  window.Compare={plans,strip,tools,open,copy,close}
})()
