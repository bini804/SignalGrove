'use strict';
const $ = id => document.getElementById(id);
const esc = value => String(value).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const percent = n => (100*n).toFixed(1)+'%';
let report;

function metrics(stats) {
  $('metrics').innerHTML = Object.entries(stats).map(([title,number]) =>
    '<div><small>'+esc(title)+'</small><strong>'+esc(number)+'</strong></div>').join('');
}
function run(action) {
  $('notice').textContent = '';
  try {
    report = action();
    $('save').disabled = false;
  } catch (error) {
    report = null;
    $('save').disabled = true;
    $('notice').textContent = error.message+' The last results remain on screen.';
  }
}
$('save').onclick = () => {
  if (!report) return;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));
  a.download = document.title+'.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href),2000);
};
function pending() {
  $('notice').textContent = 'Inputs changed. Run again to refresh the results.';
  $('save').disabled = true;
}

const example=Array.from({length:84},(_,i)=>Math.round(49+2*Math.sin(i*.7)+1.2*Math.cos(i*.31)+i*.055));
example[18]=70; example[21]=62; example[39]=31; example[59]=73; example[75]=35;
const fmt=n=>Number(n.toFixed(2)).toString();
const coord=(i,n)=>60+606*i/(n-1);
function inspect(r,index) {
  const p=r.points[index];
  $('cursor').setAttribute('transform','translate('+coord(index,r.points.length)+' 0)');
  $('detail').innerHTML='<div class="row"><b>Reading '+(index+1)+' · '+p.value+'</b><span class="badge">'+
    (p.warmup?'Warm-up':p.alert?'Alert':'In range')+'</span></div><p>'+
    (p.warmup?'Collecting a full history window.':'Expected '+fmt(p.lower)+' to '+fmt(p.upper)+
    ' · Center '+fmt(p.center)+' · Score '+fmt(p.score))+'</p>';
  for(const row of $('rows').querySelectorAll('tr[data-i]')) row.classList.toggle('active',+row.dataset.i===index);
}
function draw(r) {
  const points=r.points, valid=points.slice(r.windowSize);
  const values=points.map(p=>p.value);
  const low=Math.min(...values,...valid.map(p=>p.lower)),high=Math.max(...values,...valid.map(p=>p.upper));
  const pad=Math.max(1,(high-low)*.12), min=low-pad, max=high+pad;
  const x=p=>coord(p.i,points.length);
  const y=v=>266-241*(v-min)/(max-min);
  const path=(list,key)=>list.map(p=>x(p)+','+y(p[key])).join(' ');
  const band=path(valid,'upper')+' '+path(valid.slice().reverse(),'lower');
  const ticks=Array.from({length:5},(_,i)=>{
    const v=min+(max-min)*i/4;
    const k=Math.round((points.length-1)*i/4);
    return '<path d="M60 '+y(v)+'H666" stroke="#dce5e9"/><text x="54" y="'+(y(v)+5)+
      '" text-anchor="end">'+Number(v.toPrecision(3))+'</text><text x="'+coord(k,points.length)+
      '" y="290" text-anchor="middle">'+(k+1)+'</text>';
  }).join('');
  $('plot').innerHTML='<svg id="chart" viewBox="0 0 690 310" role="img" aria-label="Readings, rolling threshold band and anomalies" fill="#50637a" font-size="13">'+
    '<rect width="690" height="310" fill="#f6f9fb"/>'+ticks+
    '<polygon points="'+band+'" fill="#ace6d5" opacity=".8"/>'+
    '<polyline points="'+path(valid,'center')+'" stroke="#168875" stroke-dasharray="5 4" stroke-width="2" fill="none"/>'+
    '<polyline points="'+path(points,'value')+'" fill="none" stroke="#263f64" stroke-width="2.7" stroke-linejoin="round"/>'+
    '<path id="cursor" d="M0 18V267" stroke="#64748b" stroke-dasharray="3 4"/>'+
    valid.filter(p=>p.alert).map(p=>'<circle cx="'+x(p)+'" cy="'+y(p.value)+'" r="6" fill="#df531e" stroke="white" stroke-width="2"/>').join('')+'</svg>';
  $('chart').onclick=e=>{
    const q=$('chart').createSVGPoint();
    q.x=e.clientX;q.y=e.clientY;
    const u=q.matrixTransform($('chart').getScreenCTM().inverse()).x;
    inspect(r,Math.max(0,Math.min(points.length-1,Math.round((u-60)/606*(points.length-1)))));
  };
}
function refresh() {
  $('w').textContent=$('window').value;
  $('k').textContent=$('factor').value;
  run(()=>{
    const values=parse($('data').value);
    const result=compare(values,+$('window').value,+$('factor').value,+$('floor').value);
    result.selected=$('method').value;
    const r=result[result.selected], scored=values.length-r.windowSize;
    metrics({'Evaluated':scored,'Alerts':r.flags.length,'Alert rate':percent(r.flags.length/scored)});
    $('methodName').textContent=r.method==='mad'?'Rolling median':'Rolling mean';
    draw(r);
    $('rows').innerHTML=r.flags.length?'<table><tr><th>Index</th><th>Value</th><th>Expected</th><th>Score</th></tr>'+
      r.flags.map(i=>{
        const p=r.points[i];
        return '<tr data-i="'+i+'"><td><button>'+ (i+1)+'</button></td><td>'+p.value+'</td><td>'+fmt(p.lower)+' – '+fmt(p.upper)+'</td><td>'+fmt(p.score)+'</td></tr>';
      }).join('')+'</table>':'<p>No readings crossed this threshold.</p>';
    $('rows').onclick=e=>{ const row=e.target.closest('tr[data-i]'); if(row) inspect(r,+row.dataset.i); };
    $('comparison').textContent='Median and MAD flagged '+result.mad.flags.length+' readings. Mean and standard deviation flagged '+
      result.sd.flags.length+'. Both flagged '+result.both.length+'.';
    inspect(r,r.flags.length?r.flags[0]:r.windowSize);
    return result;
  });
}
$('window').oninput=$('factor').oninput=$('method').onchange=$('floor').onchange=$('go').onclick=refresh;
$('data').oninput=pending;
$('reset').onclick=()=>{
  $('data').value=example.join(', ');
  $('window').value=12; $('factor').value=3.5; $('floor').value=1; $('method').value='mad';
  refresh();
};
$('reset').click();
