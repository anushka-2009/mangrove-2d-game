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

  let width = window.innerWidth;
  let height = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let time = 0;
  let isPlaying = false;
  let pointer = { x: -1000, y: -1000 };
  let hoveredZone = null;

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
    { id: 1, label: 'West Tide Pool – Ideal for young mangroves', rx: 0.17, ry: 0.71, radius: 34 },
    { id: 2, label: 'Cove Bank – Buffers incoming reef waves', rx: 0.34, ry: 0.69, radius: 36 },
    { id: 3, label: 'Village Front – Shields coastal cottages', rx: 0.53, ry: 0.675, radius: 36 },
    { id: 4, label: 'East Sandbar – Prevents shoreline erosion', rx: 0.73, ry: 0.695, radius: 35 },
    { id: 5, label: 'Lagoon Edge – Restores seabird habitat', rx: 0.88, ry: 0.725, radius: 32 }
  ];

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
    return height * (0.64 + Math.sin(nx * Math.PI * 1.15 + 0.35) * 0.028 + Math.cos(nx * Math.PI * 2.3) * 0.012);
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

  function drawPlantingZones() {
    hoveredZone = null;
    for (const zone of plantingZones) {
      const x = zone.rx * width;
      const y = zone.ry * height;
      const dist = Math.hypot(pointer.x - x, pointer.y - y);
      const isHovered = dist <= zone.radius + 8;
      if (isHovered) hoveredZone = { ...zone, x, y };

      const pulse = Math.sin(time * 2.6 + zone.id) * 0.12 + 0.88;

      ctx.save();
      ctx.translate(x, y);

      // Soft tide-pool highlight
      ctx.fillStyle = isHovered
        ? 'rgba(23, 163, 152, 0.36)'
        : 'rgba(23, 163, 152, 0.18)';
      ctx.beginPath();
      ctx.ellipse(0, 0, zone.radius * 1.15 * pulse, zone.radius * 0.56 * pulse, 0, 0, Math.PI * 2);
      ctx.fill();

      // Dashed mangrove zone ring
      ctx.setLineDash([7, 6]);
      ctx.lineDashOffset = -time * 12;
      ctx.strokeStyle = isHovered ? '#ffffff' : 'rgba(11, 114, 102, 0.88)';
      ctx.lineWidth = isHovered ? 3 : 2.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, zone.radius * 1.12, zone.radius * 0.52, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Tiny sprout icon in center
      ctx.fillStyle = '#0e7c7b';
      ctx.beginPath();
      ctx.ellipse(-5, -4, 6, 3.5, -0.5, 0, Math.PI * 2);
      ctx.ellipse(5, -5, 6, 3.5, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#095256';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 4);
      ctx.lineTo(0, -3);
      ctx.stroke();

      ctx.restore();
    }

    if (hoveredZone && !welcomeOverlay.classList.contains('hidden')) {
      zoneTooltip.classList.add('hidden');
    } else if (hoveredZone && isPlaying) {
      zoneTooltip.textContent = hoveredZone.label;
      zoneTooltip.style.left = `${hoveredZone.x}px`;
      zoneTooltip.style.top = `${hoveredZone.y - 16}px`;
      zoneTooltip.classList.remove('hidden');
      canvas.style.cursor = 'pointer';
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

  function drawVillage() {
    const base = height * 0.85;
    drawPalmTree(width * 0.08, base + 12, 1.05, 1);
    drawHouse(width * 0.16, base + 14, 0.92, '#d96b43', '#fff4de');
    drawHouse(width * 0.28, base + 10, 0.8, '#e09f3e', '#fdf0d5');

    drawPalmTree(width * 0.42, base + 18, 0.95, -1);
    drawHouse(width * 0.56, base + 16, 1.0, '#c85a3b', '#fff7e8');
    drawPalmTree(width * 0.65, base + 12, 1.0, 1);

    drawHouse(width * 0.78, base + 12, 0.88, '#e07a5f', '#fff4de');
    drawPalmTree(width * 0.9, base + 16, 1.1, -1);
  }

  let lastTime = performance.now();
  function render(now) {
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    time += dt;

    ctx.clearRect(0, 0, width, height);
    drawSky();
    drawClouds(dt);
    drawBirds(dt);
    drawOcean();
    drawBeach();
    drawPlantingZones();
    drawVillage();

    requestAnimationFrame(render);
  }

  // Pointer tracking for planting zone hover
  canvas.addEventListener('pointermove', (e) => {
    pointer.x = e.clientX;
    pointer.y = e.clientY;
  });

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
    window.tropicalAudio.playUiChime();
    welcomeOverlay.classList.add('hidden');
    howToPlayModal.classList.add('hidden');
    hud.classList.remove('hidden');
  }

  function returnToWelcome() {
    isPlaying = false;
    window.tropicalAudio.playUiChime();
    hud.classList.add('hidden');
    zoneTooltip.classList.add('hidden');
    welcomeOverlay.classList.remove('hidden');
  }

  startBtn.addEventListener('click', enterCoastline);
  modalStartBtn.addEventListener('click', enterCoastline);
  backToTitleBtn.addEventListener('click', returnToWelcome);

  howToPlayBtn.addEventListener('click', () => {
    window.tropicalAudio.playUiChime();
    howToPlayModal.classList.remove('hidden');
  });

  closeModalBtn.addEventListener('click', () => {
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

  requestAnimationFrame(render);
})();
