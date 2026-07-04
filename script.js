(() => {
  'use strict';

  // 挙式開始に合わせたカウントダウン。必要なら時刻だけ変更してください。
  const TARGET = new Date('2026-08-08T14:40:00+09:00');

  const ids = ['days','hours','minutes','seconds'];
  const el = Object.fromEntries(ids.map(id => [id, document.getElementById(id)]));
  const last = { days:null, hours:null, minutes:null, seconds:null };

  function pad2(n){ return String(n).padStart(2,'0'); }
  function setText(key, value){
    const text = key === 'days' ? String(value) : pad2(value);
    if (last[key] !== text) {
      el[key].textContent = text;
      el[key].classList.remove('tick');
      void el[key].offsetWidth;
      el[key].classList.add('tick');
      setTimeout(() => el[key].classList.remove('tick'), 260);
      last[key] = text;
    }
  }
  function updateCountdown(){
    let diff = TARGET.getTime() - Date.now();
    if (diff < 0) diff = 0;
    const totalSeconds = Math.floor(diff / 1000);
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    setText('days', days); setText('hours', hours); setText('minutes', minutes); setText('seconds', seconds);
  }
  updateCountdown();
  setInterval(updateCountdown, 1000);

  const canvas = document.getElementById('effects');
  const ctx = canvas.getContext('2d', { alpha:true });
  let W = 0, H = 0, DPR = 1;
  let particles = [];
  let lastFrame = performance.now();
  let spawnCarry = 0;

  const rand = (a,b) => a + Math.random() * (b-a);
  const waveY = (x, t) => H * 0.735 + Math.sin((x / W) * Math.PI * 2.15 + t * 0.00115) * (H * 0.010) + Math.sin((x / W) * Math.PI * 5.0 + t * 0.00065) * (H * 0.004);

  function resize(){
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.floor(W * DPR);
    canvas.height = Math.floor(H * DPR);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    particles = particles.filter(p => p.x >= 0 && p.x <= W && p.y >= 0 && p.y <= H);
  }
  window.addEventListener('resize', resize, { passive:true });
  resize();

  function addParticle(t){
    const x = rand(0, W);
    const y = waveY(x, t) + rand(-6, 10);
    const big = Math.random() < 0.12;
    particles.push({
      x, y,
      vx: rand(-0.18, 0.18),
      vy: rand(-0.78, -0.26),
      life: big ? rand(1.7, 2.7) : rand(1.0, 2.0),
      maxLife: 0,
      r: big ? rand(1.8, 3.2) : rand(0.55, 1.7),
      tw: rand(0, Math.PI * 2),
      spin: rand(1.8, 4.5),
      type: big && Math.random() < 0.55 ? 'star' : 'dot'
    });
    particles[particles.length-1].maxLife = particles[particles.length-1].life;
  }

  function drawLine(t){
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // soft outer glow
    for (let pass = 0; pass < 3; pass++) {
      ctx.beginPath();
      for (let x = -20; x <= W + 20; x += 8) {
        const y = waveY(x, t);
        if (x === -20) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = pass === 0 ? 'rgba(255,178,30,.12)' : pass === 1 ? 'rgba(255,204,78,.20)' : 'rgba(255,240,174,.80)';
      ctx.lineWidth = pass === 0 ? 15 : pass === 1 ? 7 : 2.2;
      ctx.shadowBlur = pass === 2 ? 16 : 24;
      ctx.shadowColor = 'rgba(255,198,60,.9)';
      ctx.stroke();
    }

    // moving highlights
    const speed = (t * 0.00018) % 1;
    for (let i = -1; i < 3; i++) {
      const cx = (speed + i * .46) * W;
      const grad = ctx.createLinearGradient(cx - W*.16, 0, cx + W*.16, 0);
      grad.addColorStop(0, 'rgba(255,220,120,0)');
      grad.addColorStop(.45, 'rgba(255,246,205,.0)');
      grad.addColorStop(.5, 'rgba(255,255,225,.95)');
      grad.addColorStop(.55, 'rgba(255,209,76,.0)');
      grad.addColorStop(1, 'rgba(255,220,120,0)');
      ctx.beginPath();
      for (let x = Math.max(-20,cx-W*.20); x <= Math.min(W+20,cx+W*.20); x += 6) {
        const y = waveY(x, t);
        if (x <= Math.max(-20,cx-W*.20)+1) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = grad;
      ctx.lineWidth = 3.6;
      ctx.shadowBlur = 22;
      ctx.shadowColor = 'rgba(255,232,150,1)';
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawParticle(p, alpha){
    const glow = alpha * (0.72 + Math.sin(p.tw) * .28);
    ctx.save();
    ctx.globalAlpha = Math.max(0, glow);
    ctx.shadowColor = 'rgba(255,197,58,.95)';
    ctx.shadowBlur = p.type === 'star' ? 12 : 8;
    if (p.type === 'star') {
      ctx.translate(p.x, p.y);
      ctx.rotate(p.tw * .25);
      ctx.strokeStyle = 'rgba(255,245,190,.95)';
      ctx.lineWidth = .85;
      ctx.beginPath();
      ctx.moveTo(-p.r*2.3, 0); ctx.lineTo(p.r*2.3, 0);
      ctx.moveTo(0, -p.r*2.3); ctx.lineTo(0, p.r*2.3);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,208,78,.95)';
      ctx.beginPath(); ctx.arc(0,0,p.r*.75,0,Math.PI*2); ctx.fill();
    } else {
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4.8);
      g.addColorStop(0, 'rgba(255,255,218,1)');
      g.addColorStop(.23, 'rgba(255,213,92,.95)');
      g.addColorStop(1, 'rgba(255,170,30,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r*4.8, 0, Math.PI*2); ctx.fill();
    }
    ctx.restore();
  }

  function render(t){
    const dt = Math.min((t - lastFrame) / 1000, 0.033);
    lastFrame = t;
    ctx.clearRect(0,0,W,H);

    drawLine(t);

    // 右半分が消えないよう、全幅から均等に発生させる。
    const rate = W < 520 ? 62 : 92;
    spawnCarry += rate * dt;
    while (spawnCarry >= 1) { addParticle(t); spawnCarry -= 1; }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0 || p.y < H * 0.47) { particles.splice(i,1); continue; }
      p.x += p.vx * dt * 60;
      p.y += p.vy * dt * 60;
      p.vx += Math.sin(t * 0.001 + p.y * 0.01) * 0.002;
      p.tw += p.spin * dt;
      const age = 1 - p.life / p.maxLife;
      const fadeIn = Math.min(age / .14, 1);
      const fadeOut = Math.min(p.life / .52, 1);
      drawParticle(p, fadeIn * fadeOut);
    }

    requestAnimationFrame(render);
  }
  requestAnimationFrame(render);
})();
