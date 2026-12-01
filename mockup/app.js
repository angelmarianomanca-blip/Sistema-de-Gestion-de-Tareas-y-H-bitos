// ============================================================================
// SIGTH — Router, Header Glass SpaceX, Spotlight Interactivo, Animaciones y Modales
// ============================================================================

window.APP_STATE = {
  route: '/',
  authMode: 'login',
  viewport: 'pc',
  notifOpen: false,
  mobileMenuOpen: false,
  taskSearch: '',
  taskFilter: 'todas',
  expandedTaskIds: [101],
  habitViewMode: 'mes',
  calendarLayers: { fechas: true, laboral: true, tareas: true, habitos: true },
  selectedCalDay: 18,
  selectedPlanDate: '2026-11-30',
  planShowAllDays: false,
  charts: [],
};

function getCurrentUser() { return SIGTH_DATA.users[SIGTH_DATA.currentUserKey]; }

// Efecto de luz atmosférica siguiendo suavemente el cursor en los Heroes
function updateAtmosphereMouse(e) {
  const el = e.currentTarget;
  const rect = el.getBoundingClientRect();
  const x = Math.round(((e.clientX - rect.left) / rect.width) * 100);
  const y = Math.round(((e.clientY - rect.top) / rect.height) * 100);
  el.style.setProperty('--mx', `${x}%`);
  el.style.setProperty('--my', `${y}%`);
}

function navigate(route) {
  window.APP_STATE.route = route;
  window.APP_STATE.notifOpen = false;
  window.APP_STATE.mobileMenuOpen = false;
  const sel = document.getElementById('quick-screen-select');
  if (sel && Array.from(sel.options).some(o => o.value === route)) sel.value = route;
  renderCurrentScreen();
}

function setViewportMode(mode) {
  window.APP_STATE.viewport = mode;
  document.body.classList.toggle('mobile-preview', mode === 'mobile');
  window.APP_STATE.habitViewMode = mode === 'mobile' ? 'semana' : 'mes';
  updateToolbarButtons();
  renderCurrentScreen();
}

function switchMockUser(roleKey) {
  SIGTH_DATA.currentUserKey = roleKey;
  updateToolbarButtons();
  showToast(`Sesión activa: ${getCurrentUser().nombre}`, 'info');
  renderCurrentScreen();
}

function updateToolbarButtons() {
  const isAdmin = SIGTH_DATA.currentUserKey === 'admin';
  const isMobile = window.APP_STATE.viewport === 'mobile';
  const aBtn = document.getElementById('role-admin-btn');
  const uBtn = document.getElementById('role-user-btn');
  const pcBtn = document.getElementById('view-pc-btn');
  const mBtn = document.getElementById('view-mobile-btn');
  if (aBtn && uBtn) {
    aBtn.className = `px-2.5 py-0.5 rounded-full text-[10px] font-mono-tech uppercase tracking-wider transition ${isAdmin ? 'bg-white text-black font-semibold' : 'text-neutral-400 hover:text-white'}`;
    uBtn.className = `px-2.5 py-0.5 rounded-full text-[10px] font-mono-tech uppercase tracking-wider transition ${!isAdmin ? 'bg-white text-black font-semibold' : 'text-neutral-400 hover:text-white'}`;
  }
  if (pcBtn && mBtn) {
    pcBtn.className = `inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-mono-tech uppercase tracking-wider transition ${!isMobile ? 'bg-white text-black font-semibold' : 'text-neutral-400 hover:text-white'}`;
    mBtn.className = `inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-mono-tech uppercase tracking-wider transition ${isMobile ? 'bg-white text-black font-semibold' : 'text-neutral-400 hover:text-white'}`;
  }
}

function renderShell(contentHtml) {
  const u = getCurrentUser();
  const route = window.APP_STATE.route;
  const unreadCount = SIGTH_DATA.notificaciones.filter(n => !n.leida).length;

  const navItems = [
    { path: '/', label: 'Inicio', match: r => r === '/' },
    { path: '/planificacion', label: 'Planificación', match: r => r.startsWith('/planificacion') },
    { path: '/tareas', label: 'Tareas', match: r => r.startsWith('/tareas') },
    { path: '/habitos', label: 'Hábitos', match: r => r.startsWith('/habitos') },
    { path: '/calendario', label: 'Calendario', match: r => r.startsWith('/calendario') },
    ...(u.rol === 'admin' ? [{ path: '/usuarios', label: 'Usuarios', match: r => r.startsWith('/usuarios') }] : []),
    { path: '/perfil', label: 'Perfil', match: r => r.startsWith('/perfil') },
  ];

  const bottomItems = [
    { path: '/', label: 'Inicio', icon: 'home', match: r => r === '/' },
    { path: '/planificacion/1', label: 'Semana', icon: 'calendar-range', match: r => r.startsWith('/planificacion') },
    { path: '/habitos', label: 'Hábitos', icon: 'flame', match: r => r.startsWith('/habitos') },
    { path: '/calendario', label: 'Calendario', icon: 'calendar-days', match: r => r.startsWith('/calendario') },
  ];

  return `
    <div class="flex flex-col flex-1 min-h-0 w-full bg-[#050608] text-white relative overflow-hidden">
      <!-- Header translúcido minimalista estilo SpaceX -->
      <header class="h-16 bg-[#050608]/80 backdrop-blur-xl border-b border-white/[0.06] px-4 sm:px-8 flex items-center justify-between gap-4 shrink-0 relative z-30">
        <div class="flex items-center gap-6 lg:gap-9">
          <button id="mobile-menu-btn" onclick="toggleMobileMenu()" class="md:hidden p-1.5 text-neutral-300 hover:text-white">
            <i data-lucide="menu" class="w-5 h-5"></i>
          </button>

          <button onclick="navigate('/')" class="font-display text-2xl font-bold tracking-[0.3em] text-white hover:opacity-80 transition">
            SIGTH
          </button>

          <nav id="desktop-nav-links" class="hidden md:flex items-center gap-6">
            ${navItems.map(item => {
              const active = item.match(route);
              return `
                <button onclick="navigate('${item.path}')"
                  class="font-mono-tech text-[11px] uppercase tracking-[0.14em] py-1 transition relative ${active ? 'text-white font-semibold' : 'text-neutral-400 hover:text-white'}">
                  ${item.label}
                  ${active ? `<span class="absolute left-0 right-0 -bottom-1 h-[2px] bg-white rounded-full"></span>` : ''}
                </button>
              `;
            }).join('')}
          </nav>
        </div>

        <div class="flex items-center gap-3">
          <div class="relative">
            <button onclick="toggleNotifPopover()"
              class="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/[0.05] hover:bg-white/[0.11] text-white font-mono-tech text-[10px] uppercase tracking-[0.14em] transition">
              <span class="hidden sm:inline">Próximas Alertas</span>
              <span class="sm:hidden">Alertas</span>
              ${unreadCount > 0 ? `<span class="w-5 h-5 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">${unreadCount}</span>` : ''}
              <i data-lucide="chevron-down" class="w-3.5 h-3.5 text-neutral-400"></i>
            </button>

            ${window.APP_STATE.notifOpen ? `
              <div class="absolute right-0 mt-2 w-80 max-w-[calc(100vw-24px)] sx-glass rounded-2xl shadow-2xl z-50 overflow-hidden animate-reveal">
                <div class="px-4 py-3 border-b border-white/[0.08] flex items-center justify-between">
                  <span class="font-mono-tech text-[10px] uppercase text-neutral-300">Alertas (${unreadCount})</span>
                  <button onclick="markAllNotifsRead()" class="text-[11px] text-neutral-400 hover:text-white">Marcar todas</button>
                </div>
                <div class="divide-y divide-white/[0.06] max-h-72 overflow-y-auto">
                  ${SIGTH_DATA.notificaciones.map(n => `
                    <div onclick="markNotifRead(${n.id})" class="p-3.5 cursor-pointer hover:bg-white/[0.05] transition ${n.leida ? 'opacity-45' : ''}">
                      <div class="flex items-start justify-between gap-2">
                        <span class="text-xs font-semibold text-white">${n.titulo}</span>
                        ${!n.leida ? `<span class="w-2 h-2 rounded-full bg-rose-500 shrink-0 mt-1"></span>` : ''}
                      </div>
                      <p class="text-[11px] text-neutral-400 mt-1">${n.mensaje}</p>
                    </div>
                  `).join('')}
                </div>
              </div>
            ` : ''}
          </div>

          <button onclick="navigate('/login')" title="Salir (${u.nombre})" class="hidden sm:inline-flex items-center gap-1.5 text-neutral-400 hover:text-white text-xs hide-in-mobile">
            <i data-lucide="log-out" class="w-4 h-4"></i>
          </button>
        </div>
      </header>

      ${window.APP_STATE.mobileMenuOpen ? `
        <div class="sx-glass border-b border-white/[0.08] px-4 py-3 space-y-1 z-20 animate-reveal">
          ${navItems.map(item => `
            <button onclick="navigate('${item.path}')" class="w-full text-left px-3 py-2 rounded-xl font-mono-tech text-xs uppercase tracking-wider ${item.match(route) ? 'bg-white text-black font-semibold' : 'text-neutral-300 hover:bg-white/5'}">
              ${item.label}
            </button>
          `).join('')}
          <button onclick="navigate('/login')" class="w-full text-left px-3 py-2 rounded-xl font-mono-tech text-xs uppercase tracking-wider text-rose-400">Cerrar sesión</button>
        </div>
      ` : ''}

      <main class="flex-1 overflow-y-auto px-4 sm:px-8 py-6 sm:py-10 mobile-pad pb-24 md:pb-12">
        ${contentHtml}
      </main>

      <!-- Bottom Bar Móvil PWA -->
      <nav id="mobile-bottom-bar" class="md:hidden h-16 bg-[#050608]/90 backdrop-blur-xl border-t border-white/[0.08] flex items-center justify-around px-2 shrink-0 z-30">
        ${bottomItems.map(item => {
          const active = item.match(route);
          return `
            <button onclick="navigate('${item.path}')" class="flex flex-col items-center justify-center flex-1 py-1.5 rounded-xl font-mono-tech text-[9px] uppercase tracking-wider transition ${active ? 'text-white' : 'text-neutral-500'}">
              <i data-lucide="${item.icon}" class="w-4 h-4 mb-1"></i>
              <span>${item.label}</span>
            </button>
          `;
        }).join('')}
      </nav>
    </div>
  `;
}

function animateCounters() {
  document.querySelectorAll('[data-count]').forEach(el => {
    const target = parseInt(el.getAttribute('data-count'), 10);
    if (isNaN(target)) return;
    let current = Math.max(0, target - 18);
    const step = () => {
      current += Math.ceil((target - current) / 4);
      el.textContent = `${current}%`;
      if (current < target) requestAnimationFrame(step);
      else el.textContent = `${target}%`;
    };
    requestAnimationFrame(step);
  });
}

function renderCurrentScreen() {
  window.APP_STATE.charts.forEach(c => c.destroy());
  window.APP_STATE.charts = [];

  const r = window.APP_STATE.route;
  const frame = document.getElementById('app-frame');

  if (r === '/login') {
    frame.innerHTML = renderLoginScreen();
  } else {
    let body = '';
    if (r === '/') body = renderDashboardScreen();
    else if (r === '/planificacion') body = renderPlanificacionListScreen();
    else if (r === '/planificacion/importar-pdf') body = renderImportarPdfScreen();
    else if (r.startsWith('/planificacion/')) body = renderPlanificacionDetailScreen();
    else if (r === '/tareas') body = renderTareasScreen();
    else if (r.startsWith('/tareas/')) body = renderTareaDetailScreen(r.split('/')[2]);
    else if (r === '/habitos') body = renderHabitosScreen();
    else if (r === '/habitos/logrados') body = renderHabitosLogradosScreen();
    else if (r === '/calendario') body = renderCalendarioScreen();
    else if (r === '/usuarios') body = renderUsuariosScreen();
    else if (r === '/perfil') body = renderPerfilScreen();
    else body = renderDashboardScreen();

    frame.innerHTML = renderShell(body);
  }

  lucide.createIcons();
  if (r === '/') {
    initDashboardCharts();
    animateCounters();
  }
}

// ----------------------------------------------------------------------------
// Sincronización Bidireccional Tareas <-> Hábitos
// ----------------------------------------------------------------------------
const STATUS_CYCLE = ['pendiente', 'completada', 'a_medias', 'incompleta'];

function setTaskStatus(taskId, newStatus) {
  const t = SIGTH_DATA.tareas.find(x => x.id === taskId);
  if (!t) return;
  t.estado = newStatus;
  if (t.habitoId && t.fecha.startsWith('2026-11-')) {
    const dayNum = parseInt(t.fecha.split('-')[2], 10);
    const hab = SIGTH_DATA.habitos.find(h => h.id === t.habitoId);
    if (hab) {
      hab.registrosMes[dayNum] = newStatus;
      showToast(`Sincronizado Tareas ↔ Hábitos: ${hab.nombre} → ${ESTADO_META[newStatus].label}`, 'success');
    }
  } else {
    showToast(`${t.titulo} → ${ESTADO_META[newStatus].label}`, 'info');
  }
  renderCurrentScreen();
}

function cycleTaskStatus(taskId) {
  const t = SIGTH_DATA.tareas.find(x => x.id === taskId);
  if (!t) return;
  setTaskStatus(taskId, STATUS_CYCLE[(STATUS_CYCLE.indexOf(t.estado) + 1) % STATUS_CYCLE.length]);
}

function cycleHabitDay(habitoId, dayNum) {
  const hab = SIGTH_DATA.habitos.find(h => h.id === habitoId);
  if (!hab) return;
  const cur = hab.registrosMes[dayNum] || 'pendiente';
  const next = STATUS_CYCLE[(STATUS_CYCLE.indexOf(cur) + 1) % STATUS_CYCLE.length];
  hab.registrosMes[dayNum] = next;

  const iso = `2026-11-${String(dayNum).padStart(2, '0')}`;
  const tarea = SIGTH_DATA.tareas.find(t => t.habitoId === habitoId && t.fecha === iso);
  if (tarea) {
    tarea.estado = next;
    showToast(`Sincronizado Hábitos ↔ Tareas: ${hab.nombre} (${dayNum}/11) → ${ESTADO_META[next].label}`, 'success');
  } else {
    showToast(`${hab.nombre} (${dayNum}/11) → ${ESTADO_META[next].label}`, 'info');
  }
  renderCurrentScreen();
}

// ----------------------------------------------------------------------------
// Auth & Acciones
// ----------------------------------------------------------------------------
function setAuthMode(mode) { window.APP_STATE.authMode = mode; renderCurrentScreen(); }
function handleMockLogin(e) {
  e.preventDefault();
  const email = document.getElementById('login-email').value.trim();
  SIGTH_DATA.currentUserKey = email.includes('usuario') ? 'usuario' : 'admin';
  updateToolbarButtons();
  showToast(`Hola, ${getCurrentUser().nombre}`, 'success');
  navigate('/');
}
function handleMockRegister(e) {
  e.preventDefault();
  const nombre = document.getElementById('reg-nombre')?.value.trim() || 'Nuevo Usuario';
  const email = document.getElementById('reg-email')?.value.trim() || 'nuevo@sigth.test';
  const p1 = document.getElementById('reg-pass')?.value || '';
  const p2 = document.getElementById('reg-pass2')?.value || '';
  if (p1 !== p2) { showToast('Las contraseñas no coinciden.', 'error'); return; }
  SIGTH_DATA.allUsersList.push({
    id: Date.now(), nombre, email, rol: 'usuario', aliasPdf: [nombre],
    activo: true, createdAt: '30/11/2026', ultimoAcceso: 'Recién registrado',
  });
  window.APP_STATE.authMode = 'login';
  showToast(`Cuenta creada para ${nombre}. Iniciá sesión.`, 'success');
  renderCurrentScreen();
}
function handleMockForgot(e) {
  e.preventDefault();
  const email = document.getElementById('forgot-email')?.value.trim();
  window.APP_STATE.authMode = 'login';
  showToast(`Enlace enviado a ${email}`, 'success');
  renderCurrentScreen();
}
function toggleCitaFavorita(id) {
  const c = SIGTH_DATA.citas.find(x => x.id === id);
  if (!c) return;
  c.favorita = !c.favorita;
  showToast(c.favorita ? 'Cita guardada' : 'Cita quitada', 'info');
  renderCurrentScreen();
}
function nextMockCita() { SIGTH_DATA.currentCitaIndex = (SIGTH_DATA.currentCitaIndex + 1) % SIGTH_DATA.citas.length; renderCurrentScreen(); }
function setAnimo(fecha, animoKey) { SIGTH_DATA.animoPorFecha[fecha] = { animo: animoKey, nota: '' }; showToast(`Ánimo: ${ANIMO_META[animoKey].label}`, 'success'); renderCurrentScreen(); }
function toggleTaskExpand(taskId) {
  const arr = window.APP_STATE.expandedTaskIds;
  const idx = arr.indexOf(taskId);
  if (idx >= 0) arr.splice(idx, 1); else arr.push(taskId);
  renderCurrentScreen();
}
function toggleCalLayer(key) { window.APP_STATE.calendarLayers[key] = !window.APP_STATE.calendarLayers[key]; renderCurrentScreen(); }
function toggleNotifPopover() { window.APP_STATE.notifOpen = !window.APP_STATE.notifOpen; renderCurrentScreen(); }
function toggleMobileMenu() { window.APP_STATE.mobileMenuOpen = !window.APP_STATE.mobileMenuOpen; renderCurrentScreen(); }
function markNotifRead(id) { const n = SIGTH_DATA.notificaciones.find(x => x.id === id); if (n) n.leida = true; renderCurrentScreen(); }
function markAllNotifsRead() { SIGTH_DATA.notificaciones.forEach(n => n.leida = true); showToast('Alertas leídas', 'info'); renderCurrentScreen(); }
function simulatePdfUpload() { showToast('PDF procesado: 5 bloques detectados (2 a verificar).', 'success'); }
function addAliasPdf() { const i = document.getElementById('new-alias-input'); if (!i?.value.trim()) return; getCurrentUser().aliasPdf.push(i.value.trim()); renderCurrentScreen(); }
function removeAliasPdf(idx) { getCurrentUser().aliasPdf.splice(idx, 1); renderCurrentScreen(); }

// ----------------------------------------------------------------------------
// Modales modernos con glassmorphism
// ----------------------------------------------------------------------------
function openModal(title, bodyHtml, footerHtml) {
  document.getElementById('modal-root').innerHTML = `
    <div class="fixed inset-0 z-[90] bg-black/75 backdrop-blur-md flex items-center justify-center p-4 animate-reveal" onclick="if(event.target===this) closeModal()">
      <div class="sx-glass rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
        <div class="px-6 py-4 border-b border-white/[0.08] flex items-center justify-between">
          <h3 class="font-display text-xl uppercase font-semibold text-white">${title}</h3>
          <button onclick="closeModal()" class="text-neutral-500 hover:text-white"><i data-lucide="x" class="w-4 h-4"></i></button>
        </div>
        <div class="p-6 text-xs text-neutral-300 space-y-3">${bodyHtml}</div>
        <div class="px-6 py-4 bg-white/[0.02] border-t border-white/[0.06] flex justify-end gap-2">${footerHtml}</div>
      </div>
    </div>
  `;
  lucide.createIcons();
}
function closeModal() { document.getElementById('modal-root').innerHTML = ''; }

function confirmAcceptPlanificacion() {
  openModal('Aceptar planificación',
    `<p>Se consolidará la <strong>Semana 01 de Diciembre (07/12 – 13/12)</strong> y se proyectarán tus hábitos activos.</p>`,
    `<button onclick="closeModal()" class="sx-btn-ghost">Cancelar</button><button onclick="acceptPlanificacionAction()" class="sx-btn-solid">Confirmar</button>`);
}
function acceptPlanificacionAction() {
  const b = SIGTH_DATA.planificaciones.find(p => p.estado === 'borrador');
  if (b) b.estado = 'aceptada';
  closeModal(); showToast('Planificación aceptada', 'success'); navigate('/planificacion');
}

function openGraduateHabitModal(habitoId) {
  const h = SIGTH_DATA.habitos.find(x => x.id === habitoId);
  if (!h) return;
  openModal('Graduar Hábito',
    `<p>¿Pasar <strong>${h.nombre}</strong> a <strong>Hábitos Logrados</strong>?</p>
     <label class="flex items-center gap-2.5 p-3 rounded-xl bg-white/[0.04] text-neutral-200"><input id="grad-keep-tasks" type="checkbox" checked class="accent-white" /> Mantener en agenda de tareas</label>`,
    `<button onclick="closeModal()" class="sx-btn-ghost">Cancelar</button><button onclick="graduateHabitAction(${habitoId})" class="sx-btn-solid">Confirmar</button>`);
}
function graduateHabitAction(habitoId) {
  const idx = SIGTH_DATA.habitos.findIndex(x => x.id === habitoId);
  if (idx < 0) return;
  const h = SIGTH_DATA.habitos[idx];
  const keep = document.getElementById('grad-keep-tasks')?.checked ?? true;
  SIGTH_DATA.habitos.splice(idx, 1);
  SIGTH_DATA.habitosLogrados.unshift({
    id: Date.now(), nombre: h.nombre, descripcion: h.descripcion, fechaInicio: formatDateAR(h.fechaInicio),
    fechaLogro: '30/11/2026', duracionObjetivoDias: h.duracionObjetivoDias,
    diasCumplidos: Object.values(h.registrosMes).filter(r => r === 'completada' || r === 'a_medias').length,
    porcentajeLogro: 91, mantenerEnTareas: keep,
  });
  closeModal(); showToast(`«${h.nombre}» graduado`, 'success'); navigate('/habitos/logrados');
}

function openNewTaskModal(parentId = null) {
  const padre = parentId ? SIGTH_DATA.tareas.find(t => t.id === parentId) : null;
  openModal(padre ? `Dependiente de ${padre.titulo}` : 'Nueva tarea',
    `<div class="space-y-3">
       <input id="nt-titulo" type="text" placeholder="Título de la tarea" class="sx-input w-full px-3.5 py-2.5" />
       <div class="grid grid-cols-2 gap-2.5">
         <input id="nt-fecha" type="date" value="2026-12-04" class="sx-input px-3 py-2 font-mono-tech" />
         <input id="nt-hora" type="time" value="10:00" class="sx-input px-3 py-2 font-mono-tech" />
       </div>
       <div class="grid grid-cols-2 gap-2.5">
         <select id="nt-esfuerzo" class="sx-input px-3 py-2"><option value="mental">Mental</option><option value="fisico">Físico</option><option value="ligero">Ligero</option><option value="mixto">Mixto</option></select>
         <select id="nt-intensidad" class="sx-input px-3 py-2"><option value="media">Media (15m)</option><option value="alta">Alta (30m)</option><option value="baja">Baja (10m)</option></select>
       </div>
     </div>`,
    `<button onclick="closeModal()" class="sx-btn-ghost">Cancelar</button><button onclick="createMockTask(${parentId || 'null'})" class="sx-btn-solid">Guardar</button>`);
}
function createMockTask(parentId) {
  const titulo = document.getElementById('nt-titulo')?.value.trim() || 'Nueva tarea';
  const fecha = document.getElementById('nt-fecha')?.value || '2026-12-04';
  const hora = document.getElementById('nt-hora')?.value || '10:00';
  const esfuerzo = document.getElementById('nt-esfuerzo')?.value || 'mental';
  const intensidad = document.getElementById('nt-intensidad')?.value || 'media';
  const descanso = intensidad === 'alta' ? 30 : intensidad === 'media' ? 15 : 10;
  SIGTH_DATA.tareas.unshift({
    id: Date.now(), titulo, descripcion: 'Tarea creada manualmente.', fecha, horaInicio: hora, duracionMinutos: 45,
    tipoEsfuerzo: esfuerzo, intensidad, descansoRecomendadoMin: descanso, sugerenciaDescanso: `Pausa sugerida de ${descanso} min.`,
    esRecurrente: false, estado: 'pendiente', tareaPadreId: parentId, habitoId: null, activo: true,
  });
  if (parentId && !window.APP_STATE.expandedTaskIds.includes(parentId)) window.APP_STATE.expandedTaskIds.push(parentId);
  closeModal(); showToast(`Tarea «${titulo}» creada`, 'success'); renderCurrentScreen();
}

function openNewHabitModal() {
  openModal('Nuevo Hábito',
    `<div class="space-y-3">
       <input id="nh-nombre" type="text" placeholder="Nombre del hábito" class="sx-input w-full px-3.5 py-2.5" />
       <div class="grid grid-cols-2 gap-2.5">
         <input id="nh-dias" type="number" value="30" class="sx-input px-3 py-2 font-mono-tech" />
         <input id="nh-hora" type="time" value="08:00" class="sx-input px-3 py-2 font-mono-tech" />
       </div>
     </div>`,
    `<button onclick="closeModal()" class="sx-btn-ghost">Cancelar</button><button onclick="createMockHabit()" class="sx-btn-solid">Crear</button>`);
}
function createMockHabit() {
  const nombre = document.getElementById('nh-nombre')?.value.trim() || 'Nuevo hábito';
  SIGTH_DATA.habitos.push({
    id: Date.now(), nombre, descripcion: 'Hábito proyectado en agenda.', duracionObjetivoDias: parseInt(document.getElementById('nh-dias')?.value || '30', 10),
    fechaInicio: TODAY_ISO, frecuenciaTipo: 'diaria', horaSugerida: document.getElementById('nh-hora')?.value || '08:00', duracionMinutos: 20,
    tipoEsfuerzo: 'ligero', intensidad: 'baja', estado: 'activo', mantenerEnTareas: true, registrosMes: { 30: 'pendiente' },
  });
  closeModal(); showToast(`Hábito «${nombre}» creado`, 'success'); renderCurrentScreen();
}

function openNewDateModal() {
  openModal('Nueva Fecha Importante',
    `<div class="space-y-3">
       <input id="nd-titulo" type="text" placeholder="Título del evento" class="sx-input w-full px-3.5 py-2.5" />
       <input id="nd-fecha" type="date" value="2026-12-20" class="sx-input w-full px-3.5 py-2.5 font-mono-tech" />
     </div>`,
    `<button onclick="closeModal()" class="sx-btn-ghost">Cancelar</button><button onclick="createMockDate()" class="sx-btn-solid">Guardar</button>`);
}
function createMockDate() {
  const titulo = document.getElementById('nd-titulo')?.value.trim() || 'Evento';
  SIGTH_DATA.fechasImportantes.unshift({
    id: Date.now(), titulo, descripcion: 'Alerta a 30 días.', fecha: document.getElementById('nd-fecha')?.value || '2026-12-20',
    categoria: 'personal', recurrenteAnual: false, diasAnticipacion: 30, diasRestantes: 20,
  });
  closeModal(); showToast(`Fecha «${titulo}» agregada`, 'success'); renderCurrentScreen();
}

function openNewUserModal() {
  openModal('Nuevo Usuario',
    `<div class="space-y-3">
       <input id="nu-nombre" type="text" placeholder="Nombre completo" class="sx-input w-full px-3.5 py-2.5" />
       <input id="nu-email" type="email" placeholder="correo@sigth.test" class="sx-input w-full px-3.5 py-2.5" />
       <select id="nu-rol" class="sx-input w-full px-3 py-2.5"><option value="usuario">Usuario</option><option value="admin">Administrador</option></select>
     </div>`,
    `<button onclick="closeModal()" class="sx-btn-ghost">Cancelar</button><button onclick="createMockUser()" class="sx-btn-solid">Crear</button>`);
}
function createMockUser() {
  const nombre = document.getElementById('nu-nombre')?.value.trim() || 'Sofía Herrera';
  SIGTH_DATA.allUsersList.push({
    id: Date.now(), nombre, email: document.getElementById('nu-email')?.value.trim() || 'sofia@sigth.test',
    rol: document.getElementById('nu-rol')?.value || 'usuario', activo: true, createdAt: '30/11/2026', ultimoAcceso: 'Pendiente',
  });
  closeModal(); showToast(`Usuario «${nombre}» creado`, 'success'); renderCurrentScreen();
}
function openResetPasswordModal(nombre) {
  openModal(`Clave Temporal — ${nombre}`,
    `<p>Visible una sola vez:</p><div class="p-3 rounded-xl bg-black text-emerald-400 font-mono-tech text-center text-sm font-bold tracking-widest select-all">SIGTH-7K9P-2026!</div>`,
    `<button onclick="closeModal(); showToast('Copiada', 'success')" class="sx-btn-solid">Listo</button>`);
}

function openAddPlanActivityModal(fecha, diaLabel, activeTab = 'nueva') {
  const tareasExistentes = SIGTH_DATA.tareas.filter(t => t.activo && !t.habitoId);
  const tareasDelDiaIds = SIGTH_DATA.tareas.filter(t => t.fecha === fecha && t.activo).map(t => t.id);
  const habitosEnDiaIds = SIGTH_DATA.tareas.filter(t => t.fecha === fecha && t.habitoId && t.activo).map(t => t.habitoId);
  const tabBtn = (key, label) => `<button type="button" onclick="openAddPlanActivityModal('${fecha}','${diaLabel}','${key}')" class="flex-1 py-1.5 rounded-full text-xs font-medium transition ${activeTab === key ? 'bg-white text-black' : 'text-neutral-400 hover:text-white'}">${label}</button>`;

  let tabBody = '';
  let footerHtml = `<button onclick="closeModal()" class="sx-btn-ghost">Cerrar</button>`;
  if (activeTab === 'nueva') {
    tabBody = `
      <div class="space-y-3">
        <input id="pa-titulo" type="text" placeholder="Actividad o tarea nueva" class="sx-input w-full px-3.5 py-2.5" />
        <div class="grid grid-cols-2 gap-2.5">
          <input id="pa-hora" type="time" value="17:30" class="sx-input px-3 py-2 font-mono-tech" />
          <input id="pa-duracion" type="number" value="45" min="10" step="5" class="sx-input px-3 py-2 font-mono-tech" />
        </div>
        <div class="grid grid-cols-2 gap-2.5">
          <select id="pa-esfuerzo" class="sx-input px-3 py-2"><option value="mental">Mental</option><option value="fisico">Físico</option><option value="ligero">Ligero</option><option value="mixto">Mixto</option></select>
          <select id="pa-intensidad" class="sx-input px-3 py-2"><option value="media">Media (15m)</option><option value="alta">Alta (30m)</option><option value="baja">Baja (10m)</option></select>
        </div>
      </div>`;
    footerHtml = `<button onclick="closeModal()" class="sx-btn-ghost">Cancelar</button><button onclick="saveNewPlanActivity('${fecha}')" class="sx-btn-solid">Agregar</button>`;
  } else if (activeTab === 'tareas') {
    tabBody = `<div class="space-y-2 max-h-60 overflow-y-auto">${tareasExistentes.map(t => {
      const ya = tareasDelDiaIds.includes(t.id);
      return `<div class="p-3 rounded-xl bg-white/[0.04] flex items-center justify-between gap-2"><div class="min-w-0"><div class="text-white font-medium truncate">${t.titulo}</div><div class="font-mono-tech text-[10px] text-neutral-500">${formatDateAR(t.fecha)} · ${t.horaInicio || '--:--'}</div></div>${ya ? '<span class="text-emerald-400 text-[10px] font-mono-tech">EN DÍA</span>' : `<button onclick="assignExistingTaskToDay(${t.id},'${fecha}','${diaLabel}')" class="sx-btn py-1 px-3 text-[10px]">Sumar</button>`}</div>`;
    }).join('')}</div>`;
  } else {
    tabBody = `<div class="space-y-2 max-h-60 overflow-y-auto">${SIGTH_DATA.habitos.map(h => {
      const ya = habitosEnDiaIds.includes(h.id);
      return `<div class="p-3 rounded-xl bg-white/[0.04] flex items-center justify-between gap-2"><div class="min-w-0"><div class="text-white font-medium truncate">${h.nombre}</div><div class="font-mono-tech text-[10px] text-neutral-500">${h.horaSugerida || '--:--'}</div></div>${ya ? '<span class="text-emerald-400 text-[10px] font-mono-tech">INCLUIDO</span>' : `<button onclick="addHabitToPlanDay(${h.id},'${fecha}','${diaLabel}')" class="sx-btn py-1 px-3 text-[10px]">Incluir</button>`}</div>`;
    }).join('')}</div>`;
  }
  openModal(`Agregar a ${diaLabel}`, `<div class="flex bg-white/[0.05] p-1 rounded-full mb-3">${tabBtn('nueva', '+ Nueva')}${tabBtn('tareas', 'Tareas')}${tabBtn('habitos', 'Hábitos')}</div>${tabBody}`, footerHtml);
}

function saveNewPlanActivity(fecha) {
  const titulo = document.getElementById('pa-titulo')?.value.trim();
  if (!titulo) { showToast('Ingresá un título.', 'error'); return; }
  const duracion = parseInt(document.getElementById('pa-duracion')?.value || '45', 10);
  const intensidad = document.getElementById('pa-intensidad')?.value || 'media';
  const descanso = intensidad === 'alta' || duracion >= 90 ? 30 : intensidad === 'media' || duracion >= 45 ? 15 : 10;
  SIGTH_DATA.tareas.push({
    id: Date.now(), titulo, descripcion: 'Agregada desde Planificación.', fecha, horaInicio: document.getElementById('pa-hora')?.value || '17:30',
    duracionMinutos: duracion, tipoEsfuerzo: document.getElementById('pa-esfuerzo')?.value || 'mental', intensidad,
    descansoRecomendadoMin: descanso, sugerenciaDescanso: `Pausa sugerida de ${descanso} min.`, esRecurrente: false,
    estado: 'pendiente', tareaPadreId: null, habitoId: null, activo: true,
  });
  closeModal(); showToast(`«${titulo}» agregada`, 'success'); renderCurrentScreen();
}
function assignExistingTaskToDay(taskId, fecha, diaLabel) {
  const t = SIGTH_DATA.tareas.find(x => x.id === taskId);
  if (!t) return; t.fecha = fecha; showToast(`«${t.titulo}» asignada a ${diaLabel}`, 'success');
  openAddPlanActivityModal(fecha, diaLabel, 'tareas'); renderCurrentScreen();
}
function addHabitToPlanDay(habitoId, fecha, diaLabel) {
  const h = SIGTH_DATA.habitos.find(x => x.id === habitoId);
  if (!h) return;
  SIGTH_DATA.tareas.push({
    id: Date.now(), titulo: h.nombre, descripcion: 'Hábito proyectado.', fecha, horaInicio: h.horaSugerida || '18:00',
    duracionMinutos: h.duracionMinutos || 30, tipoEsfuerzo: h.tipoEsfuerzo || 'ligero', intensidad: h.intensidad || 'baja',
    descansoRecomendadoMin: 10, sugerenciaDescanso: 'Pausa breve.', esRecurrente: true, estado: 'pendiente',
    tareaPadreId: null, habitoId: h.id, activo: true,
  });
  showToast(`Hábito «${h.nombre}» incluido`, 'success'); openAddPlanActivityModal(fecha, diaLabel, 'habitos'); renderCurrentScreen();
}

function openEditUserModal(userId) {
  const u = SIGTH_DATA.allUsersList.find(x => x.id === userId);
  if (!u) return;
  const isMain = u.id === 1;
  openModal(`Editar — ${u.nombre}`,
    `<div class="space-y-3">
       <input id="eu-nombre" type="text" value="${u.nombre}" class="sx-input w-full px-3.5 py-2.5" />
       <input id="eu-email" type="email" value="${u.email}" class="sx-input w-full px-3.5 py-2.5" />
       <select id="eu-rol" ${isMain ? 'disabled' : ''} class="sx-input w-full px-3 py-2.5 ${isMain ? 'opacity-50' : ''}">
         <option value="usuario" ${u.rol === 'usuario' ? 'selected' : ''}>Usuario</option>
         <option value="admin" ${u.rol === 'admin' ? 'selected' : ''}>Administrador</option>
       </select>
       ${isMain ? '<p class="text-[11px] text-amber-400">El administrador principal no puede cambiar su rol.</p>' : ''}
     </div>`,
    `<button onclick="closeModal()" class="sx-btn-ghost">Cancelar</button><button onclick="saveEditUser(${u.id})" class="sx-btn-solid">Guardar</button>`);
}
function saveEditUser(userId) {
  const u = SIGTH_DATA.allUsersList.find(x => x.id === userId);
  if (!u) return;
  u.nombre = document.getElementById('eu-nombre')?.value.trim() || u.nombre;
  u.email = document.getElementById('eu-email')?.value.trim() || u.email;
  if (u.id !== 1) u.rol = document.getElementById('eu-rol')?.value || u.rol;
  if (u.id === 1) { SIGTH_DATA.users.admin.nombre = u.nombre; SIGTH_DATA.users.admin.email = u.email; }
  closeModal(); showToast(`Usuario actualizado`, 'success'); renderCurrentScreen();
}
function confirmDeleteUser(userId) {
  if (userId === 1) { showToast('El administrador principal no puede eliminarse.', 'error'); return; }
  const u = SIGTH_DATA.allUsersList.find(x => x.id === userId);
  if (!u) return;
  openModal('Eliminar usuario',
    `<p>¿Seguro que querés eliminar a <strong>${u.nombre}</strong>?</p>`,
    `<button onclick="closeModal()" class="sx-btn-ghost">Cancelar</button><button onclick="deleteUserAction(${userId})" class="px-4 py-2 rounded-full bg-rose-500 hover:bg-rose-400 text-white text-xs font-semibold">Eliminar</button>`);
}
function deleteUserAction(userId) {
  const idx = SIGTH_DATA.allUsersList.findIndex(x => x.id === userId);
  if (idx < 0 || userId === 1) return;
  const [removed] = SIGTH_DATA.allUsersList.splice(idx, 1);
  closeModal(); showToast(`«${removed.nombre}» eliminado`, 'success'); renderCurrentScreen();
}

// ----------------------------------------------------------------------------
// CRUD COMPLETO: Planificaciones, Bloques, Tareas, Hábitos, Logrados, Fechas, Citas
// ----------------------------------------------------------------------------

// 1. CRUD Planificaciones Semanales
function openNewPlanModal() {
  openModal('Nueva semana manual',
    `<div class="space-y-3">
       <input id="np-titulo" type="text" placeholder="Ej. Semana 02 — 14/12 al 20/12" class="sx-input w-full px-3.5 py-2.5" />
       <div class="grid grid-cols-2 gap-2.5">
         <div><label class="font-mono-tech text-[10px] text-neutral-500 uppercase block mb-1">Inicio (Lun)</label><input id="np-inicio" type="date" value="2026-12-14" class="sx-input w-full px-3 py-2 font-mono-tech" /></div>
         <div><label class="font-mono-tech text-[10px] text-neutral-500 uppercase block mb-1">Fin (Dom)</label><input id="np-fin" type="date" value="2026-12-20" class="sx-input w-full px-3 py-2 font-mono-tech" /></div>
       </div>
       <textarea id="np-obs" rows="2" placeholder="Objetivo o notas de la semana..." class="sx-input w-full px-3.5 py-2"></textarea>
     </div>`,
    `<button onclick="closeModal()" class="sx-btn-ghost">Cancelar</button><button onclick="saveNewPlan()" class="sx-btn-solid">Crear semana</button>`);
}
function saveNewPlan() {
  const titulo = document.getElementById('np-titulo')?.value.trim() || 'Nueva Semana Manual';
  const semanaInicio = document.getElementById('np-inicio')?.value || '2026-12-14';
  const semanaFin = document.getElementById('np-fin')?.value || '2026-12-20';
  const observaciones = document.getElementById('np-obs')?.value.trim() || 'Planificación armada manualmente.';
  const id = Date.now();
  SIGTH_DATA.planificaciones.unshift({
    id, anio: 2026, mes: 12, mesNombre: 'Diciembre 2026', titulo, semanaInicio, semanaFin,
    estado: 'aceptada', origenPdfNombre: 'Carga manual (sin PDF)', cumplimientoPct: 0, horasLaborales: 0,
    animoPredominante: 'bien', observaciones,
  });
  closeModal(); showToast(`Semana «${titulo}» creada`, 'success'); renderCurrentScreen();
}
function openEditPlanModal(id) {
  const p = SIGTH_DATA.planificaciones.find(x => x.id === id);
  if (!p) return;
  openModal('Editar planificación',
    `<div class="space-y-3">
       <input id="ep-titulo" type="text" value="${p.titulo}" class="sx-input w-full px-3.5 py-2.5" />
       <select id="ep-estado" class="sx-input w-full px-3 py-2.5">
         <option value="aceptada" ${p.estado === 'aceptada' ? 'selected' : ''}>Aceptada</option>
         <option value="borrador" ${p.estado === 'borrador' ? 'selected' : ''}>Borrador</option>
       </select>
       <textarea id="ep-obs" rows="2" class="sx-input w-full px-3.5 py-2">${p.observaciones}</textarea>
     </div>`,
    `<button onclick="closeModal()" class="sx-btn-ghost">Cancelar</button><button onclick="saveEditPlan(${id})" class="sx-btn-solid">Guardar</button>`);
}
function saveEditPlan(id) {
  const p = SIGTH_DATA.planificaciones.find(x => x.id === id);
  if (!p) return;
  p.titulo = document.getElementById('ep-titulo')?.value.trim() || p.titulo;
  p.estado = document.getElementById('ep-estado')?.value || p.estado;
  p.observaciones = document.getElementById('ep-obs')?.value.trim() || p.observaciones;
  closeModal(); showToast('Planificación actualizada', 'success'); renderCurrentScreen();
}
function confirmDeletePlan(id) {
  const p = SIGTH_DATA.planificaciones.find(x => x.id === id);
  if (!p) return;
  openModal('Eliminar planificación',
    `<p>¿Seguro que querés eliminar <strong>${p.titulo}</strong>?</p>`,
    `<button onclick="closeModal()" class="sx-btn-ghost">Cancelar</button><button onclick="deletePlanAction(${id})" class="px-4 py-2 rounded-full bg-rose-500 text-white text-xs font-semibold">Eliminar</button>`);
}
function deletePlanAction(id) {
  const idx = SIGTH_DATA.planificaciones.findIndex(x => x.id === id);
  if (idx >= 0) SIGTH_DATA.planificaciones.splice(idx, 1);
  closeModal(); showToast('Planificación eliminada', 'success'); renderCurrentScreen();
}

// 2. CRUD Bloques Laborales en Planificación
function openBlockModal(fecha, diaLabel, blockId = null) {
  const b = blockId ? SIGTH_DATA.bloquesSemana1.find(x => x.id === blockId) : null;
  openModal(b ? `Editar horario — ${diaLabel}` : `Nuevo horario laboral — ${diaLabel}`,
    `<div class="space-y-3">
       <input id="bl-desc" type="text" value="${b ? b.descripcion : ''}" placeholder="Ej. Turno Mañana — Oficina" class="sx-input w-full px-3.5 py-2.5" />
       <div class="grid grid-cols-2 gap-2.5">
         <div><label class="font-mono-tech text-[10px] text-neutral-500 uppercase block mb-1">Desde</label><input id="bl-ini" type="time" value="${b ? b.horaInicio : '09:00'}" class="sx-input w-full px-3 py-2 font-mono-tech" /></div>
         <div><label class="font-mono-tech text-[10px] text-neutral-500 uppercase block mb-1">Hasta</label><input id="bl-fin" type="time" value="${b ? b.horaFin : '17:00'}" class="sx-input w-full px-3 py-2 font-mono-tech" /></div>
       </div>
     </div>`,
    `<button onclick="closeModal()" class="sx-btn-ghost">Cancelar</button><button onclick="saveWorkBlock('${fecha}', ${blockId || 'null'})" class="sx-btn-solid">Guardar</button>`);
}
function saveWorkBlock(fecha, blockId) {
  const desc = document.getElementById('bl-desc')?.value.trim() || 'Jornada laboral';
  const horaInicio = document.getElementById('bl-ini')?.value || '09:00';
  const horaFin = document.getElementById('bl-fin')?.value || '17:00';
  if (blockId) {
    const b = SIGTH_DATA.bloquesSemana1.find(x => x.id === blockId);
    if (b) { b.descripcion = desc; b.horaInicio = horaInicio; b.horaFin = horaFin; }
  } else {
    SIGTH_DATA.bloquesSemana1.push({ id: Date.now(), fecha, horaInicio, horaFin, descripcion: desc });
  }
  closeModal(); showToast('Horario laboral guardado', 'success'); renderCurrentScreen();
}
function deleteWorkBlock(blockId) {
  const idx = SIGTH_DATA.bloquesSemana1.findIndex(x => x.id === blockId);
  if (idx >= 0) SIGTH_DATA.bloquesSemana1.splice(idx, 1);
  showToast('Horario laboral eliminado', 'info'); renderCurrentScreen();
}

// 3. CRUD Tareas (Editar y Eliminar)
function openEditTaskModal(taskId) {
  const t = SIGTH_DATA.tareas.find(x => x.id === taskId);
  if (!t) return;
  openModal('Editar tarea',
    `<div class="space-y-3">
       <input id="et-titulo" type="text" value="${t.titulo}" class="sx-input w-full px-3.5 py-2.5" />
       <textarea id="et-desc" rows="2" class="sx-input w-full px-3.5 py-2">${t.descripcion || ''}</textarea>
       <div class="grid grid-cols-3 gap-2">
         <input id="et-fecha" type="date" value="${t.fecha}" class="sx-input px-2.5 py-2 font-mono-tech" />
         <input id="et-hora" type="time" value="${t.horaInicio || '10:00'}" class="sx-input px-2.5 py-2 font-mono-tech" />
         <input id="et-dur" type="number" value="${t.duracionMinutos}" min="5" step="5" class="sx-input px-2.5 py-2 font-mono-tech" />
       </div>
       <div class="grid grid-cols-2 gap-2.5">
         <select id="et-esf" class="sx-input px-3 py-2">
           ${['mental','fisico','ligero','mixto'].map(e => `<option value="${e}" ${t.tipoEsfuerzo === e ? 'selected' : ''}>${ESFUERZO_META[e].label}</option>`).join('')}
         </select>
         <select id="et-int" class="sx-input px-3 py-2">
           <option value="baja" ${t.intensidad === 'baja' ? 'selected' : ''}>Baja (10m)</option>
           <option value="media" ${t.intensidad === 'media' ? 'selected' : ''}>Media (15m)</option>
           <option value="alta" ${t.intensidad === 'alta' ? 'selected' : ''}>Alta (30m)</option>
         </select>
       </div>
     </div>`,
    `<button onclick="closeModal()" class="sx-btn-ghost">Cancelar</button><button onclick="saveEditTask(${taskId})" class="sx-btn-solid">Guardar</button>`);
}
function saveEditTask(taskId) {
  const t = SIGTH_DATA.tareas.find(x => x.id === taskId);
  if (!t) return;
  t.titulo = document.getElementById('et-titulo')?.value.trim() || t.titulo;
  t.descripcion = document.getElementById('et-desc')?.value.trim() || '';
  t.fecha = document.getElementById('et-fecha')?.value || t.fecha;
  t.horaInicio = document.getElementById('et-hora')?.value || t.horaInicio;
  t.duracionMinutos = parseInt(document.getElementById('et-dur')?.value || t.duracionMinutos, 10);
  t.tipoEsfuerzo = document.getElementById('et-esf')?.value || t.tipoEsfuerzo;
  t.intensidad = document.getElementById('et-int')?.value || t.intensidad;
  t.descansoRecomendadoMin = t.intensidad === 'alta' || t.duracionMinutos >= 90 ? 30 : t.intensidad === 'media' || t.duracionMinutos >= 45 ? 15 : 10;
  closeModal(); showToast(`Tarea «${t.titulo}» actualizada`, 'success'); renderCurrentScreen();
}
function confirmDeleteTask(taskId, goBack = false) {
  const t = SIGTH_DATA.tareas.find(x => x.id === taskId);
  if (!t) return;
  openModal('Eliminar tarea',
    `<p>¿Eliminar <strong>${t.titulo}</strong>?</p>`,
    `<button onclick="closeModal()" class="sx-btn-ghost">Cancelar</button><button onclick="deleteTaskAction(${taskId}, ${goBack})" class="px-4 py-2 rounded-full bg-rose-500 text-white text-xs font-semibold">Eliminar</button>`);
}
function deleteTaskAction(taskId, goBack) {
  const t = SIGTH_DATA.tareas.find(x => x.id === taskId);
  if (t) t.activo = false;
  closeModal(); showToast('Tarea eliminada', 'success');
  if (goBack) navigate('/tareas'); else renderCurrentScreen();
}

// 4. CRUD Hábitos (Editar y Eliminar)
function openEditHabitModal(habitoId) {
  const h = SIGTH_DATA.habitos.find(x => x.id === habitoId);
  if (!h) return;
  openModal('Editar hábito',
    `<div class="space-y-3">
       <input id="eh-nombre" type="text" value="${h.nombre}" class="sx-input w-full px-3.5 py-2.5" />
       <textarea id="eh-desc" rows="2" class="sx-input w-full px-3.5 py-2">${h.descripcion || ''}</textarea>
       <div class="grid grid-cols-3 gap-2">
         <div><label class="font-mono-tech text-[10px] text-neutral-500 uppercase block mb-1">Obj. días</label><input id="eh-dias" type="number" value="${h.duracionObjetivoDias}" class="sx-input w-full px-2.5 py-2 font-mono-tech" /></div>
         <div><label class="font-mono-tech text-[10px] text-neutral-500 uppercase block mb-1">Hora</label><input id="eh-hora" type="time" value="${h.horaSugerida || '08:00'}" class="sx-input w-full px-2.5 py-2 font-mono-tech" /></div>
         <div><label class="font-mono-tech text-[10px] text-neutral-500 uppercase block mb-1">Minutos</label><input id="eh-min" type="number" value="${h.duracionMinutos || 30}" class="sx-input w-full px-2.5 py-2 font-mono-tech" /></div>
       </div>
     </div>`,
    `<button onclick="closeModal()" class="sx-btn-ghost">Cancelar</button><button onclick="saveEditHabit(${habitoId})" class="sx-btn-solid">Guardar</button>`);
}
function saveEditHabit(habitoId) {
  const h = SIGTH_DATA.habitos.find(x => x.id === habitoId);
  if (!h) return;
  h.nombre = document.getElementById('eh-nombre')?.value.trim() || h.nombre;
  h.descripcion = document.getElementById('eh-desc')?.value.trim() || '';
  h.duracionObjetivoDias = parseInt(document.getElementById('eh-dias')?.value || h.duracionObjetivoDias, 10);
  h.horaSugerida = document.getElementById('eh-hora')?.value || h.horaSugerida;
  h.duracionMinutos = parseInt(document.getElementById('eh-min')?.value || h.duracionMinutos, 10);
  closeModal(); showToast(`Hábito «${h.nombre}» actualizado`, 'success'); renderCurrentScreen();
}
function confirmDeleteHabit(habitoId) {
  const h = SIGTH_DATA.habitos.find(x => x.id === habitoId);
  if (!h) return;
  openModal('Eliminar hábito',
    `<p>¿Eliminar el hábito <strong>${h.nombre}</strong>?</p>`,
    `<button onclick="closeModal()" class="sx-btn-ghost">Cancelar</button><button onclick="deleteHabitAction(${habitoId})" class="px-4 py-2 rounded-full bg-rose-500 text-white text-xs font-semibold">Eliminar</button>`);
}
function deleteHabitAction(habitoId) {
  const idx = SIGTH_DATA.habitos.findIndex(x => x.id === habitoId);
  if (idx >= 0) SIGTH_DATA.habitos.splice(idx, 1);
  closeModal(); showToast('Hábito eliminado', 'success'); renderCurrentScreen();
}

// 5. CRUD Hábitos Logrados (Editar y Eliminar)
function openEditLogradoModal(id) {
  const h = SIGTH_DATA.habitosLogrados.find(x => x.id === id);
  if (!h) return;
  openModal('Editar hábito logrado',
    `<div class="space-y-3">
       <input id="el-nombre" type="text" value="${h.nombre}" class="sx-input w-full px-3.5 py-2.5" />
       <textarea id="el-desc" rows="2" class="sx-input w-full px-3.5 py-2">${h.descripcion || ''}</textarea>
       <label class="flex items-center gap-2 text-neutral-200"><input id="el-keep" type="checkbox" ${h.mantenerEnTareas ? 'checked' : ''} class="accent-white" /> Mantener proyectado en agenda de tareas</label>
     </div>`,
    `<button onclick="closeModal()" class="sx-btn-ghost">Cancelar</button><button onclick="saveEditLogrado(${id})" class="sx-btn-solid">Guardar</button>`);
}
function saveEditLogrado(id) {
  const h = SIGTH_DATA.habitosLogrados.find(x => x.id === id);
  if (!h) return;
  h.nombre = document.getElementById('el-nombre')?.value.trim() || h.nombre;
  h.descripcion = document.getElementById('el-desc')?.value.trim() || '';
  h.mantenerEnTareas = !!document.getElementById('el-keep')?.checked;
  closeModal(); showToast('Hábito logrado actualizado', 'success'); renderCurrentScreen();
}
function confirmDeleteLogrado(id) {
  const h = SIGTH_DATA.habitosLogrados.find(x => x.id === id);
  if (!h) return;
  openModal('Eliminar hábito logrado',
    `<p>¿Eliminar <strong>${h.nombre}</strong> del historial?</p>`,
    `<button onclick="closeModal()" class="sx-btn-ghost">Cancelar</button><button onclick="deleteLogradoAction(${id})" class="px-4 py-2 rounded-full bg-rose-500 text-white text-xs font-semibold">Eliminar</button>`);
}
function deleteLogradoAction(id) {
  const idx = SIGTH_DATA.habitosLogrados.findIndex(x => x.id === id);
  if (idx >= 0) SIGTH_DATA.habitosLogrados.splice(idx, 1);
  closeModal(); showToast('Registro eliminado', 'success'); renderCurrentScreen();
}

// 6. CRUD Fechas Importantes (Editar y Eliminar)
function openEditDateModal(id) {
  const f = SIGTH_DATA.fechasImportantes.find(x => x.id === id);
  if (!f) return;
  openModal('Editar fecha importante',
    `<div class="space-y-3">
       <input id="ed-titulo" type="text" value="${f.titulo}" class="sx-input w-full px-3.5 py-2.5" />
       <textarea id="ed-desc" rows="2" class="sx-input w-full px-3.5 py-2">${f.descripcion || ''}</textarea>
       <div class="grid grid-cols-2 gap-2.5">
         <input id="ed-fecha" type="date" value="${f.fecha}" class="sx-input px-3 py-2 font-mono-tech" />
         <select id="ed-cat" class="sx-input px-3 py-2">
           ${['personal','salud','laboral','tramite','celebracion','otro'].map(c => `<option value="${c}" ${f.categoria === c ? 'selected' : ''}>${c}</option>`).join('')}
         </select>
       </div>
       <label class="flex items-center gap-2 text-neutral-200"><input id="ed-rec" type="checkbox" ${f.recurrenteAnual ? 'checked' : ''} class="accent-white" /> Se repite todos los años</label>
     </div>`,
    `<button onclick="closeModal()" class="sx-btn-ghost">Cancelar</button><button onclick="saveEditDate(${id})" class="sx-btn-solid">Guardar</button>`);
}
function saveEditDate(id) {
  const f = SIGTH_DATA.fechasImportantes.find(x => x.id === id);
  if (!f) return;
  f.titulo = document.getElementById('ed-titulo')?.value.trim() || f.titulo;
  f.descripcion = document.getElementById('ed-desc')?.value.trim() || '';
  f.fecha = document.getElementById('ed-fecha')?.value || f.fecha;
  f.categoria = document.getElementById('ed-cat')?.value || f.categoria;
  f.recurrenteAnual = !!document.getElementById('ed-rec')?.checked;
  closeModal(); showToast('Fecha importante actualizada', 'success'); renderCurrentScreen();
}
function confirmDeleteDate(id) {
  const f = SIGTH_DATA.fechasImportantes.find(x => x.id === id);
  if (!f) return;
  openModal('Eliminar fecha importante',
    `<p>¿Eliminar <strong>${f.titulo}</strong>?</p>`,
    `<button onclick="closeModal()" class="sx-btn-ghost">Cancelar</button><button onclick="deleteDateAction(${id})" class="px-4 py-2 rounded-full bg-rose-500 text-white text-xs font-semibold">Eliminar</button>`);
}
function deleteDateAction(id) {
  const idx = SIGTH_DATA.fechasImportantes.findIndex(x => x.id === id);
  if (idx >= 0) SIGTH_DATA.fechasImportantes.splice(idx, 1);
  closeModal(); showToast('Fecha importante eliminada', 'success'); renderCurrentScreen();
}

// 7. CRUD Citas Bíblicas
function openManageCitasModal() {
  openModal('Gestionar Citas Bíblicas',
    `<div class="space-y-2 max-h-64 overflow-y-auto pr-1">
       ${SIGTH_DATA.citas.map(c => `
         <div class="p-3 rounded-xl bg-white/[0.04] flex items-start justify-between gap-2">
           <div class="min-w-0">
             <div class="font-semibold text-white">${c.referencia} <span class="text-[10px] text-gold-300 font-mono-tech ml-1">${TEMATICA_LABELS[c.tematica]}</span></div>
             <p class="text-[11px] text-neutral-400 line-clamp-2 mt-0.5">${c.texto}</p>
           </div>
           <div class="flex items-center gap-1 shrink-0">
             <button onclick="openCitaFormModal(${c.id})" class="p-1.5 rounded-full bg-white/[0.06] hover:bg-white hover:text-black text-neutral-300"><i data-lucide="pencil" class="w-3 h-3"></i></button>
             <button onclick="deleteCita(${c.id})" class="p-1.5 rounded-full bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-white"><i data-lucide="trash-2" class="w-3 h-3"></i></button>
           </div>
         </div>
       `).join('')}
     </div>`,
    `<button onclick="closeModal()" class="sx-btn-ghost">Cerrar</button><button onclick="openCitaFormModal()" class="sx-btn-solid">+ Nueva cita</button>`);
}
function openCitaFormModal(citaId = null) {
  const c = citaId ? SIGTH_DATA.citas.find(x => x.id === citaId) : null;
  openModal(c ? 'Editar cita' : 'Nueva cita bíblica',
    `<div class="space-y-3">
       <input id="ci-ref" type="text" value="${c ? c.referencia : ''}" placeholder="Ej. Filipenses 4:13" class="sx-input w-full px-3.5 py-2.5" />
       <select id="ci-tem" class="sx-input w-full px-3 py-2.5">
         ${Object.entries(TEMATICA_LABELS).map(([k, l]) => `<option value="${k}" ${c && c.tematica === k ? 'selected' : ''}>${l}</option>`).join('')}
       </select>
       <textarea id="ci-txt" rows="3" placeholder="Texto de la cita..." class="sx-input w-full px-3.5 py-2">${c ? c.texto : ''}</textarea>
     </div>`,
    `<button onclick="openManageCitasModal()" class="sx-btn-ghost">Volver</button><button onclick="saveCita(${citaId || 'null'})" class="sx-btn-solid">Guardar</button>`);
}
function saveCita(citaId) {
  const referencia = document.getElementById('ci-ref')?.value.trim();
  const texto = document.getElementById('ci-txt')?.value.trim();
  const tematica = document.getElementById('ci-tem')?.value || 'animo';
  if (!referencia || !texto) { showToast('Completá referencia y texto.', 'error'); return; }
  if (citaId) {
    const c = SIGTH_DATA.citas.find(x => x.id === citaId);
    if (c) { c.referencia = referencia; c.texto = texto; c.tematica = tematica; }
  } else {
    SIGTH_DATA.citas.push({ id: Date.now(), referencia, texto, tematica, favorita: false });
  }
  showToast('Cita guardada', 'success'); renderCurrentScreen(); openManageCitasModal();
}
function deleteCita(citaId) {
  if (SIGTH_DATA.citas.length <= 1) { showToast('Debe quedar al menos una cita.', 'error'); return; }
  const idx = SIGTH_DATA.citas.findIndex(x => x.id === citaId);
  if (idx >= 0) SIGTH_DATA.citas.splice(idx, 1);
  SIGTH_DATA.currentCitaIndex = 0;
  showToast('Cita eliminada', 'info'); renderCurrentScreen(); openManageCitasModal();
}

function initDashboardCharts() {
  if (typeof Chart === 'undefined') return;
  const grid = 'rgba(255,255,255,0.05)';
  const tick = '#6B7280';
  const c1 = document.getElementById('chart-cumplimiento-30');
  const c2 = document.getElementById('chart-estados-mes');
  const c3 = document.getElementById('chart-animo-vs');

  if (c1) {
    window.APP_STATE.charts.push(new Chart(c1, {
      type: 'line',
      data: {
        labels: Array.from({ length: 15 }, (_, i) => `${i * 2 + 1}/11`),
        datasets: [{ data: [78, 82, 70, 88, 91, 85, 76, 89, 92, 84, 80, 90, 94, 86, 88], borderColor: '#FFFFFF', backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1.5, fill: true, tension: 0.35, pointRadius: 0 }],
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { ticks: { color: tick, font: { size: 9 } }, grid: { display: false } }, y: { min: 40, max: 100, ticks: { color: tick, font: { size: 9 } }, grid: { color: grid } } } },
    }));
  }
  if (c2) {
    window.APP_STATE.charts.push(new Chart(c2, {
      type: 'doughnut',
      data: { labels: ['Completada', 'A medias', 'Incompleta'], datasets: [{ data: [74, 17, 9], backgroundColor: ['#34d399', '#fbbf24', '#f43f5e'], borderWidth: 0 }] },
      options: { responsive: true, maintainAspectRatio: false, cutout: '72%', plugins: { legend: { position: 'bottom', labels: { color: '#9CA3AF', boxWidth: 8, usePointStyle: true, font: { size: 10 } } } } },
    }));
  }
  if (c3) {
    window.APP_STATE.charts.push(new Chart(c3, {
      type: 'bar',
      data: { labels: ['S1', 'S2', 'S3', 'S4', 'S5'], datasets: [{ label: 'Cumpl.', data: [80, 85, 76, 91, 84], backgroundColor: '#FFFFFF', borderRadius: 6 }, { label: 'Ánimo', data: [75, 82, 62, 95, 85], backgroundColor: 'rgba(255,255,255,0.22)', borderRadius: 6 }] },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { color: '#9CA3AF', boxWidth: 8, usePointStyle: true, font: { size: 10 } } } }, scales: { x: { ticks: { color: tick, font: { size: 9 } }, grid: { display: false } }, y: { min: 0, max: 100, ticks: { color: tick, font: { size: 9 } }, grid: { color: grid } } } },
    }));
  }
}

function showToast(message, type = 'info') {
  const root = document.getElementById('toast-root');
  if (!root) return;
  const dot = type === 'success' ? 'bg-emerald-400' : type === 'error' ? 'bg-rose-500' : 'bg-white';
  const el = document.createElement('div');
  el.className = 'pointer-events-auto px-4 py-2.5 sx-glass rounded-full text-white text-xs flex items-center gap-2.5 shadow-2xl animate-reveal';
  el.innerHTML = `<span class="w-2 h-2 rounded-full ${dot} shrink-0"></span><span>${message}</span>`;
  root.appendChild(el);
  setTimeout(() => el.remove(), 3200);
}

document.addEventListener('DOMContentLoaded', () => {
  const sel = document.getElementById('quick-screen-select');
  if (sel) { sel.addEventListener('change', e => navigate(e.target.value)); sel.value = '/'; }
  updateToolbarButtons();
  renderCurrentScreen();
});
