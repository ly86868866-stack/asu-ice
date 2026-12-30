/* Missing dates break the line. Each gain uses that character's last
   recorded value, even when there are gaps between observations. */
(()=>{
  const finite=Number.isFinite
  const format=n=>finite(n)?n.toLocaleString('en-US'):'—'
  const gain=n=>n>0?'+'+format(n):format(n)
  const day=(dates,i)=>dates[i].slice(5).replace('-','/')
  const shortDate=(date,asOf)=>date.slice(date.slice(0,4)===asOf.slice(0,4)?5:0).replaceAll('-','/')
  function comparisons(dates,values){
    let previous=-1
    return values.map((value,i)=>{
      if(!finite(value))return null
      const prior=previous
      previous=i
      return prior<0?null:{date:dates[prior],value:values[prior],delta:value-values[prior]}
    })
  }
  const differences=(dates,values)=>comparisons(dates,values).map(c=>c?.delta??null)
  const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n))
  const runs=points=>{
    const list=[]
    points.forEach((p,i)=>{
      if(!p)return
      if(!points[i-1])list.push([])
      list.at(-1).push(p)
    })
    return list
  }
  // Cubic Hermite interpolation with harmonic tangents. No peaks
  // between the observed values and flat stretches stay horizontal.
  function line(points){
    const slopes=points.slice(1).map(([x,y],i)=>(y-points[i][1])/(x-points[i][0]))
    const gradients=points.map((_,i)=>{
      const a=slopes[i-1],b=slopes[i]
      if(i===0)return b
      if(i===points.length-1)return a
      return a*b>0?2*a*b/(a+b):0
    })
    let d='M'+points[0].join(' ')
    for(let i=1;i<points.length;i++){
      const [x0,y0]=points[i-1],[x1,y1]=points[i],w=(x1-x0)/3
      d+=' C'+[x0+w,y0+w*gradients[i-1],x1-w,y1-w*gradients[i],x1,y1].join(' ')
    }
    return d
  }
  function spark(values){
    const a=values.filter(finite),lo=Math.min(...a),span=Math.max(1,Math.max(...a)-lo)
    const points=values.map((v,i)=>finite(v)?[2+90*i/Math.max(1,values.length-1),25-22*(v-lo)/span]:null)
    const paths=runs(points).map(s=>'<path d="'+line(s)+'"/>').join('')
    return '<svg viewBox="0 0 94 28" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true">'+paths+'</svg>'
  }
  function domain(values,bars){
    const v=values.filter(finite)
    if(bars||!v.length)v.push(0)
    let min=Math.min(...v),max=Math.max(...v)
    if(min===max){const margin=Math.max(1,Math.round(max*.025));max+=margin;min=Math.max(0,min-margin)}
    const step0=(max-min)/3,base=10**Math.floor(Math.log10(Math.max(1,step0)))
    const step=Math.max(1,Math.round(([1,1.5,2,2.5,3,4,5,6,8,10].find(n=>n*base>=step0)??10)*base))
    const lo=Math.floor(min/step)*step,hi=Math.ceil(max/step)*step
    return {lo,hi,step}
  }
  let serial=0
  function attach(box){
    const uid='fame'+(++serial),axis=document.createElement('div')
    const tip=document.createElement('div')
    const cursor=document.createElement('i')
    axis.className='ar-graph'
    tip.className='ar-tip'
    cursor.className='ar-cursor'
    tip.hidden=cursor.hidden=true
    box.append(axis,cursor,tip)
    box.setAttribute('role','slider')
    box.setAttribute('aria-valuemin','1')
    box.setAttribute('aria-orientation','horizontal')
    box.tabIndex=0
    let dates=[],data,mode=0,selected=-1,ticks=[],pointer=null,width=0,height=0
    function point(at,open){
      if(!data||!ticks.length)return
      selected=clamp(at,0,dates.length-1)
      const [x,y,v]=ticks[selected],label=shortDate(dates[selected],dates.at(-1))
      const comparison=data.changes[selected]
      const change=comparison?'较 '+shortDate(comparison.date,dates.at(-1))+' '+gain(comparison.delta):'首次记录'
      const value=!finite(data.row.values[selected])?'未记录':mode?change:format(v)+'\n'+change
      box.setAttribute('aria-valuenow',String(selected+1))
      box.setAttribute('aria-valuetext',label+' '+value.replace('\n','，'))
      tip.hidden=cursor.hidden=!open
      if(!open)return
      cursor.style.left=x+'px'
      cursor.style.setProperty('--at',y+'px')
      cursor.classList.toggle('ar-blank',!finite(v))
      tip.textContent=label+'  '+value
      tip.style.left=clamp(x-tip.offsetWidth/2,0,Math.max(0,width-tip.offsetWidth))+'px'
      const above=y-tip.offsetHeight-10
      tip.style.top=(above<0?y+10:above)+'px'
    }
    function plot(animate=false){
      if(!data||!box.isConnected)return
      const w=width=box.clientWidth,h=height=box.clientHeight
      if(w<90||h<50)return
      const values=mode?data.delta:data.row.values
      const {lo,hi,step}=domain(values,mode)
      const counts=dates.length
      const l=w<350?59:65,r=w-24,t=14,b=h-28
      const dx=(r-l)/Math.max(1,counts-1)
      const xy=i=>l+i*dx
      const yy=v=>t+(hi-v)*(b-t)/(hi-lo)
      const c=mode?'#08705f':'var(--glacier)'
      ticks=values.map((v,i)=>[xy(i),finite(v)?yy(v):(b+t)/2,v])
      let out='<defs><linearGradient id="'+uid+'area" x1="0" y1="0" x2="0" y2="1"><stop stop-color="'+c+'" stop-opacity=".35"/><stop offset="1" stop-color="var(--mist)" stop-opacity=".01"/></linearGradient>'
      out+='<linearGradient id="'+uid+'ink"><stop stop-color="var(--shade)"/><stop offset=".6" stop-color="var(--glacier)"/><stop offset="1" stop-color="var(--glacier)"/></linearGradient></defs>'
      for(let z=lo;z<=hi;z+=step){
        const y=yy(z)
        out+='<path d="M'+l+' '+y+'H'+r+'" stroke="var(--glacier)" stroke-opacity="'+(z===0?.43:.16)+'" stroke-dasharray="'+(z===0?'none':'3 4')+'"/><text text-anchor="start" x="0" y="'+(y+4)+'">'+format(z)+'</text>'
      }
      const stride=Math.max(1,Math.ceil((counts-1)/Math.max(1,Math.floor((r-l)/39))))
      ticks.forEach(([x,y,v],i)=>{
        if(i===0||i===counts-1||(i%stride===0&&counts-i-1>=stride*.65)){
          out+='<text text-anchor="middle" x="'+x+'" y="'+(h-5)+'"'+(finite(v)?'':' opacity=".6"')+'>'+day(dates,i)+'</text>'
        }
        if(!finite(v)&&dx>25)out+='<path d="M'+(x-4)+' '+(b-6)+'h8" stroke="#899eb2"/>'
      })
      if(!mode){
        const parts=runs(ticks.map(([x,y,v])=>finite(v)?[x,y]:null))
        for(const segment of parts){
          const d=line(segment)
          out+='<path fill="url(#'+uid+'area)" d="'+d+' L'+segment.at(-1)[0]+' '+b+' H'+segment[0][0]+'Z"/>'
          out+='<path d="'+d+'" fill="none" stroke="url(#'+uid+'ink)" stroke-width="2.6" stroke-linecap="round" class="ar-stroke"/>'
        }
        ticks.forEach(([x,y,v],i)=>{
          if(!finite(v))return
          if(i===counts-1){
            out+='<path d="M'+x+' '+y+' V'+b+'" stroke="var(--glacier)" stroke-opacity=".45"/><circle class="ar-orbit" cx="'+x+'" cy="'+y+'" r="9" fill="var(--glacier)" fill-opacity=".18" stroke="var(--glacier)" stroke-opacity=".56"/>'
          }
          if(dx>=12||i===counts-1)out+='<circle cx="'+x+'" cy="'+y+'" r="'+(i===counts-1?4.6:3.5)+'" fill="'+(i===counts-1?'#fff':'var(--paper)')+'" stroke="'+c+'" stroke-width="2.2"/>'
        })
      }else{
        const wide=clamp(dx*.45,2,34)
        ticks.forEach(([x,y,v])=>{
          if(!finite(v))return
          const hBar=Math.max(2,Math.abs(yy(0)-y))
          const rectY=Math.min(y,yy(0))-(v===0?1:0)
          out+='<rect x="'+(x-wide/2)+'" y="'+rectY+'" width="'+wide+'" height="'+hBar+'" fill="'+(v<0?'#c46585':'url(#'+uid+'area)')+'"/><path d="M'+(x-wide/2)+' '+y+'h'+wide+'" stroke="'+(v<0?'#a73755':c)+'" stroke-width="3"/>'
        })
      }
      axis.innerHTML='<svg aria-hidden="true" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'">'+out+'</svg>'
      point(selected<0?counts-1:selected,!tip.hidden)
      if(animate&&!matchMedia('(prefers-reduced-motion:reduce)').matches){
        const pass=window.Floe?.pass
        axis.animate([{clipPath:'inset(-6px 100% -6px -6px)',opacity:.34},{clipPath:'inset(-6px -6px -6px -6px)',opacity:1}],{duration:660,easing:'cubic-bezier(.21,.63,.34,1)',delay:pass?Math.max(0,(.76-pass.p)*1960):0,fill:'backwards'})
      }
    }
    function track(e){
      if(!ticks.length)return
      const x=e.clientX-box.getBoundingClientRect().left
      point(Math.round((x-ticks[0][0])/Math.max(1,ticks.at(-1)[0]-ticks[0][0])*(ticks.length-1)),true)
    }
    box.onpointerdown=e=>{pointer=e.pointerId;box.setPointerCapture?.(e.pointerId);track(e)}
    box.onpointermove=e=>{if(e.pointerType==='mouse'||pointer===e.pointerId)track(e)}
    box.onpointerleave=e=>{if(e.pointerType==='mouse'&&pointer==null)point(selected,false)}
    box.onpointerup=()=>{pointer=null}
    box.onpointercancel=()=>{pointer=null;point(selected,false)}
    box.onblur=()=>point(selected,false)
    box.onfocus=()=>{if(box.matches(':focus-visible'))point(selected,true)}
    box.onkeydown=e=>{
      const next={Home:0,End:dates.length-1,ArrowLeft:selected-1,ArrowRight:selected+1,ArrowUp:selected+1,ArrowDown:selected-1}[e.key]
      if(next!==undefined){e.preventDefault();e.stopPropagation();point(next,true)}
    }
    const ro=new ResizeObserver(()=>{if(box.isConnected&&(width!==box.clientWidth||height!==box.clientHeight))plot()})
    ro.observe(box)
    return {
      draw(row,days,bars){
        const changes=comparisons(days,row.values)
        data={row,changes,delta:changes.map(c=>c?.delta??null)}
        dates=days;mode=bars;selected=days.length-1
        tip.hidden=cursor.hidden=true
        box.setAttribute('aria-label',row.name+(bars?'较上次记录的名望增量':'名望走势')+'，按左右键查看记录')
        box.setAttribute('aria-valuemax',String(days.length))
        plot(true)
      },
      dispose(){ro.disconnect()}
    }
  }
  window.AsuChart={attach,spark,format,gain,differences,comparisons,shortDate}
})()
