(() => {
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');

  // UI elements
  const welcomeOverlay = document.getElementById('welcomeOverlay');
  const hud = document.getElementById('hud');
  const startBtn = document.getElementById('startBtn');
  const howToPlayBtn = document.getElementById('howToPlayBtn');
  const backToTitleBtn = document.getElementById('backToTitleBtn');
  const howToPlayModal = document.getElementById('howToPlayModal');
  const closeModalBtn = document.getElementById('closeModalBtn');
  const modalStartBtn = document.getElementById('modalStartBtn');
  const soundToggle = document.getElementById('soundToggle');
  const soundIconOn = document.getElementById('soundIconOn');
  const soundIconOff = document.getElementById('soundIconOff');
  const soundLabel = document.getElementById('soundLabel');
  const zoneTooltip = document.getElementById('zoneTooltip');

  // Phase 2 UI elements
  const saplingTray = document.getElementById('saplingTray');
  const saplingCards = Array.from(document.querySelectorAll('.sapling-card'));
  const totalInventoryEl = document.getElementById('totalInventory');
  const resourceWarningEl = document.getElementById('resourceWarning');
  const plantedCountEl = document.getElementById('plantedCount');
  const totalZonesEl = document.getElementById('totalZones');
  const continueBtn = document.getElementById('continueBtn');
  const plantToast = document.getElementById('plantToast');
  const dragGhost = document.getElementById('dragGhost');
  const continueModal = document.getElementById('continueModal');
  const continueModalText = document.getElementById('continueModalText');
  const closeContinueModalBtn = document.getElementById('closeContinueModalBtn');
  const keepPlantingBtn = document.getElementById('keepPlantingBtn');
  const restartPhaseBtn = document.getElementById('restartPhaseBtn');
  const launchWavePhaseBtn = document.getElementById('launchWavePhaseBtn');
  const hudObjective = document.getElementById('hudObjective');
  const scorePill = document.getElementById('scorePill');
  const protectionScoreEl = document.getElementById('protectionScore');
  const startWaveBtn = document.getElementById('startWaveBtn');
  const repairBtn = document.getElementById('repairBtn');
  const pauseBtn = document.getElementById('pauseBtn');
  const cancelSelectBtn = document.getElementById('cancelSelectBtn');
  const confirmPlantBtn = document.getElementById('confirmPlantBtn');
  const timerPill = document.getElementById('timerPill');
  const countdownTimerEl = document.getElementById('countdownTimer');
  const waterMeterPill = document.getElementById('waterMeterPill');
  const waterLevelBar = document.getElementById('waterLevelBar');
  const tideWarningEl = document.getElementById('tideWarning');
  const coastalHealthPill = document.getElementById('coastalHealthPill');
  const coastalHealthValEl = document.getElementById('coastalHealthVal');
  const multiplierBadgeEl = document.getElementById('multiplierBadge');
  const victoryModal = document.getElementById('victoryModal');
  const victoryTitleEl = document.getElementById('victoryTitle');
  const victoryTrophyEl = document.getElementById('victoryTrophy');
  const victorySummaryEl = document.getElementById('victorySummary');
  const finalScoreEl = document.getElementById('finalScore');
  const housesSavedEl = document.getElementById('housesSaved');
  const bestMultiplierEl = document.getElementById('bestMultiplier');
  const victoryReplayBtn = document.getElementById('victoryReplayBtn');
  const nextLevelBtn = document.getElementById('nextLevelBtn');
  const starEls = Array.from(document.querySelectorAll('#starRow .star'));

  let width = window.innerWidth;
  let height = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let time = 0;
  let isPlaying = false;
  let pointer = { x: -1000, y: -1000 };
  let hoveredZone = null;

  // Phase 2 & 3 state
  const speciesMeta = {
    red: { name: 'Red Mangrove', note: 'Prop roots weaken incoming waves!' },
    black: { name: 'Black Mangrove', note: 'Dense canopy traps coastal sand!' },
    white: { name: 'White Mangrove', note: 'Thrives along sandy tide pools!' }
  };
  let inventory = { red: 3, black: 2, white: 2 };
  let selectedSpecies = 'red';
  let draggingSpecies = null;
  let toastTimer = null;
  const soilParticles = [];
  const confirmationRings = [];

  // Phase 3: Wave attack state
  let phase = 2;
  let protectionScore = 0;
  let waveSpawnTimer = 0;
  let isPaused = false;
  let wavesSent = 0;
  const incomingWaves = [];
  const splashParticles = [];
  const floatingTexts = [];

  // Phase 5 & 20: Three coastal protection zones with individual health bars & countdown timer
  const houses = [
    { id: 0, name: 'Village Zone', rx: 0.22, ry: 0.85, scale: 0.96, roof: '#d96b43', wall: '#fff4de', hp: 100, maxHp: 100, shake: 0, flash: 0 },
    { id: 1, name: 'Wildlife Zone', rx: 0.53, ry: 0.855, scale: 1.04, roof: '#c85a3b', wall: '#fff7e8', hp: 100, maxHp: 100, shake: 0, flash: 0 },
    { id: 2, name: 'Fishing Zone', rx: 0.80, ry: 0.85, scale: 0.94, roof: '#e07a5f', wall: '#fff4de', hp: 100, maxHp: 100, shake: 0, flash: 0 }
  ];
  let phase5TimeLeft = 60;
  let phase5Finished = false;
  let blockStreak = 0;
  let scoreMultiplier = 1;
  let bestMultiplier = 1;
  // Phase 7: Rising ocean state
  let level = 1;
  let waterLevel = 0; // 0..1
  let risingSoundPlayed = false;
  let screenShake = 0;

  // Clouds
  const clouds = Array.from({ length: 6 }, (_, i) => ({
    x: (i / 6) * 1.2 - 0.1,
    y: 0.08 + (i % 3) * 0.075 + Math.random() * 0.025,
    scale: 0.75 + Math.random() * 0.65,
    speed: 0.008 + Math.random() * 0.009
  }));

  // Seabirds
  const birds = Array.from({ length: 5 }, (_, i) => ({
    x: Math.random(),
    y: 0.14 + Math.random() * 0.22,
    speed: 0.025 + Math.random() * 0.02,
    wingPhase: Math.random() * Math.PI * 2,
    size: 0.75 + Math.random() * 0.55,
    drift: i * 1.3
  }));

  // Mangrove planting zones (normalized coordinates along the beach)
  const plantingZones = [
    { id: 1, label: 'West Tide Pool – Ideal for young mangroves', rx: 0.17, ry: 0.71, radius: 34, planted: null, growth: 0, plantedAt: 0 },
    { id: 2, label: 'Cove Bank – Buffers incoming reef waves', rx: 0.34, ry: 0.69, radius: 36, planted: null, growth: 0, plantedAt: 0 },
    { id: 3, label: 'Village Front – Shields coastal cottages', rx: 0.53, ry: 0.675, radius: 36, planted: null, growth: 0, plantedAt: 0 },
    { id: 4, label: 'East Sandbar – Prevents shoreline erosion', rx: 0.73, ry: 0.695, radius: 35, planted: null, growth: 0, plantedAt: 0 },
    { id: 5, label: 'Lagoon Edge – Restores seabird habitat', rx: 0.88, ry: 0.725, radius: 32, planted: null, growth: 0, plantedAt: 0 }
  ];
  totalZonesEl.textContent = String(plantingZones.length);

  // Decorative beach shells/pebbles
  const shells = Array.from({ length: 22 }, () => ({
    rx: 0.05 + Math.random() * 0.9,
    offsetY: 18 + Math.random() * 75,
    r: 2 + Math.random() * 3.5,
    color: Math.random() > 0.5 ? '#f5dfd0' : '#e6c5a3'
  }));

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  window.addEventListener('resize', resize);
  resize();

  // Coastline Y curve at normalized x (0..1)
  function getShorelineY(nx) {
    const tideRise = waterLevel * 0.045;
    return height * (0.64 + tideRise + Math.sin(nx * Math.PI * 1.15 + 0.35) * 0.028 + Math.cos(nx * Math.PI * 2.3) * 0.012);
  }

  function drawSky() {
    const skyGrad = ctx.createLinearGradient(0, 0, 0, height * 0.52);
    skyGrad.addColorStop(0, '#2ea8d9');
    skyGrad.addColorStop(0.52, '#7ad5ee');
    skyGrad.addColorStop(1, '#fff3cf');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, height * 0.55);

    // Warm sun with soft glow
    const sunX = width * 0.8;
    const sunY = height * 0.19;
    const glow = ctx.createRadialGradient(sunX, sunY, 18, sunX, sunY, 150);
    glow.addColorStop(0, 'rgba(255, 245, 190, 0.95)');
    glow.addColorStop(0.35, 'rgba(255, 224, 130, 0.45)');
    glow.addColorStop(1, 'rgba(255, 224, 130, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 150, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fff5be';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 38, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawCloud(x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.beginPath();
    ctx.arc(-28, 8, 22, 0, Math.PI * 2);
    ctx.arc(-6, -4, 30, 0, Math.PI * 2);
    ctx.arc(24, 2, 24, 0, Math.PI * 2);
    ctx.arc(42, 12, 16, 0, Math.PI * 2);
    ctx.arc(-44, 14, 14, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(220, 242, 250, 0.55)';
    ctx.beginPath();
    ctx.ellipse(0, 18, 48, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawClouds(dt) {
    for (const c of clouds) {
      c.x += c.speed * dt;
      if (c.x > 1.18) c.x = -0.18;
      drawCloud(c.x * width, c.y * height, c.scale);
    }
  }

  function drawBirds(dt) {
    ctx.strokeStyle = '#1f4e5f';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';

    for (const b of birds) {
      b.x += b.speed * dt;
      if (b.x > 1.08) {
        b.x = -0.08;
        b.y = 0.13 + Math.random() * 0.2;
      }
      b.wingPhase += dt * 5.2;

      const x = b.x * width;
      const y = b.y * height + Math.sin(time * 1.4 + b.drift) * 6;
      const flap = Math.sin(b.wingPhase) * 6 * b.size;
      const span = 12 * b.size;

      ctx.beginPath();
      ctx.moveTo(x - span, y - flap);
      ctx.quadraticCurveTo(x - span * 0.45, y - 6 * b.size, x, y);
      ctx.quadraticCurveTo(x + span * 0.45, y - 6 * b.size, x + span, y - flap);
      ctx.stroke();
    }
  }

  function drawOcean() {
    const horizon = height * 0.43;
    const oceanGrad = ctx.createLinearGradient(0, horizon, 0, height * 0.72);
    oceanGrad.addColorStop(0, '#0a7fa8');
    oceanGrad.addColorStop(0.45, '#19a7bd');
    oceanGrad.addColorStop(0.85, '#4ed4d0');
    oceanGrad.addColorStop(1, '#8be9dd');
    ctx.fillStyle = oceanGrad;
    ctx.fillRect(0, horizon, width, height * 0.4);

    // Sun shimmer on the water
    const sunX = width * 0.8;
    ctx.fillStyle = 'rgba(255, 248, 200, 0.35)';
    for (let i = 0; i < 8; i++) {
      const y = horizon + 12 + i * 16;
      const w = (28 + i * 10) + Math.sin(time * 2 + i) * 12;
      const offset = Math.sin(time * 1.6 + i * 1.2) * 10;
      ctx.fillRect(sunX - w / 2 + offset, y, w, 3.5);
    }

    // Animated rolling wave lines
    for (let row = 0; row < 4; row++) {
      const baseY = horizon + 26 + row * ((height * 0.2) / 4);
      ctx.strokeStyle = `rgba(255, 255, 255, ${0.28 + row * 0.08})`;
      ctx.lineWidth = 2 + row * 0.4;
      ctx.beginPath();
      for (let x = 0; x <= width; x += 24) {
        const y = baseY + Math.sin(x * 0.014 + time * (1.2 + row * 0.25) + row) * 5;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    // Shoreline foam lapping against sand
    const foamOffset = Math.sin(time * 1.8) * 7;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    for (let x = 0; x <= width; x += 20) {
      const nx = x / width;
      const y = getShorelineY(nx) + foamOffset + Math.sin(x * 0.04 + time * 2.4) * 3;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  function drawBeach() {
    // Sandy beach fill
    const sandGrad = ctx.createLinearGradient(0, height * 0.62, 0, height);
    sandGrad.addColorStop(0, '#f3d9a4');
    sandGrad.addColorStop(0.35, '#eed095');
    sandGrad.addColorStop(1, '#d8b473');
    ctx.fillStyle = sandGrad;

    ctx.beginPath();
    ctx.moveTo(0, height);
    for (let x = 0; x <= width; x += 20) {
      const nx = x / width;
      ctx.lineTo(x, getShorelineY(nx) + 6);
    }
    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fill();

    // Subtle green coastal grass bluff at the bottom edge for village homes
    const grassGrad = ctx.createLinearGradient(0, height * 0.78, 0, height);
    grassGrad.addColorStop(0, '#62b36a');
    grassGrad.addColorStop(1, '#3b8c52');
    ctx.fillStyle = grassGrad;
    ctx.beginPath();
    ctx.moveTo(0, height);
    for (let x = 0; x <= width; x += 24) {
      const nx = x / width;
      const y = height * 0.81 + Math.sin(nx * Math.PI * 1.4 + 1) * 14;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fill();

    // Phase 16: Narrow animated water channels leading toward the coastal houses
    if (level >= 2) {
      ctx.save();
      for (const h of houses) {
        const cx = h.rx * width;
        const topY = getShorelineY(h.rx) - 4;
        const botY = h.ry * height - 24;
        const chGrad = ctx.createLinearGradient(cx, topY, cx, botY);
        chGrad.addColorStop(0, 'rgba(78, 212, 208, 0.88)');
        chGrad.addColorStop(1, 'rgba(25, 167, 189, 0.45)');
        ctx.fillStyle = chGrad;
        ctx.beginPath();
        ctx.moveTo(cx - 26, topY);
        ctx.lineTo(cx + 26, topY);
        ctx.lineTo(cx + 16, botY);
        ctx.lineTo(cx - 16, botY);
        ctx.closePath();
        ctx.fill();

        // Subtle flowing ripple inside channel
        const ry = topY + ((time * 36 + h.id * 22) % Math.max(20, botY - topY));
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx - 10, ry);
        ctx.lineTo(cx + 10, ry);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Shells & pebbles
    for (const s of shells) {
      const x = s.rx * width;
      const y = getShorelineY(s.rx) + s.offsetY;
      if (y > height * 0.8) continue;
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.ellipse(x, y, s.r, s.r * 0.7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawMangroveTree(x, y, species, scale) {
    ctx.save();
    ctx.translate(x, y);
    const sway = Math.sin(time * 2.1 + x * 0.03) * 2.5 * scale;
    ctx.scale(scale, scale);

    // Soft shadow on wet sand
    ctx.fillStyle = 'rgba(14, 72, 62, 0.24)';
    ctx.beginPath();
    ctx.ellipse(0, 6, 26, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    if (species === 'red') {
      // Arching prop roots
      ctx.strokeStyle = '#7c5333';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.quadraticCurveTo(-14, -2, -20, 8);
      ctx.moveTo(0, -18);
      ctx.quadraticCurveTo(14, -2, 20, 8);
      ctx.moveTo(0, -16);
      ctx.lineTo(0, 8);
      ctx.stroke();

      ctx.lineWidth = 5;
      ctx.strokeStyle = '#6d4c33';
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.lineTo(sway * 0.4, -36);
      ctx.stroke();

      ctx.fillStyle = '#1f8a5b';
      ctx.beginPath();
      ctx.ellipse(-12 + sway, -34, 15, 10, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2ca56d';
      ctx.beginPath();
      ctx.ellipse(12 + sway, -34, 15, 10, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3bbd7f';
      ctx.beginPath();
      ctx.ellipse(sway, -44, 15, 11, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (species === 'black') {
      // Pneumatophores (breathing roots)
      ctx.strokeStyle = '#6b513b';
      ctx.lineWidth = 2.8;
      ctx.lineCap = 'round';
      [-18, -10, 10, 18].forEach((rx) => {
        ctx.beginPath();
        ctx.moveTo(rx, 8);
        ctx.lineTo(rx, -2);
        ctx.stroke();
      });

      ctx.strokeStyle = '#5b402c';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(0, 6);
      ctx.lineTo(sway * 0.4, -34);
      ctx.stroke();

      ctx.fillStyle = '#1b6f5c';
      ctx.beginPath();
      ctx.arc(-13 + sway, -32, 13, 0, Math.PI * 2);
      ctx.arc(13 + sway, -32, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#238c73';
      ctx.beginPath();
      ctx.arc(sway, -42, 15, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // White mangrove
      ctx.strokeStyle = '#7c5c43';
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 6);
      ctx.lineTo(sway * 0.4, -34);
      ctx.moveTo(0, -10);
      ctx.quadraticCurveTo(-12, -4, -15, 6);
      ctx.moveTo(0, -10);
      ctx.quadraticCurveTo(12, -4, 15, 6);
      ctx.stroke();

      ctx.fillStyle = '#46b36c';
      ctx.beginPath();
      ctx.arc(-11 + sway, -34, 12, 0, Math.PI * 2);
      ctx.arc(11 + sway, -34, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#67cb82';
      ctx.beginPath();
      ctx.arc(sway, -44, 14, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function updateEffects(dt) {
    // Confirmation rings
    for (let i = confirmationRings.length - 1; i >= 0; i--) {
      const r = confirmationRings[i];
      r.age += dt;
      if (r.age >= r.life) {
        confirmationRings.splice(i, 1);
        continue;
      }
      const t = r.age / r.life;
      const rad = 18 + t * 56;
      ctx.save();
      ctx.strokeStyle = `rgba(255, 255, 255, ${(1 - t) * 0.9})`;
      ctx.lineWidth = 4 * (1 - t);
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, rad, rad * 0.46, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Soil digging particles
    for (let i = soilParticles.length - 1; i >= 0; i--) {
      const p = soilParticles[i];
      p.age += dt;
      if (p.age >= p.life) {
        soilParticles.splice(i, 1);
        continue;
      }
      p.vy += 260 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const alpha = 1 - p.age / p.life;
      ctx.fillStyle = p.color;
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // Water splash particles (Phase 3)
    for (let i = splashParticles.length - 1; i >= 0; i--) {
      const p = splashParticles[i];
      p.age += dt;
      if (p.age >= p.life) {
        splashParticles.splice(i, 1);
        continue;
      }
      p.vy += 220 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      ctx.fillStyle = `rgba(255, 255, 255, ${(1 - p.age / p.life) * 0.9})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Floating protection score indicators (Phase 3)
    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const ft = floatingTexts[i];
      ft.age += dt;
      if (ft.age >= ft.life) {
        floatingTexts.splice(i, 1);
        continue;
      }
      ft.y -= 36 * dt;
      const alpha = 1 - ft.age / ft.life;
      ctx.save();
      ctx.font = '800 17px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = `rgba(9, 60, 66, ${alpha * 0.75})`;
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color.replace('ALPHA', alpha.toFixed(2));
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }
  }

  function spawnSplash(x, y, count = 12) {
    for (let i = 0; i < count; i++) {
      const angle = -Math.PI + Math.random() * Math.PI;
      const speed = 35 + Math.random() * 90;
      splashParticles.push({
        x: x + (Math.random() - 0.5) * 32,
        y: y + (Math.random() - 0.5) * 6,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 30,
        r: 2 + Math.random() * 3.5,
        age: 0,
        life: 0.45 + Math.random() * 0.3
      });
    }
  }

  function spawnFloatingScore(x, y, text, isPositive = true) {
    floatingTexts.push({
      x,
      y,
      text,
      color: isPositive ? 'rgba(130, 255, 214, ALPHA)' : 'rgba(255, 200, 140, ALPHA)',
      age: 0,
      life: 1.35
    });
  }

  function spawnIncomingWave(targetZoneIndex = null) {
    const idx = targetZoneIndex !== null
      ? targetZoneIndex
      : Math.floor(Math.random() * plantingZones.length);
    const z = plantingZones[idx];
    const targetX = z.rx * width;
    const targetY = z.ry * height + 10;
    const startY = height * 0.44;

    // Phase 9: Multi-directional waves (center, left-diagonal, right-diagonal)
    const dirChoices = level >= 2 ? [-1, -0.5, 0, 0.5, 1] : [-0.45, 0, 0.45];
    const dir = dirChoices[Math.floor(Math.random() * dirChoices.length)];
    const startX = Math.max(40, Math.min(width - 40, targetX + dir * 180));
    const dx = targetX - startX;
    const dy = targetY - startY;
    const len = Math.hypot(dx, dy) || 1;
    const speed = (level >= 2 ? 92 : 78) + Math.random() * 20;

    incomingWaves.push({
      x: startX,
      y: startY,
      targetY,
      vx: (dx / len) * speed,
      vy: (dy / len) * speed,
      angle: Math.atan2(dx, dy),
      dirLabel: dir > 0.2 ? '↙' : dir < -0.2 ? '↘' : '↓',
      width: 96 + Math.random() * 26,
      height: level >= 2 ? 26 : 22,
      speed,
      slowed: false,
      hitBarrier: false,
      resolved: false,
      alpha: 0.92,
      zone: z
    });
  }

  function showVictoryScreen() {
    const alive = houses.filter((h) => h.hp > 0).length;
    const avgHp = houses.reduce((sum, h) => sum + h.hp, 0) / houses.length;
    let stars = 0;
    if (alive === 3 && avgHp >= 70) stars = 3;
    else if (alive >= 2) stars = 2;
    else if (alive >= 1) stars = 1;

    victoryTitleEl.textContent = stars === 3 ? 'Level 1 Mastered!' : stars >= 1 ? 'Level 1 Complete!' : 'Try Again!';
    if (victoryTrophyEl) victoryTrophyEl.classList.toggle('hidden', stars < 3);
    victorySummaryEl.textContent = stars === 3
      ? 'Outstanding coastal defense! All three houses stand strong.'
      : stars >= 1
        ? `You saved ${alive} of 3 houses before the timer expired.`
        : 'All houses were damaged by the waves. Plant mangroves early and try again!';
    finalScoreEl.textContent = String(protectionScore);
    housesSavedEl.textContent = `${alive} / 3`;
    bestMultiplierEl.textContent = `${bestMultiplier}x`;

    starEls.forEach((el) => el.classList.remove('earned'));
    victoryModal.classList.remove('hidden');

    if (stars > 0) {
      window.tropicalAudio.playVictoryMusic();
      starEls.forEach((el, idx) => {
        if (idx < stars) {
          setTimeout(() => el.classList.add('earned'), 220 + idx * 240);
        }
      });
    }
  }

  function updateAndDrawWaves(dt) {
    if (phase === 3 && isPlaying && !phase5Finished && !isPaused) {
      const prevSec = Math.ceil(phase5TimeLeft);
      phase5TimeLeft = Math.max(0, phase5TimeLeft - dt);
      const currSec = Math.ceil(phase5TimeLeft);
      if (countdownTimerEl) countdownTimerEl.textContent = String(currSec);
      if (currSec < prevSec && currSec <= 10 && currSec > 0) {
        window.tropicalAudio.playTick(currSec <= 5);
      }

      // Phase 7: Rising ocean tide & coastal health meter
      if (level >= 2) {
        waterLevel = Math.min(1, waterLevel + dt * 0.022);
        if (waterLevelBar) waterLevelBar.style.width = `${Math.round(18 + waterLevel * 82)}%`;
        if (waterLevel >= 0.65 && tideWarningEl) {
          tideWarningEl.classList.remove('hidden');
          if (!risingSoundPlayed) {
            risingSoundPlayed = true;
            window.tropicalAudio.playRisingWater();
            window.tropicalAudio.playThunder();
            showToast('⛈ Storm Warning! Heavy rain & high tide incoming.');
          }
        }
      }
      if (coastalHealthValEl) {
        const avg = Math.round(houses.reduce((s, h) => s + h.hp, 0) / houses.length);
        coastalHealthValEl.textContent = String(avg);
      }

      if (phase5TimeLeft <= 0) {
        phase5Finished = true;
        showVictoryScreen();
      }

      waveSpawnTimer -= dt;
      if (waveSpawnTimer <= 0 && incomingWaves.length < (level >= 2 ? 5 : 4)) {
        spawnIncomingWave();
        waveSpawnTimer = level >= 2 ? 2.0 + Math.random() * 1.1 : 2.6 + Math.random() * 1.4;
      }
    }

    for (let i = incomingWaves.length - 1; i >= 0; i--) {
      const w = incomingWaves[i];
      w.x += (w.vx !== undefined ? w.vx : 0) * dt;
      w.y += (w.vy !== undefined ? w.vy : w.speed) * dt;

      // Check collision with planted mangrove barrier
      if (!w.hitBarrier) {
        const zx = w.zone.rx * width;
        const zy = w.zone.ry * height;
        if (w.zone.planted && w.y >= zy - 26 && Math.abs(w.x - zx) < w.zone.radius + w.width * 0.35) {
          w.hitBarrier = true;
          w.slowed = true;
          w.speed *= 0.34;      // Visibly slow down after hitting mangrove barrier
          if (w.vx !== undefined) w.vx *= 0.34;
          if (w.vy !== undefined) w.vy *= 0.34;
          w.height *= 0.52;     // Shrink wave energy
          w.alpha = 0.55;
          window.tropicalAudio.playWaterSplash(1.0);
          spawnSplash(w.x, zy - 6, 16);

          blockStreak += 1;
          scoreMultiplier = Math.min(3, 1 + Math.floor(blockStreak / 2));
          bestMultiplier = Math.max(bestMultiplier, scoreMultiplier);
          if (multiplierBadgeEl) multiplierBadgeEl.textContent = `${scoreMultiplier}x`;

          const basePts = w.zone.planted === 'red' ? 30 : 25;
          const pts = basePts * scoreMultiplier;
          protectionScore += pts;
          protectionScoreEl.textContent = String(protectionScore);
          spawnFloatingScore(w.x, zy - 44, `+${pts} (${scoreMultiplier}x)`, true);

          // Phase 22: Mangrove durability under repeated wave attacks
          if (w.zone.treeHp === undefined) w.zone.treeHp = 100;
          w.zone.treeHp = Math.max(0, w.zone.treeHp - (level >= 2 ? 20 : 12));
          if (w.zone.treeHp <= 0) {
            w.zone.planted = null;
            w.zone.growth = 0;
            w.zone.treeHp = 100;
            showToast('A mangrove weakened from waves — replant that zone!');
          }
        }
      }

      // Resolve when wave reaches shoreline
      if (!w.resolved && w.y >= w.targetY) {
        w.resolved = true;
        if (!w.hitBarrier) {
          // Find nearest coastal house to apply wave damage
          let nearest = houses[0];
          let bestDist = Infinity;
          for (const h of houses) {
            const d = Math.abs(w.x - h.rx * width);
            if (d < bestDist) {
              bestDist = d;
              nearest = h;
            }
          }
          if (nearest && nearest.hp > 0) {
            blockStreak = 0;
            scoreMultiplier = 1;
            if (multiplierBadgeEl) multiplierBadgeEl.textContent = '1x';
            nearest.hp = Math.max(0, nearest.hp - 20);
            nearest.shake = 0.45;
            nearest.flash = 0.45;
            screenShake = 0.28;
            window.tropicalAudio.playHouseHit();
            spawnSplash(w.x, w.targetY, 12);
            spawnFloatingScore(nearest.rx * width, nearest.ry * height - 74, `-20 ${nearest.name}`, false);

            if (houses.every((h) => h.hp <= 0) && !phase5Finished) {
              phase5Finished = true;
              showVictoryScreen();
            }
          } else {
            window.tropicalAudio.playWaterSplash(0.65);
            spawnSplash(w.x, w.targetY, 10);
            spawnFloatingScore(w.x, w.targetY - 24, 'Unprotected!', false);
          }
        }
      }

      if (w.resolved) {
        w.alpha -= dt * 1.25;
        if (w.alpha <= 0) {
          incomingWaves.splice(i, 1);
          continue;
        }
      }

      // Draw animated wave crest
      ctx.save();
      ctx.translate(w.x, w.y);
      ctx.globalAlpha = Math.max(0, w.alpha);

      // Phase 9 & 17: Directional warning arrow & rapid wave trail
      if (!w.resolved && !w.slowed && w.speed > 88) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.38)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-w.width * 0.25, 4);
        ctx.lineTo(-w.width * 0.25 - (w.vx || 0) * 0.25, -24);
        ctx.moveTo(w.width * 0.25, 4);
        ctx.lineTo(w.width * 0.25 - (w.vx || 0) * 0.25, -24);
        ctx.stroke();
      }
      if (!w.resolved && !w.slowed && w.dirLabel) {
        const bob = Math.sin(time * 7 + w.x * 0.03) * 3;
        ctx.font = '800 16px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fff5be';
        ctx.fillText(w.speed > 88 ? `⚡${w.dirLabel}` : w.dirLabel, 0, -w.height - 10 + bob);
      }

      if (w.angle) ctx.rotate(-w.angle * 0.25);

      const curl = Math.sin(time * 5 + w.x * 0.05) * 3;
      const hw = w.width / 2;

      // Translucent wave body
      ctx.fillStyle = w.slowed ? 'rgba(92, 224, 218, 0.72)' : 'rgba(20, 152, 184, 0.85)';
      ctx.beginPath();
      ctx.moveTo(-hw, 0);
      ctx.quadraticCurveTo(-hw * 0.45, -w.height + curl, 0, -w.height - curl * 0.5);
      ctx.quadraticCurveTo(hw * 0.45, -w.height - curl, hw, 0);
      ctx.closePath();
      ctx.fill();

      // White foaming crest line
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.lineWidth = w.slowed ? 3 : 4.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-hw * 0.88, -2);
      ctx.quadraticCurveTo(-hw * 0.4, -w.height + curl, 0, -w.height - curl * 0.5);
      ctx.quadraticCurveTo(hw * 0.4, -w.height - curl, hw * 0.88, -2);
      ctx.stroke();

      ctx.restore();
    }
  }

  function drawPlantingZones(dt) {
    hoveredZone = null;
    const isHighlighting = isPlaying && (draggingSpecies || (selectedSpecies && inventory[selectedSpecies] > 0));

    // Phase 13 & 14: Shifting sandbank & gently moving unplanted zones in Level 2+
    const shiftedZoneId = level >= 2 ? (Math.floor(time / 10) % plantingZones.length) + 1 : -1;

    for (const zone of plantingZones) {
      if (zone.baseRx === undefined) zone.baseRx = zone.rx;
      if (!zone.planted && level >= 2) {
        zone.rx = zone.baseRx + Math.sin(time * 0.55 + zone.id * 1.4) * 0.025;
      }
      zone.unavailable = !zone.planted && zone.id === shiftedZoneId;
      const x = zone.rx * width;
      const y = zone.ry * height;
      const dist = Math.hypot(pointer.x - x, pointer.y - y);
      const isHovered = dist <= zone.radius + 14;
      if (isHovered) hoveredZone = { ...zone, x, y };

      if (zone.planted) {
        // Springy growth animation (0 -> 1 with slight overshoot)
        if (zone.growth < 1) {
          zone.growth = Math.min(1, zone.growth + dt * 2.4);
        }
        const g = zone.growth;
        const springScale = g < 1 ? 1 + Math.sin(g * Math.PI) * 0.22 * (1 - g) : 1;
        const scale = (0.25 + 0.85 * g) * springScale;

        // Subtle planted ring base
        ctx.save();
        ctx.fillStyle = 'rgba(23, 163, 152, 0.2)';
        ctx.beginPath();
        ctx.ellipse(x, y, zone.radius * 0.95, zone.radius * 0.44, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        drawMangroveTree(x, y, zone.planted, scale);
        continue;
      }

      const pulse = Math.sin(time * (isHighlighting ? 4 : 2.6) + zone.id) * 0.12 + 0.88;

      ctx.save();
      ctx.translate(x, y);

      // Soft tide-pool highlight
      ctx.fillStyle = isHovered
        ? 'rgba(38, 208, 168, 0.46)'
        : isHighlighting
          ? 'rgba(23, 163, 152, 0.28)'
          : 'rgba(23, 163, 152, 0.18)';
      ctx.beginPath();
      ctx.ellipse(0, 0, zone.radius * 1.15 * pulse, zone.radius * 0.56 * pulse, 0, 0, Math.PI * 2);
      ctx.fill();

      // Dashed mangrove zone ring
      ctx.setLineDash([7, 6]);
      ctx.lineDashOffset = -time * (isHighlighting ? 22 : 12);
      ctx.strokeStyle = isHovered ? '#ffffff' : isHighlighting ? '#e8fff9' : 'rgba(11, 114, 102, 0.88)';
      ctx.lineWidth = isHovered ? 3.5 : isHighlighting ? 2.8 : 2.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, zone.radius * 1.12, zone.radius * 0.52, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Tiny sprout icon (or shifting-sand wait icon if temporarily unavailable)
      if (zone.unavailable) {
        ctx.font = '700 16px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fff5be';
        ctx.fillText('⏳', 0, 6);
      } else {
        ctx.fillStyle = isHovered ? '#ffffff' : '#0e7c7b';
        ctx.beginPath();
        ctx.ellipse(-5, -4, 6, 3.5, -0.5, 0, Math.PI * 2);
        ctx.ellipse(5, -5, 6, 3.5, 0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = isHovered ? '#0e7c7b' : '#095256';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, 4);
        ctx.lineTo(0, -3);
        ctx.stroke();
      }

      ctx.restore();
    }

    if (hoveredZone && !welcomeOverlay.classList.contains('hidden')) {
      zoneTooltip.classList.add('hidden');
    } else if (hoveredZone && isPlaying && !draggingSpecies) {
      zoneTooltip.textContent = hoveredZone.planted
        ? `${speciesMeta[hoveredZone.planted].name} planted here ✓`
        : hoveredZone.label;
      zoneTooltip.style.left = `${hoveredZone.x}px`;
      zoneTooltip.style.top = `${hoveredZone.y - (hoveredZone.planted ? 58 : 16)}px`;
      zoneTooltip.classList.remove('hidden');
      canvas.style.cursor = hoveredZone.planted ? 'default' : 'pointer';
    } else {
      zoneTooltip.classList.add('hidden');
      canvas.style.cursor = 'default';
    }
  }

  function drawPalmTree(x, y, scale = 1, lean = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    const sway = Math.sin(time * 1.5 + x * 0.02) * 5;

    // Trunk
    ctx.strokeStyle = '#7c5333';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(lean * 18, -42, lean * 24 + sway * 0.4, -76);
    ctx.stroke();

    // Fronds
    const topX = lean * 24 + sway * 0.4;
    const topY = -76;
    const angles = [-2.5, -1.9, -1.2, -0.4, 0.3];
    ctx.strokeStyle = '#2d8a4e';
    ctx.lineWidth = 6;
    for (const a of angles) {
      ctx.beginPath();
      ctx.moveTo(topX, topY);
      const cx = topX + Math.cos(a) * 26;
      const cy = topY + Math.sin(a) * 18 - 10;
      const ex = topX + Math.cos(a) * 44 + sway * 0.5;
      const ey = topY + Math.sin(a) * 26 + 14;
      ctx.quadraticCurveTo(cx, cy, ex, ey);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawHouse(x, y, scale = 1, roofColor = '#d96b43', wallColor = '#fff4de') {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // Shadow
    ctx.fillStyle = 'rgba(20, 62, 42, 0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 6, 36, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Wooden stilts / foundation
    ctx.fillStyle = '#6d4c33';
    ctx.fillRect(-24, -4, 6, 10);
    ctx.fillRect(18, -4, 6, 10);

    // Cottage body
    ctx.fillStyle = wallColor;
    ctx.fillRect(-26, -38, 52, 34);
    ctx.strokeStyle = 'rgba(109, 76, 51, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-26, -38, 52, 34);

    // Door
    ctx.fillStyle = '#8b5a3c';
    ctx.fillRect(-7, -24, 14, 20);

    // Warm glowing window
    ctx.fillStyle = '#ffe082';
    ctx.fillRect(-21, -28, 10, 10);
    ctx.fillRect(11, -28, 10, 10);
    ctx.strokeStyle = '#8b5a3c';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(-21, -28, 10, 10);
    ctx.strokeRect(11, -28, 10, 10);

    // Roof
    ctx.fillStyle = roofColor;
    ctx.beginPath();
    ctx.moveTo(-34, -36);
    ctx.lineTo(0, -64);
    ctx.lineTo(34, -36);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  function drawHouseHealthBar(x, y, house) {
    const bw = 64;
    const bh = 9;
    const ratio = Math.max(0, house.hp / house.maxHp);
    const barColor = ratio > 0.6 ? '#2ecc71' : ratio > 0.3 ? '#f39c12' : '#e74c3c';

    ctx.save();
    ctx.translate(x, y - 78);

    // Background track
    ctx.fillStyle = 'rgba(12, 40, 48, 0.72)';
    ctx.beginPath();
    ctx.roundRect(-bw / 2 - 2, -2, bw + 4, bh + 4, 6);
    ctx.fill();

    // Fill
    ctx.fillStyle = barColor;
    ctx.beginPath();
    ctx.roundRect(-bw / 2, 0, bw * ratio, bh, 4);
    ctx.fill();

    // Numeric HP label + Zone name
    ctx.font = '700 10px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`${house.name} ${Math.round(house.hp)}%`, 0, -5);

    // Bouncing warning icon when damaged
    if (house.hp <= 60 && house.hp > 0) {
      const bob = Math.sin(time * 7) * 3;
      ctx.font = '800 16px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = '#ffcf40';
      ctx.fillText('⚠', 0, -18 + bob);
    }

    ctx.restore();
  }

  function drawVillage(dt = 0.016) {
    const base = height * 0.85;
    drawPalmTree(width * 0.08, base + 12, 1.05, 1);
    drawPalmTree(width * 0.39, base + 18, 0.95, -1);
    drawPalmTree(width * 0.67, base + 12, 1.0, 1);
    drawPalmTree(width * 0.91, base + 16, 1.1, -1);

    for (const h of houses) {
      if (h.shake > 0) h.shake = Math.max(0, h.shake - dt);
      if (h.flash > 0) h.flash = Math.max(0, h.flash - dt);

      const shakeX = h.shake > 0 ? Math.sin(time * 48) * 6 * (h.shake / 0.45) : 0;
      const hx = h.rx * width + shakeX;
      const hy = h.ry * height + 10;
      drawHouse(hx, hy, h.scale, h.flash > 0 ? '#e74c3c' : h.roof, h.flash > 0 ? '#ffd6d1' : h.wall);
      drawHouseHealthBar(hx, hy, h);
    }
  }

  function drawPlacementIndicator() {
    if (!isPlaying || (!draggingSpecies && !(selectedSpecies && inventory[selectedSpecies] > 0))) return;
    if (pointer.x < 0 || pointer.y < 0 || pointer.y > height - 110) return;

    const hit = findZoneAt(pointer.x, pointer.y);
    const isValid = Boolean(hit);

    ctx.save();
    ctx.translate(isValid ? hit.x : pointer.x, isValid ? hit.y : pointer.y);
    if (isValid) {
      // Green valid placement indicator
      ctx.fillStyle = 'rgba(46, 204, 113, 0.28)';
      ctx.beginPath();
      ctx.ellipse(0, 0, hit.zone.radius * 1.18, hit.zone.radius * 0.56, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#2ecc71';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, hit.zone.radius * 1.18, hit.zone.radius * 0.56, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.font = '700 12px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#e8fff3';
      ctx.fillText('✓ Valid Location', 0, -hit.zone.radius * 0.68);
    } else {
      // Red invalid placement indicator
      ctx.fillStyle = 'rgba(231, 76, 60, 0.2)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 32, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.setLineDash([6, 5]);
      ctx.strokeStyle = '#e74c3c';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.ellipse(0, 0, 32, 16, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.font = '700 12px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffe6e3';
      ctx.fillText('✕ Invalid Location', 0, -24);
    }
    ctx.restore();
  }

  function drawStormEffects() {
    if (level < 2 || waterLevel < 0.25) return;
    const intensity = Math.min(1, (waterLevel - 0.25) / 0.65);

    // Subtle darkening storm tint
    ctx.save();
    ctx.fillStyle = `rgba(14, 40, 56, ${(intensity * 0.24).toFixed(3)})`;
    ctx.fillRect(0, 0, width, height);

    // Animated slanted rain streaks
    const count = Math.floor(28 + intensity * 45);
    ctx.strokeStyle = `rgba(220, 244, 255, ${(0.2 + intensity * 0.35).toFixed(2)})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
      const rx = ((i * 97.3 + time * 260) % (width + 120)) - 60;
      const ry = ((i * 61.7 + time * 560) % (height + 80)) - 40;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 10, ry + 22);
    }
    ctx.stroke();
    ctx.restore();
  }

  let lastTime = performance.now();
  function render(now) {
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    time += dt;

    ctx.clearRect(0, 0, width, height);
    ctx.save();
    if (screenShake > 0) {
      screenShake = Math.max(0, screenShake - dt);
      const mag = screenShake * 18;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }
    drawSky();
    drawClouds(dt);
    drawBirds(dt);
    drawOcean();
    drawBeach();
    updateAndDrawWaves(dt);
    drawPlantingZones(dt);
    drawPlacementIndicator();
    updateEffects(dt);
    drawVillage(dt);
    drawStormEffects();
    ctx.restore();

    requestAnimationFrame(render);
  }

  // Phase 2 helpers
  function updateInventoryUI() {
    let total = 0;
    for (const card of saplingCards) {
      const sp = card.dataset.species;
      const count = inventory[sp];
      total += count;
      const countEl = document.getElementById(`count-${sp}`);
      if (countEl) countEl.textContent = String(count);
      card.disabled = count <= 0;
      const isSel = selectedSpecies === sp && count > 0;
      card.classList.toggle('selected', isSel);
      card.setAttribute('aria-pressed', String(isSel));
    }
    totalInventoryEl.textContent = String(total);
    if (resourceWarningEl) {
      if (total === 0) {
        resourceWarningEl.textContent = '⚠ No saplings left!';
        resourceWarningEl.classList.remove('hidden');
      } else if (total <= 2) {
        resourceWarningEl.textContent = '⚠ Low saplings!';
        resourceWarningEl.classList.remove('hidden');
      } else {
        resourceWarningEl.classList.add('hidden');
      }
    }

    if (!inventory[selectedSpecies] || inventory[selectedSpecies] <= 0) {
      const next = saplingCards.map((c) => c.dataset.species).find((sp) => inventory[sp] > 0);
      selectedSpecies = next || null;
      if (selectedSpecies) {
        for (const card of saplingCards) {
          const isSel = card.dataset.species === selectedSpecies;
          card.classList.toggle('selected', isSel);
          card.setAttribute('aria-pressed', String(isSel));
        }
      }
    }

    const isSelValid = isPlaying && selectedSpecies && inventory[selectedSpecies] > 0;
    if (cancelSelectBtn) cancelSelectBtn.classList.toggle('hidden', !isSelValid);
    if (confirmPlantBtn) confirmPlantBtn.classList.toggle('hidden', !isSelValid);

    const planted = plantingZones.filter((z) => z.planted).length;
    plantedCountEl.textContent = String(planted);

    const canContinue = planted >= 1;
    continueBtn.disabled = !canContinue;
    continueBtn.classList.toggle('ready', canContinue);
  }

  function showToast(msg) {
    plantToast.textContent = msg;
    plantToast.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => plantToast.classList.add('hidden'), 2600);
  }

  function spawnPlantEffects(x, y) {
    confirmationRings.push({ x, y, age: 0, life: 0.75 });
    const colors = ['#c9a165', '#a67c52', '#8c6239', '#e6c58e', '#76d7c4'];
    for (let i = 0; i < 18; i++) {
      const angle = Math.PI + Math.random() * Math.PI;
      const speed = 45 + Math.random() * 110;
      soilParticles.push({
        x: x + (Math.random() - 0.5) * 20,
        y: y + (Math.random() - 0.5) * 8,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 40,
        r: 2.5 + Math.random() * 3.5,
        color: colors[i % colors.length],
        age: 0,
        life: 0.55 + Math.random() * 0.35
      });
    }
  }

  function findZoneAt(px, py) {
    for (const zone of plantingZones) {
      const x = zone.rx * width;
      const y = zone.ry * height;
      if (!zone.planted && !zone.unavailable && Math.hypot(px - x, py - y) <= zone.radius + 22) {
        return { zone, x, y };
      }
    }
    return null;
  }

  function plantInZone(zone, x, y, species) {
    if (!species || inventory[species] <= 0 || zone.planted) return false;
    zone.planted = species;
    zone.growth = 0;
    zone.treeHp = 100;
    zone.plantedAt = time;
    inventory[species] -= 1;

    window.tropicalAudio.playSoilDig();
    window.tropicalAudio.playPlantSuccess();
    spawnPlantEffects(x, y);
    updateInventoryUI();

    const isSelValid = isPlaying && selectedSpecies && inventory[selectedSpecies] > 0;
    if (cancelSelectBtn) cancelSelectBtn.classList.toggle('hidden', !isSelValid);
    if (confirmPlantBtn) confirmPlantBtn.classList.toggle('hidden', !isSelValid);

    const planted = plantingZones.filter((z) => z.planted).length;
    const meta = speciesMeta[species];
    if (planted === plantingZones.length) {
      showToast(`All ${planted} zones restored! Click Continue to celebrate.`);
    } else {
      showToast(`${meta.name} planted! ${meta.note}`);
    }
    return true;
  }

  function resetPhase2() {
    inventory = { red: 3, black: 2, white: 2 };
    selectedSpecies = 'red';
    for (const z of plantingZones) {
      z.planted = null;
      z.growth = 0;
    }
    updateInventoryUI();
    continueModal.classList.add('hidden');
  }

  // Sapling card click & drag
  for (const card of saplingCards) {
    card.addEventListener('pointerdown', (e) => {
      const sp = card.dataset.species;
      if (inventory[sp] <= 0) {
        window.tropicalAudio.playResourceExhausted();
        showToast('No saplings of this type left!');
        return;
      }
      e.preventDefault();
      window.tropicalAudio.playButtonClick();
      selectedSpecies = sp;
      draggingSpecies = sp;
      updateInventoryUI();

      const svg = card.querySelector('.sapling-svg');
      dragGhost.innerHTML = svg ? svg.outerHTML : '';
      dragGhost.style.left = `${e.clientX}px`;
      dragGhost.style.top = `${e.clientY}px`;
      dragGhost.classList.remove('hidden');
    });
  }

  window.addEventListener('pointermove', (e) => {
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    if (draggingSpecies) {
      dragGhost.style.left = `${e.clientX}px`;
      dragGhost.style.top = `${e.clientY}px`;
    }
  });

  window.addEventListener('pointerup', (e) => {
    if (!draggingSpecies) return;
    const sp = draggingSpecies;
    draggingSpecies = null;
    dragGhost.classList.add('hidden');

    const hit = findZoneAt(e.clientX, e.clientY);
    if (hit) {
      plantInZone(hit.zone, hit.x, hit.y, sp);
    }
  });

  // Also support click-to-select then click-zone
  canvas.addEventListener('click', (e) => {
    if (!isPlaying || !selectedSpecies || inventory[selectedSpecies] <= 0) return;
    const hit = findZoneAt(e.clientX, e.clientY);
    if (hit) {
      plantInZone(hit.zone, hit.x, hit.y, selectedSpecies);
    } else if (e.clientY < height - 110) {
      window.tropicalAudio.playInvalidSound();
      showToast('Invalid location — move to a glowing shoreline planting zone.');
    }
  });

  if (cancelSelectBtn) {
    cancelSelectBtn.addEventListener('click', () => {
      window.tropicalAudio.playSelectSound();
      selectedSpecies = null;
      draggingSpecies = null;
      dragGhost.classList.add('hidden');
      updateInventoryUI();
    });
  }

  if (confirmPlantBtn) {
    confirmPlantBtn.addEventListener('click', () => {
      if (!selectedSpecies || inventory[selectedSpecies] <= 0) return;
      const nextZone = plantingZones.find((z) => !z.planted);
      if (nextZone) {
        plantInZone(nextZone, nextZone.rx * width, nextZone.ry * height, selectedSpecies);
      } else {
        window.tropicalAudio.playInvalidSound();
        showToast('All planting zones are already filled!');
      }
    });
  }

  canvas.addEventListener('pointerleave', () => {
    pointer.x = -1000;
    pointer.y = -1000;
  });

  // Unlock audio on first interaction anywhere
  window.addEventListener('pointerdown', () => {
    window.tropicalAudio.start();
  }, { once: true });

  // UI interactions
  function enterCoastline() {
    isPlaying = true;
    window.tropicalAudio.playButtonClick();
    window.tropicalAudio.playUiChime();
    welcomeOverlay.classList.add('hidden');
    howToPlayModal.classList.add('hidden');
    hud.classList.remove('hidden');
    saplingTray.classList.remove('hidden');
    updateInventoryUI();
  }

  function returnToWelcome() {
    isPlaying = false;
    window.tropicalAudio.playButtonClick();
    hud.classList.add('hidden');
    saplingTray.classList.add('hidden');
    zoneTooltip.classList.add('hidden');
    welcomeOverlay.classList.remove('hidden');
  }

  startBtn.addEventListener('click', enterCoastline);
  modalStartBtn.addEventListener('click', enterCoastline);
  backToTitleBtn.addEventListener('click', returnToWelcome);

  continueBtn.addEventListener('click', () => {
    if (continueBtn.disabled) return;
    window.tropicalAudio.playButtonClick();
    window.tropicalAudio.playUiChime();
    const isSelValid = isPlaying && selectedSpecies && inventory[selectedSpecies] > 0;
    if (cancelSelectBtn) cancelSelectBtn.classList.toggle('hidden', !isSelValid);
    if (confirmPlantBtn) confirmPlantBtn.classList.toggle('hidden', !isSelValid);

    const planted = plantingZones.filter((z) => z.planted).length;
    continueModalText.textContent = planted === plantingZones.length
      ? `Amazing work! You planted all ${planted} mangrove zones and built a strong living shield for Mangrove Island's village.`
      : `Nice start! You've planted ${planted} of ${plantingZones.length} mangrove zones. Keep planting to give the coastline even stronger protection.`;
    continueModal.classList.remove('hidden');
  });

  closeContinueModalBtn.addEventListener('click', () => {
    window.tropicalAudio.playButtonClick();
    continueModal.classList.add('hidden');
  });

  keepPlantingBtn.addEventListener('click', () => {
    window.tropicalAudio.playButtonClick();
    continueModal.classList.add('hidden');
  });

  restartPhaseBtn.addEventListener('click', () => {
    window.tropicalAudio.playButtonClick();
    resetPhase2();
  });

  function startPhase3() {
    phase = 3;
    phase5TimeLeft = 60;
    phase5Finished = false;
    for (const h of houses) {
      h.hp = h.maxHp;
      h.shake = 0;
      h.flash = 0;
    }
    waveSpawnTimer = 0.4;
    continueModal.classList.add('hidden');
    scorePill.classList.remove('hidden');
    if (timerPill) timerPill.classList.remove('hidden');
    if (countdownTimerEl) countdownTimerEl.textContent = '60';
    startWaveBtn.classList.remove('hidden');
    if (repairBtn) repairBtn.classList.remove('hidden');
    if (pauseBtn) pauseBtn.classList.remove('hidden');
    isPaused = false;
    wavesSent = 0;
    hudObjective.innerHTML = 'Phase 5: <strong>Protect all 3 coastal houses</strong> before time runs out!';

    // Top up saplings slightly so player can reinforce open zones
    inventory.red = Math.max(inventory.red, 1);
    inventory.black = Math.max(inventory.black, 1);
    inventory.white = Math.max(inventory.white, 1);
    updateInventoryUI();

    showToast('Phase 3 started! Incoming waves ahead.');
    spawnIncomingWave();
  }

  launchWavePhaseBtn.addEventListener('click', () => {
    window.tropicalAudio.playButtonClick();
    startPhase3();
  });

  startWaveBtn.addEventListener('click', () => {
    window.tropicalAudio.playButtonClick();
    window.tropicalAudio.playWaveWarning();
    wavesSent += 1;
    spawnIncomingWave();
    if (wavesSent % 3 === 0) {
      setTimeout(() => spawnIncomingWave(), 450);
    }
  });

  if (repairBtn) {
    repairBtn.addEventListener('click', () => {
      const needsRepair = houses.some((h) => h.hp < h.maxHp && h.hp > 0);
      if (!needsRepair) {
        window.tropicalAudio.playSelectSound();
        showToast('All standing houses are already at full health!');
        return;
      }
      if (protectionScore < 50) {
        window.tropicalAudio.playInvalidSound();
        showToast('Need 50 score points to repair damaged houses.');
        return;
      }
      protectionScore -= 50;
      protectionScoreEl.textContent = String(protectionScore);
      for (const h of houses) {
        if (h.hp > 0 && h.hp < h.maxHp) {
          h.hp = Math.min(h.maxHp, h.hp + 25);
          spawnFloatingScore(h.rx * width, h.ry * height - 74, '+25 Repaired!', true);
        }
      }
      window.tropicalAudio.playPlantSuccess();
      showToast('Coastal houses repaired (+25% HP)!');
    });
  }

  if (pauseBtn) {
    pauseBtn.addEventListener('click', () => {
      window.tropicalAudio.playButtonClick();
      isPaused = !isPaused;
      pauseBtn.textContent = isPaused ? 'Resume' : 'Pause';
      showToast(isPaused ? 'Game paused.' : 'Game resumed!');
    });
  }

  if (victoryReplayBtn) {
    victoryReplayBtn.addEventListener('click', () => {
      window.tropicalAudio.playButtonClick();
      victoryModal.classList.add('hidden');
      protectionScore = 0;
      blockStreak = 0;
      scoreMultiplier = 1;
      bestMultiplier = 1;
      if (multiplierBadgeEl) multiplierBadgeEl.textContent = '1x';
      protectionScoreEl.textContent = '0';
      incomingWaves.length = 0;
      resetPhase2();
      startPhase3();
    });
  }

  if (nextLevelBtn) {
    nextLevelBtn.addEventListener('click', () => {
      window.tropicalAudio.playButtonClick();
      victoryModal.classList.add('hidden');
      level = 2;
      waterLevel = 0.15;
      risingSoundPlayed = false;
      phase = 3;
      phase5TimeLeft = 60;
      phase5Finished = false;
      blockStreak = 0;
      scoreMultiplier = 1;
      if (multiplierBadgeEl) multiplierBadgeEl.textContent = '1x';
      if (waterMeterPill) waterMeterPill.classList.remove('hidden');
      if (coastalHealthPill) coastalHealthPill.classList.remove('hidden');
      if (tideWarningEl) tideWarningEl.classList.add('hidden');
      if (waterLevelBar) waterLevelBar.style.width = '28%';
      for (const h of houses) {
        h.hp = h.maxHp;
        h.shake = 0;
        h.flash = 0;
      }
      incomingWaves.length = 0;
      inventory = { red: 2, black: 1, white: 1 };
      updateInventoryUI();
      hudObjective.innerHTML = 'Phase 7 (Level 2): <strong>The Rising Ocean</strong> — protect the shore as the tide rises!';
      window.tropicalAudio.playRisingWater();
      showToast('Level 2: The Rising Ocean has begun!');
      spawnIncomingWave();
    });
  }

  continueModal.addEventListener('click', (e) => {
    if (e.target === continueModal) {
      continueModal.classList.add('hidden');
    }
  });

  howToPlayBtn.addEventListener('click', () => {
    window.tropicalAudio.playButtonClick();
    howToPlayModal.classList.remove('hidden');
  });

  closeModalBtn.addEventListener('click', () => {
    window.tropicalAudio.playButtonClick();
    howToPlayModal.classList.add('hidden');
  });

  howToPlayModal.addEventListener('click', (e) => {
    if (e.target === howToPlayModal) {
      howToPlayModal.classList.add('hidden');
    }
  });

  soundToggle.addEventListener('click', () => {
    const muted = window.tropicalAudio.toggleMute();
    soundIconOn.classList.toggle('hidden', muted);
    soundIconOff.classList.toggle('hidden', !muted);
    soundLabel.textContent = muted ? 'Sound: Off' : 'Sound: On';
    soundToggle.setAttribute('aria-pressed', String(muted));
  });

  updateInventoryUI();
  requestAnimationFrame(render);
})();
