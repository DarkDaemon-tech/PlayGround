(() => {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const W = canvas.width, H = canvas.height, TS = 16, COLS = 30, ROWS = 20;
  const clamp = (n,a,b) => Math.max(a,Math.min(b,n));
  const hash = (x,y) => { let n=(x*374761393+y*668265263)|0; n=(n^(n>>>13))*1274126177; return ((n^(n>>>16))>>>0)/4294967295; };
  const species = [
    {name:'Mosslet',type:'GROVE',color:'#83b879',light:'#d7ef98',icon:'❋',hp:24,atk:6,region:'Sunmeadow',shape:0},
    {name:'Cindercub',type:'EMBER',color:'#e88955',light:'#ffd292',icon:'✹',hp:25,atk:7,region:'Sunmeadow',shape:1},
    {name:'Ripplefin',type:'TIDE',color:'#6ba9b2',light:'#c0edf0',icon:'≈',hp:23,atk:6,region:'Tidepool Coast',shape:2},
    {name:'Pufflark',type:'SKY',color:'#e4c978',light:'#fff4c6',icon:'✦',hp:21,atk:6,region:'Sunmeadow',shape:3},
    {name:'Bramblet',type:'GROVE',color:'#58895e',light:'#c2dc8b',icon:'✿',hp:29,atk:8,region:'Whisperwood',shape:4},
    {name:'Glowmoth',type:'LUMEN',color:'#b18ec6',light:'#f2d5ff',icon:'✧',hp:22,atk:7,region:'Whisperwood',shape:5},
    {name:'Cragoon',type:'STONE',color:'#aa8769',light:'#e6c6a2',icon:'⬟',hp:32,atk:8,region:'Highstone Rise',shape:6},
    {name:'Voltkit',type:'SPARK',color:'#d9b752',light:'#fff2a1',icon:'ϟ',hp:24,atk:9,region:'Highstone Rise',shape:7}
  ];
  const regions=[{name:'SUNMEADOW',label:'Sunmeadow',range:'town'},{name:'WHISPERWOOD',label:'Whisperwood'},{name:'TIDEPOOL COAST',label:'Tidepool Coast'},{name:'HIGHSTONE RISE',label:'Highstone Rise'}];
  const world={w:92,h:68,tiles:[],props:[],buildings:[]};
  const player={x:15,y:40,face:'down',walk:0,steps:0,moving:false};
  let mode='world', dialog=null, battle=null, menuOpen=false, toastTimer=0, sound=true, tick=0;
  let team=[{id:0,hp:24,max:24,level:5,xp:0}];
  let seen=new Set([0]), caught=new Set([0]), items=5, badges=0, talked=false, questComplete=false, totalSteps=0, saveKey='wildbound-save-v1';
  const NPCS=[{x:18,y:38,kind:'guide',name:'Mira'},{x:11,y:36,kind:'kid',name:'Pip'},{x:14,y:44,kind:'elder',name:'Sol'},{x:43,y:25,kind:'ranger',name:'Tavi'},{x:71,y:38,kind:'fisher',name:'Reed'},{x:57,y:51,kind:'climber',name:'Uma'}];
  const buildings=[{x:8,y:34,w:5,h:4,roof:'#db916b',wall:'#f4d6a0',door:2,name:'Mira’s cottage'},{x:19,y:34,w:5,h:4,roof:'#7da78e',wall:'#d7e3b4',door:2,name:'Field station'},{x:11,y:44,w:5,h:4,roof:'#d5b866',wall:'#eddfab',door:2,name:'Sol’s little shop'}];
  function tileAt(x,y){if(x<0||y<0||x>=world.w||y>=world.h)return 'wall';return world.tiles[y][x]}
  function road(x,y){return (y>=39&&y<=40&&x>=7&&x<=66)||(x>=30&&x<=31&&y>=21&&y<=40)||(y>=34&&y<=35&&x>=30&&x<=62)||(x>=59&&x<=60&&y>=34&&y<=55)||(x>=43&&x<=44&&y>=24&&y<=35)||(y>=53&&y<=54&&x>=43&&x<=60)}
  function inBuilding(x,y){return buildings.some(b=>x>=b.x&&x<b.x+b.w&&y>=b.y&&y<b.y+b.h)}
  function buildWorld(){
    for(let y=0;y<world.h;y++){const row=[];for(let x=0;x<world.w;x++){
      let t='grass';
      if(x<26&&y>28&&y<50)t='village';
      if(x>23&&x<55&&y<28)t='wood';
      if(x>=60&&y<49)t='coast';
      if(x>49&&y>=45)t='mountain';
      if(x>29&&x<63&&y>21&&y<48)t='meadow';
      if(x>25&&x<48&&y>1&&y<12)t='deepwood';
      if(x>68&&x<88&&y>20&&y<44)t='shore';
      if(x>=75&&x<=82&&y>=25&&y<=32)t='water';
      if(x>53&&x<69&&y>49&&y<62)t='highland';
      if(road(x,y))t='path';
      if(x>=7&&x<26&&y>=33&&y<49&&t!=='path'&&!inBuilding(x,y))t='village';
      if(inBuilding(x,y))t='wall';
      if(t==='meadow'&&hash(x,y)>.80)t='tall';
      if((t==='wood'||t==='deepwood')&&hash(x,y)>.39&&hash(x,y)<.48&&!road(x,y))t='tall';
      if(t==='village'&&hash(x,y)>.94&&!road(x,y))t='flower';
      if((t==='wood'||t==='deepwood')&&hash(x,y)>.57&&!road(x,y)&&!inBuilding(x,y))t='tree';
      if(t==='coast'&&hash(x,y)>.7)t='sand';
      if(t==='highland'&&hash(x,y)>.79)t='rock';
      if(t==='shore'&&(x>82||hash(x,y)>.90))t='water';
      if(t==='shore'&&x<71)t='sand';
      if(t==='sand'&&x>68&&x<76&&hash(x,y)>.82&&!road(x,y))t='tall';
      if(t==='highland'&&hash(x,y)>.68&&hash(x,y)<.78&&!road(x,y))t='tall';
      row.push(t);
    }world.tiles.push(row)}
    // Keep a clear little landing around the village, guide and the connecting trail.
    for(let y=35;y<46;y++)for(let x=7;x<25;x++)if(!inBuilding(x,y)&&!road(x,y))world.tiles[y][x]=hash(x,y)>.94?'flower':'village';
  }
  buildWorld();
  function currentRegion(x=player.x,y=player.y){if(x<25&&y>30)return regions[0];if(x>24&&x<53&&y<22)return regions[1];if(x>62&&y<46)return regions[2];if(y>46||x>51&&y>38)return regions[3];return regions[0]}
  const blocked=t=>['wall','tree','water','rock','deepwater'].includes(t);
  function isBlocked(x,y){return blocked(tileAt(x,y))||inBuilding(x,y)||NPCS.some(n=>n.x===x&&n.y===y)}
  function setToast(text){const el=document.getElementById('toast');el.textContent=text;el.classList.add('show');toastTimer=1450}
  function save(){try{localStorage.setItem(saveKey,JSON.stringify({team,seen:[...seen],caught:[...caught],items,badges,talked,questComplete,player:{x:player.x,y:player.y}}))}catch(e){}}
  function load(){try{const d=JSON.parse(localStorage.getItem(saveKey));if(d){if(Array.isArray(d.team)&&d.team.length)team=d.team;seen=new Set(d.seen||[0]);caught=new Set(d.caught||[0]);items=d.items??5;badges=d.badges||0;talked=!!d.talked;questComplete=!!d.questComplete;if(d.player){player.x=d.player.x;player.y=d.player.y}}}catch(e){}}
  load();
  function colorFor(t){return ({grass:'#88bc79',village:'#b6c886',wood:'#74a86f',deepwood:'#4f8966',meadow:'#9bc87e',tall:'#8cb96f',flower:'#b3ca77',path:'#d4b77d',coast:'#82bd99',shore:'#e8d095',sand:'#e6c781',water:'#67aeb0',mountain:'#a6aa88',highland:'#b49a74',rock:'#8e8d77',wall:'#d4cda2',tree:'#528960',deepwater:'#448f9c',default:'#809879'})[t]||'#799e72'}
  function drawTile(x,y,t,sx,sy){
    const c=colorFor(t);ctx.fillStyle=c;ctx.fillRect(sx,sy,TS,TS);
    const h=hash(x,y);
    if(t==='path'||t==='sand'||t==='village'||t==='shore'){
      ctx.fillStyle=t==='path'?'#c3a773':t==='shore'?'#ddbf80':t==='sand'?'#d7b86f':'#a7ba79';
      for(let i=0;i<3;i++){let px=sx+Math.floor(hash(x+i,y+4)*14),py=sy+Math.floor(hash(x+2,y+i)*13);ctx.fillRect(px,py,1,1)}
      if(t==='path'&&h>.8){ctx.fillStyle='#e2ca94';ctx.fillRect(sx+4,sy+10,2,1)}
    }else if(t==='tall'){
      ctx.fillStyle='#6b9f62';ctx.fillRect(sx+3,sy+7,2,6);ctx.fillRect(sx+10,sy+3,2,6);ctx.fillStyle='#b8d985';ctx.fillRect(sx+2,sy+5,2,2);ctx.fillRect(sx+9,sy+1,2,2);ctx.fillRect(sx+12,sy+7,2,2)
    }else if(t==='flower'){
      ctx.fillStyle='#e9dc97';ctx.fillRect(sx+5,sy+5,2,2);ctx.fillStyle='#e78e6a';ctx.fillRect(sx+10,sy+10,2,2);ctx.fillStyle='#679664';ctx.fillRect(sx+6,sy+7,1,3)
    }else if(t==='tree'){
      ctx.fillStyle='#a5754e';ctx.fillRect(sx+7,sy+9,3,7);ctx.fillStyle='#386d51';ctx.fillRect(sx+3,sy+5,10,7);ctx.fillRect(sx+5,sy+2,7,7);ctx.fillStyle='#609868';ctx.fillRect(sx+5,sy+3,3,3);ctx.fillRect(sx+10,sy+6,3,3);ctx.fillStyle='#85b170';ctx.fillRect(sx+7,sy+3,2,2)
    }else if(t==='water'){
      ctx.fillStyle='#87c9c4';ctx.fillRect(sx+2+Math.floor((tick/18+x*3)%8),sy+5,5,1);ctx.fillRect(sx+7,sy+11,4,1);ctx.fillStyle='#4b9da7';ctx.fillRect(sx,sy+15,16,1)
    }else if(t==='rock'){
      ctx.fillStyle='#797c70';ctx.fillRect(sx+3,sy+7,10,8);ctx.fillStyle='#c2b596';ctx.fillRect(sx+5,sy+4,7,5);ctx.fillStyle='#ded1a8';ctx.fillRect(sx+6,sy+4,3,2)
    }else if(t==='wall'){
      ctx.fillStyle='#aa8461';ctx.fillRect(sx,sy+2,16,4);ctx.fillStyle='#f0daa5';ctx.fillRect(sx+1,sy+6,14,10);ctx.fillStyle='#c18b64';ctx.fillRect(sx+3,sy+8,2,2);ctx.fillRect(sx+11,sy+8,2,2);ctx.fillStyle='#876447';ctx.fillRect(sx+6,sy+10,4,6)
    }else if(t==='meadow'||t==='grass'||t==='wood'||t==='mountain'||t==='highland'||t==='coast'){
      if(h>.65){ctx.fillStyle=t==='mountain'||t==='highland'?'#c5b88d':'#a4cc83';ctx.fillRect(sx+Math.floor(h*12),sy+Math.floor(h*7),1,1)}
      if((t==='wood'||t==='mountain')&&h>.87){ctx.fillStyle=t==='wood'?'#699968':'#929a7a';ctx.fillRect(sx+2,sy+3,3,2)}
    }
  }
  function drawBuilding(b,cameraX,cameraY){const px=(b.x-cameraX)*TS,py=(b.y-cameraY)*TS;ctx.fillStyle='#405d4c';ctx.fillRect(px-2,py+b.h*TS-2,b.w*TS+4,4);ctx.fillStyle=b.wall;ctx.fillRect(px+3,py+13,b.w*TS-6,b.h*TS-13);ctx.fillStyle=b.roof;ctx.beginPath();ctx.moveTo(px-3,py+15);ctx.lineTo(px+b.w*TS/2,py);ctx.lineTo(px+b.w*TS+3,py+15);ctx.closePath();ctx.fill();ctx.fillStyle='#f0c77e';ctx.fillRect(px+8,py+19,6,6);ctx.fillRect(px+b.w*TS-15,py+19,6,6);ctx.fillStyle='#79563f';ctx.fillRect(px+b.w*TS/2-3,py+b.h*TS-13,6,13);ctx.fillStyle='#ffe0a2';ctx.fillRect(px+b.w*TS/2+1,py+b.h*TS-8,1,1)}
  function drawHuman(x,y,kind,face='down',moving=false){const px=x*TS,py=y*TS+(moving?Math.sin(tick/3)*1:0);let coat=kind==='guide'?'#d87e5a':kind==='kid'?'#6c9a83':'#c3a25d';ctx.fillStyle='#39544a';ctx.fillRect(px+4,py+13,8,2);ctx.fillStyle='#dca977';ctx.fillRect(px+4,py+3,8,8);ctx.fillStyle=kind==='elder'?'#ddd1a6':'#56443c';ctx.fillRect(px+3,py+2,10,4);ctx.fillStyle=coat;ctx.fillRect(px+3,py+10,10,6);ctx.fillStyle='#f4d6a0';ctx.fillRect(px+5,py+6,1,1);ctx.fillRect(px+10,py+6,1,1);if(face==='left')ctx.fillRect(px+3,py+6,2,2);if(kind==='guide'){ctx.fillStyle='#fff0bb';ctx.fillRect(px+13,py-1,2,2)}}
  function drawPlayer(){let sx=Math.floor(W/2-8),sy=Math.floor(H/2-10);const bob=player.moving?Math.floor(Math.sin(tick/2.5)*1.5):0;sy+=bob;ctx.fillStyle='#304d49';ctx.fillRect(sx+3,sy+14,4,3);ctx.fillRect(sx+9,sy+14,4,3);ctx.fillStyle='#dca778';ctx.fillRect(sx+4,sy+4,8,8);ctx.fillStyle='#394f45';ctx.fillRect(sx+3,sy+2,10,5);ctx.fillStyle='#ef8d5c';ctx.fillRect(sx+2,sy+9,12,6);ctx.fillStyle='#f1d29e';ctx.fillRect(sx+5,sy+7,1,1);ctx.fillRect(sx+10,sy+7,1,1);ctx.fillStyle='#f1d29e';if(player.face==='down')ctx.fillRect(sx+7,sy+12,2,2);else if(player.face==='left')ctx.fillRect(sx+2,sy+10,2,2);else if(player.face==='right')ctx.fillRect(sx+12,sy+10,2,2)}
  function drawCritter(id,x,y,scale=1,foe=false){const s=species[id],w=scale,h=scale;ctx.save();ctx.translate(x,y);ctx.scale(w,h);ctx.fillStyle='#243a35';ctx.fillRect(-8,7,16,2);const col=s.color,lit=s.light;
    switch(s.shape){case 0:ctx.fillStyle=col;ctx.fillRect(-7,-5,14,12);ctx.fillRect(-9,-2,3,7);ctx.fillRect(6,-2,3,7);ctx.fillStyle=lit;ctx.fillRect(-4,-9,3,5);ctx.fillRect(2,-10,3,6);ctx.fillRect(-4,-1,2,2);ctx.fillRect(3,-1,2,2);break;
    case 1:ctx.fillStyle=col;ctx.fillRect(-7,-4,14,10);ctx.fillRect(-5,-8,3,5);ctx.fillRect(3,-8,3,5);ctx.fillStyle=lit;ctx.fillRect(-4,-7,2,2);ctx.fillRect(3,-7,2,2);ctx.fillStyle='#fff0b0';ctx.fillRect(4,4,7,2);ctx.fillStyle='#e9a363';ctx.fillRect(7,-7,2,3);break;
    case 2:ctx.fillStyle=col;ctx.fillRect(-8,-3,14,8);ctx.fillRect(4,-2,5,3);ctx.fillStyle=lit;ctx.fillRect(-4,-9,7,6);ctx.fillRect(-3,-8,4,4);ctx.fillRect(0,-1,2,2);break;
    case 3:ctx.fillStyle=col;ctx.fillRect(-6,-5,12,10);ctx.fillRect(-9,-3,4,5);ctx.fillRect(5,-3,4,5);ctx.fillStyle=lit;ctx.fillRect(-4,-9,8,6);ctx.fillRect(-2,-7,4,2);ctx.fillRect(2,-1,2,2);break;
    case 4:ctx.fillStyle=col;ctx.fillRect(-7,-4,14,10);ctx.fillRect(-9,-2,3,6);ctx.fillRect(6,-2,3,6);ctx.fillStyle=lit;ctx.fillRect(-6,-9,4,6);ctx.fillRect(2,-10,4,7);ctx.fillRect(-4,-1,2,2);ctx.fillRect(3,-1,2,2);break;
    case 5:ctx.fillStyle=col;ctx.fillRect(-4,-3,8,10);ctx.fillRect(-11,-9,8,9);ctx.fillRect(3,-9,8,9);ctx.fillStyle=lit;ctx.fillRect(-9,-8,4,6);ctx.fillRect(5,-8,4,6);ctx.fillRect(-2,-7,4,3);ctx.fillRect(-2,0,1,1);ctx.fillRect(2,0,1,1);break;
    case 6:ctx.fillStyle=col;ctx.fillRect(-8,-5,16,12);ctx.fillRect(-5,-9,10,6);ctx.fillStyle=lit;ctx.fillRect(-5,-9,7,3);ctx.fillRect(-4,-1,2,2);ctx.fillRect(3,-1,2,2);ctx.fillStyle='#816c5a';ctx.fillRect(-9,3,3,5);ctx.fillRect(6,3,3,5);break;
    default:ctx.fillStyle=col;ctx.fillRect(-7,-5,14,12);ctx.fillRect(-5,-9,3,6);ctx.fillRect(2,-9,3,6);ctx.fillStyle=lit;ctx.fillRect(-4,-1,2,2);ctx.fillRect(3,-1,2,2);ctx.fillRect(7,-5,3,2);ctx.fillRect(9,-7,2,2);ctx.fillRect(10,-9,2,2);break;}
    ctx.restore();}
  function rounded(x,y,w,h,r,fill,stroke){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.stroke()}}
  function drawWorld(){const camX=clamp(player.x-Math.floor(COLS/2),0,world.w-COLS),camY=clamp(player.y-Math.floor(ROWS/2),0,world.h-ROWS);for(let sy=0;sy<ROWS;sy++)for(let sx=0;sx<COLS;sx++)drawTile(camX+sx,camY+sy,tileAt(camX+sx,camY+sy),sx*TS,sy*TS);
    for(const b of buildings)drawBuilding(b,camX,camY);
    for(const n of NPCS){if(Math.abs(n.x-camX)<COLS&&Math.abs(n.y-camY)<ROWS)drawHuman(n.x-camX,n.y-camY,n.kind)}
    // A twinkly little wayfinding lantern on the village green.
    const lx=13-camX,ly=42-camY;if(lx>=0&&lx<COLS&&ly>=0&&ly<ROWS){ctx.fillStyle='#647956';ctx.fillRect(lx*TS+6,ly*TS+8,4,8);ctx.fillStyle='#f4d878';ctx.fillRect(lx*TS+5,ly*TS+3+Math.round(Math.sin(tick/7)),6,6);ctx.fillStyle='#fff1b7';ctx.fillRect(lx*TS+7,ly*TS+4,2,3)}
    drawPlayer();const reg=currentRegion();document.getElementById('regionLabel').textContent=reg.name;document.getElementById('screenCoords').textContent=reg.label.toUpperCase();
  }
  function drawDialogue(){if(!dialog)return;rounded(13,235,454,73,5,'#17383beF','#b6c79a');ctx.fillStyle='#e3edcc';ctx.font='bold 11px "DM Sans"';ctx.fillText(dialog.name,25,253);ctx.fillStyle='#f2f1d8';ctx.font='10px "DM Sans"';const words=dialog.text.split(' ');let line='',lines=[];for(const word of words){if(ctx.measureText(line+' '+word).width>420){lines.push(line);line=word}else line+=(line?' ':'')+word}if(line)lines.push(line);lines.slice(0,3).forEach((l,i)=>ctx.fillText(l,25,271+i*13));ctx.fillStyle='#b7d18b';ctx.font='8px "DM Mono"';ctx.fillText('Z  NEXT',415,298)}
  function drawWorldMode(){drawWorld();drawDialogue();if(!dialog&&!menuOpen&&totalSteps<2){rounded(335,8,135,25,4,'#17383be8','#a7bd8e');ctx.fillStyle='#edf0d8';ctx.font='8px "DM Mono"';ctx.fillText('WANDER WITH WASD  ✦',344,24)}}
  function drawBattle(){ctx.fillStyle='#b9d49a';ctx.fillRect(0,0,W,H);ctx.fillStyle='#a8ca8e';ctx.fillRect(0,176,W,144);ctx.fillStyle='#d9e7b5';ctx.fillRect(0,163,W,14);ctx.fillStyle='#9fbf85';ctx.beginPath();ctx.ellipse(369,120,67,13,0,0,Math.PI*2);ctx.fill();ctx.beginPath();ctx.ellipse(106,234,84,17,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#83ac7f';ctx.fillRect(0,0,W,90);for(let i=0;i<12;i++){let x=i*47+(i%3)*12;ctx.fillStyle=i%2?'#72a978':'#659c75';ctx.fillRect(x,20+(i%4)*8,13,37);ctx.fillRect(x-4,38+(i%4)*8,21,17)}
    const f=species[battle.foe];rounded(14,15,190,49,5,'#f8f6df','#6c9776');ctx.fillStyle='#274b43';ctx.font='bold 11px "DM Sans"';ctx.fillText(f.name,26,32);ctx.font='8px "DM Mono"';ctx.fillStyle='#758778';ctx.fillText(f.type+' TYPE   ·   LV '+battle.level,26,46);ctx.fillStyle='#dfe6d4';ctx.fillRect(26,52,162,5);ctx.fillStyle=battle.foeHp/battle.foeMax>.45?'#86b97c':'#e08a5d';ctx.fillRect(26,52,162*clamp(battle.foeHp/battle.foeMax,0,1),5);
    const ally=team[0],a=species[ally.id];rounded(276,209,190,49,5,'#f8f6df','#6c9776');ctx.fillStyle='#274b43';ctx.font='bold 11px "DM Sans"';ctx.fillText(a.name,288,226);ctx.font='8px "DM Mono"';ctx.fillStyle='#758778';ctx.fillText(a.type+' TYPE   ·   LV '+ally.level,288,240);ctx.fillStyle='#dfe6d4';ctx.fillRect(288,246,162,5);ctx.fillStyle=ally.hp/ally.max>.4?'#86b97c':'#e08a5d';ctx.fillRect(288,246,162*clamp(ally.hp/ally.max,0,1),5);
    drawCritter(battle.foe,143,122,2.7,true);drawCritter(ally.id,356,197,2.5,false);
    if(battle.message){rounded(12,265,456,45,5,'#183a3e','#a6c590');ctx.fillStyle='#f3f0d7';ctx.font='10px "DM Sans"';ctx.fillText(battle.message,23,284);ctx.fillStyle='#bad38e';ctx.font='8px "DM Mono"';ctx.fillText(battle.phase==='over'?'Z  CONTINUE':'YOUR TURN',390,299)}
  }
  function draw(){tick++;ctx.clearRect(0,0,W,H);if(mode==='world')drawWorldMode();else drawBattle();if(toastTimer>0){toastTimer-=16;if(toastTimer<=0)document.getElementById('toast').classList.remove('show')}requestAnimationFrame(draw)}
  function refreshJournal(){const list=document.getElementById('teamList');list.innerHTML='';team.forEach((m,i)=>{const s=species[m.id],card=document.createElement('div');card.className='team-card';card.title='Tap to inspect '+s.name;card.innerHTML=`<div class="team-sprite" style="background:${s.color}22;color:${s.color}">${s.icon}</div><div class="team-info"><strong>${s.name}</strong><small>${s.type} · ${m.hp}/${m.max} HP</small><div class="hpbar"><i style="width:${100*m.hp/m.max}%;background:${m.hp/m.max>.4?'#8cbd82':'#df8965'}"></i></div></div><span class="level">Lv ${m.level}</span>`;card.onclick=()=>openCreature(i);list.appendChild(card)});document.getElementById('teamCount').textContent=String(team.length).padStart(2,'0')+' / 06';document.getElementById('sightingCount').textContent=String(seen.size).padStart(2,'0')+' SEEN';const grid=document.getElementById('dexGrid');grid.innerHTML='';species.forEach((s,i)=>{const d=document.createElement('div');d.className='dex-cell'+(seen.has(i)?' found':'');d.dataset.num=String(i+1).padStart(2,'0');d.textContent=seen.has(i)?s.icon:'·';d.title=seen.has(i)?s.name:'Not sighted yet';grid.appendChild(d)});document.getElementById('questProgress').textContent=questComplete?'A new friend for the road. Quest complete!':talked?'Find a wild friend in the tall grass.':'Talk to the guide near the path.';document.querySelector('.xp-track i').style.width=Math.min(100,28+team.reduce((a,m)=>a+m.xp,0)*2)+'%';}
  refreshJournal();
  function openModal(html){const root=document.getElementById('modalRoot');root.innerHTML=`<div class="modal-backdrop"><div class="modal">${html}</div></div>`;root.querySelector('.modal-backdrop').addEventListener('click',e=>{if(e.target===e.currentTarget)closeModal()});root.querySelectorAll('[data-close]').forEach(b=>b.onclick=closeModal)}
  function closeModal(){document.getElementById('modalRoot').innerHTML='';menuOpen=false}
  function openJournal(){if(mode==='battle'){setToast('Finish your encounter first!');return}menuOpen=true;const owned=team.map(m=>species[m.id].name).join(', ');openModal(`<div class="modal-top"><div class="eyebrow">FIELD JOURNAL · DAY 01</div><button class="modal-close" data-close>×</button></div><h2>Notes from the trail</h2><p>There's a whole world just past the village green. Take the slow path, say hello, and keep an eye out in the rustling grass.</p><div class="journal-detail"><div class="detail-item"><b>COMPANIONS</b><span>${owned}</span></div><div class="detail-item"><b>FIELD SIGHTINGS</b><span>${seen.size} of ${species.length} little lives</span></div><div class="detail-item"><b>POCKET LURES</b><span>${items} wild-seed capsules</span></div><div class="detail-item"><b>PLACES FOUND</b><span>Sunmeadow${seen.size>2?' · more out there':''}</span></div></div><p><b>Tip:</b> Walk through waving grass to meet wild creatures. Weaken one, then toss a wild-seed capsule to invite it along. Visit the lantern to rest.</p><div class="modal-actions"><button data-close>BACK TO WANDERING</button><button class="secondary" id="saveBtn">SAVE JOURNAL</button></div>`);document.getElementById('saveBtn').onclick=()=>{save();setToast('Your field journal is saved.')};}
  function openCreature(i){const m=team[i],s=species[m.id];openModal(`<div class="modal-top"><div class="eyebrow">COMPANION PROFILE</div><button class="modal-close" data-close>×</button></div><h2>${s.icon} ${s.name}</h2><p>A ${s.type.toLowerCase()}-type friend from ${s.region}. Every creature you meet has its own little way of seeing the world.</p><div class="journal-detail"><div class="detail-item"><b>LEVEL</b><span>${m.level}</span></div><div class="detail-item"><b>VITALITY</b><span>${m.hp} / ${m.max} HP</span></div><div class="detail-item"><b>FIELD NOTES</b><span>${caught.has(m.id)?'Traveling with you':'Seen in the wild'}</span></div><div class="detail-item"><b>GROWTH</b><span>${m.xp} trail points</span></div></div><div class="modal-actions"><button data-close>GOT IT</button></div>`)}
  function openDialog(name,text,action){dialog={name,text,action};}
  function interact(){if(mode==='battle')return;if(dialog){advanceDialog();return}const fx=player.x+(player.face==='right'?1:player.face==='left'?-1:0),fy=player.y+(player.face==='down'?1:player.face==='up'?-1:0);
    if((Math.abs(fx-13)+Math.abs(fy-42)<=1)||(Math.abs(player.x-13)+Math.abs(player.y-42)<=1)){team.forEach(m=>m.hp=m.max);refreshJournal();setToast('The lantern’s warmth restored everyone.');save();return}
    const npc=NPCS.find(n=>Math.abs(n.x-fx)+Math.abs(n.y-fy)<=1||Math.abs(n.x-player.x)+Math.abs(n.y-player.y)<=1);
    if(npc){if(npc.kind==='guide'){if(!talked){talked=true;openDialog('Mira, field guide','Hey, new boots! The meadow is full of curious little neighbors. Take these five seed-capsules. A gentle toss after a scuffle can make a new friend.',()=>{items=5;refreshJournal();save()})}else if(!questComplete){openDialog('Mira, field guide',seen.size>1?'Look at you, already making field notes! Try inviting a wild friend to walk with you.':'The waving grass along the trail is a lovely place to start. Bring a wild friend home and tell me what you learned.',null)}else openDialog('Mira, field guide','The world gets bigger every time you say hello. Tidepool Coast is east; Whisperwood is beyond the north trail. Come back with stories!',null)}else if(npc.kind==='kid')openDialog('Pip','I saw a Pufflark stealing berries by the old bridge! It sings when the breeze turns warm.',null);else if(npc.kind==='elder')openDialog('Sol','That lantern gives the softest light. Stand nearby and say hello if your companions need a rest.',null);else if(npc.kind==='ranger')openDialog('Tavi, trail ranger','Whisperwood is a patchwork of tiny trails. Bramblets hide in the rustling grass, but they are gentler than they look.',null);else if(npc.kind==='fisher')openDialog('Reed, shore watcher','Ripplefins surf the tide pools at sunrise. The water is deep, but a path winds around the quiet cove.',null);else openDialog('Uma, ridge walker','The Highstone Rise is a little steep. Voltkit leaves tiny sparks on the rocks after sundown.',null);return}
    const under=tileAt(player.x,player.y);if(under==='wall')setToast('A quiet little cottage.');else if(under==='water')setToast('The water is too deep to cross.');else setToast('Just the rustle of leaves and a far-off bird.');
  }
  function advanceDialog(){if(!dialog)return;const d=dialog;dialog=null;if(d.action)d.action()}
  function move(dx,dy){if(mode!=='world'||dialog||menuOpen)return;const nx=player.x+dx,ny=player.y+dy;player.face=dx>0?'right':dx<0?'left':dy>0?'down':'up';if(isBlocked(nx,ny))return;player.x=nx;player.y=ny;player.steps++;totalSteps++;player.moving=true;setTimeout(()=>player.moving=false,115);const t=tileAt(nx,ny);if(t==='tall'&&Math.random()<.14)startEncounter();else if(totalSteps%8===0){save()}}
  function weightedWild(){const reg=currentRegion();let pool=reg.label==='Whisperwood'?[0,4,4,5,3]:reg.label==='Tidepool Coast'?[2,2,3,0]:reg.label==='Highstone Rise'?[6,6,7,4]:[0,0,1,3,4];return pool[Math.floor(Math.random()*pool.length)]}
  function startEncounter(id){if(mode!=='world'||dialog)return;const foe=id??weightedWild();mode='battle';seen.add(foe);const m=team[0],lv=3+Math.floor(Math.random()*3);battle={foe,level:lv,foeMax:species[foe].hp+lv*2,foeHp:species[foe].hp+lv*2,phase:'player',message:`A wild ${species[foe].name} peeked out of the grass!`};refreshJournal();renderBattleControls();}
  function renderBattleControls(){document.querySelector('.play-controls').style.display='none';document.querySelector('.mobile-actions').style.display='none';let el=document.getElementById('battleControls');if(!el){el=document.createElement('div');el.id='battleControls';el.className='battle-controls';document.querySelector('.screen-frame').insertAdjacentElement('afterend',el)}el.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 4px 2px';el.innerHTML=`<div><div class="eyebrow">A WILD FRIEND APPEARED</div><div class="battle-note">Choose a gentle move.</div></div><div class="battle-actions"><button data-act="attack">🌿  NUDGE</button><button data-act="special">✦  GLOW</button><button class="capture" data-act="capture">◉  SEED (${items})</button><button class="run" data-act="run">WAVE BYE</button></div>`;el.querySelectorAll('button').forEach(b=>b.onclick=()=>battleAction(b.dataset.act));}
  function removeBattleControls(){document.getElementById('battleControls')?.remove();document.querySelector('.play-controls').style.display='flex';document.querySelector('.mobile-actions').style.display=''}
  function battleAction(action){if(mode!=='battle'||battle.phase==='over')return;const ally=team[0],as=species[ally.id],foe=species[battle.foe];if(action==='run'){battle.phase='over';battle.message='You waved goodbye, and the little creature scampered off.';setTimeout(endBattle,1000);return}if(action==='capture'){if(items<=0){battle.message='No seed-capsules left!';return}items--;const chance=.23+.59*(1-battle.foeHp/battle.foeMax);if(Math.random()<chance){battle.phase='over';battle.message=`The ${foe.name} joined your field journal!`;caught.add(battle.foe);if(team.length<6)team.push({id:battle.foe,hp:battle.foeMax,max:battle.foeMax,level:battle.level,xp:0});else battle.message=`${foe.name} is in your journal, but your trail team is full.`;if(talked&&!questComplete){questComplete=true;setToast('Field quest complete · Mira’s trust +1')}refreshJournal();save();setTimeout(endBattle,1350);renderBattleControls();return}battle.message=`The seed opened — ${foe.name} is still curious, but not ready.`;enemyTurn();return}
    const power=action==='special'?as.atk+4:as.atk;const damage=Math.max(2,Math.floor(power*(.75+Math.random()*.55)));battle.foeHp=Math.max(0,battle.foeHp-damage);if(battle.foeHp===0){battle.phase='over';ally.xp+=4+battle.level;let lvMsg='';if(ally.xp>=ally.level*10){ally.xp=0;ally.level++;ally.max+=3;ally.hp=Math.min(ally.max,ally.hp+5);lvMsg=` ${as.name} grew to level ${ally.level}!`}battle.message=`A kind ${action==='special'?'glow':'nudge'}! ${foe.name} feels safe. +${4+battle.level} trail points.${lvMsg}`;refreshJournal();save();setTimeout(endBattle,1550);renderBattleControls();return}battle.message=`${as.name} used ${action==='special'?'a soft glow':'a friendly nudge'}!`;renderBattleControls();setTimeout(enemyTurn,550);}
  function enemyTurn(){if(mode!=='battle'||battle.phase==='over')return;const ally=team[0],foe=species[battle.foe];const dmg=Math.max(1,Math.floor(foe.atk*(.55+Math.random()*.5)));ally.hp=Math.max(0,ally.hp-dmg);if(ally.hp===0){ally.hp=1;battle.message=`${foe.name} was playful — ${species[ally.id].name} needs a breather. Visit the village lantern!`;battle.phase='over';setTimeout(endBattle,1400)}else{battle.message=`${foe.name} gave a playful bump. ${species[ally.id].name} lost ${dmg} HP.`;refreshJournal()}renderBattleControls()}
  function endBattle(){if(mode!=='battle')return;mode='world';battle=null;removeBattleControls();save();}
  function advanceBattle(){if(mode!=='battle')return;if(battle.phase==='over'){endBattle();return}setToast('Choose a move below!')}
  function advanceDialog(){if(!dialog)return;const d=dialog;dialog=null;if(d.action)d.action()}
  function keydown(e){const key=e.key.toLowerCase();if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(key))e.preventDefault();if(key==='x'||key==='escape'){if(menuOpen){closeModal();return}if(mode==='world')openJournal();return}if(key==='z'||key===' '||key==='enter'){if(mode==='battle')advanceBattle();else interact();return}if(mode==='battle'||dialog||menuOpen)return;if(key==='arrowup'||key==='w')move(0,-1);if(key==='arrowdown'||key==='s')move(0,1);if(key==='arrowleft'||key==='a')move(-1,0);if(key==='arrowright'||key==='d')move(1,0)}
  window.addEventListener('keydown',keydown);
  document.querySelectorAll('[data-key]').forEach(b=>{const run=e=>{e.preventDefault();const k=b.dataset.key.toLowerCase();if(k==='z'){if(mode==='battle')advanceBattle();else interact()}else if(k==='x')openJournal();else if(k.startsWith('arrow')){const [dx,dy]=k==='arrowup'?[0,-1]:k==='arrowdown'?[0,1]:k==='arrowleft'?[-1,0]:[1,0];move(dx,dy)}};b.addEventListener('click',run)});
  document.getElementById('journalButton').onclick=openJournal;
  document.getElementById('soundToggle').onclick=e=>{sound=!sound;e.currentTarget.classList.toggle('muted',!sound);e.currentTarget.innerHTML=(sound?'♪':'♩')+' <span>Sound '+(sound?'on':'off')+'</span>';setToast(sound?'Field sounds are on.':'Field sounds are off.')};
  document.addEventListener('visibilitychange',()=>{if(document.hidden)save()});window.addEventListener('beforeunload',save);
  // Dialog advance handler is installed above; keep the pointer controls friendly on mobile.
  draw();
})();
