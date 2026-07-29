/* ==========================================================================
   BALAJI SOLAR — INTERACTIVE APPLICATION LOGIC & CANVAS ENGINE
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  // Initialize Modules
  initThemeToggle();
  initSolarFluxCanvas();
  initTelemetryModule();
  initCalculatorModule();
  initSpecsMatrixModule();
  initAuditModal();
  initUserProfileModule();
  initPasswordToggle();
});

/* --------------------------------------------------------------------------
   0. THEME SWITCHER MODULE (GREEN & WHITE / DARK FOREST MODE)
   -------------------------------------------------------------------------- */
function initThemeToggle() {
  const toggleBtn = document.getElementById('themeToggleBtn');
  if (!toggleBtn) return;

  const sunIcon = toggleBtn.querySelector('.sun-icon');
  const moonIcon = toggleBtn.querySelector('.moon-icon');

  // Check saved theme or system preference
  const savedTheme = localStorage.getItem('balaji_solar_theme') || 'light';
  if (savedTheme === 'dark') {
    document.documentElement.setAttribute('data-theme', 'dark');
    if (sunIcon) sunIcon.classList.remove('hidden');
    if (moonIcon) moonIcon.classList.add('hidden');
  } else {
    document.documentElement.removeAttribute('data-theme');
    if (sunIcon) sunIcon.classList.add('hidden');
    if (moonIcon) moonIcon.classList.remove('hidden');
  }

  toggleBtn.addEventListener('click', () => {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    if (isDark) {
      document.documentElement.removeAttribute('data-theme');
      localStorage.setItem('balaji_solar_theme', 'light');
      if (sunIcon) sunIcon.classList.add('hidden');
      if (moonIcon) moonIcon.classList.remove('hidden');
    } else {
      document.documentElement.setAttribute('data-theme', 'dark');
      localStorage.setItem('balaji_solar_theme', 'dark');
      if (sunIcon) sunIcon.classList.remove('hidden');
      if (moonIcon) moonIcon.classList.add('hidden');
    }
  });
}

/* --------------------------------------------------------------------------
   PASSWORD SHOW / HIDE TOGGLE
   -------------------------------------------------------------------------- */
function initPasswordToggle() {
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.pw-toggle-btn');
    if (!btn) return;

    const targetId = btn.dataset.target;
    const input = document.getElementById(targetId);
    if (!input) return;

    const isHidden = input.type === 'password';
    input.type = isHidden ? 'text' : 'password';

    const eyeIcon    = btn.querySelector('.eye-icon');
    const eyeOffIcon = btn.querySelector('.eye-off-icon');
    if (eyeIcon)    eyeIcon.style.display    = isHidden ? 'none'  : 'block';
    if (eyeOffIcon) eyeOffIcon.style.display = isHidden ? 'block' : 'none';

    btn.setAttribute('aria-label', isHidden ? 'Hide password' : 'Show password');
  });
}



/* --------------------------------------------------------------------------
   1. SOLAR FLUX RAY-TRACING CANVAS ENGINE
   -------------------------------------------------------------------------- */
function initSolarFluxCanvas() {
  const canvas = document.getElementById('solarCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  const timeSlider = document.getElementById('timeSlider');
  const tiltSlider = document.getElementById('tiltSlider');
  const timeLabel = document.getElementById('timeLabel');
  const tiltLabel = document.getElementById('tiltLabel');

  const readoutAngle = document.getElementById('readoutAngle');
  const readoutPower = document.getElementById('readoutPower');
  const readoutEfficiency = document.getElementById('readoutEfficiency');
  const navIrradianceVal = document.getElementById('navIrradianceVal');
  const navYieldVal = document.getElementById('navYieldVal');

  function resizeCanvas() {
    const wrapper = canvas.parentElement;
    canvas.width = wrapper.clientWidth * window.devicePixelRatio || wrapper.clientWidth;
    canvas.height = wrapper.clientHeight * window.devicePixelRatio || wrapper.clientHeight;
    ctx.scale(window.devicePixelRatio || 1, window.devicePixelRatio || 1);
  }

  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  function draw() {
    const width = canvas.parentElement.clientWidth;
    const height = canvas.parentElement.clientHeight;

    ctx.clearRect(0, 0, width, height);

    const timeVal = parseFloat(timeSlider.value); // 6 to 18 (hours)
    const tiltVal = parseFloat(tiltSlider.value); // 0 to 45 (degrees)

    // Update Label UI
    const hours = Math.floor(timeVal);
    const mins = Math.floor((timeVal - hours) * 60);
    const period = hours >= 12 ? 'PM' : 'AM';
    const displayHour = hours % 12 === 0 ? 12 : hours % 12;
    timeLabel.textContent = `${displayHour < 10 ? '0' : ''}${displayHour}:${mins < 10 ? '0' : ''}${mins} ${period}`;
    tiltLabel.textContent = `${tiltVal}°`;

    // Solar Physics Math
    // Sun elevation angle: 0 deg at 6 AM & 6 PM, 90 deg at 12 PM
    const sunProgress = (timeVal - 6) / 12; // 0 to 1
    const sunAngleRad = Math.sin(sunProgress * Math.PI); // 0 -> 1 -> 0
    const sunElevationDeg = Math.round(sunAngleRad * 88);
    readoutAngle.textContent = `${sunElevationDeg}°`;

    // Irradiance calculation (W/m2)
    const maxIrradiance = 1050; // Peak solar constant W/m2
    const currentIrradiance = Math.round(maxIrradiance * sunAngleRad);
    if (navIrradianceVal) navIrradianceVal.textContent = `${currentIrradiance} W/m²`;

    // Effective angle of incidence on panel
    const incidentAngle = Math.abs(sunElevationDeg - tiltVal);
    const incidentFactor = Math.cos((incidentAngle * Math.PI) / 180);
    const panelEff = 0.228; // 22.8% TOPCon efficiency
    const arrayCapacityKw = 220; // 220 kW array

    const currentKw = Math.max(0, Math.round(arrayCapacityKw * Math.max(0, incidentFactor) * sunAngleRad * 10) / 10);
    readoutPower.textContent = `${currentKw.toFixed(1)} kW`;
    readoutEfficiency.textContent = `${(panelEff * 100 * Math.max(0.7, incidentFactor)).toFixed(1)}%`;

    if (navYieldVal) navYieldVal.textContent = `${(currentKw * 24.5).toFixed(0)} kWh/d`;

    // --- RENDER VISUAL ELEMENTS ---

    // 1. Draw Sun Arc Trajectory Line
    ctx.beginPath();
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.25)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.arc(width / 2, height * 0.95, width * 0.4, Math.PI, 2 * Math.PI);
    ctx.stroke();
    ctx.setLineDash([]);

    // 2. Calculate Sun Position (X, Y)
    const sunArcAngle = Math.PI - sunProgress * Math.PI;
    const arcRadius = width * 0.4;
    const sunX = width / 2 + arcRadius * Math.cos(sunArcAngle);
    const sunY = height * 0.95 - arcRadius * Math.sin(sunArcAngle);

    // Sun Rays / Flare Glow (Mint & White Eco Spectrum)
    const sunGlow = ctx.createRadialGradient(sunX, sunY, 5, sunX, sunY, 65);
    sunGlow.addColorStop(0, 'rgba(255, 255, 255, 1)');
    sunGlow.addColorStop(0.3, 'rgba(52, 211, 153, 0.9)');
    sunGlow.addColorStop(0.7, 'rgba(16, 185, 129, 0.3)');
    sunGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');

    ctx.fillStyle = sunGlow;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 65, 0, 2 * Math.PI);
    ctx.fill();

    // Sun Core Sphere
    ctx.fillStyle = '#34D399';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 14, 0, 2 * Math.PI);
    ctx.fill();

    // 3. Draw Ground Line & Building Foundation
    const groundY = height * 0.85;
    ctx.strokeStyle = '#059669';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    ctx.lineTo(width, groundY);
    ctx.stroke();

    // Industrial Roof Structure Base (Deep Forest Eco Green)
    const roofX = width * 0.3;
    const roofWidth = width * 0.4;
    ctx.fillStyle = '#063B2E';
    ctx.fillRect(roofX, groundY - 50, roofWidth, 50);
    ctx.strokeStyle = '#10B981';
    ctx.strokeRect(roofX, groundY - 50, roofWidth, 50);

    // 4. Draw Solar Array Mount & Panel
    const panelCenterX = width * 0.5;
    const panelCenterY = groundY - 50;
    const panelLength = 160;

    // Convert Panel Tilt Angle to Radians
    const tiltRad = (tiltVal * Math.PI) / 180;
    const p1x = panelCenterX - (panelLength / 2) * Math.cos(tiltRad);
    const p1y = panelCenterY + (panelLength / 2) * Math.sin(tiltRad);
    const p2x = panelCenterX + (panelLength / 2) * Math.cos(tiltRad);
    const p2y = panelCenterY - (panelLength / 2) * Math.sin(tiltRad);

    // Panel Mounting Legs
    ctx.strokeStyle = '#6EE7B7';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(panelCenterX - 40, panelCenterY);
    ctx.lineTo(panelCenterX - 40, panelCenterY - 15);
    ctx.moveTo(panelCenterX + 40, panelCenterY);
    ctx.lineTo(panelCenterX + 40, panelCenterY - 10);
    ctx.stroke();

    // Photovoltaic Solar Panel Surface (Vibrant Emerald Green)
    ctx.strokeStyle = '#059669';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(p1x, p1y);
    ctx.lineTo(p2x, p2y);
    ctx.stroke();

    // Solar Panel Metallic Frame Outline (Crisp White Accent)
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.stroke();

    // 5. Draw Light Rays from Sun to Solar Panel
    if (sunY < groundY) {
      const rayGradient = ctx.createLinearGradient(sunX, sunY, panelCenterX, panelCenterY);
      rayGradient.addColorStop(0, 'rgba(255, 255, 255, 0.7)');
      rayGradient.addColorStop(1, 'rgba(52, 211, 153, 0.25)');

      ctx.strokeStyle = rayGradient;
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);

      // 3 Main Light Rays
      ctx.beginPath();
      ctx.moveTo(sunX, sunY);
      ctx.lineTo(p1x, p1y);
      ctx.moveTo(sunX, sunY);
      ctx.lineTo(panelCenterX, panelCenterY);
      ctx.moveTo(sunX, sunY);
      ctx.lineTo(p2x, p2y);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    requestAnimationFrame(draw);
  }

  timeSlider.addEventListener('input', draw);
  tiltSlider.addEventListener('input', draw);

  draw();
}

/* --------------------------------------------------------------------------
   2. LIVE TELEMETRY DASHBOARD STREAM MODULE
   -------------------------------------------------------------------------- */
function initTelemetryModule() {
  const locationItems = document.querySelectorAll('.location-item');
  const activeTitle = document.getElementById('activeProjectTitle');
  const sitePeakPower = document.getElementById('sitePeakPower');
  const siteDailyYield = document.getElementById('siteDailyYield');
  const sitePerfRatio = document.getElementById('sitePerfRatio');
  const siteCo2 = document.getElementById('siteCo2');

  const graphLine = document.getElementById('graphLine');
  const graphArea = document.getElementById('graphArea');

  const siteData = {
    surat: {
      title: '1.2 MW Textiles Rooftop — Surat Industrial Zone',
      peak: '1,180 kW',
      yield: '6,420 kWh',
      pr: '84.6%',
      co2: '5.2 Tons',
      points: [10, 25, 40, 85, 160, 190, 180, 140, 90, 30, 10]
    },
    rajkot: {
      title: '750 kW Metal Casting Foundry — Rajkot GIDC',
      peak: '742 kW',
      yield: '4,150 kWh',
      pr: '83.2%',
      co2: '3.4 Tons',
      points: [5, 20, 35, 70, 140, 175, 165, 120, 75, 20, 5]
    },
    ahmedabad: {
      title: '500 kW Cold Storage Logistics — Sanand Park',
      peak: '495 kW',
      yield: '2,890 kWh',
      pr: '85.1%',
      co2: '2.3 Tons',
      points: [8, 30, 50, 95, 170, 195, 185, 150, 95, 35, 8]
    },
    mehsana: {
      title: '320 kW Solar Agriculture Pump Substation — Mehsana',
      peak: '315 kW',
      yield: '1,840 kWh',
      pr: '82.9%',
      co2: '1.5 Tons',
      points: [12, 28, 45, 80, 150, 180, 170, 130, 80, 25, 10]
    }
  };

  function updateGraph(points) {
    const width = 500;
    const height = 200;
    const step = width / (points.length - 1);

    let pathD = `M 0 ${height - points[0]}`;
    for (let i = 1; i < points.length; i++) {
      const x = i * step;
      const y = height - points[i];
      pathD += ` L ${x} ${y}`;
    }

    if (graphLine) graphLine.setAttribute('d', pathD);

    const areaD = `${pathD} L ${width} ${height} L 0 ${height} Z`;
    if (graphArea) graphArea.setAttribute('d', areaD);
  }

  locationItems.forEach((item) => {
    item.addEventListener('click', () => {
      locationItems.forEach((el) => el.classList.remove('active'));
      item.classList.add('active');

      const siteKey = item.dataset.site;
      const data = siteData[siteKey];
      if (data) {
        if (activeTitle) activeTitle.textContent = data.title;
        if (sitePeakPower) sitePeakPower.textContent = data.peak;
        if (siteDailyYield) siteDailyYield.textContent = data.yield;
        if (sitePerfRatio) sitePerfRatio.textContent = data.pr;
        if (siteCo2) siteCo2.textContent = data.co2;
        updateGraph(data.points);
      }
    });
  });

  // Render initial graph
  updateGraph(siteData.surat.points);
}

/* --------------------------------------------------------------------------
   3. SOLAR ROI & SYSTEM SIZING CALCULATOR ENGINE
   -------------------------------------------------------------------------- */
function initCalculatorModule() {
  const systemTypeSelect = document.getElementById('systemTypeSelect');
  const billSlider = document.getElementById('billSlider');
  const areaSlider = document.getElementById('areaSlider');
  const tariffSelect = document.getElementById('tariffSelect');
  const panelTypeSelect = document.getElementById('panelTypeSelect');

  const billLabelText = document.getElementById('billLabelText');
  const billValDisplay = document.getElementById('billValDisplay');
  const areaValDisplay = document.getElementById('areaValDisplay');

  const resCapacity = document.getElementById('resCapacity');
  const resGeneration = document.getElementById('resGeneration');
  const resPayback = document.getElementById('resPayback');
  const resSavings = document.getElementById('resSavings');
  const roiBarFill = document.getElementById('roiBarFill');
  const roiPercentDisplay = document.getElementById('roiPercentDisplay');

  function updateSystemTypeLabels() {
    const isThermal = systemTypeSelect && systemTypeSelect.value === 'thermal';
    if (billLabelText) {
      billLabelText.textContent = isThermal ? 'Daily Hot Water Need (Liters)' : 'Monthly Electricity Bill';
    }
  }

  function calculateROI() {
    if (!billSlider || !areaSlider) return;

    const isThermal = systemTypeSelect && systemTypeSelect.value === 'thermal';
    const sliderVal = parseFloat(billSlider.value);
    const roofAreaSqFt = parseFloat(areaSlider.value);
    const tariffRate = parseFloat(tariffSelect.value);

    updateSystemTypeLabels();

    if (isThermal) {
      // Solar Thermal Water Heater Calculation Mode
      // Slider represents Liters Per Day (LPD) hot water demand (e.g. 500 LPD to 20,000 LPD)
      const lpdDemand = Math.max(500, Math.floor(sliderVal / 10));
      billValDisplay.textContent = `${lpdDemand.toLocaleString('en-IN')} LPD (Liters/Day)`;
      areaValDisplay.textContent = `${roofAreaSqFt.toLocaleString('en-IN')} sq ft`;

      // 100 LPD requires ~1.5 sq meters (16 sq ft) collector area & saves ~1,500 kWh equivalent fuel/yr
      const requiredLpd = lpdDemand;
      const annualThermalEnergyKwh = requiredLpd * 14.5; // ~14.5 kWh equivalent thermal heat generated per LPD per year
      const approxThermalCost = requiredLpd * 180; // ~₹180 per LPD installed capacity (ETC/FPC)
      const annualFuelSavingsInr = (annualThermalEnergyKwh * 7.5); // Replaces LPG/Diesel/Grid heating
      const paybackYears = (approxThermalCost / annualFuelSavingsInr).toFixed(1);

      let cumulativeSavings = 0;
      let currentFuelRate = 7.5;
      let currentGen = annualThermalEnergyKwh;

      for (let yr = 1; yr <= 20; yr++) {
        cumulativeSavings += currentGen * currentFuelRate;
        currentFuelRate *= 1.05;
        currentGen *= 0.99;
      }

      const netSavingsCr = ((cumulativeSavings - approxThermalCost) / 10000000).toFixed(2);
      const roiPercentage = Math.round(((cumulativeSavings - approxThermalCost) / approxThermalCost) * 100);

      if (resCapacity) resCapacity.textContent = `${requiredLpd.toLocaleString('en-IN')} LPD`;
      if (resGeneration) resGeneration.textContent = `${Math.round(annualThermalEnergyKwh).toLocaleString('en-IN')} kWh (th)`;
      if (resPayback) resPayback.textContent = `${paybackYears} Yrs`;
      if (resSavings) resSavings.textContent = `₹ ${netSavingsCr} Cr`;

      if (roiBarFill) roiBarFill.style.width = `${Math.min(100, Math.max(15, roiPercentage / 5))}%`;
      if (roiPercentDisplay) roiPercentDisplay.textContent = `${roiPercentage}% ROI`;
    } else {
      // Solar PV Calculation Mode
      billValDisplay.textContent = `₹ ${sliderVal.toLocaleString('en-IN')} / mo`;
      areaValDisplay.textContent = `${roofAreaSqFt.toLocaleString('en-IN')} sq ft`;

      const areaBasedKw = Math.floor(roofAreaSqFt / 100);
      const billBasedUnitsPerMonth = sliderVal / tariffRate;
      const requiredKw = Math.ceil(billBasedUnitsPerMonth / 120);

      const recommendedCapacityKw = Math.min(areaBasedKw, Math.max(10, requiredKw));
      const annualKwh = recommendedCapacityKw * 1460;

      const approxSystemCost = recommendedCapacityKw * 42000;
      const annualSavingsInr = annualKwh * tariffRate;
      const paybackYears = (approxSystemCost / annualSavingsInr).toFixed(1);

      let cumulativeSavings = 0;
      let currentTariff = tariffRate;
      let currentGeneration = annualKwh;

      for (let yr = 1; yr <= 25; yr++) {
        cumulativeSavings += currentGeneration * currentTariff;
        currentTariff *= 1.045;
        currentGeneration *= 0.995;
      }

      const net25YrSavingsCr = ((cumulativeSavings - approxSystemCost) / 10000000).toFixed(2);
      const roiPercentage = Math.round(((cumulativeSavings - approxSystemCost) / approxSystemCost) * 100);

      if (resCapacity) resCapacity.textContent = `${recommendedCapacityKw} kWp`;
      if (resGeneration) resGeneration.textContent = `${Math.round(annualKwh).toLocaleString('en-IN')}`;
      if (resPayback) resPayback.textContent = `${paybackYears} Yrs`;
      if (resSavings) resSavings.textContent = `₹ ${net25YrSavingsCr} Cr`;

      if (roiBarFill) roiBarFill.style.width = `${Math.min(100, Math.max(15, roiPercentage / 5))}%`;
      if (roiPercentDisplay) roiPercentDisplay.textContent = `${roiPercentage}% ROI`;
    }
  }

  if (systemTypeSelect) systemTypeSelect.addEventListener('change', calculateROI);
  billSlider.addEventListener('input', calculateROI);
  areaSlider.addEventListener('input', calculateROI);
  tariffSelect.addEventListener('change', calculateROI);
  panelTypeSelect.addEventListener('change', calculateROI);

  calculateROI();
}

/* --------------------------------------------------------------------------
   4. HARDWARE SPECS MATRIX TAB SWITCHER MODULE
   -------------------------------------------------------------------------- */
function initSpecsMatrixModule() {
  const container = document.getElementById('specsContainer');
  const tabBtns = document.querySelectorAll('.tab-btn');
  if (!container) return;

  const specsData = {
    panels: [
      {
        tech: 'N-Type TOPCon Dual-Glass',
        name: 'Balaji Apex 580W TOPCon',
        efficiency: '22.8%',
        featured: true,
        features: [
          'Zero Light-Induced Degradation (LID)',
          'Bifaciality coefficient: 85% ± 5%',
          '30-Year Linear Power Output Warranty',
          'IP68 Sealed Junction Box'
        ]
      },
      {
        tech: 'Bifacial Mono PERC',
        name: 'Balaji Titan 550W PERC',
        efficiency: '21.5%',
        featured: false,
        features: [
          'Half-cell PERC architecture',
          'High resistance against PID',
          '25-Year Performance Guarantee',
          'Heavy-load wind frame (2400 Pa)'
        ]
      },
      {
        tech: 'Agri-PV Semi-Transparent',
        name: 'Balaji Flora 450W Agri',
        efficiency: '19.4%',
        featured: false,
        features: [
          '40% Light Transmittance for Crops',
          'Ideal for Greenhouses & Pumps',
          'High Thermal Dissipation',
          'Ultra-Durable Tempered Glass'
        ]
      }
    ],
    heaters: [
      {
        tech: 'ETC Evacuated Tube System',
        name: 'Balaji Thermomax 500L Commercial',
        efficiency: '92.4%',
        featured: true,
        features: [
          'Three-Target High-Absorption Vacuum Glass Tubes',
          'Polyurethane (PUF) 50mm Thermal Insulation',
          'Inner Tank: Food-Grade SUS304 Stainless Steel',
          'Hot Water Output: Up to 85°C Daily (500 to 5000 LPD)'
        ]
      },
      {
        tech: 'FPC Pressurized Collector',
        name: 'Balaji UltraHeat 300L FPC',
        efficiency: '88.6%',
        featured: false,
        features: [
          'Ultrasonic Welded Pure Copper Absorber Sheet',
          'High Pressure Resistance (up to 6 Bar)',
          'Toughened Solar Translucent Glass Cover',
          'Ideal for Hotels, Hospitals & Apartments'
        ]
      },
      {
        tech: 'Industrial Boiler Pre-Heater',
        name: 'Balaji HydroTherm 5000L Mega Array',
        efficiency: '94.1%',
        featured: false,
        features: [
          'Central Heat Exchanger & Forced Circulation Pump',
          'Cuts Industrial Diesel / LPG / Gas Fuel Costs',
          'Automatic Temperature Control & Telemetry SCADA',
          'Heavy Industrial Galvalume Mounting Frame'
        ]
      }
    ],
    inverters: [
      {
        tech: 'Industrial String Inverter',
        name: 'Balaji GridSync 110kW',
        efficiency: '98.9%',
        featured: true,
        features: [
          '10 Independent MPPT Trackers',
          'Smart I-V Curve Diagnosis',
          'AFCI Arc Fault Circuit Interruption',
          'RS485 & Ethernet Telemetry Port'
        ]
      },
      {
        tech: 'Central Commercial Inverter',
        name: 'Balaji Megawatt Master 1MW',
        efficiency: '99.1%',
        featured: false,
        features: [
          'Containerized Utility Substation',
          'Active Reactive Power Compensation',
          'Integrated Transformer Interface',
          'Liquid Cooling Architecture'
        ]
      },
      {
        tech: 'Microinverter Array Unit',
        name: 'Balaji MicroQuad 2000W',
        efficiency: '97.6%',
        featured: false,
        features: [
          'Panel-Level MPPT Optimization',
          'Rapid Shutdown Compliance',
          '25-Year Inverter Warranty',
          'No Single Point of Failure'
        ]
      }
    ],
    bess: [
      {
        tech: 'Commercial LFP Battery',
        name: 'Balaji PowerBank 250kWh',
        efficiency: '95.2%',
        featured: true,
        features: [
          'Lithium Iron Phosphate (LFP) Cells',
          '6,000 Cycle Life @ 80% DoD',
          'Integrated Liquid Fire Suppression',
          'Peak Shaving & Grid Export Mode'
        ]
      },
      {
        tech: 'Utility Container BESS',
        name: 'Balaji GridVault 2.2MWh',
        efficiency: '94.8%',
        featured: false,
        features: [
          '20ft ISO Heavy Containerized BESS',
          'HVAC Thermal Climate Control',
          'SCADA Integration Ready',
          'Black Start Grid Capability'
        ]
      },
      {
        tech: 'Hybrid Solar-Storage Inverter',
        name: 'Balaji HybridSense 50kW',
        efficiency: '97.8%',
        featured: false,
        features: [
          'Seamless UPS Switching (< 10ms)',
          'Multi-string Battery Controller',
          'Diesel Generator Sync Port',
          'Zero Grid Export Regulator'
        ]
      }
    ]
  };

  function renderSpecs(category) {
    const list = specsData[category] || specsData.panels;
    container.innerHTML = list.map((item) => `
      <div class="spec-card ${item.featured ? 'featured' : ''}">
        <div class="spec-header">
          <span class="spec-tech-badge">${item.tech}</span>
          <h3 class="spec-name">${item.name}</h3>
          <div class="spec-efficiency">${item.efficiency} <span style="font-size: 0.8rem; font-weight: 500; color: var(--text-muted);">Efficiency</span></div>
        </div>
        <ul class="spec-features-list">
          ${item.features.map((f) => `
            <li>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                <polyline points="20 6 9 17 4 12"></polyline>
              </svg>
              <span>${f}</span>
            </li>
          `).join('')}
        </ul>
        <button class="btn btn-outline open-audit-trigger" style="width: 100%;">
          <span>Select Spec</span>
        </button>
      </div>
    `).join('');

    // Reattach modal open handlers to dynamic buttons
    document.querySelectorAll('.open-audit-trigger').forEach((btn) => {
      btn.addEventListener('click', () => {
        const modal = document.getElementById('auditModal');
        if (modal) modal.classList.add('open');
      });
    });
  }

  tabBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      tabBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      renderSpecs(btn.dataset.tab);
    });
  });

  renderSpecs('panels');
}

/* --------------------------------------------------------------------------
   5. ENERGY AUDIT MODAL MANAGER
   -------------------------------------------------------------------------- */
function initAuditModal() {
  const modal = document.getElementById('auditModal');
  const openBtn = document.getElementById('openAuditBtn');
  const closeBtn = document.getElementById('closeAuditBtn');
  const calcAuditBtn = document.getElementById('calcAuditBtn');
  const auditForm = document.getElementById('auditForm');

  function openModal() {
    if (modal) modal.classList.add('open');
  }

  function closeModal() {
    if (modal) modal.classList.remove('open');
  }

  if (openBtn) openBtn.addEventListener('click', openModal);
  if (calcAuditBtn) calcAuditBtn.addEventListener('click', openModal);
  if (closeBtn) closeBtn.addEventListener('click', closeModal);

  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });
  }

  if (auditForm) {
    auditForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('auditName').value;
      const phone = document.getElementById('auditPhone').value;
      const city = document.getElementById('auditCity').value;

      alert(`Thank you ${name}! Your engineering solar audit request for ${city} has been registered. Our technical team will reach out at ${phone}.`);
      closeModal();
      auditForm.reset();
    });
  }
}

/* --------------------------------------------------------------------------
   6. USER AUTHENTICATION & PROFILE MODULE
   -------------------------------------------------------------------------- */
function initUserProfileModule() {
  const navAuthBtn = document.getElementById('navAuthBtn');
  const userProfileWrapper = document.getElementById('userProfileWrapper');
  const profileBtn = document.getElementById('userProfileBtn');
  const dropdown = document.getElementById('userProfileDropdown');
  const logoutBtn = document.getElementById('logoutBtn');

  const authModal = document.getElementById('authModal');
  const closeAuthBtn = document.getElementById('closeAuthBtn');
  const authTabLogin = document.getElementById('authTabLogin');
  const authTabRegister = document.getElementById('authTabRegister');
  const loginForm = document.getElementById('loginForm');
  const registerForm = document.getElementById('registerForm');

  // Load Saved Auth State from localStorage
  let currentUser = null;
  try {
    currentUser = JSON.parse(localStorage.getItem('balaji_solar_user'));
  } catch (e) {
    currentUser = null;
  }

  function updateAuthState(user) {
    currentUser = user;
    if (user) {
      if (navAuthBtn) navAuthBtn.classList.add('hidden');
      if (userProfileWrapper) userProfileWrapper.classList.remove('hidden');

      // Update Header Avatar Name & Role
      const nameParts = user.name.split(' ');
      const initials = nameParts.map(n => n[0]).join('').toUpperCase().substring(0, 2);
      // Show @username if available, otherwise first name
      const displayName = user.username ? `@${user.username}` : (nameParts[0] || user.name);

      const userNameEl = document.querySelector('.user-name');
      const userRoleEl = document.querySelector('.user-role');
      const avatarBoxEl = document.querySelector('.avatar-box');
      const avatarLargeEl = document.getElementById('avatarLarge');
      const dropdownNameEl = document.querySelector('.dropdown-name');
      const dropdownEmailEl = document.querySelector('.dropdown-email');

      if (userNameEl) userNameEl.textContent = displayName;
      if (userRoleEl) userRoleEl.textContent = user.role || 'Engineer';
      if (dropdownNameEl) dropdownNameEl.textContent = user.name;
      if (dropdownEmailEl) dropdownEmailEl.textContent = user.email;

      // Handle Profile Photo (stored in internal storage / localStorage) vs Default Initials/Icon
      if (user.photo) {
        if (avatarBoxEl) {
          avatarBoxEl.innerHTML = `<img src="${user.photo}" alt="${user.name}"><span class="status-indicator"></span>`;
        }
        if (avatarLargeEl) {
          avatarLargeEl.innerHTML = `<img src="${user.photo}" alt="${user.name}">`;
        }
      } else {
        if (avatarBoxEl) {
          avatarBoxEl.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg><span class="status-indicator"></span>`;
        }
        if (avatarLargeEl) {
          avatarLargeEl.textContent = initials;
        }
      }
    } else {
      if (navAuthBtn) navAuthBtn.classList.remove('hidden');
      if (userProfileWrapper) userProfileWrapper.classList.add('hidden');
    }
  }

  // Initial State Sync
  updateAuthState(currentUser);

  // Profile Photo Upload Handlers (Internal Storage in localStorage)
  const avatarUploadBtn = document.getElementById('avatarUploadBtn');
  const changePhotoMenuItem = document.getElementById('changePhotoMenuItem');
  const profilePhotoInput = document.getElementById('profilePhotoInput');

  function triggerPhotoSelect() {
    if (profilePhotoInput) profilePhotoInput.click();
  }

  if (avatarUploadBtn) avatarUploadBtn.addEventListener('click', triggerPhotoSelect);
  if (changePhotoMenuItem) changePhotoMenuItem.addEventListener('click', triggerPhotoSelect);

  if (profilePhotoInput) {
    profilePhotoInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;

      if (!file.type.startsWith('image/')) {
        alert('Please select an image file (PNG, JPG, WEBP, etc.)');
        return;
      }

      if (file.size > 2 * 1024 * 1024) {
        alert('Image size is too large. Please select an image under 2MB.');
        return;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        const photoDataUrl = event.target.result;
        if (!currentUser) {
          currentUser = { name: 'Pujan Vaghasia', email: 'pujan@balajisolar.com', role: 'Lead Engineer' };
        }
        currentUser.photo = photoDataUrl;
        localStorage.setItem('balaji_solar_user', JSON.stringify(currentUser));
        updateAuthState(currentUser);
      };
      reader.readAsDataURL(file);
    });
  }

  // Profile Dropdown Toggle
  if (profileBtn && dropdown) {
    profileBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = dropdown.classList.contains('open');
      if (isOpen) {
        dropdown.classList.remove('open');
        profileBtn.classList.remove('active');
        profileBtn.setAttribute('aria-expanded', 'false');
      } else {
        dropdown.classList.add('open');
        profileBtn.classList.add('active');
        profileBtn.setAttribute('aria-expanded', 'true');
      }
    });

    document.addEventListener('click', (e) => {
      if (!dropdown.contains(e.target) && !profileBtn.contains(e.target)) {
        dropdown.classList.remove('open');
        profileBtn.classList.remove('active');
        profileBtn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  // Auth Modal Controls
  function openAuthModal() {
    if (authModal) authModal.classList.add('open');
  }

  function closeAuthModal() {
    if (authModal) authModal.classList.remove('open');
  }

  if (navAuthBtn) navAuthBtn.addEventListener('click', openAuthModal);
  if (closeAuthBtn) closeAuthBtn.addEventListener('click', closeAuthModal);

  if (authModal) {
    authModal.addEventListener('click', (e) => {
      if (e.target === authModal) closeAuthModal();
    });
  }

  // Tab Switcher between Login & Register Forms
  if (authTabLogin && authTabRegister) {
    authTabLogin.addEventListener('click', () => {
      authTabLogin.classList.add('active');
      authTabRegister.classList.remove('active');
      if (loginForm) loginForm.classList.remove('hidden');
      if (registerForm) registerForm.classList.add('hidden');
    });

    authTabRegister.addEventListener('click', () => {
      authTabRegister.classList.add('active');
      authTabLogin.classList.remove('active');
      if (registerForm) registerForm.classList.remove('hidden');
      if (loginForm) loginForm.classList.add('hidden');
    });
  }

  // Handle Login Submit
  if (loginForm) {
    loginForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = document.getElementById('loginEmail').value || 'pujan@balajisolar.com';
      const rawUsername = email.split('@')[0];
      const name = email.includes('pujan') ? 'Pujan Vaghasia' : rawUsername;
      
      const userData = {
        name: name,
        username: rawUsername,
        email: email,
        role: 'Lead Engineer'
      };

      localStorage.setItem('balaji_solar_user', JSON.stringify(userData));
      updateAuthState(userData);
      closeAuthModal();
    });
  }

  // Handle Register Submit
  if (registerForm) {
    registerForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const username = document.getElementById('regUsername').value.trim() || 'engineer';
      const name = document.getElementById('regName').value.trim() || username;
      const email = document.getElementById('regEmail').value || 'pujan@balajisolar.com';
      const role = document.getElementById('regRole').value || 'Lead Engineer';
      const photoInput = document.getElementById('regPhoto');

      const saveUserData = (photoData) => {
        const userData = {
          name: name,
          username: username,
          email: email,
          role: role,
          photo: photoData || null
        };
        localStorage.setItem('balaji_solar_user', JSON.stringify(userData));
        updateAuthState(userData);
        closeAuthModal();
      };

      if (photoInput && photoInput.files && photoInput.files[0]) {
        const reader = new FileReader();
        reader.onload = (evt) => saveUserData(evt.target.result);
        reader.readAsDataURL(photoInput.files[0]);
      } else {
        saveUserData(null);
      }
    });
  }

  // Handle Sign Out
  if (logoutBtn) {
    logoutBtn.addEventListener('click', (e) => {
      e.preventDefault();
      localStorage.removeItem('balaji_solar_user');
      updateAuthState(null);
      if (dropdown) dropdown.classList.remove('open');
      if (profileBtn) profileBtn.classList.remove('active');
    });
  }
}

