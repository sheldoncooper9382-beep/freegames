'use strict';
(() => {
  const $ = id => document.getElementById(id), root=$('playfield'), controls=$('controls'), stats=$('stats'), status=$('status');
  const G={root,controls, $,
    el(tag,cls,text,parent=root){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;parent.append(e);return e;},
    button(text,fn,parent=controls,cls=''){const b=G.el('button',cls,text,parent);b.type='button';b.addEventListener('click',fn);return b;},
    setStatus(text){status.textContent=text;}, setStats(obj){const stamp=JSON.stringify(obj);if(stats.dataset.stamp===stamp)return;stats.dataset.stamp=stamp;stats.replaceChildren();Object.entries(obj).forEach(([name,value])=>{const e=G.el('div','stat',name,stats);G.el('strong','',value,e);});},
    board(cols,cls=''){const b=G.el('div','board '+cls);b.style.gridTemplateColumns='repeat('+cols+',minmax(0,1fr))';return b;}, clear(){root.replaceChildren();controls.replaceChildren();}, shuffle(arr){for(let i=arr.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]];}return arr;},
    rnd(n){return Math.floor(Math.random()*n);}, clamp(x,a,b){return Math.max(a,Math.min(b,x));},
    best(n){let k='arcade-best-'+document.body.dataset.game;try{const v=Math.max(Number(localStorage.getItem(k)||0),n);if(Number(localStorage.getItem(k)||0)<v)localStorage.setItem(k,v);return v;}catch{return n;}},
    load(k,v){try{return JSON.parse(localStorage.getItem('freegames-'+k))??v;}catch{return v;}}, save(k,v){try{localStorage.setItem('freegames-'+k,JSON.stringify(v));}catch{}},
    tone(freq=520,d=.09){if(!G.sound)return;try{const ac=G.ac||(G.ac=new (window.AudioContext||window.webkitAudioContext)());ac.resume();const o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.value=freq;g.gain.setValueAtTime(.055,ac.currentTime);g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+d);o.connect(g);g.connect(ac.destination);o.start();o.stop(ac.currentTime+d);}catch{}},
    games:{}, sound:false
  };
  window.Arcade=G;
  $('sound').addEventListener('click',()=>{G.sound=!G.sound;$('sound').textContent=G.sound?'Sound on':'Sound off';$('sound').setAttribute('aria-pressed',G.sound);G.tone();});
  $('restart').addEventListener('click',()=>location.reload());
  window.addEventListener('DOMContentLoaded',()=>{const start=G.games[document.body.dataset.game]; if(start)start(G);else G.setStatus('This game could not load.');});
})();
