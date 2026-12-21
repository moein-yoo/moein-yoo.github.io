(function(){'use strict';
var K='pxk',d=document,$=function(i){return d.getElementById(i)},cur=null;
var BP=location.pathname.replace(/index\.html$/,'');
var b64e=function(a){var s='',u=new Uint8Array(a);for(var i=0;i<u.length;i++)s+=String.fromCharCode(u[i]);return btoa(s)};
var b64d=function(s){return Uint8Array.from(atob(s),function(c){return c.charCodeAt(0)})};
function theme(t){d.documentElement.setAttribute('data-theme',t);try{localStorage.setItem('arx-theme',t)}catch(e){}
 d.querySelectorAll('.thm span').forEach(function(s){s.classList.toggle('on',s.dataset.t===t)})}
var t0='dark';try{t0=localStorage.getItem('arx-theme')||'dark'}catch(e){}theme(t0);
d.querySelectorAll('.thm span').forEach(function(s){s.onclick=function(){theme(s.dataset.t)};s.onkeydown=function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();theme(s.dataset.t)}}});
function msg(t,bad){var m=$('msg');m.textContent=t;m.className=bad?'msg bad':'msg'}
function forget(){try{sessionStorage.removeItem(K);localStorage.removeItem(K)}catch(e){}cur=null}
if(!('serviceWorker' in navigator)||!window.crypto||!crypto.subtle){$('pw').disabled=true;$('go').disabled=true;msg('این مرورگر امکان بازکردن این نسخه را ندارد. لطفاً از نسخهٔ تازهٔ Chrome، Edge یا Safari و در پنجرهٔ معمولی (نه خصوصی) استفاده کنید.',true);return}
var regP=navigator.serviceWorker.register('sw.js',{scope:'./'}).then(function(){return navigator.serviceWorker.ready});
navigator.serviceWorker.addEventListener('message',function(e){var x=e.data||{};if(x.type==='needKey'&&e.ports&&e.ports[0])e.ports[0].postMessage({raw:cur})});
navigator.serviceWorker.startMessages&&navigator.serviceWorker.startMessages();
function toSW(reg,data){return new Promise(function(res){var ch=new MessageChannel(),t=setTimeout(function(){res({ok:false})},15000);ch.port1.onmessage=function(e){clearTimeout(t);res(e.data||{})};reg.active.postMessage(data,[ch.port2])})}
async function header(){var r=await fetch('h.json',{cache:'no-cache'});if(!r.ok)throw new Error('h');return r.json()}
async function check(raw,h){var k=await crypto.subtle.importKey('raw',b64d(raw),'AES-GCM',false,['decrypt']);var r=await fetch('b/'+h.m);var u=new Uint8Array(await r.arrayBuffer());
 await crypto.subtle.decrypt({name:'AES-GCM',iv:u.slice(0,12)},k,u.slice(12));return true}
async function open(raw){var reg=await regP;var r=await toSW(reg,{type:'key',raw:raw});if(!r.ok)return false;cur=raw;
 var f=d.createElement('iframe');f.id='deck';f.title='ارائه';f.setAttribute('allow','fullscreen; autoplay');
 f.src='x/'+(location.hash||'');f.onload=function(){try{f.contentWindow.focus();var tt=f.contentDocument&&f.contentDocument.title;if(tt)d.title=tt}catch(e){}};
 d.body.appendChild(f);d.body.classList.add('open');return true}
async function lockAll(){forget();try{var reg=await regP;await toSW(reg,{type:'lock'})}catch(e){}}
async function submit(ev,auto){ev&&ev.preventDefault();var pw=auto||$('pw').value.trim();if(!pw){msg('عبارت عبور را وارد کنید.',true);return}
 $('go').disabled=true;msg('در حال بررسی…');
 try{var h=await header();var base=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveBits']);
  var bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt:b64d(h.s),iterations:h.n,hash:'SHA-256'},base,256);var raw=b64e(bits);
  try{await check(raw,h)}catch(e){msg('عبارت عبور درست نیست. دوباره تلاش کنید.',true);$('go').disabled=false;$('pw').select();return}
  try{sessionStorage.setItem(K,raw);if($('rm').checked)localStorage.setItem(K,raw);else localStorage.removeItem(K)}catch(e){}
  if(!(await open(raw)))throw new Error('sw');$('pw').value=''}
 catch(e){msg('بازکردن ارائه انجام نشد. اتصال اینترنت را بررسی کنید و صفحه را دوباره بارگیری کنید.',true);$('go').disabled=false}}
$('f').addEventListener('submit',submit);
(async function(){var q=new URLSearchParams(location.search);if(q.has('lock')){await lockAll();history.replaceState(null,'',BP);msg('ارائه بسته شد. برای ورود دوباره عبارت عبور را وارد کنید.')}
 try{var hp=await header();if(hp.p){d.body.classList.add('wait');msg('در حال بازکردن ارائه…');await submit(null,hp.p);d.body.classList.remove('wait');return}}catch(e){}
 var raw=null;try{raw=sessionStorage.getItem(K)||localStorage.getItem(K)}catch(e){}
 if(raw){d.body.classList.add('wait');try{var h=await header();await check(raw,h);if(await open(raw)){d.body.classList.remove('wait');return}}catch(e){}forget();d.body.classList.remove('wait');msg('برای ادامه، عبارت عبور را دوباره وارد کنید.')}
 $('pw').focus()})();
})();
