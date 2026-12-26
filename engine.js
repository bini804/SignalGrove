'use strict';
function parse(source) {
  const words=source.trim().split(/[\s,]+/).filter(Boolean);
  if (!words.length||words.length>1000) throw Error('Enter 1–1,000 readings.');
  return words.map((s,i)=>{
    const n=Number(s);
    if(!Number.isFinite(n)||Math.abs(n)>1e6) throw Error('Invalid or oversized reading '+(i+1)+'.');
    return n;
  });
}
function median(values) {
  const sorted=values.slice().sort((a,b)=>a-b);
  const mid=Math.floor(values.length/2);
  return sorted.length%2?sorted[mid]:(sorted[mid-1]+sorted[mid])/2;
}

function baseline(history,method,floor) {
  if(method==='mad') {
    const center=median(history);
    const mad=median(history.map(x=>Math.abs(x-center)));
    return {center,spread:Math.max(floor,1.4826*mad)};
  }
  const center=history.reduce((s,x)=>s+x,0)/history.length;
  const variance=history.reduce((s,x)=>s+(x-center)**2,0)/history.length;
  return {center,spread:Math.max(floor,Math.sqrt(variance))};
}

// Only earlier observations contribute to the current threshold.
function scan(values,windowSize,factor,floor,method) {
  if (!Number.isInteger(windowSize)||windowSize<5||windowSize>40||values.length<=windowSize)
    throw Error('Use a window of 5–40 with at least one later reading.');
  if (!(factor>=1&&factor<=6&&floor>=0.001&&floor<=1e6)||!['mad','sd'].includes(method))
    throw Error('Choose a valid method, threshold and positive minimum spread.');
  const points=values.map((value,i)=>{
    if(i<windowSize) return {i,value,warmup:true};
    const {center,spread}=baseline(values.slice(i-windowSize,i),method,floor);
    const score=(value-center)/spread;
    return {i,value,center,spread,score,lower:center-factor*spread,upper:center+factor*spread,
      alert:Math.abs(score)>factor};
  });
  const flags=points.filter(p=>p.alert).map(p=>p.i);
  return {windowSize,factor,floor,method,points,flags};
}
function compare(values,windowSize,factor,floor) {
  const mad=scan(values,windowSize,factor,floor,'mad');
  const sd=scan(values,windowSize,factor,floor,'sd');
  const other=new Set(sd.flags);
  return {mad,sd,both:mad.flags.filter(i=>other.has(i))};
}
if(typeof module!=='undefined') module.exports={parse,median,baseline,scan,compare};
