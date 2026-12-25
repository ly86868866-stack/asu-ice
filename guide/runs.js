(() => {
  'use strict'
  const $=id=>document.getElementById(id)
  const official=id=>['腾讯官网','https://dnf.qq.com/cp/a'+id+'/']
  const wiki=id=>['端游百科','https://dnf.damaomao.com/gameplays/'+id+'/']
  const news=id=>['17173 攻略','https://dnf.17173.com/content/'+id+'.shtml']
  const sea=official('20260423play')
  const conquest=[sea,wiki('zheng-tao-di-xia-cheng')]
  const payday=[sea,wiki('ban-zhuan-ri-chang')]
  const thursday='周四 06:00 重置',saturday='周六 06:00 重置'
  const maps=[
    {
      name:'扭曲的调律之边界',group:'日常',badge:'限时',score:13632,cost:'8 疲劳',loot:'装备、誓约、星蕴石',
      when:'1 月 7 日维护前',expires:'2027-01-07T06:00:00+08:00',
      fee:'单人 · 每次 1 张活动券。无限通行证可免票，仍消耗疲劳。',
      tip:'在赛丽亚房间接「神秘旅客的托付之物」，接着做「再次传来的声音」，从调律之摇篮进入。优先清每日 5 次通关任务，合计 40 疲劳、250 个边界罗盘。',
      note:'每日登录可领 5 张券。奖励由怪物掉落，记得捡装备，遇到边界裂缝按提示操作。活动至 2027 年 1 月 7 日维护前。',
      refs:[wiki('tai-chu-zhi-lu'),news('11262026/070044839')]
    },
    {
      name:'启示：怀纳千海之天',group:'日常',badge:'每日',score:33249,recommended:true,cost:'约 8 疲劳',loot:'115 级装备、星蕴石、誓约',
      when:'每角色每日 2 次',fee:'单人 · 免票，每个房间 1 点疲劳。账号每天最多绑定 20 个角色。',
      tip:'从最后的圣地或弃神广场进入。先打破稀有怪身上的注视标记，叠好增伤再放爆发技能。效果最多叠 5 层，后面的怪物也会受到影响。',
      note:'进入后即绑定角色。多号刷图时，先安排最需要装备的角色。',
      refs:[sea,['游侠网攻略','https://gl.ali213.net/html/2026-4/1767017.html']]
    },
    {
      name:'深渊：调律之边界',group:'日常',badge:'深渊',score:13632,cost:'8 疲劳',loot:'保底传说或史诗以上装备',
      when:'消耗调律砝码',fee:'单人 · 传说档需要 3 个传说调律砝码和 350 个终末之启示。史诗档需要 3 个史诗调律砝码和 750 个终末之启示。',
      tip:'出发前在入场界面核对砝码品质。传说档保底传说及以上，史诗档保底史诗及以上。缺砝码就去刷最终调律者。',
      note:'入口在最后的圣地或弃神广场。这里使用常驻材料，活动券不能代替砝码。',
      refs:[sea,wiki('shen-yuan-pai-dui')]
    },
    {
      name:'深渊：最终调律者',group:'日常',badge:'深渊',score:13632,cost:'8 疲劳',loot:'装备、誓约、星蕴石',
      when:'消耗终末之启示',fee:'1 至 4 人 · 每次 49 个终末之启示。可从最后的圣地或弃神广场进入。',
      tip:'领主房先看有没有调律裂缝传送门。出现就进去，攻击天平取奖励。观察天平和中央的珠子，分别对应誓约与星蕴石的品质。',
      note:'留 80 点疲劳刷 10 次时，按每次 49 个计算，共需准备 490 个终末之启示。',
      refs:[sea,wiki('shen-yuan-pai-dui')]
    },
    {
      name:'末世录：天之印',group:'周常',badge:'军团',score:73993,recommended:true,cost:'0 疲劳',loot:'雾之召命、终末之启示、星蕴石',
      when:thursday,fee:'匹配推荐 73,993。普通模式可选交锋 98,171、决战 105,881、绝地反击 112,621，均为推荐名望。',
      tip:'从专属频道找克尔顿·贾维。决战或绝地反击难度进迷雾储水室时，留爆发抢在罗盘封锁前击败自由的依卡，就能选捷径跳过次级领主。',
      note:'每周最多进 3 次、拿 1 次奖励。领奖后即使有剩余入场次数，本周也不能再进。',
      refs:[official('20260528msl'),wiki('mo-shi-lu-tian-zhi-yin')]
    },
    {
      name:'星座灵龟大书库',group:'周常',badge:'征讨',score:91582,cost:'30 疲劳',loot:'装备、银币、终末之启示',
      when:thursday,fee:'推荐单人或带辅助的 4 人队。找地界镇护者斯克里本建队，限时 60 分钟。',
      tip:'伤害拿不准就走上路打次级领主，每份灵龟帮助可让最终领主多受 15% 伤害。全走下路跳过次级领主时，最终战只给 3 分钟。',
      note:'每周入场 1 次，奖励计数 2 次。分支选定后不能改，遇到扭曲的记忆之书尽快击杀拿增益。',
      refs:conquest
    },
    {
      name:'叛教者城堡',group:'周常',badge:'征讨',score:101853,cost:'30 疲劳',loot:'装备、银币、终末之启示',
      when:thursday,fee:'推荐单人或 4 人队。找绯焰之艾莉娅建队，限时 60 分钟。',
      tip:'进图选矛或盾。用矛时蓄力再打，用盾成功格挡可稳定削减 3 点器具能量。先清南北两侧稀有怪，提升器具等级、缩短冷却。',
      note:'匹配模式要先清外城 3 只守钟楼的怪物才能进内城。每周入场 1 次，奖励计数 2 次。',
      refs:conquest
    },
    {
      name:'噩梦沉渊',group:'周常',badge:'单人',score:119414,cost:'0 疲劳',loot:'散落的噩梦碎片',
      when:thursday,fee:'单人 · 免票，从特殊地下城频道进入。允许反复挑战，每周每档只领一次。',
      tip:'只想拿周奖就集中打第一阶段。先以打掉领主 60% 生命值为目标，能拿 50 个碎片。退出保留已达成的奖励，再挑战可以补拿更高档。',
      note:'一阶段累计打掉 20%、40%、60%、80%、100% 生命值，分别累计拿 10、20、50、60、100 个碎片。二阶段用于冲榜。',
      refs:[official('20261210nightmare'),wiki('e-meng-chen-yuan')]
    },
    {
      name:'余烬之抵抗',group:'周常',badge:'账号',score:98455,cost:'0 疲劳',loot:'随机装备、誓约、星蕴石',
      when:thursday,fee:'找青瞳赫希塔入场。匹配时单人申请，组成 2 至 4 人队。每周账号送 1 份基础奖励。',
      tip:'先打米歇尔再来结算。普通每次多攒 1 份，困难或审判每次多攒 2 份。单人、匹配不增加次数。最多攒 5 份，一次通关一起领。',
      note:'进城后先看右上角剩余份数。需要保命就选守护，追求伤害选审判，想缩短技能冷却选超越。',
      refs:[official('20260910resist'),wiki('yu-jin-zhi-di-kang')]
    },
    {
      name:'狄瑞吉攻坚战',group:'团本',badge:'攻坚',score:60153,cost:'0 疲劳',loot:'灾厄之种、黑色灾影',
      when:saturday,fee:'入场 60,153。普通推荐 77,399，困难 81,799，噩梦 84,038。先完成「残留的微弱光芒」。',
      tip:'普通一阶段先看蓝脚怪的移动方向，提前到箭头指向的房间伏击。留意自己的通关次数，普通模式每人至少通关 2 个地下城才有奖励。',
      note:'单人、匹配、普通、困难、噩梦共用每周 1 次奖励。先和队友定好本周想拿的难度。',
      refs:[official('20260108diregie'),['困难模式官网',official('20260312hard')[1]],news('01182026/070141346')]
    },
    {
      name:'米歇尔：终焉之光',group:'团本',badge:'攻坚',score:98455,cost:'0 疲劳',loot:'黎明之露、光之恩典',
      when:saturday,fee:'入场 98,455。普通推荐 117,014，困难 124,434，审判 132,050。团体攻坚建议 12 人。',
      tip:'普通、困难三阶段准备靠飞升打断机制时，能量满后注意控血，领主剩余血量保持在 20% 以上，等破防再集中爆发。',
      note:'各难度每周共享 1 次奖励。单人、匹配每人至少要 2 点贡献，普通、困难至少 3 点。未达要求仍会扣次数。',
      refs:[official('20260910michaela'),['审判模式官网',official('20261015michaela')[1]],wiki('tuan-ben-gong-jian'),news('11062026/070057548')]
    },
    {
      name:'光辉巡礼',group:'搬砖',badge:'金币',score:33249,recommended:true,cost:'8 疲劳',loot:'金币、巡礼之印',
      when:'消耗巡礼之证',fee:'推荐单人 · 每次 1 个破旧的巡礼之证。入口在最后的圣地或弃神广场。',
      tip:'优先给名望暂时不够生命巡礼的角色用。进图遇到闪闪明，先互动再击败领主，有额外奖励。',
      note:'两种巡礼都不掉装备。想刷装备请看日常里的启示或深渊。',
      refs:payday
    },
    {
      name:'生命巡礼',group:'搬砖',badge:'金币',score:100721,cost:'8 疲劳',loot:'金币、巡礼之印',
      when:'名望动态调整',fee:'推荐单人 · 无需入场材料。表中采用 2026 年 12 月 10 日调整后的名望，进图前请再看游戏提示。',
      tip:'在最后的圣地或弃神广场进入。遇到闪闪明先互动，再击败领主拿额外奖励。如果只缺金币，可以把剩余疲劳用在这里。',
      note:'没有装备掉落。名望不够时，有巡礼之证可改刷光辉巡礼。',
      refs:payday
    }
  ]

  const role=$('role'),score=$('score'),match=$('match'),list=$('list')
  const n=x=>x.toLocaleString('zh-CN')
  const tabs=[...$('types').querySelectorAll('button')]
  const icons={
    '日常':'M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2M17 12a5 5 0 1 0-10 0 5 5 0 1 0 10 0Z',
    '周常':'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM8 3v4m8-4v4M3 10h18M8 15l3 3 5-5',
    '团本':'M3 3l5 1 11 12-3 3L4 8Zm11 17 6-6m-2 4 3 3M14 7l2-3 5-1-1 5-3 2M8 14l-4 4m0-4 6 6M3 21l3-3',
    '搬砖':'M3 9l4-5h10l4 5-9 12Zm0 0h18M7 4l2 5 3 12 3-12 2-5M9 9l3-5 3 5'
  }
  let category='全部'
  const open=new Set()
  const symbol=key=>`<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[key]}"/></svg>`
  function entry(m,value){
    const diff=value==null?0:m.score-value
    const status=value==null?'':diff>0?'差 '+n(diff):'已达标'
    const kind=m.recommended?'推荐':'入场'
    return `<details ${open.has(m.name)?'open':''} data-name="${m.name}" class="${diff>0?'short':''}">
      <summary>
        <span class="identity"><span class="label${m.expires?' limited':''}">${m.badge}</span><strong>${m.name}</strong></span>
        <span class="loot">${m.loot}</span>
        <span class="cost">${m.cost}</span>
        <span class="threshold">${kind} <b>${n(m.score)}</b>${status?' <small>'+status+'</small>':''}</span>
        <span class="arrow" aria-hidden="true"></span>
      </summary>
      <div class="more">
        <p><b>入场</b><span>${m.fee}</span></p>
        <p><b>打法</b><span>${m.tip}</span></p>
        <p><b>提醒</b><span>${m.note}</span></p>
        <div class="sources"><strong>${m.when}</strong>${m.refs.map(([title,url])=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${title} ↗</a>`).join('')}</div>
      </div>
    </details>`
  }
  function plan(current,power){
    const meets=s=>power==null||power>=s
    const hints=[]
    if(['全部','日常'].includes(category)&&meets(13632)){
      if(current.some(m=>m.expires))hints.push(['先领活动券','扭曲的调律之边界打 5 次，留 40 点疲劳。'])
      if(meets(33249))hints.push([hints.length?'再刷两次启示':'先刷两次启示','优先给缺装备的角色打，先破注视标记再爆发。'])
      hints.push(['按材料选深渊','有砝码去调律之边界，只有终末之启示就刷最终调律者。'])
    }
    if(['全部','周常','团本'].includes(category)){
      if(meets(60153)&&category==='团本')hints.push(['先定狄瑞吉难度','普通模式下，每人至少打完 2 个地下城再过关。'])
      if(meets(73993)&&category==='周常')hints.push(['先选军团难度','末世录每周只领 1 次奖励，进图前看好各阶段推荐值。'])
      if(meets(91582)&&category==='周常')hints.push(['给征讨留疲劳',meets(101853)?'大书库和城堡各留 30 点，合计 60 点疲劳。':'大书库留 30 点疲劳，走上路打次级领主更稳。'])
      if(meets(98455))hints.push(['先打米歇尔，再打余烬','米歇尔普通及以上可增加奖励份数，在余烬之抵抗一次领齐。'])
      if(meets(119414)&&category==='周常')hints.push(['单人补噩梦沉渊','一阶段打掉 60% 血就能拿到 50 个碎片。'])
      if(meets(73993)&&category==='全部')hints.push(['留意周常重置','本页周常在周四早 6 点重置，两个团本在周六早 6 点重置。'])
    }
    if(category==='搬砖'&&meets(33249)){
      hints.push(meets(100721)?['优先生命巡礼','先看动态入场值。名望够就刷免票的生命巡礼。']:['带票去光辉巡礼','每把消耗 1 个破旧的巡礼之证和 8 点疲劳。'])
      hints.push(['留意闪闪明','先互动再打领主，别漏额外奖励。'])
    }
    if(!hints.length)hints.push(['先补名望','本栏暂时没有达到参考值的副本。可切回全部，或去配装手册检查装备。'])
    $('plan').innerHTML=hints.map(([t,d])=>`<li><strong>${t}</strong><p>${d}</p></li>`).join('')
  }
  function render(){
    const value=score.value===''?null:Number(score.value)
    match.disabled=value==null
    if(match.disabled)match.checked=false
    tabs.forEach(b=>b.setAttribute('aria-pressed',String(category===b.textContent)))
    const current=maps.filter(m=>(category==='全部'||category===m.group)&&(!m.expires||Date.now()<Date.parse(m.expires)))
    const eligible=current.filter(m=>m.score<=value)
    const rows=match.checked?eligible:current
    $('count').textContent=(category==='全部'?'全部副本':category+'副本')+' · '+current.length+' 项'+(value==null?'':'，达标 '+eligible.length+' 项')
    const resets={'日常':current.some(m=>m.expires)?'活动、启示与深渊':'启示与深渊','周常':thursday,'团本':saturday,'搬砖':'以金币和材料为主'}
    list.innerHTML=Object.keys(icons).map(group=>{
      const items=rows.filter(m=>m.group===group)
      if(!items.length)return ''
      return `<section><h2>${symbol(group)}${group}<small>${resets[group]}</small></h2>${items.map(m=>entry(m,value)).join('')}</section>`
    }).join('')||'<div class="empty">当前名望低于本栏列出的数值。<button type="button" id="showall">查看名望差距</button></div>'
    plan(current,value)
  }
  list.addEventListener('toggle',e=>{
    const el=e.target
    if(el.tagName==='DETAILS')open[el.open?'add':'delete'](el.dataset.name)
  },true)
  list.addEventListener('click',e=>{if(e.target.id==='showall'){match.checked=false;render()}})
  tabs.forEach(b=>b.onclick=()=>{
    const stuck=$('types').getBoundingClientRect().top<=0
    category=b.textContent
    render()
    if(stuck)$('types').scrollIntoView({block:'start'})
  })
  role.onchange=()=>{score.value=role.selectedOptions[0].dataset.fame||'';render()}
  score.oninput=()=>{
    score.value=score.value.normalize('NFKC').replace(/\D/g,'').slice(0,6)
    role.value=''
    render()
  }
  match.onchange=render
  $('reset').onclick=()=>{category='全部';role.value='';score.value='';match.checked=false;open.clear();render()}
  render()
  window.addEventListener('pageshow',e=>{if(e.persisted)render()})
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)render()})
  fetch('../records/dnf.json',{cache:'no-store'}).then(res=>{
    if(!res.ok)throw Error('roster')
    return res.json()
  }).then(({date,rows})=>{
    const valid=rows.filter(r=>r.level>=115&&Number.isSafeInteger(r.fame)&&r.fame>0)
    if(!valid.length)throw Error('roster')
    for(const r of valid){
      const option=new Option(r.name+' · '+r.job.split('·').pop(),r.id)
      option.dataset.fame=r.fame
      role.add(option)
    }
    $('snapshot').textContent=`名望榜 · ${date.replaceAll('-','.')} · ${valid.length} 个角色`
  }).catch(()=>{
    role.disabled=true
    $('snapshot').textContent='名望榜暂不可用，可手动输入名望'
  })
})()
