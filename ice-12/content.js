(() => {
  'use strict';
  const labels = ['DNF', '手记', '作品', '关于'];
  const photo = name => ({ url:'img/' + name + '.jpg', type:'image/jpeg' });
  const posterName = 'dnf-sword';
  const poster = photo(posterName);
  const seed = [
    [0,'地下城与勇士','每日名望实时更新',[posterName]],
    [0,'极光落进湖里','天上的光弧划过山脊，倒影在湖面补齐了另一半。等风停下，眼前就只剩一个完整的圆。',['lake']],
    [1,'极夜里的第一封信','见信好。\n\n昨晚我守在冰湖边，等了一整夜日出。凌晨三点，天边亮起了一道窄窄的粉色。我把手伸到光里，手套依旧是蓝的。\n\n回营地时，我特意绕了一点路，沿着自己的脚印又走了一遍。雪地上终于像是有两个人。',['lake']],
    [1,'一条向北的河','我一直以为冰原上最响的是风。直到今天关掉头盔里的通信器，才听见很远的冰层也在轻轻作响。\n\n下午我们顺河走，走到地图上最后一条等高线。太阳没有升起，河却先亮了。',['ice']],
    [2,'浮岛实验','一次关于失重的想象。让岛屿停在半空，让水仍然记得往下流。画面的角落里留了一个小小的人，给这片森林当作尺子。',['green','ice']],
    [2,'赤沙与冰原','同一个旅人，两种截然不同的光。荒漠里，一座方碑遮住夕阳。冰原上，一圈星环照亮了回程的路。',['dune','ice']],
    [3,'KIRITOO','我用一间小小的冰屋，收藏那些还没去过的远方。\n\n这里有想象中的风景、写给旅途的短笺，还有一些光影实验。每一块冰砖，通向一段不同的故事。',['dune','ice']]
  ].map(([category,title,body,photos],i) => ({
    id:'sample-'+i, category, title, body, media:photos.map(photo), link:'', updated:7-i
  })).filter(row=>row.id!=='sample-1');
  const dnf=row=>row?.media?.[0]?.url===poster.url;

  const categoryOf = n => Number.isInteger(n) && labels[n] ? n : 0;
  let databaseChanged=false;
  let records=seed, db=null, loaded=false, group=0, current=null, mode='read', busy=false;
  let draft=null, selectedMedia=0, active=false, previousFocus, focusBeforeOverlay;
  const rows = i => records.filter(row=>row.category===i);
  const summary = i => {
    const list = rows(categoryOf(i));
    return {title:dnf(list[0])&&list[0].id==='sample-0'&&list[0].updated===7?'每日名望实时更新':list[0]?.title || '暂无内容', count:list.length};
  };
  const emit = (event,detail) => window.dispatchEvent(new CustomEvent(event,{detail}));
  const icon = key => {
    const shapes={
      chart:'<path d="M3 20V10h5v10m0 0V4h7v16m0 0v-7h6v7H3Z"/>',
      close:'<path d="M5 5l14 14M19 5 5 19"/>',
      edit:'<path d="M4 16 16 4a2.83 2.83 0 0 1 4 4L8 20l-5 1zM14 6l4 4"/>',
      plus:'<path d="M12 4v16M4 12h16"/>',
      open:'<path d="M4 10V4h6m4 0h6v6M4 14v6h6m4 0h6v-6"/>',
      page:'<path d="M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1ZM8 9h8M8 13h6"/>',
      film:'<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M10 9v6l5-3z"/>',
      photo:'<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M4 17l6-6 5 5 3-3 3 3"/><circle cx="15" cy="9" r="1.2"/>'
    };
    return '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.6">'+shapes[key]+'</svg>';
  };
  const el = (tag,cls,text) => {
    const element=document.createElement(tag);
    if(cls)element.className='fc-'+cls;
    if(text!=null)element.textContent=text;
    return element;
  };
  const button=(text,fn,cls='btn',symbol='')=>{
    const b=el('button',cls); b.type='button';
    if(symbol)b.innerHTML=icon(symbol);
    if(text)b.append(document.createTextNode(text));
    b.addEventListener('click',fn);return b;
  };
  const closeButton=(label,fn)=>{
    const b=button('',fn,'close','close');b.setAttribute('aria-label',label);return b;
  };
  const dialog=el('dialog','modal');
  dialog.setAttribute('aria-label','KIRITOO 收藏室');
  const surface=el('div','surface'),overlay=el('div','overlay');
  dialog.append(surface,overlay);overlay.hidden=true;
  (document.body||document.documentElement).append(dialog);
  const urls=new Map();
  function src(asset) {
    if(asset.url)return asset.url;
    if(!urls.has(asset.file))urls.set(asset.file,URL.createObjectURL(asset.file));
    return urls.get(asset.file);
  }
  function clean() {
    window.AsuFame?.dispose?.();
    dialog.querySelectorAll('video').forEach(v=>v.pause());
    urls.forEach(url=>URL.revokeObjectURL(url));urls.clear();
  }
  const video=a=>a.type.startsWith('video/');
  function preview(asset,title,thumb=false) {
    if(!asset||thumb&&video(asset)) {
      const placeholder=el('span','placeholder');placeholder.innerHTML=icon(asset?'film':'page');return placeholder;
    }
    const file=el(video(asset)?'video':'img','media');
    if(video(asset)){file.controls=true;file.preload='metadata';file.playsInline=true;file.setAttribute('aria-label',title);}
    else {file.alt=thumb?'':title;file.decoding='async';if(thumb)file.loading='lazy';}
    file.onerror=()=>{file.replaceWith(el('span','badfile',thumb?'—':'浏览器无法显示此文件'))};
    file.src=src(asset);return file;
  }
  function safeLink(v){
    try{const u=new URL(v);return /^https?:$/.test(u.protocol)?u.href:''}catch{return ''}
  }

  // IDB contains the complete local edition, including an intentionally empty category.
  function init() {
    const finish=(connection,items)=>{
      if(loaded){connection?.close();return;}
      db=connection;loaded=true;
      if(items){
        // Upgrade only bundled placeholders. Existing articles, custom covers
        // and intentional deletions stay local to this browser.
        items=items.filter(r=>!(r.id==='sample-1'&&r.updated===6&&r.category===0&&r.title==='极光落进湖里'))
          .map(r=>{
            if(r.id==='sample-0'&&r.updated===7&&r.category===0&&r.media?.[0]?.url!==poster.url)return seed[0];
            // A user may have edited the copy while keeping the bundled art.
            const oldArt=m=>!m.file&&['img/blade-dancer.jpg','img/blade-dancer-white.jpg'].includes(m.url);
            if(r.media?.some(oldArt))return {...r,media:r.media.map(m=>oldArt(m)?{...m,url:poster.url}:m)};
            if(r.id==='sample-6'&&r.updated===1&&r.category===3&&['冰境收藏室','ASU'].includes(r.title))return {...r,title:'KIRITOO'};
            return r;
          });
        // Old copies of the unedited profile used the dune on the crystal
        // only. Show the cover first and keep the original image accessible.
        // Do not write to the library or touch an edited record.
        records=items.map(r=>r.id==='sample-6'&&r.updated===1&&r.category===3&&
          r.media.length===1&&r.media[0].url==='img/ice.jpg'
          ?{...r,media:[photo('dune'),...r.media]}:r).sort((a,b)=>b.updated-a.updated);
      }
      emit('floechange');
      if(active&&mode!=='edit')render();
    };
    try{
      const open=indexedDB.open('floe-ice-library-1',1);
      open.onupgradeneeded=()=>{
        const store=open.result.createObjectStore('articles',{keyPath:'id'});
        seed.forEach(r=>store.add(r));
      };
      open.onerror=open.onblocked=()=>finish(null);
      open.onsuccess=()=>{
        const connection=open.result;
        connection.onversionchange=()=>{databaseChanged=true;connection.close();db=null;if(active&&mode!=='edit')render()};
        const req=connection.transaction('articles').objectStore('articles').getAll();
        req.onerror=()=>{connection.close();finish(null)};
        req.onsuccess=()=>finish(connection,req.result);
      };
    } catch {finish(null)}
  }
  async function persist(record,remove=false) {
    if(databaseChanged)throw new Error('versionchange');
    if(db)await new Promise((resolve,reject)=>{
      const tx=db.transaction('articles','readwrite'),store=tx.objectStore('articles');
      tx.oncomplete=resolve;
      tx.onabort=()=>reject(tx.error);
      if(remove)store.delete(record.id);else store.put(record);
    });
    records=records.filter(r=>r.id!==record.id);
    if(!remove)records.unshift(record);
    emit('floechange');
  }
  const saveError=e=>e?.message==='versionchange'?'本机存储已更新。请复制保留未保存的文字，刷新后重新编辑。':e?.name==='QuotaExceededError'?'本机存储空间不足，请换用较小的文件。':'写入失败，原有内容已保留。请检查浏览器的存储权限。';
  const locationNote=()=>db?'仅保存在当前浏览器，清除网站数据会移除改动。':'本机存储不可用，本次改动仅供临时预览。';
  function hideOverlay(){
    overlay.querySelectorAll('video').forEach(v=>v.pause());
    overlay.hidden=true;overlay.replaceChildren();surface.inert=false;
    if(focusBeforeOverlay?.isConnected)focusBeforeOverlay.focus({preventScroll:true});
    focusBeforeOverlay=null;
  }
  function showOverlay(content,type){
    if(overlay.hidden)focusBeforeOverlay=document.activeElement;
    surface.inert=true;overlay.hidden=false;overlay.className='fc-overlay fc-'+type;
    overlay.replaceChildren(content);overlay.querySelector('button')?.focus({preventScroll:true});
  }
  function ask(title,note,action,callback) {
    const box=el('section','confirm'),buttons=el('div','actions'),error=el('div','error');
    error.setAttribute('role','alert');
    const retry=button(action,async()=>{
      if(busy)return;
      busy=true;retry.disabled=cancel.disabled=true;
      try{await callback();if(!overlay.hidden)hideOverlay()}
      catch(e){error.textContent=saveError(e)}
      finally{retry.disabled=cancel.disabled=busy=false;}
    },'danger');
    const cancel=button('取消',hideOverlay);
    buttons.append(cancel,retry);box.append(el('h3',null,title),el('p',null,note),error,buttons);
    showOverlay(box,'ask');
  }
  function requestClose(){
    if(busy)return;
    if(!overlay.hidden){hideOverlay();return}
    if(mode==='edit'&&draft?.dirty){ask('放弃这次修改？','未保存的内容会丢失。','放弃修改',finishClose);return}
    if(mode==='read'&&dialog.classList.contains('fc-trip')&&dialog.open){
      if(!dialog.classList.contains('fc-return')){
        // Keep the exact glyphs on screen if Close interrupts a new note.
        cancelAnimationFrame(readerRAF);readerRAF=0;
        dialog.classList.add('fc-return');
        surface.inert=true;
        dialog.querySelectorAll('video').forEach(v=>v.pause());
        window.Floe.leave(finishClose);
      }
      return;
    }
    finishClose();
  }
  function finishClose(){
    if(!active)return;
    endScan();active=false;draft=null;hideOverlay();clean();surface.replaceChildren();
    if(dialog.open)dialog.close();
    dialog.classList.remove('fc-trip','fc-return');
    dialog.removeAttribute('style');
    surface.inert=false;
    document.documentElement.classList.remove('fc-lock');
    emit('floedialog',{open:false});
    if(previousFocus?.isConnected)previousFocus.focus({preventScroll:true});
  }
  dialog.addEventListener('cancel',e=>{e.preventDefault();requestClose()});
  dialog.addEventListener('close',()=>{if(!dialog.open)finishClose()});
  let backdropDown=false;
  dialog.addEventListener('pointerdown',e=>{backdropDown=e.target===dialog||e.target===overlay});
  dialog.addEventListener('click',e=>{if(backdropDown&&(e.target===overlay||e.target===dialog&&!surface.inert))requestClose();backdropDown=false});
  dialog.addEventListener('keydown',e=>{
    e.stopPropagation();
    if(overlay.hidden||!overlay.classList.contains('fc-viewer')||e.target.tagName==='VIDEO')return;
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      e.preventDefault();fullMedia(current,e.key==='ArrowRight'?1:-1);
    }
  });
  for(const event of ['wheel','pointerdown','pointermove','pointerup','touchstart','touchmove','touchend'])dialog.addEventListener(event,e=>e.stopPropagation(),{passive:true});
  function open(i=0,admin=false,through=false){
    if(busy||active&&mode==='edit')return;
    group=categoryOf(i);mode=admin?'manage':'read';current=null;selectedMedia=0;
    if(!active){
      previousFocus=document.activeElement;active=true;
      dialog.classList.toggle('fc-trip',through);
      document.documentElement.classList.add('fc-lock');
      emit('floedialog',{open:true});
    }
    render();
    if(through)surface.inert=true;
    if(!dialog.open)dialog.showModal();
    if(!through)surface.querySelector('.fc-tab[aria-pressed="true"]')?.focus({preventScroll:true});
  }
  function mediaControls(record,action){
    const controls=el('div','pagination');
    if(record.media.length>1){
      controls.append(button('上一张',()=>action(-1),'page'),el('span',null,(selectedMedia+1)+' / '+record.media.length),button('下一张',()=>action(1),'page'));
    }
    return controls;
  }
  function fullMedia(record,delta=0){
    dialog.querySelectorAll('video').forEach(v=>v.pause());
    const n=record.media.length;
    if(delta&&n<2)return;
    selectedMedia=(n+selectedMedia+delta)%n;
    const view=el('div','view'),footer=el('div','viewfoot');
    const close=closeButton('关闭大图',hideOverlay);
    const art=dnf(record)&&mode==='read'&&!selectedMedia?window.AsuFame.poster():null;
    const title=art?.title||record.title;
    footer.append(el('span',null,title),mediaControls(record,step=>fullMedia(record,step)));
    const image=preview(art?{url:art.full,type:art.type}:record.media[selectedMedia],title);
    if(art)image.dataset.role=art.id;
    view.append(close,image,footer);
    showOverlay(view,'viewer');
    const hero=surface.querySelector('.fc-hero');
    if(hero&&delta)renderHero(hero,record);
    const stage=surface.querySelector('.fc-stage');
    if(stage&&delta)stageMedia(stage,record);
  }
  function renderHero(hero,record){
    hero.replaceChildren();
    const asset=record.media[selectedMedia],image=preview(asset,record.title);
    if(video(asset))hero.append(image);
    else{
      const zoom=button('',()=>fullMedia(record),'zoom');
      zoom.setAttribute('aria-label','查看大图');zoom.append(image);
      const badge=el('span','expand');badge.innerHTML=icon('open');zoom.append(badge);hero.append(zoom);
    }
    if(record.media.length>1){
      hero.append(mediaControls(record,step=>{
        selectedMedia=(selectedMedia+record.media.length+step)%record.media.length;
        renderHero(hero,record);
        hero.querySelectorAll('.fc-page')[step<0?0:1]?.focus({preventScroll:true});
      }));
    }
  }
  function readArticle(record){
    const article=el('article','article');
    if(record.media.length){const hero=el('div','hero');renderHero(hero,record);article.append(hero)}
    article.append(caption(record));return article;
  }
  function caption(record){
    const copy=el('div','copy');
    copy.append(el('h2',null,record.title),el('p',null,record.body));
    if(safeLink(record.link)){
      const link=el('a','link','打开相关链接');
      link.target='_blank';link.rel='noopener noreferrer';link.href=safeLink(record.link);
      copy.append(link);
    }
    return copy;
  }
  // Keep the media and reading controls mounted for the entire round trip.
  // The camera clock also drives the reading layers, including interruptions.
  const names=['DNF','JOURNAL','PROJECTS','PROFILE'];
  const reduce=matchMedia('(prefers-reduced-motion:reduce)');
  const segments=typeof Intl.Segmenter==='function'?new Intl.Segmenter('zh',{granularity:'grapheme'}):null;
  const cap=n=>Math.max(0,Math.min(1,n));
  let readerScan=null,readerRAF=0;

  // A glyph never determines its own width during the sweep. The unmodified
  // text sets the line breaks. Only its aria-hidden optical layer changes.
  function prepareScan(book){
    const cells=[],originals=[];
    for(const selector of ['.fc-code','.fc-no','h2','p']){
      const node=book.querySelector(selector),text=node?.textContent;
      if(!text)continue;
      originals.push([node,text]);
      const fragment=document.createDocumentFragment();
      const run=segments?segments.segment(text):Array.from(text);
      const start=cells.length;
      let used=0;
      for(const part of run){
        if(cells.length>=360){
          const tail=el('span','tail',text.slice(used));
          fragment.append(tail);break;
        }
        const letter=segments?part.segment:part;
        used+=letter.length;
        if(!letter.trim()){fragment.append(letter);continue}
        const glyph=el('span','glyph',letter),ghost=el('span','ghost');
        ghost.setAttribute('aria-hidden','true');
        glyph.append(ghost);fragment.append(glyph);
        const seed=(Math.imul(5051+cells.length,2654435761)^Math.imul(letter.codePointAt(0),1597334677))>>>0;
        const wide=letter.codePointAt(0)>255;
        cells.push({glyph,ghost,seed,wide,slot:0,resolved:false});
      }
      // The two fronts are independent: faint type races ahead of the
      // slower, legible wave. Newlines keep their original spacing.
      const length=Math.max(1,cells.length-start);
      const [a,b]=selector==='.fc-code'?[0,.09]:selector==='.fc-no'?[.09,.12]:
        selector==='h2'?[.13,.32]:[.32,.97];
      for(let k=0;k<length&&start+k<cells.length;k++)cells[start+k].slot=a+(b-a)*k/length;
      node.replaceChildren(fragment);
    }
    let finished=false;
    function finish(){
      if(finished)return;
      finished=true;
      for(const [node,text] of originals)node.textContent=text;
      book.classList.remove('fc-scanning');
    }
    function tick(x){
      if(finished)return;
      if(x>=1||reduce.matches){finish();return}
      const frame=Math.floor(x*16);
      for(let i=0;i<cells.length;i++){
        const c=cells[i];
        if(c.resolved)continue;
        const front=(x-.53*c.slot)*9;
        if(front<0)break;
        const fixed=cap((x-.128-.745*c.slot)/.108);
        if(fixed===1){
          c.glyph.classList.add('fc-set');c.ghost.remove();c.resolved=true;
          continue;
        }
        if(c.step!==frame&&fixed<.38){
          const alphabet=c.wide?'冫丷彡亻宀冂扌艹冖水彳又氵工凵月山川十田口乂木人弋日井千二大卜乙片爫':'*1P4K7QXW+3Az9Gn:5MF';
          const j=(c.seed+Math.imul(frame,1+((c.seed>>>21)%11)))>>>0;
          c.ghost.textContent=alphabet[j%alphabet.length];
          c.step=frame;
        }
        if(fixed>0)c.glyph.style.setProperty('--ink',cap((fixed-.26)*1.48).toFixed(2));
        const fade=cap(front)*(.41+.24*cap(x*5-c.slot))*(1-cap(1.85*fixed));
        c.ghost.style.opacity=fade.toFixed(2);
      }
    }
    book.classList.add('fc-scanning');
    return {finish,tick};
  }
  function endScan(){
    cancelAnimationFrame(readerRAF);readerRAF=0;
    readerScan?.finish();readerScan=null;
  }
  function scan(book){
    if(reduce.matches)return;
    const trip=window.Floe?.pass;
    if(!trip&&!dialog.open)return;
    const animation=readerScan=prepareScan(book);
    if(trip&&trip.p<.55)return;
    // A new article has no camera move. Use a shorter local sweep.
    const start=performance.now();
    function advance(now){
      if(animation!==readerScan||!book.isConnected)return;
      const x=cap((now-start)/650);
      animation.tick(x);
      if(x<1)readerRAF=requestAnimationFrame(advance);
      else {readerScan=null;readerRAF=0;}
    }
    readerRAF=requestAnimationFrame(advance);
  }
  function paint(p,curve,out){
    const set=(key,n)=>dialog.style.setProperty('--'+key,n);
    const leaving=dialog.classList.contains('fc-return');
    if(out!=null){
      // Respect partial entry opacity. Never complete a half-read title on exit.
      set('tools',curve(.545,.745,p)*(1-curve(0,.078,out)));
      set('film',curve(.788,.995,p)*(1-curve(0,.115,out)));
      set('words',curve(.615,.86,p)*(1-curve(0,.11,out)));
      set('cover',1-curve(.014,.20,out));
      set('print',1-curve(.008,.143,out));
      return;
    }
    set('cover',curve(.46,.62,p));
    set('tools',curve(.545,.745,p));
    set('title',curve(.526,.625,p));
    set('words',curve(.615,.86,p));
    set('film',curve(.788,.995,p));
    if(readerScan&&!leaving&&!readerRAF&&p>.538){
      const x=cap((p-.538)/.462);
      readerScan.tick(x);
      if(x===1)readerScan=null;
    }
    const locked=p<.674||leaving;
    if(overlay.hidden&&surface.inert!==locked)surface.inert=locked;
  }
  let frameID=0;
  function stageMedia(stage,record,initial=false){
    const asset=record.media[selectedMedia];
    const isVideo=asset&&video(asset);
    const ticket=String(++frameID);
    const reader=stage.parentElement;
    reader.classList.toggle('fc-movie',!!isVideo);
    stage.querySelector('video')?.pause();
    stage.dataset.frame=ticket;
    const old=stage.querySelector('img:last-child');
    if(!asset||isVideo){
      stage.replaceChildren();
      if(isVideo)stage.append(preview(asset,record.title));
    }else{
      const gallery=dnf(record)&&!selectedMedia;
      const art=gallery?window.AsuFame.poster():null;
      const initialArt=gallery&&!art?{url:'records/covers/R01.webp?art=19',type:'image/webp'}:asset;
      const picture=preview(art||initialArt,art?.title||record.title);
      if(gallery)picture.dataset.role=art?.id||'R01';
      picture.classList.add('fc-landscape');
      const index=group, cover=record===rows(group)[0]&&asset===window.FloeContent.getCover(group);
      if(window.Floe?.pass){
        const show=()=>{
          if(stage.isConnected&&stage.dataset.frame===ticket&&dialog.open)
            emit('floeplate',{photo:picture,index,cover});
        };
        if(picture.complete&&picture.naturalWidth)queueMicrotask(show);
        else picture.addEventListener('load',show,{once:true});
      }
      if(gallery){
        const frame=document.createElement('div');
        frame.className='ar-window';frame.append(picture);
        stage.replaceChildren(frame);
      }else if(initial)stage.append(picture);
      else{
        const swap=()=>{
          if(!stage.isConnected||stage.dataset.frame!==ticket)return;
          stage.replaceChildren(picture);
          if(!matchMedia('(prefers-reduced-motion:reduce)').matches){
            if(old){
              stage.prepend(old);
              old.animate([{opacity:1},{opacity:0}],{duration:500}).onfinish=()=>old.remove();
            }
            picture.animate([{opacity:0},{opacity:1}],{duration:460});
          }
        };
        picture.decode().then(swap,()=>{if(stage.isConnected&&stage.dataset.frame===ticket)stage.replaceChildren(picture)});
      }
    }
    const controls=reader.querySelector('.fc-controls');
    controls.replaceChildren();
    if(record.media.length>1){
      const pager=mediaControls(record,step=>{
        selectedMedia=(selectedMedia+record.media.length+step)%record.media.length;
        stageMedia(stage,record);
        controls.querySelectorAll('.fc-page')[step<0?0:1]?.focus({preventScroll:true});
      });
      pager.querySelectorAll('.fc-page').forEach((b,i)=>{
        b.setAttribute('aria-label',b.textContent);
        b.innerHTML='<svg viewBox="0 0 28 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M2 8h24m-7-6 7 6-7 6"/></svg>';
        if(i===0)b.style.rotate='180deg';
      });
      controls.append(pager);
    }
    if(dnf(record))controls.append(button('名望排行',()=>window.AsuFame.show(showOverlay,hideOverlay),'full rank','chart'));
    if(asset&&!isVideo){
      const gallery=dnf(record)&&!selectedMedia;
      const label=gallery?window.AsuFame.poster()?.label||'剑帝海报':'查看大图';
      controls.append(button(label,()=>fullMedia(record),gallery?'full ar-poster':'full','open'));
    }
  }
  function reader(list){
    const book=el('div','reader'),stage=el('div','stage'),article=el('article','article');
    const controls=el('div','controls'),story=el('div','story');
    book.classList.toggle('asu-dnf',dnf(current));
    const line=el('div','kicker'),code=el('span','code',names[group]);
    line.setAttribute('aria-hidden','true');
    line.append(el('i'),code,el('span','no',String(list.indexOf(current)+1).padStart(2,'0')));
    const copy=caption(current);
    story.append(line,copy);
    if(dnf(current)){
      line.querySelector('.fc-no').hidden=true;
      const paper=el('div','paper');
      paper.append(line,copy,window.AsuFame.summary(controls,line,showOverlay,hideOverlay,stage));
      story.append(paper);
    }else story.append(controls);
    article.append(story);
    book.append(stage,article);
    stageMedia(stage,current,true);
    if(list.length>1)book.append(itemList(list));
    return book;
  }
  function itemList(list){
    const sidebar=el('nav','list');sidebar.setAttribute('aria-label',labels[group]+'内容');
    list.forEach(record=>{
      const b=button('',()=>select(record),'item');
      b.setAttribute('aria-current',String(record===current));
      b.append(preview(record.media[0],record.title,true),el('span','caption',record.title));sidebar.append(b);
    });
    return sidebar;
  }
  function select(record){
    selectedMedia=0;current=record;render();
    surface.querySelector('.fc-item[aria-current="true"]')?.focus({preventScroll:true});
  }
  function header(){
    const top=el('header','top'),tabs=el('nav','tabs');
    tabs.setAttribute('aria-label','选择栏目');
    labels.forEach((label,i)=>{
      const b=button(label,()=>{current=null;group=i;selectedMedia=0;render();surface.querySelectorAll('.fc-tab')[i].focus({preventScroll:true})},'tab');
      b.setAttribute('aria-pressed',String(i===group));tabs.append(b);
    });
    const modeButton=button(mode==='read'?'管理':'预览',()=>{
      mode=mode==='read'?'manage':'read';render();
      surface.querySelector('.fc-mode')?.focus({preventScroll:true});
    },'mode',mode==='read'?'edit':'page');
    const close=closeButton('关闭栏目',requestClose);
    if(mode==='read'){
      const logo=document.querySelector('#bar .brand').cloneNode(true);
      logo.setAttribute('aria-label','返回原场景');
      logo.addEventListener('click',requestClose);
      top.append(logo);
      modeButton.setAttribute('aria-label','管理');modeButton.title='内容管理';
      modeButton.lastChild.remove();
      close.append(el('span',null,'关闭'));
    }
    top.append(tabs,modeButton,close);return top;
  }
  function removeItem(record){
    ask('删除这条内容？','《'+record.title+'》及其附件将从当前浏览器移除。','确认删除',async()=>{
      await persist(record,true);current=null;selectedMedia=0;render();
    });
  }
  function render(){
    endScan();
    const prior=dialog.open&&mode==='read'?surface.querySelector('.fc-stage .fc-landscape:last-child'):null;
    hideOverlay();clean();surface.replaceChildren();
    const managing=mode==='manage';
    const list=rows(group);
    if(!current||!list.includes(current)){current=list[0];selectedMedia=0}
    dialog.dataset.mode=mode;surface.append(header());
    if(!loaded){surface.append(el('div','empty','正在读取收藏…'));return}
    if(managing){
      const bar=el('div','manage'),actions=el('div','actions');
      if(group!==3)actions.append(button('新增内容',()=>edit(null),'solid','plus'));
      if(current){
        actions.append(button('编辑',()=>edit(current),'btn','edit'));
        if(group!==3)actions.append(button('删除',()=>removeItem(current),'quiet'));
      }
      bar.append(el('span',null,locationNote()),actions);surface.append(bar);
    }
    if(!current){surface.append(el('div','empty','这个栏目还没有内容。'));return}
    if(!managing){
      const next=reader(list);
      surface.append(next);
      scan(next);
      if(prior&&!matchMedia('(prefers-reduced-motion:reduce)').matches){
        const image=next.querySelector('.fc-landscape');
        if(image){
          prior.alt='';image.before(prior);
          image.animate([{opacity:0},{opacity:1}],{duration:480,easing:'ease-out'}).onfinish=()=>prior.remove();
        }

      }
    }else{
      const page=el('div','pagegrid');
      if(list.length>1)page.append(itemList(list));
      else page.classList.add('fc-single');
      page.append(readArticle(current));surface.append(page);
    }
    if(dialog.open){
      const sidebar=surface.querySelector('.fc-list'),activeItem=sidebar?.querySelector('[aria-current=true]');
      if(activeItem){
        const s=sidebar.getBoundingClientRect(),b=activeItem.getBoundingClientRect();
        if(b.bottom>s.bottom)sidebar.scrollTop+=b.bottom-s.bottom+12;
        if(b.right>s.right)sidebar.scrollLeft+=b.right-s.right+12;
      }
    }
  }
  function edit(record){
    mode='edit';dialog.dataset.mode=mode;clean();surface.replaceChildren();
    draft={media:record?[...record.media]:[],dirty:false};
    const head=el('header','top'),panel=el('div','editor'),form=el('form','form');
    const fields=el('div','fields'),footer=el('div','formfoot'),error=el('div','error');
    const leave=()=>{
      if(busy)return;
      const back=()=>{draft=null;mode='manage';render();surface.querySelector('.fc-mode')?.focus({preventScroll:true})};
      if(draft.dirty)ask('放弃本次编辑？','未保存的内容会丢失。','放弃修改',back);else back();
    };
    head.append(el('h2',null,(record?'编辑':'新增')+'内容'),closeButton('返回内容管理',leave));
    const addField=(input,label,where=form)=>{
      const wrap=el('label','field');wrap.append(el('span',null,label),input);where.append(wrap);return input;
    };
    const cat=addField(el('select'), '栏目',fields);
    labels.forEach((label,i)=>{
      if((i===3)!==(group===3))return;
      const opt=el('option',null,label);opt.value=i;cat.append(opt);
    });
    cat.value=group;cat.disabled=group===3;
    const title=addField(el('input'),'标题',fields);
    title.value=record?.title||'';title.required=true;title.placeholder='给这条内容起个名字';
    form.append(fields);
    const body=addField(el('textarea'),'正文');
    body.value=record?.body||'';body.rows=4;body.placeholder='写下这段故事…';
    const link=addField(el('input'),'相关链接（选填）');
    link.value=record?.link||'';link.placeholder='https://';link.type='url';link.inputMode='url';
    const upload=el('input');upload.type='file';upload.accept='image/*,video/*';upload.multiple=true;
    addField(upload,'照片或视频（可多选）');
    const thumbnails=el('div','uploads');
    const repaint=()=>{
      thumbnails.replaceChildren();thumbnails.hidden=!draft.media.length;
      draft.media.forEach((a,n)=>{
        const wrap=el('div','attachment');
        const name=a.file?.name||(video(a)?'视频':'照片')+' '+(n+1);
        const remove=closeButton('移除'+name,()=>{
          draft.media.splice(n,1);draft.dirty=true;repaint();
        });
        wrap.append(preview(a,name,true),el('span','filename',name),remove);thumbnails.append(wrap);
      });
    };
    repaint();
    upload.onchange=()=>{
      error.textContent='';
      for(const file of upload.files){
        if(!/^(?:image|video)\//i.test(file.type)||!file.size){error.textContent='已跳过无法读取的文件，请选择有效的照片或视频。';continue}
        draft.media.push({type:file.type,file});draft.dirty=true;
      }
      upload.value='';repaint();
    };
    form.addEventListener('input',()=>{draft.dirty=true;error.textContent=''});
    error.setAttribute('role','alert');
    const cancel=button('取消',leave),submit=button(db?'保存内容':'临时预览',commit,'solid');
    async function commit(){
      if(busy)return;
      error.textContent='';
      if(!title.value.trim()){error.textContent='请填写标题。';title.focus();return}
      if(link.value.trim()&&!safeLink(link.value.trim())){error.textContent='请输入以 https:// 或 http:// 开头的网址。';link.focus();return}
      if(!body.value.trim()&&!draft.media.length&&!link.value.trim()){
        error.textContent='请添加正文、照片、视频或链接。';body.focus();return;
      }
      const entry={
        category:Number(cat.value),title:title.value.trim(),body:body.value.trim(),link:link.value.trim(),
        id:record?.id||globalThis.crypto?.randomUUID?.()||'post-'+Date.now()+'-'+Math.random(),
        updated:Date.now(),media:draft.media.slice()
      };
      busy=true;submit.disabled=cancel.disabled=true;form.inert=true;
      const originalLabel=submit.textContent;submit.textContent='正在保存…';
      try{
        await persist(entry);group=entry.category;current=entry;selectedMedia=0;
        draft=null;mode='manage';render();surface.querySelector('.fc-mode')?.focus({preventScroll:true});
      }catch(e){
        error.textContent=saveError(e);form.inert=false;submit.disabled=cancel.disabled=false;submit.textContent=originalLabel;
      }finally{busy=false}
    }
    form.onsubmit=e=>{e.preventDefault();commit()};
    footer.append(cancel,submit);form.append(thumbnails,el('p','hint',locationNote()),error,footer);panel.append(form);
    surface.append(head,panel);title.focus({preventScroll:true});
  }
  window.FloeContent={posterURL:poster.url,paint,get covered(){return mode!=='read'||!overlay.hidden||dnf(current)},open:(i,through=false)=>open(i,false,through),manage:(i=0)=>open(i,true),close:requestClose,getSummary:summary,getCover:i=>rows(i)[0]?.media?.find(a=>a.type.startsWith("image/"))};
  init();
})();
