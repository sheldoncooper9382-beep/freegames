'use strict';
(() => {
 const G=Arcade.games;
 const deck=g=>g.shuffle(['♠','♥','♦','♣'].flatMap(s=>Array.from({length:13},(_,i)=>({r:i+2,s}))));
 const rank=r=>({11:'J',12:'Q',13:'K',14:'A'}[r]||r);
 const card=(g,parent,c,hidden=false)=>{const e=g.el('div','playing-card'+(hidden?' backcard':c.s==='♥'||c.s==='♦'?' warm':''),undefined,parent);if(!hidden){g.el('small','',rank(c.r),e);g.el('span','',c.s,e);g.el('small','',rank(c.r),e);e.setAttribute('aria-label',rank(c.r)+' '+c.s);}else e.setAttribute('aria-label','Face down card');return e;};
 G.blackjack=g=>{
  let d,player,dealer,done,points=0,rounds=0;
  let table=g.el('div','tabletop'),dh=g.el('div','stack',undefined,table),ph=g.el('div','stack',undefined,table),hand=g.el('div','hand',undefined,dh),mine=g.el('div','hand',undefined,ph);let titleD=g.el('div','grid-label','Dealer',dh),titleP=g.el('div','grid-label','Your hand',ph);
  const value=a=>{let v=a.reduce((s,c)=>s+Math.min(c.r,10)+(c.r===14?-9:0),0);if(a.some(c=>c.r===14)&&v+10<=21)v+=10;return v;};
  function render(){hand.replaceChildren();mine.replaceChildren();dealer.forEach((c,i)=>card(g,hand,c,!done&&i===1));player.forEach(c=>card(g,mine,c));titleD.textContent='Dealer '+(done?value(dealer):'');titleP.textContent='Your hand · '+value(player);g.setStats({Points:points,Rounds:rounds});hit.disabled=stand.disabled=done;next.disabled=!done;}
  function finish(){if(done)return;done=true;let p=value(player),q=value(dealer),pn=player.length===2&&p===21,dn=dealer.length===2&&q===21,msg;if(p>21||dn&&!pn){msg='Dealer wins.';}else if(pn&&!dn||q>21||p>q){points++;msg='You win!';}else if(p===q){msg='Push — tied hand.';}else msg='Dealer wins.';rounds++;g.setStatus(msg);g.tone(msg==='You win!'?770:270);render();}
  function deal(){d=deck(g);player=[d.pop(),d.pop()];dealer=[d.pop(),d.pop()];done=false;g.setStatus('Hit to take a card or stand. Dealer stands on 17.');if(value(player)===21||value(dealer)===21)finish();else render();}
  const hit=g.button('Hit',()=>{if(done)return;player.push(d.pop());g.tone();if(value(player)>21)finish();else render();},undefined,'primary'),stand=g.button('Stand',()=>{if(done)return;while(value(dealer)<17)dealer.push(d.pop());finish();}),next=g.button('Deal next hand',deal);deal();
 };
 // Standard five-card poker ranking, evaluated over all 21 five-of-seven combinations.
 function evaluate(cards){let ranks=cards.map(x=>x.r).sort((a,b)=>b-a),counts={};ranks.forEach(r=>counts[r]=(counts[r]||0)+1);let group=Object.entries(counts).map(([r,n])=>[+r,n]).sort((a,b)=>b[1]-a[1]||b[0]-a[0]),flush=cards.every(c=>c.s===cards[0].s),unique=[...new Set(ranks)],straight=unique.length===5?(unique[0]-unique[4]===4?unique[0]:unique.join()==='14,5,4,3,2'?5:0):0;
 let k=flush&&straight?[8,straight]:group[0][1]===4?[7,group[0][0],group[1][0]]:group[0][1]===3&&group[1][1]===2?[6,group[0][0],group[1][0]]:flush?[5,...ranks]:straight?[4,straight]:group[0][1]===3?[3,...group.map(x=>x[0])]:group[0][1]===2&&group[1][1]===2?[2,...group.map(x=>x[0])]:group[0][1]===2?[1,...group.map(x=>x[0])]:[0,...ranks];return {score:[...k,...Array(6).fill(0)].slice(0,6).reduce((a,b)=>a*15+b,0),name:['High card','One pair','Two pair','Three of a kind','Straight','Flush','Full house','Four of a kind','Straight flush'][k[0]]};}
 function best7(a){let best={score:-1};for(let i=0;i<a.length;i++)for(let j=i+1;j<a.length;j++){let h=evaluate(a.filter((_,k)=>i!==k&&j!==k));if(h.score>best.score)best=h;}return best;}
 G.poker=g=>{
 let table=g.el('div','tabletop'),op=g.el('div','stack',undefined,table),com=g.el('div','stack',undefined,table),pl=g.el('div','stack',undefined,table);g.el('div','grid-label','Opponent',op);let oh=g.el('div','hand',undefined,op);g.el('div','grid-label','Community cards',com);let ch=g.el('div','hand',undefined,com);g.el('div','grid-label','Your cards',pl);let ph=g.el('div','hand',undefined,pl);
 let d,hero,villain,board,street,done,wins=0,rounds=0;
 function render(){oh.replaceChildren();ch.replaceChildren();ph.replaceChildren();villain.forEach(c=>card(g,oh,c,!done));hero.forEach(c=>card(g,ph,c));for(let i=0;i<5;i++)card(g,ch,board[i]||{r:2,s:'♠'},i>=street);g.setStats({Wins:wins,Hands:rounds,Street:done?'Showdown':street===0?'Pre-flop':street===3?'Flop':street===4?'Turn':'River'});advance.disabled=fold.disabled=done;next.disabled=!done;advance.textContent=street===5?'Showdown':'Reveal next street';}
 function start(){d=deck(g);hero=[d.pop(),d.pop()];villain=[d.pop(),d.pop()];board=Array.from({length:5},()=>d.pop());street=0;done=false;g.setStatus('Practice Texas Hold’em hands. Reveal the community cards or fold. No betting or real money.');render();}
 function show(){if(done)return;if(street===5){done=true;let h=best7([...hero,...board]),v=best7([...villain,...board]);rounds++;if(h.score>v.score)wins++;g.setStatus('You: '+h.name+' · Opponent: '+v.name+' · '+(h.score>v.score?'You win!':h.score===v.score?'Tie.':'Opponent wins.'));g.tone(h.score>=v.score?700:230);}else street=street===0?3:street+1;render();}
 const advance=g.button('Reveal flop',show,undefined,'primary'),fold=g.button('Fold',()=>{if(done)return;done=true;street=5;rounds++;g.setStatus('You folded.');render();}),next=g.button('Deal next hand',start);start();
 };
 G.uno=g=>{
  const palette=['#c74754','#337bbb','#438f65','#c58d28'];let d,discard,hand,cpu,done=false;const table=g.el('div','tabletop'),op=g.el('div','grid-label','',table),pile=g.el('div','hand',undefined,table);g.el('div','grid-label','Your hand',table);let cards=g.el('div','hand',undefined,table);
  function get(){if(!d.length){d=g.shuffle(discard.splice(0,discard.length-1));}return d.pop();}
  const legal=c=>c.c===discard.at(-1).c||c.n===discard.at(-1).n;
  function render(){pile.replaceChildren();cards.replaceChildren();let t=discard.at(-1),face=g.el('div','colorcard',t.n,pile);face.style.background=palette[t.c];op.textContent='Opponent has '+cpu.length+' cards';hand.forEach((c,i)=>{let b=g.button(c.n,()=>play(i),cards,'colorcard');b.style.background=palette[c.c];b.disabled=done||!legal(c);b.setAttribute('aria-label',['Red','Blue','Green','Gold'][c.c]+' '+c.n);});g.setStats({You:hand.length,Opponent:cpu.length,Discard:discard.length});draw.disabled=done;}
  function check(){if(!hand.length||!cpu.length){done=true;g.setStatus(!hand.length?'You cleared your hand!':'Opponent cleared their hand.');return true;}return false;}
  function ai(){let i=cpu.findIndex(legal);if(i>=0){discard.push(cpu.splice(i,1)[0]);g.setStatus('Opponent played a card. Your move.');}else{let c=get();if(c)cpu.push(c);g.setStatus('Opponent drew. Your move.');}check();render();}
  function play(i){if(done||!legal(hand[i]))return;discard.push(hand.splice(i,1)[0]);g.tone();if(!check())ai();else render();}
  const draw=g.button('Draw & pass',()=>{if(done)return;let c=get();if(c)hand.push(c);ai();});
  d=g.shuffle(palette.flatMap((_,c)=>Array.from({length:20},(_,i)=>({c,n:i%10}))));hand=Array.from({length:7},get);cpu=Array.from({length:7},get);discard=[get()];g.setStatus('Match the discard’s color or number. First to empty their hand wins.');render();
 };
})();
