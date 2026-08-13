  /* ============================================================
     1) DATABASE INTEGRATION (using CommutAI database schema)
     ============================================================ */
  import { initDatabase, fetchActiveBuses, fetchEmergencyAlerts, fetchNotifications, fetchRoutesForDashboard, setupRealtimeSubscriptions } from './database.js';

  const routeColors = { R12: 'bg-amber text-ink', R04: 'bg-go text-ink', R21: 'bg-amber text-ink', R07: 'bg-alert text-white' };

  let buses = [];
  let routes = [];
  let announcements = [];
  let usingLiveDatabase = false;

  let routes = [];
  let stopEtas = [];
  let announcements = [];

  /* ============================================================
     2) SPLIT-FLAP BOARD ENGINE
     ============================================================ */
  function padCode(s, len) { return (s || '').toString().toUpperCase().padEnd(len, ' ').slice(0, len); }
  function padNum(n, len) { return String(n).padStart(len, '0'); }

  function buildFlapBoard(container, text) {
    container.innerHTML = '';
    [...text].forEach(ch => {
      const cell = document.createElement('span');
      cell.className = 'flap-cell';
      const inner = document.createElement('span');
      inner.className = 'flap-char';
      inner.textContent = ch === ' ' ? '\u00A0' : ch;
      cell.appendChild(inner);
      container.appendChild(cell);
    });
  }

  function updateFlapBoard(container, text) {
    if (!container) return;
    const chars = [...text];
    const inners = container.querySelectorAll('.flap-char');
    if (inners.length !== chars.length) { buildFlapBoard(container, text); return; }
    inners.forEach((inner, i) => {
      const newCh = chars[i] === ' ' ? '\u00A0' : chars[i];
      if (inner.textContent === newCh) return;
      inner.classList.remove('flap-anim'); void inner.offsetWidth;
      inner.classList.add('flap-anim');
      setTimeout(() => { inner.textContent = newCh; }, 240);
    });
  }

  /* ============================================================
     3) RENDER FUNCTIONS
     ============================================================ */
  function statusPill(status) {
    const map = {
      'On time':  'bg-go/15 text-go-dim border border-go/30',
      'Boarding': 'bg-amber/15 text-amber-dim border border-amber/30',
      'Delayed':  'bg-alert/15 text-alert border border-alert/30',
    };
    return `<span class="text-[11px] font-semibold px-2 py-0.5 rounded-full ${map[status] || 'bg-signal/10 text-signal'}">${status}</span>`;
  }

  function seatBar(available, standing, capacity) {
    const filled = Math.min(100, Math.round(((capacity - available) / capacity) * 100));
    const color = filled > 85 ? 'bg-alert' : filled > 60 ? 'bg-amber' : 'bg-go';
    return `
      <div class="w-full h-2 rounded-full bg-signal/10 overflow-hidden">
        <div class="${color} h-full transition-all duration-500" style="width:${filled}%"></div>
      </div>`;
  }

  function renderBuses() {
    const grid = document.getElementById('busGrid');
    grid.innerHTML = buses.map(b => `
      <article class="rounded-xl border border-signal/10 bg-white p-5 hover:shadow-md transition-shadow" data-bus="${b.id}">
        <div class="flex items-start justify-between mb-4">
          <div class="flex items-center gap-3">
            <span class="roundel w-11 h-11 ${routeColors[b.id] || 'bg-signal text-mist'} text-sm">${b.id}</span>
            <div id="statusPill-${b.id}">${statusPill(b.status)}</div>
          </div>
          <div class="text-right">
            <p class="text-[10px] font-mono uppercase tracking-widest text-signal/40 mb-1">ETA min</p>
            <div class="flap-board" id="flap-eta-${b.id}"></div>
          </div>
        </div>

        <dl class="text-sm text-signal/70 space-y-1 mb-4">
          <div class="flex justify-between"><dt>Driver</dt><dd class="text-ink font-medium">${b.driver}</dd></div>
          <div class="flex justify-between"><dt>Current location</dt><dd class="text-ink font-medium text-right" data-field="location-${b.id}">${b.location}</dd></div>
        </dl>

        <div class="flex items-center justify-between text-xs text-signal/60 mb-1.5">
          <span data-field="seatlabel-${b.id}">${b.available} seats free · ${b.standing} standing</span>
          <span>${b.capacity} cap.</span>
        </div>
        <div data-field="seatbar-${b.id}">${seatBar(b.available, b.standing, b.capacity)}</div>
      </article>
    `).join('');

    buses.forEach(b => {
      const flapEl = document.getElementById(`flap-eta-${b.id}`);
      if (flapEl) buildFlapBoard(flapEl, padNum(b.eta, 2));
    });
  }

  function updateBusLive(b) {
    const card = document.querySelector(`[data-bus="${b.id}"]`);
    if (!card) return;
    const statusEl = document.getElementById(`statusPill-${b.id}`);
    if (statusEl) statusEl.innerHTML = statusPill(b.status);
    updateFlapBoard(document.getElementById(`flap-eta-${b.id}`), padNum(b.eta, 2));
    const locEl = card.querySelector(`[data-field="location-${b.id}"]`);
    if (locEl) { locEl.textContent = b.location; locEl.classList.remove('flash-update'); void locEl.offsetWidth; locEl.classList.add('flash-update'); }
    const seatLabelEl = card.querySelector(`[data-field="seatlabel-${b.id}"]`);
    if (seatLabelEl) seatLabelEl.textContent = `${b.available} seats free · ${b.standing} standing`;
    const seatBarEl = card.querySelector(`[data-field="seatbar-${b.id}"]`);
    if (seatBarEl) seatBarEl.innerHTML = seatBar(b.available, b.standing, b.capacity);
  }

  function updateHeroBoard(b) {
    document.getElementById('heroRoundel').textContent = b.id;
    updateFlapBoard(document.getElementById('heroFlapStatus'), padCode(b.status, 8));
    updateFlapBoard(document.getElementById('heroFlapEta'), padNum(b.eta, 2));
  }

  function initHeroBoard(b) {
    document.getElementById('heroRoundel').textContent = b.id;
    buildFlapBoard(document.getElementById('heroFlapStatus'), padCode(b.status, 8));
    buildFlapBoard(document.getElementById('heroFlapEta'), padNum(b.eta, 2));
  }

  function renderStopEtas() {
    const list = document.getElementById('stopEtaList');
    list.innerHTML = stopEtas.map(s => `
      <li class="flex items-center justify-between py-2.5">
        <span class="roundel w-8 h-8 ${routeColors[s.route] || 'bg-signal text-mist'} text-xs">${s.route}</span>
        <span class="font-data text-amber">${s.eta} min</span>
      </li>
    `).join('');
  }

  function renderRoutes() {
    const body = document.getElementById('routeTable');
    if (!body) return;
    
    body.innerHTML = routes.map(r => `
      <tr class="hover:bg-mist/60">
        <td class="px-4 py-3"><span class="roundel w-9 h-9 ${routeColors[r.id] || 'bg-signal text-mist'} text-xs">${r.id}</span></td>
        <td class="px-4 py-3 text-signal/80">${r.terminals}</td>
        <td class="px-4 py-3 text-signal/80">${r.freq}</td>
        <td class="px-4 py-3 text-signal/60 hidden sm:table-cell">${r.hours}</td>
        <td class="px-4 py-3">${r.status === 'Delayed' ? statusPill('Delayed') : statusPill('On time')}</td>
      </tr>
    `).join('');
  }

  function annBadge(type) {
    const map = {
      maintenance: 'bg-amber/15 text-amber-dim border-amber/30',
      holiday: 'bg-go/15 text-go-dim border-go/30',
      emergency: 'bg-alert/15 text-alert border-alert/30',
    };
    const label = { maintenance: 'Maintenance', holiday: 'Holiday schedule', emergency: 'Emergency' };
    return `<span class="text-[11px] font-semibold px-2 py-0.5 rounded-full border ${map[type]}">${label[type]}</span>`;
  }

  function renderAnnouncements(filter = 'all') {
    const list = document.getElementById('annList');
    const items = filter === 'all' ? announcements : announcements.filter(a => a.type === filter);
    list.innerHTML = items.map(a => `
      <li class="bg-white border border-signal/10 rounded-xl p-5 flex flex-col sm:flex-row sm:items-start gap-3">
        <div class="sm:w-40 shrink-0">${annBadge(a.type)}</div>
        <div class="flex-1">
          <div class="flex items-center justify-between gap-2">
            <h3 class="font-signage font-700 text-ink">${a.title}</h3>
            <span class="text-xs text-signal/40 shrink-0">${a.time}</span>
          </div>
          <p class="text-sm text-signal/70 mt-1">${a.body}</p>
        </div>
      </li>
    `).join('') || `<li class="text-sm text-signal/50">No announcements in this category.</li>`;
  }

  /* ============================================================
     4) DATABASE CONNECTION & REALTIME
     ============================================================ */
  async function connectToDatabase() {
    try {
      const connected = await initDatabase();
      
      if (connected) {
        // Load initial data
        buses = await fetchActiveBuses();
        routes = await fetchRoutesForDashboard();
        announcements = [
          ...(await fetchEmergencyAlerts()),
          ...(await fetchNotifications())
        ];
        
        // Setup realtime subscriptions
        setupRealtimeSubscriptions({
          onBusesChange: async (payload) => {
            await handleBusUpdate(payload);
          },
          onTripsChange: async (payload) => {
            await handleTripUpdate(payload);
          },
          onPassengerCountsChange: async (payload) => {
            await handlePassengerCountUpdate(payload);
          },
          onEmergencyAlert: async (payload) => {
            const alert = await fetchEmergencyAlerts();
            announcements = [alert[0], ...announcements.filter(a => a.type !== 'emergency').slice(0, 9)];
            renderAnnouncements(currentFilter);
          },
          onNotification: async (payload) => {
            const notification = await fetchNotifications();
            announcements = [notification[0], ...announcements.filter(a => a.type !== 'info').slice(0, 9)];
            renderAnnouncements(currentFilter);
          }
        });

        usingLiveDatabase = true;
        console.info('Connected to CommutAI database with realtime updates.');
        
        // Initial render
        renderBuses();
        renderRoutes();
        if (buses.length > 0) {
          initHeroBoard(buses[0]);
        }
        renderAnnouncements();
        
      } else {
        console.info('Database not available — using simulated live data.');
        loadFallbackData();
        startSimulatedRealtime();
      }
    } catch (err) {
      console.error('Database connection error:', err);
      loadFallbackData();
      startSimulatedRealtime();
    }
  }

  async function handleBusUpdate(payload) {
    const updated = payload.new;
    const idx = buses.findIndex(b => b.id === updated.id);
    
    if (idx > -1) {
      buses[idx] = { ...buses[idx], ...updated };
    } else {
      buses.push(updated);
    }
    
    const b = buses.find(x => x.id === updated.id);
    updateBusLive(b);
    if (buses.length > 0) {
      updateHeroBoard(buses[0]);
    }
    flashSync();
  }

  async function handleTripUpdate(payload) {
    // When trip data changes, update the associated bus information
    const updatedTrip = payload.new;
    const bus = buses.find(b => b.tripId === updatedTrip.id);
    
    if (bus) {
      // Update GPS position if available
      if (updatedTrip.current_lat && updatedTrip.current_lng) {
        bus.gpsPosition = {
          lat: updatedTrip.current_lat,
          lng: updatedTrip.current_lng,
          updatedAt: updatedTrip.gps_updated_at
        };
        bus.location = 'GPS Updated';
      }
      
      updateBusLive(bus);
      flashSync();
    }
  }

  async function handlePassengerCountUpdate(payload) {
    const updatedCount = payload.new;
    const bus = buses.find(b => b.tripId === updatedCount.trip_id);
    
    if (bus) {
      // Update passenger counts - available seats are total capacity minus current count
      bus.available = Math.max(0, bus.capacity - updatedCount.count);
      // Standing passengers are those beyond seated capacity (assuming 70% seated)
      const seatedCapacity = Math.floor(bus.capacity * 0.7);
      bus.standing = Math.max(0, updatedCount.count - seatedCapacity);
      
      updateBusLive(bus);
      flashSync();
    }
  }

  function loadFallbackData() {
    // Fallback data when database is not available
    buses = [
      { id: 'R12', driver: 'M. Alvarez', location: 'Rizal Ave & 5th', eta: 4, available: 9, standing: 6, capacity: 45, seat_capacity: 45, status: 'On time', tripId: null },
    ];
    
    routes = [
      { id: 'R12', terminals: 'Downtown ⇄ Riverside', freq: 'Every 8–10 min', hours: '5:00 AM – 11:00 PM', status: 'Normal' },
      { id: 'R04', terminals: 'North Terminal ⇄ University Gate', freq: 'Every 12 min', hours: '5:30 AM – 10:30 PM', status: 'Normal' },
      { id: 'R21', terminals: 'Marketplace Loop', freq: 'Every 6 min', hours: '6:00 AM – 11:30 PM', status: 'Normal' },
      { id: 'R07', terminals: 'Overpass ⇄ Industrial Park', freq: 'Every 15 min', hours: '5:00 AM – 9:00 PM', status: 'Delayed' },
      { id: 'R33', terminals: 'University Gate ⇄ Downtown', freq: 'Every 10 min', hours: '6:00 AM – 10:00 PM', status: 'Normal' },
    ];

    stopEtas = [
      { route: 'R12', eta: 4 },
    ];

    announcements = [
      { type: 'maintenance', title: 'Overpass Junction bridge works', body: 'Expect 10–15 min delays on Route R07 nightly from 10 PM–4 AM through the 8th.', time: '2h ago' },
      { type: 'holiday', title: 'Holiday schedule — National Day', body: 'All routes run on a reduced Sunday schedule. Last trips depart 9:00 PM.', time: '1d ago' },
      { type: 'emergency', title: 'Flooding on Riverside Dock road', body: 'Route R09 temporarily rerouted via Market St. until conditions clear.', time: '20m ago' },
      { type: 'maintenance', title: 'Fleet AC servicing', body: 'Buses R33 and R04 may run without AC on Tuesday during scheduled servicing.', time: '5h ago' },
    ];
    
    // Render fallback data
    renderBuses();
    renderRoutes();
    renderStopEtas();
    renderAnnouncements();
    if (buses.length > 0) {
      initHeroBoard(buses[0]);
    }
  }

  /* Fallback so this sample "feels" realtime without a live backend */
  function startSimulatedRealtime() {
    setInterval(() => {
      buses = buses.map(b => {
        const etaDrift = Math.max(1, b.eta + (Math.random() > 0.5 ? -1 : 1));
        const seatDrift = Math.max(0, Math.min(b.capacity, b.available + (Math.random() > 0.5 ? -1 : 1)));
        return { ...b, eta: etaDrift, available: seatDrift };
      });
      buses.forEach(updateBusLive);
      updateHeroBoard(buses[0]);
      flashSync();
    }, 4000);
  }

  function flashSync() {
    document.getElementById('lastSync').textContent = 'just now';
  }

  /* ============================================================
     5) UI INTERACTIONS
     ============================================================ */
  document.getElementById('menuBtn').addEventListener('click', (e) => {
    const menu = document.getElementById('mobileMenu');
    const expanded = e.currentTarget.getAttribute('aria-expanded') === 'true';
    e.currentTarget.setAttribute('aria-expanded', String(!expanded));
    menu.classList.toggle('hidden');
  });

  let currentFilter = 'all';
  document.querySelectorAll('.ann-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      currentFilter = btn.dataset.filter;
      document.querySelectorAll('.ann-tab').forEach(b => {
        b.classList.remove('bg-signal', 'text-mist');
        b.classList.add('bg-white', 'border', 'border-signal/15', 'text-signal/70');
        b.setAttribute('aria-selected', 'false');
      });
      btn.classList.add('bg-signal', 'text-mist');
      btn.classList.remove('bg-white', 'border', 'border-signal/15', 'text-signal/70');
      btn.setAttribute('aria-selected', 'true');
      renderAnnouncements(currentFilter);
    });
  });

  function updateClock() {
    const el = document.getElementById('clock');
    el.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  /* ============================================================
     6) INIT
     ============================================================ */
  // Initialize database connection and load data
  connectToDatabase();
  
  // Start clock
  updateClock();
  setInterval(updateClock, 30000);
