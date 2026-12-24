(() => {
  const canvas = document.getElementById('scene');
  const ctx = canvas.getContext('2d');

  // UI elements
  const welcomeOverlay = document.getElementById('welcomeOverlay');
  const exploreHud = document.getElementById('exploreHud');
  const islandBadge = document.getElementById('islandBadge');
  const startBtn = document.getElementById('startBtn');
  const modalStartBtn = document.getElementById('modalStartBtn');
  const howToPlayBtn = document.getElementById('howToPlayBtn');
  const howToPlayModal = document.getElementById('howToPlayModal');
  const closeModalBtn = document.getElementById('closeModalBtn');
  const backHomeBtn = document.getElementById('backHomeBtn');
  const soundToggle = document.getElementById('soundToggle');
  const soundLabel = document.getElementById('soundLabel');
  const iconSoundOn = soundToggle.querySelector('.icon-sound-on');
  const iconSoundOff = soundToggle.querySelector('.icon-sound-off');
  const zoneProgress = document.getElementById('zoneProgress');

  let width = 0;
  let height = 0;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let mode = 'welcome'; // 'welcome' | 'explore'
  let time = 0;
  let lastFrame = performance.now();
  let hoveredZone = null;

  // Ambient world entities
  const clouds = [];
  const birds = [];
  const seashells = [];
  const plantingZones = [];
  const particles = [];

  function initEntities() {
    clouds.length = 0;
    for (let i = 0; i < 6; i++) {
      clouds.push({
        x: Math.random() * 1.2 - 0.1,
        y: 0.08 + Math.random() * 0.24,
        scale: 0.7 + Math.random() * 0.85,
        speed: 0.008 + Math.random() * 0.012,
        opacity: 0.72 + Math.random() * 0.22,
      });
    }

    birds.length = 0;
    for (let i = 0; i < 7; i++) {
      birds.push({
        x: Math.random() * 1.2 - 0.1,
        y: 0.12 + Math.random() * 0.26,
        speed: 0.028 + Math.random() * 0.028,
        flapSpeed: 5 + Math.random() * 3,
        phase: Math.random() * Math.PI * 2,
        size: 7 + Math.random() * 5,
      });
    }

    seashells.length = 0;
    for (let i = 0; i < 14; i++) {
      seashells.push({
        nx: 0.05 + Math.random() * 0.9,
        nyOffset: 0.03 + Math.random() * 0.11,
        type: i % 4 === 0 ? 'star' : 'shell',
        size: 4 + Math.random() * 4,
        rot: Math.random() * Math.PI * 2,
      });
    }

    plantingZones.length = 0;
    const zoneXs = [0.13, 0.27, 0.41, 0.56, 0.71, 0.86];
    zoneXs.forEach((nx, idx) => {
      plantingZones.push({
        id: idx,
        nx,
        planted: false,
        growth: 0,
        pulsePhase: idx * 0.9,
      });
    });
  }

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function getHorizonY() {
    return height * 0.48;
  }

  function getBeachTopY(x) {
    // Gently curving shoreline terrace
    const base = height * 0.62;
    return base + Math.sin(x * 0.0045 + 0.6) * 18 + Math.cos(x * 0.0022) * 10;
  }

  function getShorelineY(x) {
    const base = height * 0.78;
    return base + Math.sin(x * 0.0052 + 1.2) * 14 + Math.cos(x * 0.0026) * 8;
  }

  function getZoneScreenPos(zone) {
    const x = zone.nx * width;
    const y = (getBeachTopY(x) + getShorelineY(x)) * 0.5 + 8;
    return { x, y };
  }

  // Drawing helpers
  function drawSky() {
    const horizon = getHorizonY();
    const grad = ctx.createLinearGradient(0, 0, 0, horizon);
    grad.addColorStop(0, '#36a8d9');
    grad.addColorStop(0.55, '#7ad5eb');
    grad.addColorStop(0.88, '#c5f2f0');
    grad.addColorStop(1, '#fff1cf');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, horizon + 4);

    // Tropical sun
    const sunX = width * 0.82;
    const sunY = height * 0.19;
    const glow = ctx.createRadialGradient(sunX, sunY, 16, sunX, sunY, 170);
    glow.addColorStop(0, 'rgba(255, 248, 200, 0.95)');
    glow.addColorStop(0.28, 'rgba(255, 224, 130, 0.5)');
    glow.addColorStop(1, 'rgba(255, 224, 130, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 170, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fff6c2';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 38, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawCloud(cloud) {
    const cx = cloud.x * width;
    const cy = cloud.y * height;
    const s = cloud.scale * Math.min(1.15, Math.max(0.75, width / 1200));

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);
    ctx.fillStyle = `rgba(255, 253, 247, ${cloud.opacity})`;

    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.arc(28, -8, 32, 0, Math.PI * 2);
    ctx.arc(62, -2, 26, 0, Math.PI * 2);
    ctx.arc(84, 8, 18, 0, Math.PI * 2);
    ctx.arc(-22, 10, 18, 0, Math.PI * 2);
    ctx.roundRect(-24, 4, 110, 24, 12);
    ctx.fill();
    ctx.restore();
  }

  function drawDistantIslands() {
    const horizon = getHorizonY();
    ctx.save();
    ctx.fillStyle = 'rgba(42, 148, 142, 0.34)';
    ctx.beginPath();
    ctx.moveTo(0, horizon);
    ctx.quadraticCurveTo(width * 0.14, horizon - 44, width * 0.28, horizon);
    ctx.fill();

    ctx.fillStyle = 'rgba(30, 130, 128, 0.28)';
    ctx.beginPath();
    ctx.moveTo(width * 0.62, horizon);
    ctx.quadraticCurveTo(width * 0.76, horizon - 36, width * 0.9, horizon);
    ctx.fill();
    ctx.restore();
  }

  function drawOcean() {
    const horizon = getHorizonY();
    const grad = ctx.createLinearGradient(0, horizon, 0, height);
    grad.addColorStop(0, '#0f9fb2');
    grad.addColorStop(0.45, '#19b3b8');
    grad.addColorStop(0.85, '#3fd1c7');
    grad.addColorStop(1, '#7de6d6');
    ctx.fillStyle = grad;
    ctx.fillRect(0, horizon, width, height - horizon);

    // Sun shimmer on water
    const sunX = width * 0.82;
    ctx.save();
    for (let i = 0; i < 9; i++) {
      const y = horizon + 12 + i * 24;
      if (y > getBeachTopY(sunX)) break;
      const shimmerW = 40 + i * 16 + Math.sin(time * 2 + i) * 14;
      ctx.fillStyle = `rgba(255, 247, 198, ${0.32 - i * 0.025})`;
      ctx.beginPath();
      ctx.roundRect(sunX - shimmerW / 2, y, shimmerW, 4, 2);
      ctx.fill();
    }
    ctx.restore();

    // Gentle ocean wave lines
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.26)';
    ctx.lineWidth = 2;
    for (let row = 0; row < 4; row++) {
      const yBase = horizon + 28 + row * 34;
      ctx.beginPath();
      for (let x = -20; x <= width + 20; x += 28) {
        const wy = yBase + Math.sin(x * 0.015 + time * (1.2 + row * 0.15) + row) * 5;
        if (x === -20) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawCoastlineAndBeach() {
    // Grassy coastal terrace (back island strip)
    ctx.save();
    const grassGrad = ctx.createLinearGradient(0, height * 0.56, 0, height * 0.7);
    grassGrad.addColorStop(0, '#4bc472');
    grassGrad.addColorStop(1, '#299c5b');
    ctx.fillStyle = grassGrad;
    ctx.beginPath();
    ctx.moveTo(0, height * 0.62);
    for (let x = 0; x <= width; x += 24) {
      ctx.lineTo(x, getBeachTopY(x) - 18);
    }
    ctx.lineTo(width, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    ctx.fill();

    // Sandy beach band
    const sandGrad = ctx.createLinearGradient(0, height * 0.6, 0, height * 0.86);
    sandGrad.addColorStop(0, '#f5d493');
    sandGrad.addColorStop(0.5, '#ffebbc');
    sandGrad.addColorStop(1, '#e8be78');
    ctx.fillStyle = sandGrad;
    ctx.beginPath();
    ctx.moveTo(0, getBeachTopY(0));
    for (let x = 0; x <= width; x += 20) {
      ctx.lineTo(x, getBeachTopY(x));
    }
    for (let x = width; x >= 0; x -= 20) {
      ctx.lineTo(x, getShorelineY(x));
    }
    ctx.closePath();
    ctx.fill();

    // Shallow turquoise water lapping the beach
    const waveOffset = Math.sin(time * 1.45) * 7;
    const foamGrad = ctx.createLinearGradient(0, height * 0.76, 0, height);
    foamGrad.addColorStop(0, 'rgba(73, 212, 200, 0.88)');
    foamGrad.addColorStop(0.5, 'rgba(20, 168, 179, 0.94)');
    foamGrad.addColorStop(1, '#0b7c93');
    ctx.fillStyle = foamGrad;
    ctx.beginPath();
    ctx.moveTo(0, getShorelineY(0) + waveOffset);
    for (let x = 0; x <= width; x += 20) {
      const ripple = Math.sin(x * 0.025 + time * 1.8) * 4;
      ctx.lineTo(x, getShorelineY(x) + waveOffset + ripple);
    }
    ctx.lineTo(width, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    ctx.fill();

    // White seafoam edge
    ctx.strokeStyle = 'rgba(240, 253, 255, 0.85)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    for (let x = 0; x <= width; x += 18) {
      const ripple = Math.sin(x * 0.025 + time * 1.8) * 4;
      const y = getShorelineY(x) + waveOffset + ripple;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Seashells & starfish
    seashells.forEach((s) => {
      const x = s.nx * width;
      const y = getBeachTopY(x) + (getShorelineY(x) - getBeachTopY(x)) * (0.2 + s.nyOffset * 4);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(s.rot);
      if (s.type === 'star') {
        ctx.fillStyle = '#ff8a65';
        ctx.beginPath();
        for (let i = 0; i < 5; i++) {
          const angle = (i * Math.PI * 2) / 5;
          const inner = angle + Math.PI / 5;
          ctx.lineTo(Math.cos(angle) * s.size, Math.sin(angle) * s.size);
          ctx.lineTo(Math.cos(inner) * (s.size * 0.42), Math.sin(inner) * (s.size * 0.42));
        }
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillStyle = '#fff5e4';
        ctx.beginPath();
        ctx.arc(0, 0, s.size * 0.65, 0, Math.PI, true);
        ctx.fill();
      }
      ctx.restore();
    });

    ctx.restore();
  }

  function drawPalmTree(x, y, scale, flip = 1) {
    const sway = Math.sin(time * 1.3 + x * 0.02) * 0.05;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale * flip, scale);
    ctx.rotate(sway);

    // Trunk
    ctx.strokeStyle = '#9c6f44';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-18, -36, -8, -74);
    ctx.stroke();

    // Fronds
    ctx.translate(-8, -74);
    const angles = [-2.5, -1.85, -1.15, -0.45, 0.25];
    angles.forEach((a, i) => {
      ctx.save();
      ctx.rotate(a + Math.sin(time * 1.7 + i) * 0.06);
      ctx.fillStyle = i % 2 === 0 ? '#1f8a4c' : '#2db563';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(22, -16, 44, -2);
      ctx.quadraticCurveTo(22, -2, 0, 0);
      ctx.fill();
      ctx.restore();
    });

    ctx.restore();
  }

  function drawCoastalHouse(x, y, scale, wallColor, roofColor) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // Shadow
    ctx.fillStyle = 'rgba(20, 62, 42, 0.2)';
    ctx.beginPath();
    ctx.ellipse(0, 2, 34, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Walls
    ctx.fillStyle = wallColor;
    ctx.beginPath();
    ctx.roundRect(-26, -34, 52, 34, 4);
    ctx.fill();

    // Porch roof strip
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fillRect(-26, -12, 52, 3);

    // Sloped roof
    ctx.fillStyle = roofColor;
    ctx.beginPath();
    ctx.moveTo(-34, -32);
    ctx.lineTo(0, -56);
    ctx.lineTo(34, -32);
    ctx.closePath();
    ctx.fill();

    // Door
    ctx.fillStyle = '#6f4e37';
    ctx.beginPath();
    ctx.roundRect(-7, -20, 14, 20, [5, 5, 0, 0]);
    ctx.fill();

    // Glowing windows
    ctx.fillStyle = '#ffe999';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-20, -26, 9, 9, 2);
    ctx.roundRect(11, -26, 9, 9, 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  function drawVillage() {
    const s = Math.min(1.12, Math.max(0.76, width / 1180));
    const houseSpecs = [
      { nx: 0.16, wall: '#fff4e0', roof: '#e06b4f' },
      { nx: 0.31, wall: '#e4f7ff', roof: '#d98a3b' },
      { nx: 0.67, wall: '#fff0e6', roof: '#c95c54' },
      { nx: 0.84, wall: '#eefae6', roof: '#d67847' },
    ];

    // Background palms
    const palmSpecs = [
      { nx: 0.08, scale: 0.92 * s, flip: 1 },
      { nx: 0.24, scale: 0.78 * s, flip: -1 },
      { nx: 0.45, scale: 0.86 * s, flip: 1 },
      { nx: 0.56, scale: 0.8 * s, flip: -1 },
      { nx: 0.76, scale: 0.92 * s, flip: 1 },
      { nx: 0.93, scale: 0.85 * s, flip: -1 },
    ];

    palmSpecs.forEach((p) => {
      const x = p.nx * width;
      const y = getBeachTopY(x) - 10;
      drawPalmTree(x, y, p.scale, p.flip);
    });

    houseSpecs.forEach((h) => {
      const x = h.nx * width;
      const y = getBeachTopY(x) - 6;
      drawCoastalHouse(x, y, s, h.wall, h.roof);
    });
  }

  function drawMangrovePlantingZones() {
    plantingZones.forEach((zone) => {
      const { x, y } = getZoneScreenPos(zone);
      const isHovered = hoveredZone && hoveredZone.id === zone.id && mode === 'explore';
      const pulse = Math.sin(time * 2.8 + zone.pulsePhase) * 0.5 + 0.5;

      ctx.save();
      ctx.translate(x, y);

      if (!zone.planted) {
        // Tidal planting pad ring
        const rx = isHovered ? 31 : 27 + pulse * 3;
        const ry = isHovered ? 13 : 11 + pulse * 1.5;

        ctx.fillStyle = isHovered
          ? 'rgba(70, 201, 131, 0.34)'
          : `rgba(42, 168, 108, ${0.16 + pulse * 0.1})`;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = isHovered
          ? '#ffffff'
          : `rgba(255, 255, 255, ${0.55 + pulse * 0.35})`;
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.ellipse(0, 0, rx - 2, ry - 1, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Small sprout icon in center
        ctx.strokeStyle = '#18784e';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(0, 2);
        ctx.lineTo(0, -10);
        ctx.stroke();

        ctx.fillStyle = '#38c77a';
        ctx.beginPath();
        ctx.ellipse(-5, -10, 5, 3, -0.5, 0, Math.PI * 2);
        ctx.ellipse(5, -10, 5, 3, 0.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Animated growing mangrove tree
        zone.growth = Math.min(1, zone.growth + 0.045);
        const g = zone.growth;
        const sway = Math.sin(time * 2 + zone.id) * 0.045;
        ctx.scale(g, g);
        ctx.rotate(sway);

        // Shadow
        ctx.fillStyle = 'rgba(18, 74, 52, 0.25)';
        ctx.beginPath();
        ctx.ellipse(0, 4, 24, 8, 0, 0, Math.PI * 2);
        ctx.fill();

        // Prop roots
        ctx.strokeStyle = '#734f32';
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        [-14, -7, 0, 7, 14].forEach((rx) => {
          ctx.beginPath();
          ctx.moveTo(rx * 0.2, -10);
          ctx.quadraticCurveTo(rx * 0.8, -4, rx, 4);
          ctx.stroke();
        });

        // Trunk
        ctx.strokeStyle = '#6c492d';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(0, -8);
        ctx.lineTo(0, -28);
        ctx.stroke();

        // Lush mangrove canopy
        ctx.fillStyle = '#187a4f';
        ctx.beginPath();
        ctx.arc(-10, -32, 13, 0, Math.PI * 2);
        ctx.arc(10, -32, 13, 0, Math.PI * 2);
        ctx.arc(0, -40, 15, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#36c278';
        ctx.beginPath();
        ctx.arc(-4, -39, 9, 0, Math.PI * 2);
        ctx.arc(8, -35, 8, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    });
  }

  function drawBird(bird) {
    const x = bird.x * width;
    const y = bird.y * height + Math.sin(time * 1.4 + bird.phase) * 8;
    const flap = Math.sin(time * bird.flapSpeed + bird.phase) * bird.size * 0.55;

    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';

    ctx.beginPath();
    ctx.moveTo(-bird.size, flap);
    ctx.quadraticCurveTo(-bird.size * 0.45, -bird.size * 0.45, 0, 0);
    ctx.quadraticCurveTo(bird.size * 0.45, -bird.size * 0.45, bird.size, flap);
    ctx.stroke();
    ctx.restore();
  }

  function spawnLeafBurst(x, y) {
    for (let i = 0; i < 12; i++) {
      const angle = (Math.PI * 2 * i) / 12 + Math.random() * 0.3;
      const speed = 40 + Math.random() * 65;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 35,
        life: 1,
        size: 4 + Math.random() * 3,
        color: i % 2 === 0 ? '#46c983' : '#fff3b0',
      });
    }
  }

  function updateAndDrawParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 120 * dt;
      p.life -= dt * 1.4;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function updateEntities(dt) {
    clouds.forEach((c) => {
      c.x += c.speed * dt;
      if (c.x > 1.15) c.x = -0.18;
    });

    birds.forEach((b) => {
      b.x += b.speed * dt;
      if (b.x > 1.08) {
        b.x = -0.08;
        b.y = 0.1 + Math.random() * 0.25;
      }
    });
  }

  function render(now) {
    const dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    time += dt;

    updateEntities(dt);

    drawSky();
    clouds.forEach(drawCloud);
    drawDistantIslands();
    drawOcean();
    drawCoastlineAndBeach();
    drawVillage();
    drawMangrovePlantingZones();
    birds.forEach(drawBird);
    updateAndDrawParticles(dt);

    requestAnimationFrame(render);
  }

  function updateProgressText() {
    const count = plantingZones.filter((z) => z.planted).length;
    zoneProgress.textContent =
      count === plantingZones.length
        ? `${count} / ${plantingZones.length} Zones Protected!`
        : `${count} / ${plantingZones.length} Zones Planted`;
  }

  function enterExploreMode() {
    mode = 'explore';
    welcomeOverlay.classList.add('hidden');
    howToPlayModal.classList.add('hidden');
    exploreHud.classList.remove('hidden');
    islandBadge.classList.remove('hidden');
    window.tropicalAudio.playClick();
  }

  function enterWelcomeMode() {
    mode = 'welcome';
    exploreHud.classList.add('hidden');
    islandBadge.classList.add('hidden');
    welcomeOverlay.classList.remove('hidden');
    window.tropicalAudio.playClick();
  }

  // Event listeners
  startBtn.addEventListener('click', enterExploreMode);
  modalStartBtn.addEventListener('click', enterExploreMode);
  backHomeBtn.addEventListener('click', enterWelcomeMode);

  howToPlayBtn.addEventListener('click', () => {
    howToPlayModal.classList.remove('hidden');
    window.tropicalAudio.playClick();
  });

  closeModalBtn.addEventListener('click', () => {
    howToPlayModal.classList.add('hidden');
    window.tropicalAudio.playClick();
  });

  howToPlayModal.addEventListener('click', (e) => {
    if (e.target === howToPlayModal) {
      howToPlayModal.classList.add('hidden');
    }
  });

  soundToggle.addEventListener('click', () => {
    const on = window.tropicalAudio.toggle();
    soundToggle.setAttribute('aria-pressed', String(on));
    soundLabel.textContent = on ? 'Sound On' : 'Sound Off';
    iconSoundOn.classList.toggle('hidden', !on);
    iconSoundOff.classList.toggle('hidden', on);
  });

  canvas.addEventListener('mousemove', (e) => {
    if (mode !== 'explore') {
      hoveredZone = null;
      canvas.style.cursor = 'default';
      return;
    }
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    hoveredZone =
      plantingZones.find((z) => {
        if (z.planted) return false;
        const pos = getZoneScreenPos(z);
        return Math.hypot(mx - pos.x, my - pos.y) < 38;
      }) || null;

    canvas.style.cursor = hoveredZone ? 'pointer' : 'default';
  });

  canvas.addEventListener('click', (e) => {
    if (mode !== 'explore') return;
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    const target = plantingZones.find((z) => {
      if (z.planted) return false;
      const pos = getZoneScreenPos(z);
      return Math.hypot(mx - pos.x, my - pos.y) < 42;
    });

    if (target) {
      target.planted = true;
      target.growth = 0.08;
      const pos = getZoneScreenPos(target);
      spawnLeafBurst(pos.x, pos.y - 12);
      updateProgressText();
      window.tropicalAudio.playPlantChime();
    }
  });

  window.addEventListener('resize', resize);

  // Boot
  initEntities();
  resize();
  updateProgressText();
  requestAnimationFrame(render);
})();
