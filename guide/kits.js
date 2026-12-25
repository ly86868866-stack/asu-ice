(() => {
  'use strict'
  const {slots,titles,roles,weapons,original}=window.DNF_KIT
  const {classes,sets,art}=window.DNF_BOOK
  classes.push(...roles)
  for(const r of roles)art.roles[r.id]=`../records/covers/${r.cover}.webp?art=19`
  function weapon(r,alias){
    const file=art.icons[alias==='灾厄'?alias+'@'+r.page:alias]
    if(r.source)return weapons[alias]
    const [name,type]=original[file] || [alias,'']
    return [name,type,file]
  }
  const render=(array,fn)=>array.map(fn).join('')
  const cell=(slot,name,img,badge='',i=null)=>`<div class="kitCell" data-rarity="${badge}"${i==null?'':' data-piece="'+i+'" tabindex="-1"'}>
    <img src="${img}" alt="" width="30" height="30"><span><small>${slot}${badge?`<em>${badge}</em>`:''}</small><b>${name}</b></span></div>`
  function arms(r){
    const text=r.source?'推荐与备选任选一把':(r.id>44?'按现有装备灵活替换':'与套装独立选择')
    return `<section class="weapons"><div class="sectionTitle"><h2>武器备选</h2><small>${text}</small></div>
      <div class="arms">${render(r.weapons,(alias,i)=>{
        const [name,type,img]=weapon(r,alias)
        return cell(alias,name,img,r.source?(i<r.primary?'推荐':'备选'):'')
      })}</div></section>`
  }
  // Version choices apply to the same slot type in the sheet and the dialog.
  const versions=new Map()
  const controls=['armor','jewel','grade']
  function restore(root){
    for(const name of controls){
      const select=root.querySelector('[data-'+name+']')
      if(versions.has(name))select.selectedIndex=versions.get(name)
    }
    const flex=root.querySelector('[data-flex]')
    if(flex&&versions.has('flex-'+root.dataset.suit))flex.selectedIndex=versions.get('flex-'+root.dataset.suit)
  }
  const variants={armor:['史诗','侵蚀','启圣'],jewel:['史诗','太初','黑牙史诗','黑牙太初'],grade:['史诗','太初']}
  function settings(s){
    return {armor:versions.get('armor')??0,jewel:versions.get('jewel')??0,
      grade:versions.get('grade')??1,flex:versions.get('flex-'+s)??s}
  }
  function use(plan){
    for(const k of controls)versions.set(k,plan[k])
    if(plan.free)versions.set('flex-'+plan.s,plan.flex)
  }
  async function load(plan){
    const [base,linked]=await Promise.all([getKit(plan.s),getKit(plan.free?plan.flex:plan.o)])
    const pieces=base.pieces.map((part,i)=>{
      const kind=i<5?'armor':i<8?'jewel':null
      const ix=kind?plan[kind]:0
      const [name,img]=part[ix]
      return {name,img,grade:kind?variants[kind][ix]:'史诗',slot:slots[i],i}
    })
    const gems=[plan.grade,3,2].map((ix,i)=>{
      const [name,img]=linked.parts[ix]
      return {name,img,grade:ix%2?'太初':'史诗',slot:['誓约 × 1','星蕴石 × 3','星蕴石 × 8'][i]}
    })
    return {pieces,gems}
  }
  const library=new Map()
  function getKit(idx){
    if(!library.has(idx)){
      const task=fetch(`gear/${idx+1}.json`).then(response=>{
        if(!response.ok)throw Error('Missing kit')
        return response.json()
      }).then(kit=>{
        if(kit.title!==titles[idx]||kit.pieces.length!==11||kit.parts.length!==4)throw Error('Kit mismatch')
        return kit
      }).catch(error=>{library.delete(idx);throw error})
      library.set(idx,task)
    }
    return library.get(idx)
  }
  function mount(suit,oath,flexible=false){
    const s=sets.findIndex(row=>row[0]===suit)
    const o=flexible?s:sets.findIndex(row=>row[1]===oath)
    return `<section class="kit" data-suit="${s}" data-oath="${o}" data-free="${flexible?1:0}">
      <div class="sectionTitle"><h2>${titles[s]} · 11 件</h2><small>防具 5　首饰 3　特殊装备 3</small></div>
      <div class="kitControls">
        <label>防具<select data-armor aria-label="选择防具版本"><option>史诗</option><option>侵蚀</option><option>启圣</option></select></label>
        <label>首饰<select data-jewel aria-label="选择首饰版本"><option>史诗</option><option>太初</option><option>黑牙史诗</option><option>黑牙太初</option></select></label>
      </div>
      <div class="constellation" role="group" aria-label="装备总览，点击图标定位部位"></div>
      <div class="kitItems" aria-live="polite">正在加载装备图鉴…</div>
      <div class="sectionTitle stoneTitle"><h2>誓约与星蕴石</h2>
        ${flexible?`<select data-flex aria-label="选择辅助誓约">${render(sets,([,name],i)=>`<option value="${i}" ${i===o?'selected':''}>${name}</option>`)}</select>`:
        `<small>${sets[o][1]}${s!==o?' · 跨套':''}</small>`}</div>
      <p class="stoneHelp">${flexible?'辅助可自由搭配，默认展示同套示例。':''}太初星蕴石放在誓约下方的 3 个槽位，其余 8 个槽位使用史诗星蕴石。</p>
      <label class="oathGrade">誓约品级<select data-grade aria-label="选择誓约品级"><option>史诗</option><option selected>太初</option></select></label>
      <div class="kitGems" aria-live="polite"></div>
    </section>`
  }
  async function paint(root,change){
    const s=Number(root.dataset.suit)
    const o=Number(root.querySelector('[data-flex]')?.value ?? root.dataset.oath)
    const target=root.querySelector('.kitItems'),gems=root.querySelector('.kitGems')
    const request=Symbol()
    root.request=request
    const dialog=root.closest('dialog')
    const copy=dialog?.querySelector('[data-copy]')
    const preview=root.closest('#sample')?document.getElementById('loadout'):null
    root.contents=null
    if(copy){
      copy.disabled=true
      copy.querySelector('span').textContent='复制清单'
    }
    try{
      const {pieces,gems:stones}=await load({s,o,...settings(s)})
      if(!root.isConnected||root.request!==request)return
      const band=root.querySelector('.constellation')
      if((change!=='grade'&&change!=='flex')||!target.querySelector('[data-piece]')){
        const index=band.querySelector('[aria-pressed="true"]')?.dataset.slot
        band.innerHTML=render([[0,5,'防具'],[5,8,'首饰'],[8,11,'特殊装备']],([start,end,kind])=>
          `<div class="cluster"><small>${kind}</small><div>${render(pieces.slice(start,end),({name,img,slot,grade,i})=>
            `<button type="button" data-slot="${i}" data-rarity="${grade}" aria-pressed="${String(i)===index}" aria-label="定位${slot}，${name}" title="${slot} · ${name}" style="--i:${i}"><img width="28" height="28" alt="" src="${img}"></button>`)}</div></div>`)
        target.innerHTML=render(pieces,({slot,name,img,grade,i})=>cell(slot,name,img,grade,i))
        if(index!=null)target.querySelector('[data-piece="'+index+'"]').classList.add('located')
      }
      gems.innerHTML=render(stones,p=>cell(p.slot,p.name,p.img,p.grade))
      root.contents={pieces,gems:stones,o}
      if(copy)copy.disabled=false
      if(preview){
        preview.querySelector('.quickOath').textContent=sets[o][1]
        preview.querySelector('.rack').innerHTML=render(pieces,({name,img,grade,i})=>
          `<i data-rarity="${grade}" style="--i:${i}" title="${slots[i]} · ${name}"><img src="${img}" width="28" height="28" alt=""></i>`)
      }
    }catch{
      if(root.request===request){
        if(preview)preview.querySelector('.rack').textContent='打开图鉴重试'
        root.querySelector('.constellation').innerHTML=''
        target.innerHTML='<button class="retryKit">图鉴暂时无法加载，点击重试</button>'
        gems.innerHTML=''
      }
    }
  }
  document.addEventListener('change',e=>{
    const root=e.target.closest('.kit')
    if(!root)return
    const name=[...controls,'flex'].find(k=>k in e.target.dataset)
    if(!name)return
    versions.set(name==='flex'?'flex-'+root.dataset.suit:name,e.target.selectedIndex)
    document.querySelectorAll('.kit').forEach(el=>{
      if(el!==root && (el.closest('dialog:not([open])') || (name==='flex'&&el.dataset.suit!==root.dataset.suit)))return
      restore(el)
      paint(el,name)
    })
  })
  document.addEventListener('click',e=>{
    if(e.target.closest('.retryKit'))paint(e.target.closest('.kit'))
    const button=e.target.closest('[data-slot]')
    if(!button)return
    const root=button.closest('.kit')
    const cell=root.querySelector('[data-piece="'+button.dataset.slot+'"]')
    if(!cell)return
    root.querySelectorAll('[data-slot]').forEach(el=>el.setAttribute('aria-pressed',String(el===button)))
    root.querySelectorAll('[data-piece]').forEach(el=>el.classList.toggle('located',el===cell))
    cell.focus({preventScroll:true})
    cell.scrollIntoView({behavior:document.documentElement.classList.contains('effects')?'smooth':'instant',block:'nearest'})
    if(document.documentElement.classList.contains('effects'))cell.animate?.([
      {boxShadow:'inset 0 0 0 1px #cc9248,0 0 14px #fed884a3'},
      {boxShadow:'inset 0 0 0 1px #cc924800,0 0 22px #fed88400'}
    ],{duration:680})
  })
  function scenarios(r){
    return `<div class="sectionTitle"><h2>套装与誓约</h2><small>点击搭配查看 11 件装备</small></div>
      <div class="builds">${render(r.tiers,(list,t)=>`<section><h3>${t?'其他方案':'推荐方案'}</h3>
        ${render(list,([suit,oath],j)=>{
          const [indices,caption]=r.recommend[t+'/'+j]
          const row=sets.find(x=>x[1]===oath)
          const branches=indices.map(i=>row[i+1].replace('*','')).join(' / ')
          return `<button data-pair="${t}/${j}"><span class="build">
            <b><img src="${art.icons[suit]}" alt="">${suit}</b><i>+</i>
            <b><img src="${art.icons[oath]}" alt="">${oath}</b>${row[0]!==suit?'<em>跨套</em>':''}</span>
            <small>${caption}　·　<strong>${branches}</strong></small></button>`
        })}</section>`)}</div>`
  }
  function sources(r){
    return `<div class="refLine">国服 115 级 · 米歇尔版本　<a target="_blank" rel="noopener noreferrer" href="${r.source}">COLG 职业攻略 · 3DM 转载 ↗</a><time>${r.date}</time></div>`
  }
  function branchList(r,oath,t,j){
    const picked=r.recommend?.[t+'/'+j]?.[0]
    const info=sets.find(row=>row[1]===oath)
    return `<div class="sectionTitle"><h2>誓约分支</h2><small>${picked?'红字为本职业攻略推荐':'红字沿用原手册标记'}</small></div>
      <div class="branches">${render(info.slice(2),(word,i)=>{
        const tag=(picked?picked.includes(i+1):word.startsWith('*'))?'strong':'span'
        return `<${tag}>${word.replace('*','')}</${tag}>`
      })}</div>`
  }
  window.Kits={variants,settings,use,load,mount,arms,weapon,scenarios,sources,branchList,show(parent){
    parent.querySelectorAll('.kit').forEach(el=>{ restore(el);paint(el) })
  }}
})()
