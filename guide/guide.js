(() => {
  'use strict'
  const Kits=window.Kits, Compare=window.Compare
  const { classes, sets, art, support, oathRows, priest } = window.DNF_BOOK
  const $ = selector => document.querySelector(selector)
  const page = $('#page'), query = $('#query'), groups = $('#groups')
  const picker = $('#picker'), detail = $('#detail'), rail = $('#rail'), directory = $('#directory')
  const narrow = matchMedia('(max-width: 900px)')
  const pad = n => String(n).padStart(2,'0')
  const join = (xs,fn) => xs.map(fn).join('')
  const svg = path => `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${path}"/></svg>`
  const arrow = svg('M9 5l7 7-7 7'), plus = svg('M5 12h14M12 5v14')
  const label = (text,html='') => `<div class="sectionTitle"><h2>${text}</h2>${html}</div>`
  const groupNames = [...new Set(classes.map(r => r.group))]
  const tidy = text => text.toLowerCase().replace(/[\s（）()·]/g,'')
  const roleURL = (id,tier=0) => '#role/' + id + (tier ? '/' + tier : '')
  const tierNames = r => r.source?['推荐方案','其他方案']:r.id<=32 ? ['首选装备','小号装备','零打造'] : r.id<=44 ? ['首选','次选','平民档'] : ['首选','次选']
  const setIndex = suit => sets.findIndex(row=>row[0]===suit)
  const oathInfo = oath => sets.find(row=>row[1]===oath)
  const icon = (name,r) => `<img width="26" height="26" alt="" src="${art.icons[name==='灾厄'&&r ? name+'@'+r.page : name]}">`
  const item = (name,r) => `<span class="item">${icon(name,r)}<span>${name}</span></span>`
  const branches = oath => `<div class="branches">${join(oathInfo(oath).slice(2),word=>
    word.startsWith('*') ? `<strong>${word.slice(1)}</strong>` : `<span>${word}</span>`)}</div>`
  const roleLink = (r,tier=0,j=0) => `<a class="job" href="${roleURL(r.id,tier)+(j?(tier?'':'/0')+'/pick/'+j:'')}">${r.name}</a>`
  let role = classes[0], tier=0, choice=0, extraSet=null, whichSet=0, view, showResults=false

  const pinKey='kiritoo.book.favorites'
  const star=svg('m12 2 3 6.4 7 .9-5.1 4.9 1.3 7L12 18l-6.2 3.2 1.3-7L2 9.3l7-.9Z')
  const favorite=new Set()
  try{
    for(const id of JSON.parse(localStorage.getItem(pinKey)||'[]')){
      if(Number.isInteger(id)&&classes[id-1])favorite.add(id)
    }
  }catch{}
  function pins(){
    const box=$('#pins')
    box.innerHTML=!favorite.size||query.value.trim()?'':`<div>${join([...favorite],id=>
      `<a href="${roleURL(id)}" aria-label="已收藏，${classes[id-1].name}">${star}${classes[id-1].name}</a>`)}</div>`
  }
  function toggleFavorite(button){
    if(favorite.has(role.id))favorite.delete(role.id)
    else favorite.add(role.id)
    button.setAttribute('aria-pressed',String(favorite.has(role.id)))
    button.title=favorite.has(role.id)?'取消收藏':'收藏职业'
    button.querySelector('span').textContent=favorite.has(role.id)?'已收藏':'收藏职业'
    pins()
    try{localStorage.setItem(pinKey,JSON.stringify([...favorite]))}catch{button.title='当前页面可用，浏览器未保存收藏'}
  }

  // A single directory is shared by the desktop sidebar and phone dialog.
  function placeDirectory(){
    if(!narrow.matches && picker.open) picker.close()
    const container=narrow.matches ? picker : rail
    container.append(directory)
  }
  function listed(){
    const words = query.value.trim().toLowerCase().split(/\s+/).map(tidy)
    return classes.filter(r=>{
      const text=tidy([r.name,r.full,r.group,r.alias,...r.weapons,...r.weapons.map(w=>Kits.weapon(r,w)[0])].join('|'))
      return words.every(word=>text.includes(word))
    })
  }
  function directoryHTML(list,selected=false){
    if (!list.length) return '<div class="empty">没有匹配的职业<br><button data-reset>清空搜索</button></div>'
    return join(groupNames,group=>{
      const matches=list.filter(r=>r.group===group)
      return matches.length ? `<section><h3>${group}</h3><div>${join(matches,r=>
        `<a class="job" href="${roleURL(r.id)}" ${selected && view==='role' && !showResults && r===role?'aria-current="page"':''}>${r.name}</a>`)}</div></section>` : ''
    })
  }
  function refreshDirectory(reveal=false){
    pins()
    const matches=listed()
    $('#total').textContent = matches.length+' 种玩法'
    groups.innerHTML=directoryHTML(matches,true)
    const active=groups.querySelector('[aria-current]')
    if (reveal && active){
      const {top,bottom}=active.getBoundingClientRect(), box=groups.getBoundingClientRect()
      if (bottom>box.bottom || top<box.top) groups.scrollTop+=top-box.top-box.height/2
    }
    if(showResults){
      $('#matches').innerHTML=matches.length && matches.length<=8 ?
        '<div class="choices">'+join(matches,r=>
          `<a href="${roleURL(r.id)}"><img src="${art.roles[r.id]}" alt=""><span>
          <small>${r.group}</small><b>${r.name}</b><span>${r.full}</span></span>${arrow}</a>`)+'</div>'
        : directoryHTML(matches)
    }
  }
  function choose(){
    if(narrow.matches && !picker.open) picker.showModal()
    if(!narrow.matches||!matchMedia('(pointer:coarse)').matches){
      query.focus({preventScroll:true})
      query.select()
    }
    refreshDirectory(true)
  }
  function search(){
    refreshDirectory()
    groups.scrollTop=0
  }
  query.addEventListener('input',search)
  query.addEventListener('keydown',e=>{
    if(e.key==='Enter' && !e.isComposing && listed().length===1){
      e.preventDefault()
      groups.querySelector('a').click()
    }
  })
  $('#choose').onclick=choose
  narrow.addEventListener('change',placeDirectory)
  placeDirectory()

  function hero(r){
    const prev=classes[(r.id+classes.length-2)%classes.length], next=classes[r.id%classes.length]
    const tip=r.tip.replace('辅助奶妈请看第 49 页','辅助玩法请看<a href="#role/45">奶妈配装</a>').replace('奶爸页','<a href="#role/46">奶爸配装</a>')
    return `<div class="hero" data-profession="${r.id}">
      <div class="sky" aria-hidden="true"></div>
      <img class="portrait ${r.cover||''}" style="--focus:${r.inset||0}%" src="${art.roles[r.id]}" fetchpriority="high" alt="${r.name}职业立绘">
      <div class="bio"><div class="eyebrow">${r.group}</div>
        <h1>${r.name}</h1><div class="subname">${r.full}</div>
        <p>${tip}</p>
        <div class="actions">
          <button id="inspect" type="button" aria-haspopup="dialog">${svg('M12 2 3 6v6c0 4 4.4 7.8 9 10 4.6-2.2 9-6 9-10V6ZM12 6v11M8 10h8')}查看整套</button>
          <button id="bookmark" type="button" aria-pressed="${favorite.has(r.id)}" aria-label="收藏当前职业" title="${favorite.has(r.id)?'取消收藏':'收藏职业'}">${star}<span>${favorite.has(r.id)?'已收藏':'收藏职业'}</span></button>
        </div>
      </div>
      <canvas class="starlight" aria-hidden="true"></canvas>
      <div class="pager">
        <a href="${roleURL(prev.id)}" aria-label="上一职业，${prev.name}" title="${prev.name}">${arrow}</a>
        <span>${pad(r.id)}<i> / ${classes.length}</i></span>
        <a href="${roleURL(next.id)}" aria-label="下一职业，${next.name}" title="${next.name}">${arrow}</a>
      </div>
    </div>`
  }
  function pair(r,t,j){
    const [suit,oath]=r.tiers[t][j], cross=oathInfo(oath)[0]!==suit
    return `<button class="pair${cross?' cross':''}" data-pair="${t}/${j}" aria-label="${suit}配${oath}${cross?'，跨套':''}，查看整套装备和分支">
      <span class="pieces">${item(suit)}${plus}${item(oath)}</span>
      ${cross?'<em>跨套</em>':''}${arrow}</button>`
  }
  function detailed(r){
    const names=tierNames(r)
    return `${label('套装与誓约','<small>点搭配查看全套 11 件</small>')}
      <div class="tabs" role="group" aria-label="选择配装档位">${join(names,(name,i)=>
      `<button data-tier="${i}" aria-pressed="${i===tier}">${name}</button>`)}</div>
      <div class="columns">${join(r.tiers,(rows,i)=>`<section class="column ${i===tier?'selected':''}"><h3>${names[i]}</h3>
        ${join(rows,(_,j)=>pair(r,i,j))}</section>`)}</div>`
  }
  function compact(r){
    return `${label('三档搭配','<small>点搭配查看全套 11 件</small>')}
    <div class="compact">${join(r.tiers,([[suit,oath]],i)=>`<div class="line">
      <b>${tierNames(r)[i]}</b><div>${pair(r,i,0)}${branches(oath)}</div></div>`)}</div>`
  }
  function healer(r){
    return `${label('辅助套装','<small>点套装查看 11 件，誓约自选</small>')}
      <div class="support">${join(r.tiers,([[suit]],i)=>`<button data-pair="${i}/0"><b>${tierNames(r)[i]}</b>${item(suit)}${arrow}</button>`)}</div>
      ${label('奶系表的套装顺序')}<div class="nine">${join(support,(idx,i)=>`<button data-support="${idx}"><i>${i+1}</i>${item(sets[idx][0])}</button>`)}</div>`
  }
  function renderRole(r){
    const related={31:45,36:46,46:36,42:43,43:42}
    const other=classes[related[r.id]-1]
    return hero(r)+`<div id="loadout"></div><div class="sheet">${Kits.arms(r)}
       ${r.source?Kits.scenarios(r):r.id<=32?detailed(r):r.id<=44?compact(r):healer(r)}
       <div class="note">${r.note}</div>
       ${r.source?Kits.sources(r):''}
       <div id="sample"></div>
       <div class="links">
         ${other?`<a href="${roleURL(other.id)}">查看${other.name}配装 ${arrow}</a>`:''}
         ${r.group==='男圣职者'||r.id===46?`<a href="#tips/priest">男圣职者武器排行 ${arrow}</a>`:''}
         ${r.source?`<a href="#tips/source">资料来源 ${arrow}</a>`:r.id>44?`<a href="#tips/oaths">奶系誓约表 ${arrow}</a>`:`<a href="#tips">打造建议 ${arrow}</a>`}
         ${r.source?'':`<small>手册第 ${r.page} 页</small>`}
       </div>
    </div>`
  }
  const currentPath=()=>extraSet!=null?roleURL(role.id)+'/aux/'+(extraSet+1):roleURL(role.id,tier)+(choice?(tier?'':'/0')+'/pick/'+choice:'')
  const available=()=>Compare.plans(role,tierNames(role))
  const currentPlan=()=>available().find(p=>extraSet!=null?p.extra===extraSet:p.extra==null&&p.t===tier&&p.j===choice)
  function selectPair(t,j,extra=null){
    tier=t;choice=j;extraSet=extra
    document.querySelectorAll('[data-tier]').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===tier)))
    document.querySelectorAll('.column').forEach((c,i)=>c.classList.toggle('selected',i===tier))
    $('nav [data-view="role"]').href=currentPath()
    history.replaceState(null,'',currentPath())
    example(j)
  }
  function example(pick=0){
    choice=pick
    page.querySelectorAll('[data-pair]').forEach(el=>{
      const active=extraSet==null&&el.dataset.pair===tier+'/'+pick
      el.classList.toggle('chosen',active)
      el.setAttribute('aria-pressed',String(active))
      el.setAttribute('aria-haspopup','dialog')
    })
    const root=$('#sample')
    const plan=currentPlan()
    const {suit,oath,label}=plan
    page.querySelectorAll('[data-support]').forEach(el=>el.classList.toggle('chosen',Number(el.dataset.support)===plan.s))
    $('#inspect').title='查看'+suit+'整套装备'
    $('#loadout').innerHTML=Compare.strip(plan)
    root.innerHTML=`<div class="sampleLabel"><b>当前搭配</b><span>${label} · ${suit}${oath?' + '+oath:''}</span></div>`+Kits.mount(suit,oath,!oath)
    Kits.show(root)
  }
  function openPair(t,j,extra=null,focusStep=null){
    const list=available()
    const index=list.findIndex(p=>extra!=null?p.s===extra:p.extra==null&&p.t===t&&p.j===j)
    const plan=list[index]
    if(!plan)return
    if(plan.t!==tier||plan.j!==choice||plan.extra!==extraSet)selectPair(plan.t,plan.j,plan.extra)
    const {suit,oath}=plan, normal=sets[plan.s][1]
    detail.innerHTML=`<div class="popHead"><span>${role.name}　/　${plan.label}</span>
      <div class="flip">
        <button data-step="-1" aria-label="上一套">${arrow}</button>
        <span aria-live="polite">${index+1} / ${list.length}</span>
        <button data-step="1" aria-label="下一套">${arrow}</button>
      </div>
      <button data-close aria-label="关闭详情" autofocus>×</button></div>
      <div class="popBody">
      <h2 id="pairTitle">${item(suit)} ${oath?plus+item(oath):' · 誓约自选'}</h2>
      ${!oath||normal===oath?'':`<p class="alert"><b>跨套</b>　这组搭配选用${oath}，下方展示该誓约的分支。</p>`}
      ${oath?Kits.branchList(role,oath,t,j):''}
      ${Kits.mount(suit,oath,!oath)}
      <div class="links"><a href="#set/${setIndex(suit)+1}">查看${suit}适用职业 ${arrow}</a></div>
      </div>${Compare.tools()}`
    Kits.show(detail)
    if(!detail.open)detail.showModal()
    else if(!focusStep)detail.querySelector('[data-close]').focus({preventScroll:true})
    detail.scrollTop=0
    if(focusStep)detail.querySelector('[data-step="'+focusStep+'"]').focus({preventScroll:true})
  }
  function head(kicker,title,sub=''){
    return `<header class="heading"><div class="eyebrow">${kicker}</div><h1>${title}</h1>${sub?`<p>${sub}</p>`:''}</header>`
  }
  function renderSet(i){
    const [suit,oath]=sets[i]
    const matches=new Map(), exceptions=new Map()
    for (const r of classes) r.tiers.forEach((rows,t)=>{
      for (const [pick,[set,pledge]] of rows.entries()){
        if (set!==suit) continue
        const group=(r.source?'攻略 · ':r.id>44?'辅助 · ':'')+tierNames(r)[t]
        if(!matches.has(group))matches.set(group,[])
        matches.get(group).push(roleLink(r,t,pick))
        if(pledge && pledge!==oath)exceptions.set(pledge,[...(exceptions.get(pledge)||[]),r.name])
      }
    })
    const alert=join([...exceptions],([name,names])=>`<p class="alert"><b style="color:#ac341e">跨套</b>　${names.length===1?names[0]+'的备选搭配':'32 张详表的零打造栏'}使用<a href="#set/${sets.indexOf(oathInfo(name))+1}">${name} ↗</a>。</p>`)
    return head('装备索引　/　12 套','套装与誓约','选择套装，查看对应誓约和适用职业。')+
      `<div class="sheet reference">
      <div class="sets">${join(sets,([name,o],j)=>`<a href="#set/${j+1}" ${i===j?'aria-current="page"':''}>${icon(name)}<span>${name}<small>${o}</small></span></a>`)}</div>
      <div class="setResult">
        <h2 id="combination">${item(suit)} ${plus} ${item(oath)}</h2>
        ${label('誓约分支','<small>红字沿用手册标记</small>')}${branches(oath)}
        ${alert}
      </div>
      ${Kits.mount(suit,oath)}
      ${label('适用职业','<small>点职业查看完整配装</small>')}
      <p class="explain">按职业页的推荐栏分组，同一职业可能出现在多栏。辅助可自由搭配誓约。</p>
      ${join([...matches],([name,links])=>`<section class="results"><h3>${name} <i>${links.length}</i></h3><div>${links.join('')}</div></section>`)}
      </div>`
  }
  const setLink = i=>`<a class="duo" href="#set/${i+1}">${item(sets[i][0])} ${plus} ${item(sets[i][1])}</a>`
  function renderTips(){
    const rows=[0,1,2,7,3,5].map(i=>[i,classes.slice(0,32).filter(r=>r.tiers[0].some(([name])=>name===sets[i][0])).length])
    return head('手册导读','打造建议','武器单独选择。再根据投入选档，每档任选一组套装与誓约。')+
      `<div class="sheet reference">
      <nav class="anchors" aria-label="建议目录"><a href="#tips/level">增幅建议</a><a href="#tips/stats">配装分析</a><a href="#tips/priest">男圣职者</a><a href="#tips/oaths">辅助誓约</a></nav>
      <section id="level">
      ${label('按增幅选择套装')}
      <p>仅适用于男圣职者、魔枪士和弓箭手的输出玩法。原稿的「+10 以下」按包含 +10 处理。</p>
      ${join([['+12','细节拉满',[0,3]],['+11','常规打造',[1,2]],['≤ +10','平民打造',[]]],([n,text,ids])=>
        `<div class="level"><b>${n}<small>${text}</small></b><div>${ids.length?join(ids,setLink):'从 <a href="#set/1">12 套装备</a> 中选用已凑齐且顺手的一套即可毕业。'}</div></div>`)}
      <p>手册把指定套装配对应誓约称为「A+B 同套」。零打造即不增幅、不打造。32 张详表都列出精灵过渡配魔力誓约，<a href="#role/12/2">女毒王</a>还列了群猎美学配魔力誓约。这 33 处均标有「跨套」。</p></section>
      <section id="stats">${label('哪些套装最常进首选？')}
      <p>统计前 32 张职业详表，每张有 4 个首选位置。下图显示推荐该套装的职业数，出现频次不能用来推算伤害。</p>
      <div class="bars">${join(rows,([idx,n])=>`<a href="#set/${idx+1}">${item(sets[idx][0])}<span><i style="width:${100*n/32}%"></i></span>${n} / 32</a>`)}</div>
      <p><b>首选</b>　黄金乡和龙战八荒覆盖全部 32 个职业。只有女毒王把究极能量配觉醒誓约列在第一项。</p>
      <p><b>小号</b>　女武神套覆盖 32 个职业，混沌净化和青丘灵珠分别覆盖 25 个和 24 个职业。</p>
      <p><b>零打造</b>　23 个职业先列天命气运，7 个鬼剑士先列混沌净化，剑宗和女毒王先列究极能量。</p>
      <p><b>另外 12 个输出玩法</b>　全部首选黄金乡。驱魔、征战和旅人次选究极能量配觉醒誓约，其余 9 位次选龙战八荒。平民档仅光枪选造化自然，其余 11 位选潜影暗袭。</p></section>
      <section id="priest">${label('男圣职者武器排行')}<div class="order">${priest.map(w=>item(w)).join(arrow)}</div></section>
      <section id="oaths">${label('奶系表的誓约顺序')}
      <p>辅助优先凑齐一套装备，武器和誓约可灵活搭配。原稿三行都标为「首选」，下表保留行序，不另分强弱。</p>
      ${join(oathRows,row=>`<div class="oaths">${join(row,i=>`<a href="#set/${i+1}">${item(sets[i][1])}</a>`)}</div>`)}
      <p>奶爸和缪斯在各自的职业表里都可自由选装。奶系表另给了推荐武器和套装，两处写法已并列保留。</p></section>
      <section id="source">${label('资料来源与名称说明')}
      <p>本站为 52 个转职提供 53 种玩法。以下 4 个职业参考 COLG 冰河陨雪拳套的国服 115 级米歇尔版本攻略（3DM 转载）。职业页的分支高亮按对应攻略展示，套装索引的红字沿用原手册。</p>
      <div class="links">${join(classes.filter(r=>r.source),r=>`<a href="${r.source}" target="_blank" rel="noopener noreferrer">${r.name} · ${r.date} ↗</a>`)}</div>
      <p>整套图鉴收录 12 套装备。装备名称、图标和品级对应 DNF 计算器装备目录。页面默认列出史诗防具、首饰与特殊装备，选择其他版本可查太初首饰、黑牙、侵蚀和启圣。此处按套展示部件，配装建议以各自攻略的版本为准。</p>
      <div class="links"><a href="https://dcalc.dnftools.com/" target="_blank" rel="noopener noreferrer">DNF 计算器 ↗</a><a href="https://github.com/dnfcalc/dcalc/tree/master/backend/dataFiles" target="_blank" rel="noopener noreferrer">装备数据 ↗</a><a href="https://dnf.17173.com/content/04242026/070134985.shtml" target="_blank" rel="noopener noreferrer">17173 誓约系统说明 ↗</a></div>
      <p>原有职业按《DNF 职业配装手册》手机版 54 页整理。原稿未注明适用版本，推荐顺序及标红分支沿用原表。配装与装备图标来自手册所引 RTF，职业立绘版权归原权利人所有。</p>
      <p>原手册的 49 种玩法对应 48 个转职。男光明骑士的输出和辅助分别列为<a href="#role/36">审判</a>和<a href="#role/46">奶爸</a>，采用不同觉醒阶段的立绘。原稿中的无极、俺枪、妖狐使分别按武极、暗枪士、妖护使整理，原稿「莫烦优」对应棍棒「莫烦忧」，「精灵过渡」对应精灵国度套装。武器栏同时保留原简称。</p>
      <div class="links"><a href="https://www.dfoneople.com/gameinfo/character/all" target="_blank" rel="noopener noreferrer">NEOPLE 官方职业立绘 ↗</a><a href="https://dnf.damaomao.com/classes/" target="_blank" rel="noopener noreferrer">中文职业名称对照 ↗</a></div></section></div>`
  }
  function display(){
    if(picker.open)picker.close()
    if(detail.open)detail.close()
    Compare.close()
    const [key,id,stage,which,pick]=location.hash.slice(1).split('/')
    showResults=key==='search'||key==='directory'
    view=['tips','set'].includes(key)?key:'role'
    let title
    if(showResults){
      try{query.value=decodeURIComponent(id||'').slice(0,60)}catch{query.value=''}
      title='选择职业'
      page.innerHTML=head('职业目录　/　53 种玩法',title,id?'请按性别或玩法选择配装。':'手册收录下列职业。未收录的职业暂不提供配装。')+'<div class="sheet" id="matches"></div>'
    }else if(view==='role'){
      role=classes[Number(id)-1]||classes[0]
      tier=role.tiers[Number(stage)] && ['1','2'].includes(stage)?Number(stage):0
      if(narrow.matches || !listed().includes(role)) query.value=''
      title=role.name
      page.innerHTML=renderRole(role)
      const selected=which==='pick' && /^[1-3]$/.test(pick) && role.tiers[tier][Number(pick)] ? Number(pick):0
      extraSet=null
      if(stage==='aux'&&/^([1-9]|1[0-2])$/.test(which)&&!role.tiers[0][0][1]){
        const aux=available().find(p=>p.s===Number(which)-1)
        if(aux){extraSet=aux.extra;tier=aux.t}
      }
      example(selected)
    }else if(view==='set'){
      whichSet=sets[Number(id)-1]?Number(id)-1:0
      title=sets[whichSet][0]
      page.innerHTML=renderSet(whichSet)
      Kits.show(page)
    }else{
      title='打造建议'
      page.innerHTML=renderTips()
    }
    document.title=title+' · DNF 职业配装手册 · KIRITOO'
    window.Aurora?.mount(page)
    $('nav [data-view="role"]').href=currentPath()
    $('nav [data-view="set"]').href='#set/'+(whichSet+1)
    document.querySelectorAll('nav [data-view]').forEach(a=>{
      if(a.dataset.view===view) a.setAttribute('aria-current','page')
      else a.removeAttribute('aria-current')
    })
    refreshDirectory(!showResults)
    const anchor=view==='tips' && ['level','stats','priest','oaths','source'].includes(id)?document.getElementById(id):null
    if(anchor)anchor.scrollIntoView()
    else window.scrollTo(0,0)
  }
  document.addEventListener('click',e=>{
    const target=e.target.closest('button,a')
    if(!target || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey)return
    const data=target.dataset
    if(target.id==='bookmark')toggleFavorite(target)
    else if(target.id==='inspect'||'preview' in data)openPair(tier,choice,extraSet)
    else if('compare' in data)Compare.open(role,available(),currentPlan(),plan=>{
      Kits.use(plan)
      selectPair(plan.t,plan.j,plan.extra)
      if(detail.open)openPair(plan.t,plan.j,plan.extra)
      else $('#loadout [data-compare]')?.focus({preventScroll:true})
    })
    else if('copy' in data)Compare.copy(role,currentPlan(),detail,target)
    else if('step' in data){
      const list=available(), at=currentPlan().index
      const plan=list[(at+Number(data.step)+list.length)%list.length]
      openPair(plan.t,plan.j,plan.extra,data.step)
    }
    else if('close' in data)target.closest('dialog').close()
    else if('reset' in data){query.value='';search();choose()}
    else if('support' in data)openPair(0,0,Number(data.support))
    else if(data.pair)openPair(...data.pair.split('/').map(Number))
    else if('tier' in data){
      if(Number(data.tier)!==tier)selectPair(Number(data.tier),0)
    }else if(target.hash && target.hash===location.hash && target.getAttribute('href').startsWith('#')){
      e.preventDefault()
      display()
    }
  })
  // Flipping a set replaces the preview that originally launched the dialog.
  detail.addEventListener('close',()=>{
    if(!detail.open && !document.querySelector('dialog[open]') && document.activeElement===document.body)
      $('#loadout [data-preview]')?.focus({preventScroll:true})
  })
  for (const d of [picker,detail]) d.addEventListener('click',e=>{
    if(e.target===d){
      const box=d.getBoundingClientRect()
      if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)d.close()
    }
  })
  window.addEventListener('hashchange',display)
  display()
})()
