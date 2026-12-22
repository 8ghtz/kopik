'use strict';
const $=id=>document.getElementById(id), key='kopik.v1';
const fmt=(n,full=false)=>(n/100).toLocaleString('ru-RU',{minimumFractionDigits:full?2:0,maximumFractionDigits:2});
const date=t=>new Date(t).toLocaleDateString('ru-RU');
const total=s=>s.rows.reduce((a,r)=>a+r.v,0);
const valid=n=>Number.isSafeInteger(n)&&n>0&&n<=99999999;
function read(s){
 if(!s||typeof s.goal!=='string'||!s.goal.trim()||s.goal.length>35||!valid(s.limit)||!valid(s.daily)||!Array.isArray(s.rows)||!s.rows.every(r=>valid(r.v)&&Number.isSafeInteger(r.t)&&r.t>0&&r.t<8640000000000000)||total(s)>999999999)throw Error();
 return s
}
let state={goal:'Новый ПК',limit:200000,daily:500,rows:[]},timer,frame,blocked=false;
try{const raw=localStorage.getItem(key);if(raw)state=read(JSON.parse(raw))}catch{blocked=true;alert('Не удалось прочитать данные. Проверь доступ к хранилищу или загрузи копию.')}
const phrases=['Сегодня можно просто не депать. Этого уже достаточно.','Пусть эти деньги останутся у тебя.','Хочется закинуть? Отложи телефон на 10 минут.','Пропустил день? Копик всё равно на твоей стороне.','Один шаг к цели лучше ещё одной ставки.','Твоим планам эти деньги нужнее, чем казино.','Сегодня без депа. Завтра спасибо себе скажешь.'];
function paint(old=total(state)){
 const now=new Date(),sum=total(state),day=state.rows.filter(r=>date(r.t)===date(now)).reduce((a,r)=>a+r.v,0);
 const left=Math.max(0,state.limit-sum),pct=Math.min(100,sum*100/state.limit);
 const simple=state.showGoal===false;
 for(const id of ['title','today','progress'])$(id).hidden=simple;
 $('title').textContent=state.goal;
 $('today').textContent='Сегодня '+fmt(day)+' из '+fmt(state.daily)+' BYN'+(day>=state.daily?' ✓':'');
 $('target').textContent='Цель · '+fmt(state.limit)+' BYN';
 $('percent').textContent=(Math.floor(pct*10)/10).toLocaleString('ru')+'%';
 $('fill').style.width=pct+'%';
 $('remaining').textContent=left?'Осталось '+fmt(left)+' BYN · по плану ещё '+Math.ceil(left/state.daily)+' дн.':'Цель достигнута! Можно выбрать следующую.';
 $('motto').textContent=phrases[now.getDay()];
 $('add').textContent=simple?'Записать сумму':'Отложить '+fmt(state.daily)+' BYN';
 $('amount').style.fontSize='min(72px,'+Math.min(15,124/(fmt(Math.max(sum,old),true).length+2))+'vw)';
 cancelAnimationFrame(frame);
 let start=performance.now(),motion=old!==sum&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
 function count(t){let p=motion?Math.min(1,(t-start)/500):1;$('sum').textContent=fmt(Math.round(sum+(old-sum)*(1-p)**3),true);if(p<1)frame=requestAnimationFrame(count)}
 count(start);
 if(motion)$('pet').animate([{transform:'scale(1)'},{transform:'scale(1.05) rotate(-4deg)'},{transform:'scale(1)'}],{duration:420});
}
function save(next,restore=false){
 if(blocked&&!restore){alert('Сначала восстанови доступ к данным.');return false}
 try{
 if(!restore&&localStorage.getItem(key)&&JSON.stringify(state)!==localStorage.getItem(key)){alert('Данные изменились. Обнови страницу.');return false}
 localStorage.setItem(key,JSON.stringify(read(next)));
 }catch{alert('Не получилось сохранить. Проверь сумму и свободное место.');return false}
 const old=total(state);state=next;blocked=false;paint(old);return true
}
function money(id){
 let s=$(id).value.trim().replace(',','.');
 let n=Math.round(Number(s)*100);
 if(!/^\d{1,6}(\.\d{1,2})?$/.test(s)||!valid(n)){alert('Введи сумму от 0,01 до 999 999,99 BYN');return 0}
 return n
}
document.querySelectorAll('dialog .round').forEach(b=>b.onclick=()=>b.closest('dialog').close());
function openEntry(v){$('value').value=v;$('entry').showModal();$('value').select()}
document.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>openEntry(b.dataset.v));
$('other').onclick=()=>openEntry('');
const input=n=>String(n/100).replace('.',',');
$('add').onclick=()=>openEntry(state.showGoal===false?'':input(state.daily));
$('record').onsubmit=e=>{
 e.preventDefault();const v=money('value');if(!v)return;
 if(save({...state,rows:[...state.rows,{v,t:Date.now()}]})){
 $('entry').close();$('note').hidden=false;$('note').textContent='Записано +'+fmt(v)+' BYN';clearTimeout(timer);timer=setTimeout(()=>$('note').hidden=true,1800)}
};
function toggle(){ $('details').hidden=!$('visibleGoal').checked;for(const id of ['goal','limit','daily'])$(id).disabled=$('details').hidden }
$('visibleGoal').onchange=toggle;
$('edit').onclick=()=>{$('visibleGoal').checked=state.showGoal!==false;toggle();$('goal').value=state.goal;$('limit').value=input(state.limit);$('daily').value=input(state.daily);$('prefs').showModal()};
$('settings').onsubmit=e=>{e.preventDefault();if(!$('visibleGoal').checked){if(save({...state,showGoal:false}))$('prefs').close();return}const goal=$('goal').value.trim(),limit=money('limit'),daily=money('daily');if(!goal)return alert('Укажи цель');if(limit&&daily&&save({...state,goal,limit,daily,showGoal:true}))$('prefs').close()};
function historyList(){
 const box=$('entries');box.replaceChildren();
 if(!state.rows.length)box.textContent='Здесь появятся твои накопления.';
 state.rows.forEach((r,i)=>{
 const row=document.createElement('div'),b=document.createElement('button'),v=document.createElement('b'),d=document.createElement('small');
 row.className='row';v.textContent='+'+fmt(r.v)+' BYN';d.textContent=date(r.t)+' '+new Date(r.t).toLocaleTimeString('ru',{hour:'2-digit',minute:'2-digit'});b.textContent='Удалить';
 b.onclick=()=>{if(confirm('Удалить запись на '+fmt(r.v)+' BYN?')&&save({...state,rows:state.rows.filter((_,j)=>i!==j)}))historyList()};
 row.append(d,v,b);box.prepend(row)
 })
}
$('historyBtn').onclick=()=>{historyList();$('log').showModal()};
$('backup').onclick=()=>{
 const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([JSON.stringify(state)],{type:'application/json'}));link.download='Kopik-'+date(Date.now())+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000)
};
$('restore').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;
 try{const data=read(JSON.parse(await file.text()));if(confirm('Заменить текущие записи копией на '+fmt(total(data))+' BYN?')&&save(data,true))$('prefs').close()}catch{alert('Не удалось прочитать копию Копика.')}finally{e.target.value=''}
};
paint();setInterval(()=>paint(),60000);window.addEventListener('pageshow',()=>paint());
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{$('status').textContent='Готово к работе без интернета'}).catch(()=>{$('status').textContent='Офлайн-режим недоступен'});
