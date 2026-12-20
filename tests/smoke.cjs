// Node-based logic and drawing smoke test. Uses a small DOM adapter; no browser layout assertions.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {createCanvas}=require('@napi-rs/canvas');
const root=process.cwd();
class Element{
 constructor(t){this.tagName=t.toUpperCase();this.children=[];this.style={};this.dataset={};this.events={};this.attrs={};this.textContent='';this.className='';this.disabled=false;this.value='';this.width=300;this.height=150;this.classList={toggle:(key,on)=>{let a=this.className.split(' ').filter(x=>x&&x!==key);if(on)a.push(key);this.className=a.join(' ');}};}
 append(...nodes){for(const n of nodes){this.children.push(n);n.parentNode=this;}}
 replaceChildren(...n){this.children=[];this.append(...n);}
 addEventListener(ev,fn){(this.events[ev]??=[]).push(fn);}
 fire(ev,data={}){for(const f of this.events[ev]||[])f({preventDefault(){},...data});}
 click(){if(!this.disabled)this.fire('click');}
 setAttribute(k,v){this.attrs[k]=String(v);}
 getAttribute(k){return this.attrs[k];}
 focus(){}
 setPointerCapture(){}
 getBoundingClientRect(){return {left:0,top:0,width:this.width,height:this.height};}
 getContext(){if(!this.canvas)this.canvas=createCanvas(this.width,this.height);return this.canvas.getContext('2d');}
}
function environment(game){
 const ids=new Map(['playfield','controls','stats','status','sound','restart','gamesGrid','searchInput','statsText','filters','emptyState','emptyMessage','clearBtn','heroArt'].map(id=>[id,new Element(id==='heroArt'?'canvas':'div')]));
 ids.get('heroArt').width=720;ids.get('heroArt').height=360;const doc=new Element('document');doc.body=new Element('body');doc.body.dataset.game=game;doc.getElementById=k=>ids.get(k);doc.createElement=t=>new Element(t);
 let frame=[],timers=[],time=0;const win=new Element('window'),store=new Map();
 const ctx={document:doc,window:win,console,localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v))},performance:{now:()=>time},setTimeout:(fn)=>timers.push(fn),clearTimeout(){},setInterval:()=>1,clearInterval(){},requestAnimationFrame:fn=>frame.push(fn),matchMedia:()=>({matches:false}),location:{reload(){},search:''},fetch:async()=>({ok:true,json:async()=>JSON.parse(fs.readFileSync('games.json','utf8'))}),URLSearchParams};
 Object.defineProperty(win,'Arcade',{set:v=>ctx.Arcade=v});const sandbox=vm.createContext(ctx);return{ids,doc,win,ctx,run:file=>vm.runInContext(fs.readFileSync(file,'utf8'),sandbox,{filename:file}),frames(n){for(let i=0;i<n;i++){time+=40;let q=frame.splice(0);q.forEach(fn=>fn(time));}},timers(){let q=timers.splice(0);q.forEach(fn=>fn());}};
}
const data=JSON.parse(fs.readFileSync('games.json'));
assert.equal(data.length,37);assert.equal(new Set(data.map(g=>g.path)).size,37);data.forEach(g=>assert(fs.existsSync(g.path),g.path));
const newIds={puzzles:['connect-four','sudoku','minesweeper','2048','memory','wordle','match-3'],cards:['blackjack','poker','uno'],casual:['reaction-time','typing-test','trivia','idle-clicker','idle-factory','idle-miner'],action:['pacman','missile-command','endless-runner','top-down-shooter','bullet-hell','tower-defense']};
function all(el,filter){return [...el.children.filter(filter),...el.children.flatMap(e=>all(e,filter))];}
for(const [script,ids] of Object.entries(newIds))for(const game of ids){
 let env=environment(game);env.run('games/shared/play.js');env.run('games/shared/'+script+'.js');env.win.fire('DOMContentLoaded');
 const field=env.ids.get('playfield'),controls=env.ids.get('controls'),stats=env.ids.get('stats');assert(field.children.length,game+' did not initialize');
 if(script==='action'){controls.children[0].click();env.frames(90);env.win.fire('keydown',{key:'ArrowRight'});env.frames(30);env.win.fire('keyup',{key:'ArrowRight'});const canvas=field.children[0];canvas.fire('pointerdown',{clientX:100,clientY:90,pointerId:1});env.frames(15);canvas.fire('pointerup');assert(canvas.canvas,game+' has no rendered canvas');}
 else if(game==='connect-four'){let cells=all(field,e=>e.className.includes('cell'));cells[3].click();env.timers();assert(cells.some(c=>c.className.includes('red')));assert(cells.some(c=>c.className.includes('yellow')));}
 else if(game==='sudoku'){let cell=all(field,e=>e.className==='cell')[0];cell.click();env.win.fire('keydown',{key:'2'});assert.equal(cell.textContent,2);}
 else if(game==='minesweeper'){const cells=all(field,e=>e.className==='cell');cells[40].click();assert(cells[40].className.includes('open'));}
 else if(game==='2048'){env.win.fire('keydown',{key:'ArrowLeft'});assert(stats.children.length>=2);}
 else if(game==='memory'){let cells=all(field,e=>e.className.includes('memory-card'));cells[0].click();cells[1].click();env.timers();assert(stats.children.length===2);}
 else if(game==='wordle'){let input=all(field,e=>e.tagName==='INPUT')[0],form=all(field,e=>e.tagName==='FORM')[0];input.value='WATER';form.fire('submit');assert(all(field,e=>/letter (green|gray|amber)/.test(e.className)).length===5);}
 else if(game==='match-3'){const cells=all(field,e=>e.className.includes('gem'));cells[0].click();cells[1].click();}
 else if(game==='blackjack'){controls.children[1].click();}
 else if(game==='poker'){for(let i=0;i<4;i++)controls.children[0].click();assert(env.ids.get('status').textContent.includes('Opponent:'));}
 else if(game==='uno'){controls.children[0].click();}
 else if(game==='typing-test'){const input=all(field,e=>e.tagName==='TEXTAREA')[0];input.value='A test';input.fire('input');}
 else if(game==='reaction-time'){field.children[0].click();env.timers();field.children[0].click();assert(field.children[0].textContent.includes('ms'));}
 else if(game==='trivia'){all(field,e=>e.className==='answer-btn')[0].click();controls.children[0].click();}
 else if(game.startsWith('idle-'))field.children[0].click();
 console.log('PASS',game);
}
(async()=>{const env=environment('catalog');env.run('games.js');await new Promise(r=>setImmediate(r));const grid=env.ids.get('gamesGrid');assert.equal(grid.children.length,37);const s=env.ids.get('searchInput');s.value='sudoku';s.fire('input');assert.equal(grid.children.length,1);grid.children[0].children[1].click();s.value='';s.fire('input');env.ids.get('filters').children[1].click();assert.equal(grid.children.length,1);console.log('PASS catalog filtering, favorites and all 37 cover renders');})();
