'use strict';
(()=>{
 const APP='cierre-pdv-v12',pending=new Map();
 const status=document.getElementById('connectionStatus'),login=document.getElementById('loginButton'),fallback=document.getElementById('directAccess'),retry=document.getElementById('reconnect'),panel=document.getElementById('connection');
 let frame=null,channel='',peer=null,peerOrigin='',timer=null;
 const random=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');
 function googleOrigin(origin){try{const u=new URL(origin);return u.protocol==='https:'&&!u.port&&(u.hostname==='script.google.com'||u.hostname==='script.googleusercontent.com'||/^[a-z0-9-]+-script\.googleusercontent\.com$/.test(u.hostname));}catch{return false;}}
 function inFrame(source){try{let w=source;for(let i=0;w&&i<12;i++){if(w===frame?.contentWindow)return true;const parent=w.parent;if(parent===w)return false;w=parent;}}catch{}return false;}
 function rejectPending(){for(const p of pending.values()){clearTimeout(p.timer);p.reject(new Error('Conexión interrumpida. Comprueba si la operación se guardó antes de repetirla.'));}pending.clear();}
 function connect(){
  clearTimeout(timer);rejectPending();peer=null;peerOrigin='';frame?.remove();frame=null;login.disabled=true;panel.hidden=false;retry.hidden=false;
  if(window.top!==window){status.textContent='Abre esta página directamente, no dentro de otra web.';retry.disabled=true;return;}
  let url;try{url=new URL(window.CIERRE_CONFIG.appsScriptUrl);if(url.origin!=='https://script.google.com'||!/^\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(url.pathname)||url.search||url.hash)throw Error();}catch{status.textContent='Falta configurar la URL /exec en config.js.';return;}
  fallback.href=url.href;fallback.hidden=false;channel=random();url.searchParams.set('mode','bridge');url.searchParams.set('channel',channel);
  status.textContent='Conectando con Apps Script…';frame=document.createElement('iframe');frame.id='gatewayFrame';frame.title='Conexión privada con Apps Script';frame.tabIndex=-1;frame.setAttribute('aria-hidden','true');frame.referrerPolicy='no-referrer';frame.src=url.href;document.body.appendChild(frame);
  timer=setTimeout(()=>{if(!peer)status.textContent='No se pudo conectar. Verifica el origen autorizado, la implementación /exec y los permisos de Google. Puedes usar el acceso directo.';},25000);
 }
 window.addEventListener('message',e=>{
  const d=e.data;if(!d||d.app!==APP||d.channel!==channel||!googleOrigin(e.origin)||!inFrame(e.source))return;
  if(d.type==='ready'&&!peer){peer=e.source;peerOrigin=e.origin;clearTimeout(timer);login.disabled=false;status.textContent='Conectado con Apps Script.';retry.hidden=true;return;}
  if(e.source!==peer||e.origin!==peerOrigin||d.type!=='result')return;
  const p=pending.get(d.id);if(!p)return;pending.delete(d.id);clearTimeout(p.timer);if(d.ok===true)p.resolve(d.value);else p.reject(new Error(typeof d.error==='string'?d.error:'Error del servidor.'));
 });
 window.CierreTransport=Object.freeze({call(action,token,payload){return new Promise((resolve,reject)=>{
  if(!peer){reject(new Error('Sin conexión con Apps Script. Recarga la página o usa el acceso directo.'));return;}
  const id=random();const timer=setTimeout(()=>{pending.delete(id);reject(new Error('Tiempo de espera agotado. La operación podría haberse guardado; actualiza antes de repetirla.'));},380000);pending.set(id,{resolve,reject,timer});
  try{peer.postMessage({app:APP,channel,type:'rpc',id,action,token,payload},peerOrigin);}catch(e){clearTimeout(timer);pending.delete(id);reject(e);}
 });}});
 retry.onclick=connect;connect();
})();
