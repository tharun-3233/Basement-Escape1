(() => {
  'use strict';
  const canvas = document.querySelector('#game');
  const ctx = canvas.getContext('2d');
  const hint = document.querySelector('#hint');
  const objective = document.querySelector('#objective');
  const menu = document.querySelector('#main-menu');
  const panel = document.querySelector('#menu-panel');
  const panelTitle = document.querySelector('#panel-title');
  const panelBody = document.querySelector('#panel-body');
  const panelKicker = document.querySelector('#panel-kicker');
  let soundEnabled = true, audioContext = null, masterGain = null, musicStarted = false;
  const keys = new Set();
  const player = { x: 0, y: 0, radius: 11, speed: 190, facing: 1 };
  let width = 0, height = 0, scale = 1, lastTime = 0, time = 0;
  const rand = (n) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

  // A quiet, original ambient drone; Web Audio starts only after a menu gesture.
  function startMusic() {
    if (!soundEnabled || musicStarted) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    audioContext = audioContext || new AudioCtx();
    if (audioContext.state === 'suspended') audioContext.resume();
    masterGain = audioContext.createGain(); masterGain.gain.value = .0001; masterGain.connect(audioContext.destination);
    const now = audioContext.currentTime;
    masterGain.gain.setTargetAtTime(.13, now, 2.2);
    [55, 55.8, 82.4].forEach((frequency, i) => {
      const oscillator = audioContext.createOscillator(), gain = audioContext.createGain();
      oscillator.type = i === 2 ? 'sine' : 'triangle'; oscillator.frequency.value = frequency;
      gain.gain.value = i === 2 ? .13 : .24; oscillator.connect(gain); gain.connect(masterGain); oscillator.start();
    });
    const noiseBuffer = audioContext.createBuffer(1, audioContext.sampleRate * 2, audioContext.sampleRate);
    const data = noiseBuffer.getChannelData(0); for (let i=0;i<data.length;i++) data[i]=(Math.random()*2-1)*.035;
    const noise = audioContext.createBufferSource(), filter = audioContext.createBiquadFilter(), noiseGain = audioContext.createGain();
    noise.buffer=noiseBuffer;noise.loop=true;filter.type='lowpass';filter.frequency.value=170;noiseGain.gain.value=.16;
    noise.connect(filter);filter.connect(noiseGain);noiseGain.connect(masterGain);noise.start();musicStarted=true;
  }
  function showPanel(kicker,title,content) { panelKicker.textContent=kicker;panelTitle.textContent=title;panelBody.innerHTML=content;panel.hidden=false; }
  function closePanel() { panel.hidden=true; }

  document.querySelector('#play-button').addEventListener('click',()=>{startMusic();closePanel();menu.classList.add('leaving');setTimeout(()=>menu.hidden=true,750);});
  document.querySelector('#levels-button').addEventListener('click',()=>{startMusic();showPanel('CHOOSE YOUR DESCENT','LEVEL SELECTION','<div class="level-list"><button class="level-option selected" data-level="1"><span>01 &nbsp; THE BASEMENT</span><small>AVAILABLE</small></button><button class="level-option" data-level="2"><span>02 &nbsp; THE FLOODED WING</span><small>LOCKED</small></button><button class="level-option" data-level="3"><span>03 &nbsp; BELOW THE HOUSE</span><small>LOCKED</small></button></div>');});
  document.querySelector('#instructions-button').addEventListener('click',()=>{startMusic();showPanel('BEFORE YOU BEGIN','INSTRUCTIONS','<div class="panel-copy">Use <strong>W A S D</strong> or the <strong>arrow keys</strong> to move through the basement. Search the room for a way out. The door is locked… for now.<br><br>Keep moving. You are not alone down here.</div>');});
  document.querySelector('#sound-button').addEventListener('click',()=>{soundEnabled=!soundEnabled;document.querySelector('#sound-state').textContent=soundEnabled?'ON':'OFF';if(soundEnabled){startMusic();if(masterGain&&audioContext)masterGain.gain.setTargetAtTime(.13,audioContext.currentTime,.25);}else if(masterGain&&audioContext)masterGain.gain.setTargetAtTime(.0001,audioContext.currentTime,.2);});
  document.querySelector('#exit-button').addEventListener('click',()=>{startMusic();showPanel('LEAVING SO SOON?','EXIT GAME','<div class="panel-copy">The basement door is still locked. Close this browser tab to leave the game.<br><br><button class="level-option" id="stay-button"><span>STAY IN THE BASEMENT</span><small>RETURN</small></button></div>');});
  document.querySelector('#panel-close').addEventListener('click',closePanel);
  panel.addEventListener('click',e=>{if(e.target.closest('#stay-button'))closePanel();const level=e.target.closest('[data-level]');if(level){document.querySelectorAll('.level-option[data-level]').forEach(item=>item.classList.remove('selected'));level.classList.add('selected');if(level.dataset.level!=='1'){level.querySelector('small').textContent='COMING SOON';}}});

  function resize() {
    const rect = canvas.getBoundingClientRect();
    scale = Math.min(window.devicePixelRatio || 1, 2);
    width = rect.width; height = rect.height;
    canvas.width = Math.round(width * scale); canvas.height = Math.round(height * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    player.x = player.x || width * .5; player.y = player.y || height * .72;
  }
  function line(x1,y1,x2,y2,color,w=1) { ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.strokeStyle=color; ctx.lineWidth=w; ctx.stroke(); }
  function drawRoom() {
    const horizon = height * .52;
    const wall = ctx.createLinearGradient(0,0,0,horizon); wall.addColorStop(0,'#171a19'); wall.addColorStop(1,'#282a25');
    ctx.fillStyle=wall; ctx.fillRect(0,0,width,horizon);
    // Old stone wall panels and mortar
    const rows=6, cellW=Math.max(80,width/9), rowH=horizon/rows;
    for(let r=0;r<rows;r++) for(let c=-1;c<Math.ceil(width/cellW)+1;c++) {
      const x=c*cellW+(r%2)*cellW*.5, y=r*rowH;
      const shade=23+Math.floor(rand(r*31+c*7)*11);
      ctx.fillStyle=`rgb(${shade},${shade+2},${shade})`; ctx.fillRect(x+1,y+1,cellW-2,rowH-2);
      ctx.strokeStyle='#8b887622'; ctx.strokeRect(x+1,y+1,cellW-2,rowH-2);
      for(let k=0;k<3;k++){const px=x+rand(r*99+c*10+k)*cellW,py=y+rand(r*91+c*8+k)*rowH;ctx.fillStyle='#b8b19a0a';ctx.fillRect(px,py,rand(k+8)*25+4,1);}
    }
    // Receding concrete floor
    const floor=ctx.createLinearGradient(0,horizon,0,height); floor.addColorStop(0,'#292923');floor.addColorStop(.45,'#1b1c19');floor.addColorStop(1,'#101211');
    ctx.fillStyle=floor;ctx.fillRect(0,horizon,width,height-horizon);
    for(let i=0;i<13;i++){const y=horizon+Math.pow(i/13,1.65)*(height-horizon);line(0,y,width,y,'#aaa28b14',1);}
    for(let i=-5;i<=5;i++){line(width/2+i*8,horizon,width/2+i*width*.18,height,'#aaa28b12',1);}
    // Back wall trim
    line(0,horizon,width,horizon,'#6b6350',3);line(0,horizon+5,width,horizon+5,'#080909',3);
    // Back door, heavy timber
    const dx=width*.5, dw=Math.min(105,width*.13), dh=Math.min(190,height*.3), dy=horizon-dh+5;
    ctx.fillStyle='#090b0a';ctx.fillRect(dx-dw/2-8,dy-8,dw+16,dh+13);
    const dg=ctx.createLinearGradient(dx-dw/2,dy,dx+dw/2,dy);dg.addColorStop(0,'#30251d');dg.addColorStop(.5,'#483529');dg.addColorStop(1,'#211d19');ctx.fillStyle=dg;ctx.fillRect(dx-dw/2,dy,dw,dh);
    ctx.strokeStyle='#857057';ctx.lineWidth=2;ctx.strokeRect(dx-dw/2+5,dy+5,dw-10,dh-10);
    for(let i=0;i<4;i++){line(dx-dw*.42+i*dw*.28,dy+8,dx-dw*.42+i*dw*.28,dy+dh-8,'#130f0d88',3);}
    ctx.fillStyle='#b39362';ctx.beginPath();ctx.arc(dx+dw*.34,dy+dh*.55,3,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#c37e44';ctx.globalAlpha=.13+Math.sin(time*2)*.025;ctx.beginPath();ctx.ellipse(dx,dy+dh*.58,dw*.9,dh*.9,0,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
    // Ceiling pipes, bent and rusted
    const pipeY=horizon*.18;
    ctx.lineCap='round';line(-20,pipeY,width*.68,pipeY,'#080a09',13);line(-20,pipeY-2,width*.68,pipeY-2,'#59605a',7);line(-20,pipeY-4,width*.68,pipeY-4,'#858578',2);
    line(width*.68,pipeY,width*.68,pipeY+height*.21,'#080a09',13);line(width*.68-2,pipeY,width*.68-2,pipeY+height*.21,'#555b55',7);
    line(width*.72,pipeY*.55,width+10,pipeY*.55,'#080a09',9);line(width*.72,pipeY*.55-1,width+10,pipeY*.55-1,'#66685f',4);
    for(let i=0;i<5;i++){const x=width*(.08+i*.19);line(x,pipeY-9,x,pipeY+6,'#101211',3);line(x-7,pipeY-9,x+7,pipeY-9,'#696b60',2);}
    // Hanging bare bulb and sickly light pool
    const bx=width*.78, by=height*.3;line(bx,pipeY*.55,bx,by-12,'#777366',2);
    const glow=ctx.createRadialGradient(bx,by,3,bx,by,Math.min(width,height)*.26);glow.addColorStop(0,'#d0a76520');glow.addColorStop(1,'#d0a76500');ctx.fillStyle=glow;ctx.fillRect(bx-width*.3,by-height*.3,width*.6,height*.6);
    ctx.fillStyle='#d7c18a';ctx.beginPath();ctx.ellipse(bx,by,5,8,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#e4bc6740';ctx.beginPath();ctx.arc(bx,by,11,0,Math.PI*2);ctx.fill();
    // Shelving, jars, and boxes on the left
    const sx=width*.1, sy=horizon*.48, sw=width*.18;
    ctx.fillStyle='#0d0e0d';ctx.fillRect(sx,sy,sw,5);ctx.fillRect(sx,sy+height*.1,sw,5);ctx.fillRect(sx+5,sy,5,height*.1);ctx.fillRect(sx+sw-9,sy,5,height*.1);
    for(let i=0;i<5;i++){const x=sx+10+i*sw*.17;ctx.fillStyle=i%2?'#53605a':'#62513c';ctx.fillRect(x,sy-20-(i%2)*3,10,20);ctx.fillStyle='#a49a7b';ctx.fillRect(x+2,sy-22-(i%2)*3,6,3);}
    ctx.fillStyle='#28231d';ctx.fillRect(sx+12,sy+height*.1-30,sw*.42,28);ctx.strokeStyle='#574b39';ctx.strokeRect(sx+12,sy+height*.1-30,sw*.42,28);
    // Right-side old fuse box
    const fx=width*.87, fy=horizon*.43;ctx.fillStyle='#171916';ctx.fillRect(fx,fy,Math.min(50,width*.07),height*.14);ctx.strokeStyle='#77705c';ctx.strokeRect(fx,fy,Math.min(50,width*.07),height*.14);
    for(let i=0;i<3;i++){ctx.fillStyle='#887f66';ctx.fillRect(fx+8,fy+10+i*16,Math.min(28,width*.04),4);}ctx.fillStyle='#a74e37';ctx.beginPath();ctx.arc(fx+12,fy+height*.11,3,0,Math.PI*2);ctx.fill();
    // Scattered debris and damp stains
    for(let i=0;i<20;i++){const x=rand(i+70)*width,y=horizon+rand(i+130)*(height-horizon);ctx.fillStyle=i%3?'#090a0988':'#756b4c22';ctx.beginPath();ctx.ellipse(x,y,3+rand(i)*12,1+rand(i+5)*4,rand(i)*3,0,Math.PI*2);ctx.fill();}
    for(let i=0;i<4;i++){const x=width*(.12+i*.23),y=horizon+height*.12+rand(i+77)*height*.2;ctx.fillStyle='#9b83401c';ctx.beginPath();ctx.ellipse(x,y,30+rand(i)*28,12+rand(i+1)*12,0,0,Math.PI*2);ctx.fill();}
    // Foreground crate
    const cx=width*.83, cy=height*.78, cw=Math.min(95,width*.13), ch=Math.min(65,height*.11);
    ctx.fillStyle='#171714';ctx.fillRect(cx,cy,cw,ch);ctx.fillStyle='#352c22';ctx.fillRect(cx+3,cy+3,cw-6,ch-6);ctx.strokeStyle='#594a36';ctx.strokeRect(cx+3,cy+3,cw-6,ch-6);line(cx+7,cy+ch*.32,cx+cw-7,cy+ch*.32,'#171512',3);line(cx+cw*.34,cy+5,cx+cw*.34,cy+ch-5,'#1d1914',3);
  }
  function drawPlayer() {
    const x=player.x,y=player.y,bob=Math.sin(time*8)*1.5;
    ctx.save();ctx.translate(x,y+bob);ctx.scale(player.facing,1);
    ctx.fillStyle='#0009';ctx.beginPath();ctx.ellipse(0,16,15,6,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#171918';ctx.beginPath();ctx.moveTo(-9,9);ctx.lineTo(-8,-3);ctx.quadraticCurveTo(0,-10,8,-3);ctx.lineTo(10,10);ctx.closePath();ctx.fill();
    ctx.fillStyle='#8e806c';ctx.beginPath();ctx.arc(0,-8,6,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#151615';ctx.beginPath();ctx.ellipse(1,-10,7,4,-.1,Math.PI,Math.PI*2);ctx.fill();
    ctx.fillStyle='#d2a765';ctx.globalAlpha=.6;ctx.beginPath();ctx.arc(3,-8,1,0,Math.PI*2);ctx.fill();ctx.restore();ctx.globalAlpha=1;
  }
  function update(dt) {
    let dx=0,dy=0;if(keys.has('a')||keys.has('arrowleft'))dx--;if(keys.has('d')||keys.has('arrowright'))dx++;if(keys.has('w')||keys.has('arrowup'))dy--;if(keys.has('s')||keys.has('arrowdown'))dy++;
    if(dx||dy){const n=Math.hypot(dx,dy);dx/=n;dy/=n;player.x+=dx*player.speed*dt;player.y+=dy*player.speed*dt;if(dx)player.facing=Math.sign(dx);}
    player.x=Math.max(20,Math.min(width-20,player.x));player.y=Math.max(height*.53,Math.min(height-28,player.y));
    const near=Math.hypot(player.x-width*.5,player.y-height*.52)<100;
    objective.textContent=near?'The door is locked':'Find a way out';hint.textContent=near?'The door won’t move. There must be another way…':'Something is waiting in the dark.';
  }
  function frame(now){const dt=Math.min((now-lastTime)/1000||0,.04);lastTime=now;time+=dt;ctx.clearRect(0,0,width,height);drawRoom();update(dt);drawPlayer();requestAnimationFrame(frame);}
  window.addEventListener('resize',resize);
  window.addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){e.preventDefault();keys.add(k);}});
  window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>keys.clear());
  resize();requestAnimationFrame(frame);
})();
