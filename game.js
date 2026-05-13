
const canvas = document.getElementById('game'), ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score'), livesEl = document.getElementById('lives');
const levelEl = document.getElementById('level'), highScoreEl = document.getElementById('highScore');
const overlay = document.getElementById('overlay');
const keys = {};
let audioCtx;

const state = {score:0,lives:3,level:1,running:false,highScore:+localStorage.getItem('cowboysHighScore')||0};
highScoreEl.textContent = state.highScore;

let player, bullets, enemies, enemyBullets, boss, enemyDir=1, cooldown=0, last=0;

document.addEventListener('keydown', e => { keys[e.key.toLowerCase()] = true; if(e.code==='Space') e.preventDefault(); });
document.addEventListener('keyup', e => keys[e.key.toLowerCase()] = false);

function bindTouch(id, key){
  const el = document.getElementById(id);
  el.addEventListener('touchstart', e => { e.preventDefault(); keys[key]=true; });
  el.addEventListener('touchend', e => { e.preventDefault(); keys[key]=false; });
  el.addEventListener('mousedown', ()=> keys[key]=true);
  el.addEventListener('mouseup', ()=> keys[key]=false);
}
bindTouch('leftBtn','arrowleft');
bindTouch('rightBtn','arrowright');
bindTouch('shootBtn',' ');

function beep(freq=440, duration=0.08){
  if(!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
  osc.frequency.value = freq; gain.gain.value = 0.05;
  osc.connect(gain); gain.connect(audioCtx.destination);
  osc.start(); osc.stop(audioCtx.currentTime + duration);
}

function updateHud(){
  scoreEl.textContent = state.score;
  livesEl.textContent = state.lives;
  levelEl.textContent = state.level;
  if(state.score > state.highScore){
    state.highScore = state.score;
    localStorage.setItem('cowboysHighScore', state.highScore);
    highScoreEl.textContent = state.highScore;
  }
}

function reset(){
  state.score = 0; state.lives = 3; state.level = 1;
  initLevel();
}

function initLevel(){
  player = {x:450,y:540,w:60,h:30,speed:420};
  bullets=[]; enemyBullets=[]; enemies=[]; boss=null; enemyDir=1; cooldown=0;
  if(state.level < 3){
    for(let r=0;r<2+state.level;r++)
      for(let c=0;c<10;c++)
        enemies.push({x:70+c*80,y:50+r*55,w:46,h:30});
  } else {
    boss = {x:380,y:60,w:200,h:80,hp:40,dir:1};
  }
  updateHud();
}

function hit(a,b){ return a && b && a.x<b.x+b.w && a.x+a.w>b.x && a.y<b.y+b.h && a.y+a.h>b.y; }

function shoot(){
  if(cooldown>0) return;
  bullets.push({x:player.x+28,y:player.y,w:4,h:14,speed:700});
  cooldown=.25; beep(880,0.05);
}

function update(dt){
  if((keys['a']||keys['arrowleft']) && player.x>0) player.x -= player.speed*dt;
  if((keys['d']||keys['arrowright']) && player.x+player.w<canvas.width) player.x += player.speed*dt;
  if(keys[' ']||keys['space']) shoot();
  cooldown=Math.max(0,cooldown-dt);

  bullets.forEach(b=>b.y -= b.speed*dt);
  bullets = bullets.filter(b=>b.y>-20);
  enemyBullets.forEach(b=>b.y += b.speed*dt);
  enemyBullets = enemyBullets.filter(b=>b.y<620);

  if(boss){
    boss.x += boss.dir * 180 * dt;
    if(boss.x<20 || boss.x+boss.w>canvas.width-20) boss.dir *= -1;
    if(Math.random()<0.05) enemyBullets.push({x:boss.x+boss.w/2,y:boss.y+boss.h,w:6,h:18,speed:300});
    bullets.forEach((b,bi)=>{ if(hit(b,boss)){ bullets.splice(bi,1); boss.hp--; state.score += 50; beep(220,0.03); }});
    if(boss.hp<=0) victory();
  } else {
    let edge=false;
    enemies.forEach(e=>{ e.x += enemyDir*(40+state.level*15)*dt; if(e.x<10||e.x+e.w>canvas.width-10) edge=true; });
    if(edge){ enemyDir*=-1; enemies.forEach(e=>e.y += 18); }
    if(Math.random()<0.02+state.level*0.01 && enemies.length){
      let s=enemies[Math.floor(Math.random()*enemies.length)];
      enemyBullets.push({x:s.x+s.w/2,y:s.y+s.h,w:4,h:12,speed:260+state.level*50});
    }
    bullets.forEach((b,bi)=>enemies.forEach((e,ei)=>{ if(hit(b,e)){ bullets.splice(bi,1); enemies.splice(ei,1); state.score += 100; beep(330,0.03); }}));
    if(enemies.length===0){ state.level++; initLevel(); }
  }

  enemyBullets.forEach((b,i)=>{ if(hit(b,player)){ enemyBullets.splice(i,1); state.lives--; beep(110,0.15); if(state.lives<=0) gameOver(); }});
  updateHud();
}

function draw(){
  ctx.clearRect(0,0,canvas.width,canvas.height);
  // player
  ctx.fillStyle='#002244'; ctx.fillRect(player.x,player.y,player.w,player.h);
  ctx.fillStyle='#c0c0c0'; ctx.fillRect(player.x+22,player.y+8,16,16);

  // enemies
  ctx.fillStyle='#6b3e26';
  enemies.forEach(e=>{ ctx.fillRect(e.x,e.y,e.w,e.h); ctx.fillStyle='#fff'; ctx.fillRect(e.x+8,e.y+12,e.w-16,3); ctx.fillStyle='#6b3e26'; });

  // boss
  if(boss){
    ctx.fillStyle='#002244'; ctx.fillRect(boss.x,boss.y,boss.w,boss.h);
    ctx.fillStyle='#c0c0c0'; ctx.fillRect(boss.x+20,boss.y+20,boss.w-40,20);
    ctx.fillStyle='red'; ctx.fillRect(boss.x,boss.y-12,boss.w,8);
    ctx.fillStyle='lime'; ctx.fillRect(boss.x,boss.y-12,boss.w*(boss.hp/40),8);
  }

  ctx.fillStyle='#fff'; bullets.forEach(b=>ctx.fillRect(b.x,b.y,b.w,b.h));
  ctx.fillStyle='#ff4d4d'; enemyBullets.forEach(b=>ctx.fillRect(b.x,b.y,b.w,b.h));
}

function loop(ts){
  if(!state.running) return;
  const dt = Math.min((ts-last)/1000 || 0, 0.033);
  last = ts;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}

function show(title,msg){
  overlay.classList.remove('hidden');
  overlay.innerHTML = `<div class="card"><h1>${title}</h1><p>${msg}</p><button onclick="start()">Play Again</button></div>`;
}

function gameOver(){ state.running=false; show('Game Over', `Final Score: ${state.score}`); }
function victory(){ state.running=false; show('🏆 Super Bowl Victory!', `You defeated the final boss and scored ${state.score} points!`); }

window.start = function(){
  reset();
  overlay.classList.add('hidden');
  state.running = true;
  last = performance.now();
  requestAnimationFrame(loop);
};

document.getElementById('startBtn').addEventListener('click', start);
