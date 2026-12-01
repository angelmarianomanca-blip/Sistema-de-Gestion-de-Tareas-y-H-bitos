// ============================================================================
// SIGTH — Pantallas Core (Fluido, Cinematográfico, Sin Cuadros Rígidos)
// 1. /login  2. /  3. /planificacion  4. /planificacion/importar-pdf  5. /planificacion/[id]
// ============================================================================

function renderLoginScreen() {
  const mode = window.APP_STATE.authMode || 'login';

  let formHtml = '';
  if (mode === 'login') {
    formHtml = `
      <form onsubmit="handleMockLogin(event)" class="space-y-5">
        <div>
          <label class="block font-mono-tech text-[10px] uppercase tracking-[0.16em] text-neutral-400 mb-2">Correo electrónico</label>
          <input id="login-email" type="email" placeholder="nombre@dominio.com" required class="sx-input w-full px-4 py-3 text-sm" />
        </div>
        <div>
          <div class="flex items-center justify-between mb-2">
            <label class="block font-mono-tech text-[10px] uppercase tracking-[0.16em] text-neutral-400">Contraseña</label>
            <button type="button" onclick="setAuthMode('forgot')" class="text-[11px] text-neutral-400 hover:text-white transition">
              ¿Olvidaste tu contraseña?
            </button>
          </div>
          <input id="login-password" type="password" placeholder="••••••••" required class="sx-input w-full px-4 py-3 text-sm" />
        </div>
        <button type="submit" class="sx-btn-solid w-full py-3.5">
          Iniciar sesión <i data-lucide="arrow-right" class="w-4 h-4"></i>
        </button>
        <div class="pt-4 flex items-center justify-between text-xs text-neutral-400">
          <span>¿Primera vez en SIGTH?</span>
          <button type="button" onclick="setAuthMode('register')" class="text-white font-medium hover:underline underline-offset-4">
            Crear cuenta →
          </button>
        </div>
      </form>
    `;
  } else if (mode === 'register') {
    formHtml = `
      <form onsubmit="handleMockRegister(event)" class="space-y-4">
        <div>
          <label class="block font-mono-tech text-[10px] uppercase tracking-[0.16em] text-neutral-400 mb-1.5">Nombre completo</label>
          <input id="reg-nombre" type="text" placeholder="Ej. Laura Méndez" required class="sx-input w-full px-4 py-2.5 text-sm" />
        </div>
        <div>
          <label class="block font-mono-tech text-[10px] uppercase tracking-[0.16em] text-neutral-400 mb-1.5">Correo electrónico</label>
          <input id="reg-email" type="email" placeholder="nombre@dominio.com" required class="sx-input w-full px-4 py-2.5 text-sm" />
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block font-mono-tech text-[10px] uppercase tracking-[0.16em] text-neutral-400 mb-1.5">Contraseña</label>
            <input id="reg-pass" type="password" placeholder="Mín. 8 car." required class="sx-input w-full px-4 py-2.5 text-sm" />
          </div>
          <div>
            <label class="block font-mono-tech text-[10px] uppercase tracking-[0.16em] text-neutral-400 mb-1.5">Confirmar</label>
            <input id="reg-pass2" type="password" placeholder="Repetí clave" required class="sx-input w-full px-4 py-2.5 text-sm" />
          </div>
        </div>
        <button type="submit" class="sx-btn-solid w-full py-3">Crear cuenta <i data-lucide="arrow-right" class="w-4 h-4"></i></button>
        <div class="pt-2 text-center">
          <button type="button" onclick="setAuthMode('login')" class="text-xs text-neutral-400 hover:text-white">← Volver al acceso</button>
        </div>
      </form>
    `;
  } else {
    formHtml = `
      <form onsubmit="handleMockForgot(event)" class="space-y-5">
        <p class="text-xs text-neutral-400 leading-relaxed">Ingresá tu correo para recibir un enlace de restablecimiento.</p>
        <div>
          <label class="block font-mono-tech text-[10px] uppercase tracking-[0.16em] text-neutral-400 mb-2">Correo electrónico</label>
          <input id="forgot-email" type="email" placeholder="nombre@dominio.com" required class="sx-input w-full px-4 py-3 text-sm" />
        </div>
        <button type="submit" class="sx-btn-solid w-full py-3">Enviar enlace <i data-lucide="arrow-right" class="w-4 h-4"></i></button>
        <div class="pt-2 text-center">
          <button type="button" onclick="setAuthMode('login')" class="text-xs text-neutral-400 hover:text-white">← Volver al acceso</button>
        </div>
      </form>
    `;
  }

  return `
    <div onmousemove="updateAtmosphereMouse(event)" class="min-h-full w-full sx-atmosphere flex items-center justify-center p-6 sm:p-12 overflow-hidden relative">
      <div class="sx-orb pointer-events-none absolute -right-24 top-10 w-[440px] h-[440px] rounded-full bg-gradient-to-tr from-amber-500/15 via-purple-400/10 to-transparent blur-3xl"></div>
      <div class="w-full max-w-5xl grid grid-cols-1 md:grid-cols-12 gap-10 md:gap-16 items-center relative z-10 mobile-stack">
        <!-- Manifiesto abierto sin cajas -->
        <div class="md:col-span-7 space-y-6 animate-reveal">
          <div class="font-display text-2xl font-bold tracking-[0.34em] text-white">SIGTH</div>
          <h1 class="font-display text-5xl sm:text-7xl font-bold uppercase text-white leading-[0.94]">
            ORDEN DIARIO.<br/><span class="text-white/55">PROPÓSITO CLARO.</span>
          </h1>
          <p class="text-sm sm:text-base text-neutral-400 leading-relaxed max-w-md font-light">
            Tu agenda semanal, tus tareas con dependencias y tus hábitos diarios en un solo espacio fluido, listo para escritorio y móvil.
          </p>
        </div>

        <!-- Formulario flotante con glassmorphism limpio -->
        <div class="md:col-span-5 sx-glass rounded-2xl p-7 sm:p-8 shadow-2xl animate-reveal delay-1">
          <div class="mb-6">
            <div class="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-neutral-500">
              ${mode === 'login' ? 'ACCESO PERSONAL' : mode === 'register' ? 'NUEVA CUENTA' : 'RECUPERACIÓN'}
            </div>
            <h2 class="font-display text-3xl uppercase font-semibold text-white mt-1">
              ${mode === 'login' ? 'Iniciar sesión' : mode === 'register' ? 'Registrarse' : 'Recuperar clave'}
            </h2>
          </div>
          ${formHtml}
        </div>
      </div>
    </div>
  `;
}

function renderDashboardScreen() {
  const cita = SIGTH_DATA.citas[SIGTH_DATA.currentCitaIndex];
  const tareasHoy = SIGTH_DATA.tareas.filter(t => t.fecha === TODAY_ISO && t.activo);
  const completadasHoy = tareasHoy.filter(t => t.estado === 'completada').length;
  const pctHoy = Math.round((completadasHoy / Math.max(1, tareasHoy.length)) * 100);
  const animoHoy = SIGTH_DATA.animoPorFecha[TODAY_ISO] || { animo: 'bien', nota: '' };
  const alertas30 = SIGTH_DATA.fechasImportantes.filter(f => f.diasRestantes <= 30);

  let totalReg = 0, okReg = 0;
  SIGTH_DATA.habitos.forEach(h => {
    Object.values(h.registrosMes).forEach(st => {
      if (st !== 'pendiente') {
        totalReg++;
        if (st === 'completada') okReg += 1;
        else if (st === 'a_medias') okReg += 0.5;
      }
    });
  });
  const pctHabitos = totalReg ? Math.round((okReg / totalReg) * 100) : 0;

  return `
    <div class="space-y-12 max-w-7xl mx-auto">
      <!-- HERO ABIERTO CINEMATOGRÁFICO (Sin bordes de caja, atmósfera viva) -->
      <section onmousemove="updateAtmosphereMouse(event)" class="sx-atmosphere rounded-3xl px-6 sm:px-12 py-12 sm:py-16 relative overflow-hidden animate-reveal">
        <div class="sx-orb pointer-events-none absolute right-6 -top-12 w-80 h-80 rounded-full bg-gradient-to-br from-amber-400/20 via-indigo-400/10 to-transparent blur-3xl"></div>
        <div class="relative z-10 max-w-3xl space-y-5">
          <div class="flex flex-wrap items-center gap-3 font-mono-tech text-[11px] uppercase tracking-[0.2em]">
            <span class="text-gold-300">Palabra del día · ${TEMATICA_LABELS[cita.tematica]}</span>
            <span class="text-white/25">/</span>
            <span class="text-neutral-400">30 Nov 2026</span>
          </div>

          <h1 class="font-display text-4xl sm:text-6xl font-bold uppercase text-white leading-[0.98]">
            ${cita.referencia}
          </h1>

          <p class="text-base sm:text-lg text-neutral-200/95 leading-relaxed max-w-2xl font-light">
            “${cita.texto}”
          </p>

          <div class="pt-3 flex flex-wrap items-center gap-3">
            <button onclick="navigate('/planificacion/1')" class="sx-btn-solid">
              Abrir semana <i data-lucide="arrow-right" class="w-3.5 h-3.5"></i>
            </button>
            <button onclick="navigate('/planificacion/importar-pdf')" class="sx-btn">
              Importar PDF
            </button>
            <button onclick="toggleCitaFavorita(${cita.id})" class="sx-btn-ghost ${cita.favorita ? 'text-gold-300 bg-gold-400/10' : ''}">
              <i data-lucide="bookmark" class="w-3.5 h-3.5 ${cita.favorita ? 'fill-current' : ''}"></i>
              ${cita.favorita ? 'Guardada' : 'Guardar'}
            </button>
            <button onclick="nextMockCita()" class="sx-btn-ghost" title="Siguiente cita">
              <i data-lucide="rotate-cw" class="w-3.5 h-3.5"></i>
            </button>
            <button onclick="openManageCitasModal()" class="sx-btn-ghost" title="Gestionar citas (CRUD)">
              <i data-lucide="sliders-horizontal" class="w-3.5 h-3.5"></i> Citas
            </button>
          </div>
        </div>
      </section>

      <!-- MÉTRICAS ABIERTAS (Números grandes con aire, SIN 4 cajas pesadas) -->
      <section class="grid grid-cols-2 lg:grid-cols-4 gap-8 px-2 animate-reveal delay-1 mobile-stack">
        <div class="space-y-1.5">
          <div class="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-neutral-500">Progreso de hoy</div>
          <div class="flex items-baseline gap-2.5">
            <span class="font-display text-5xl font-bold text-white" data-count="${pctHoy}">${pctHoy}%</span>
            <span class="font-mono-tech text-xs text-emerald-400">${completadasHoy}/${tareasHoy.length}</span>
          </div>
          <div class="h-1 w-full bg-white/[0.07] rounded-full overflow-hidden mt-2">
            <div class="h-full bg-emerald-400 rounded-full transition-all duration-700" style="width:${pctHoy}%"></div>
          </div>
        </div>

        <div class="space-y-1.5 cursor-pointer group" onclick="navigate('/habitos')">
          <div class="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-neutral-500 group-hover:text-white transition">Hábitos Noviembre →</div>
          <div class="flex items-baseline gap-2.5">
            <span class="font-display text-5xl font-bold text-white" data-count="${pctHabitos}">${pctHabitos}%</span>
            <span class="font-mono-tech text-xs text-neutral-400">7 activos</span>
          </div>
          <div class="h-1 w-full bg-white/[0.07] rounded-full overflow-hidden mt-2">
            <div class="h-full bg-white rounded-full transition-all duration-700" style="width:${pctHabitos}%"></div>
          </div>
        </div>

        <div class="space-y-1.5 cursor-pointer group" onclick="navigate('/habitos/logrados')">
          <div class="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-neutral-500 group-hover:text-gold-300 transition">Hábitos Logrados →</div>
          <div class="flex items-baseline gap-2.5">
            <span class="font-display text-5xl font-bold text-gold-300">${SIGTH_DATA.habitosLogrados.length}</span>
            <span class="font-mono-tech text-xs text-neutral-400">90% prom.</span>
          </div>
          <p class="text-xs text-neutral-500">1 listo para graduar</p>
        </div>

        <div class="space-y-1.5 cursor-pointer group" onclick="navigate('/calendario')">
          <div class="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-neutral-500 group-hover:text-rose-400 transition">Alertas 30 días →</div>
          <div class="flex items-baseline gap-2.5">
            <span class="font-display text-5xl font-bold text-white">${alertas30.length}</span>
            <span class="font-mono-tech text-xs text-rose-400">En 18 días</span>
          </div>
          <p class="text-xs text-neutral-500">Licencia de Conducir</p>
        </div>
      </section>

      <!-- AGENDA ABIERTA + ÁNIMO + PRÓXIMOS EVENTOS -->
      <section class="grid grid-cols-1 lg:grid-cols-12 gap-10 animate-reveal delay-2 mobile-stack">
        <!-- Lista limpia de Hoy -->
        <div class="lg:col-span-8 space-y-4">
          <div class="flex items-end justify-between pb-3 border-b border-white/[0.08]">
            <div>
              <h2 class="font-display text-2xl uppercase font-semibold text-white">Hoy — 30 de Noviembre</h2>
              <p class="text-xs text-neutral-500">Tocá el indicador para ciclar estado. Se sincroniza al instante con Hábitos.</p>
            </div>
            <button onclick="navigate('/tareas')" class="text-xs text-neutral-400 hover:text-white transition">Ver todas →</button>
          </div>

          <div>
            ${tareasHoy.map(t => {
              const meta = ESTADO_META[t.estado];
              const esf = ESFUERZO_META[t.tipoEsfuerzo];
              return `
                <div class="sx-row py-3.5 px-2 rounded-lg flex items-center justify-between gap-3">
                  <div class="flex items-center gap-3.5 min-w-0">
                    <button onclick="cycleTaskStatus(${t.id})" title="Cambiar estado"
                      class="w-4 h-4 rounded-full ${meta.bg} shrink-0 transition-transform hover:scale-125"></button>
                    <div class="min-w-0">
                      <div class="flex items-center gap-2 flex-wrap">
                        <span class="text-sm font-medium transition ${t.estado === 'completada' ? 'line-through text-neutral-500' : 'text-white'}">${t.titulo}</span>
                        ${t.habitoId ? `<span class="font-mono-tech text-[9px] uppercase px-2 py-0.5 rounded-full bg-white/[0.06] text-neutral-300">Hábito</span>` : ''}
                      </div>
                      <div class="flex items-center gap-3 font-mono-tech text-[11px] text-neutral-500 mt-0.5">
                        <span>${t.horaInicio || '--:--'}</span>
                        <span>${formatDuration(t.duracionMinutos)}</span>
                        <span>${esf.label}</span>
                        <span class="hidden sm:inline">Pausa ${t.descansoRecomendadoMin}m</span>
                      </div>
                    </div>
                  </div>
                  <button onclick="cycleTaskStatus(${t.id})" class="font-mono-tech text-[10px] uppercase tracking-wider px-3 py-1 rounded-full border shrink-0 transition ${meta.soft}">
                    ${meta.label}
                  </button>
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <!-- Columna lateral fluida (sin cajas duras) -->
        <div class="lg:col-span-4 space-y-8">
          <div class="space-y-3">
            <h2 class="font-display text-xl uppercase font-semibold text-white">Estado de Ánimo</h2>
            <div class="flex flex-wrap gap-2">
              ${Object.entries(ANIMO_META).map(([key, m]) => `
                <button onclick="setAnimo('${TODAY_ISO}', '${key}')"
                  class="px-3.5 py-2 rounded-full text-xs font-medium transition ${animoHoy.animo === key ? 'bg-white text-black shadow-lg shadow-white/15' : 'bg-white/[0.05] text-neutral-300 hover:bg-white/[0.12]'}">
                  ${m.label}
                </button>
              `).join('')}
            </div>
          </div>

          <div class="space-y-3 pt-4 border-t border-white/[0.07]">
            <div class="flex items-center justify-between">
              <h2 class="font-display text-xl uppercase font-semibold text-white">Próximas Fechas</h2>
              <button onclick="navigate('/calendario')" class="text-xs text-neutral-400 hover:text-white">Calendario →</button>
            </div>
            <div class="space-y-2.5">
              ${alertas30.map(a => `
                <div class="flex items-center justify-between gap-2 py-2 border-b border-white/[0.05]">
                  <div>
                    <div class="text-sm text-white font-medium">${a.titulo}</div>
                    <div class="font-mono-tech text-[11px] text-neutral-500">${formatDateAR(a.fecha)}</div>
                  </div>
                  <span class="font-mono-tech text-[11px] font-semibold text-rose-400 bg-rose-500/10 px-2.5 py-0.5 rounded-full">
                    En ${a.diasRestantes} d
                  </span>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      </section>

      <!-- ANALÍTICA LIMPIA -->
      <section class="grid grid-cols-1 lg:grid-cols-3 gap-6 pt-4 animate-reveal delay-3 mobile-stack">
        <div class="sx-surface p-5">
          <div class="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-neutral-400 mb-3">Cumplimiento 30 días</div>
          <div class="h-44"><canvas id="chart-cumplimiento-30"></canvas></div>
        </div>
        <div class="sx-surface p-5">
          <div class="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-neutral-400 mb-3">Estados del mes</div>
          <div class="h-44"><canvas id="chart-estados-mes"></canvas></div>
        </div>
        <div class="sx-surface p-5">
          <div class="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-neutral-400 mb-3">Ánimo vs. Cumplimiento</div>
          <div class="h-44"><canvas id="chart-animo-vs"></canvas></div>
        </div>
      </section>
    </div>
  `;
}

function renderPlanificacionListScreen() {
  const grupos = {};
  SIGTH_DATA.planificaciones.forEach(p => {
    if (!grupos[p.mesNombre]) grupos[p.mesNombre] = [];
    grupos[p.mesNombre].push(p);
  });

  return `
    <div class="space-y-10 max-w-6xl mx-auto animate-reveal">
      <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div class="font-mono-tech text-[10px] uppercase tracking-[0.2em] text-neutral-500">PLANIFICACIÓN</div>
          <h1 class="font-display text-4xl sm:text-5xl font-bold uppercase text-white mt-1">Historial Semanal</h1>
          <p class="text-xs sm:text-sm text-neutral-400 mt-1">Armá tus semanas a mano con tareas y hábitos, o subiendo tu cronograma laboral en PDF.</p>
        </div>
        <div class="flex flex-wrap items-center gap-2.5">
          <button onclick="openNewPlanModal()" class="sx-btn">
            <i data-lucide="plus" class="w-3.5 h-3.5"></i> Nueva semana manual
          </button>
          <button onclick="navigate('/planificacion/importar-pdf')" class="sx-btn-solid">
            <i data-lucide="file-up" class="w-3.5 h-3.5"></i> Importar PDF
          </button>
        </div>
      </div>

      ${Object.entries(grupos).map(([mes, items]) => `
        <div class="space-y-4">
          <h2 class="font-display text-2xl uppercase font-semibold text-white/90">${mes}</h2>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mobile-stack">
            ${items.map(p => {
              const animo = ANIMO_META[p.animoPredominante] || ANIMO_META.neutral;
              const isBorrador = p.estado === 'borrador';
              return `
                <div class="sx-surface sx-surface-hover p-6 flex flex-col justify-between gap-5">
                  <div class="space-y-2 cursor-pointer" onclick="navigate('${isBorrador ? '/planificacion/importar-pdf' : '/planificacion/' + p.id}')">
                    <div class="flex items-center justify-between gap-2">
                      <span class="font-mono-tech text-[10px] uppercase tracking-wider px-2.5 py-0.5 rounded-full ${isBorrador ? 'bg-amber-500/15 text-amber-300' : 'bg-emerald-500/15 text-emerald-400'}">
                        ${isBorrador ? 'Borrador' : 'Aceptada'}
                      </span>
                      <span class="font-mono-tech text-[11px] text-neutral-500">${p.horasLaborales} h lab.</span>
                    </div>
                    <h3 class="font-display text-2xl uppercase font-semibold text-white">${p.titulo}</h3>
                    <p class="text-xs text-neutral-400 leading-relaxed">${p.observaciones}</p>
                  </div>
                  <div class="flex items-center justify-between gap-2 pt-3 border-t border-white/[0.06] font-mono-tech text-xs">
                    <div class="flex items-center gap-3">
                      ${!isBorrador ? `<span class="text-emerald-400 font-semibold">${p.cumplimientoPct}%</span>` : ''}
                      <span class="text-neutral-400">Ánimo: ${animo.label}</span>
                    </div>
                    <div class="flex items-center gap-1.5">
                      <button onclick="openEditPlanModal(${p.id})" class="px-2.5 py-1 rounded-full bg-white/[0.06] hover:bg-white hover:text-black text-neutral-300 text-[10px] uppercase transition">Editar</button>
                      <button onclick="confirmDeletePlan(${p.id})" class="px-2.5 py-1 rounded-full bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-white text-[10px] uppercase transition">Eliminar</button>
                      <button onclick="navigate('${isBorrador ? '/planificacion/importar-pdf' : '/planificacion/' + p.id}')" class="px-2.5 py-1 rounded-full bg-white text-black text-[10px] uppercase font-semibold">Abrir →</button>
                    </div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `).join('')}
    </div>
  `;
}

function renderImportarPdfScreen() {
  const draft = SIGTH_DATA.pdfImportDraft;
  return `
    <div class="space-y-8 max-w-7xl mx-auto animate-reveal">
      <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <button onclick="navigate('/planificacion')" class="text-xs text-neutral-500 hover:text-white mb-2 inline-block">← Historial</button>
          <h1 class="font-display text-4xl uppercase font-bold text-white">Importar Horarios PDF</h1>
          <p class="text-xs sm:text-sm text-neutral-400 mt-1">Validá los bloques detectados y sumá actividades, tareas o hábitos en cualquier día.</p>
        </div>
        <div class="flex items-center gap-2.5">
          <button onclick="simulatePdfUpload()" class="sx-btn-ghost"><i data-lucide="upload" class="w-3.5 h-3.5"></i> Cambiar PDF</button>
          <button onclick="confirmAcceptPlanificacion()" class="sx-btn-solid">Aceptar semana <i data-lucide="check" class="w-3.5 h-3.5"></i></button>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-3 text-xs font-mono-tech text-neutral-400 pb-4 border-b border-white/[0.08]">
        <span class="text-white">${draft.archivoNombre}</span>
        <span class="text-white/20">·</span>
        <span>Titular: <strong class="text-neutral-200">${draft.nombreReconocido}</strong></span>
        <span class="text-white/20">·</span>
        <span class="text-amber-400">2 bloques requieren revisión</span>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 mobile-stack">
        <!-- Izquierda: Resumen detectado -->
        <div class="lg:col-span-5 space-y-3">
          <h2 class="font-display text-xl uppercase font-semibold text-white">Lectura del PDF</h2>
          <div class="space-y-2">
            ${draft.bloques.map(b => {
              const lowConf = b.confianza < 0.8;
              return `
                <div class="p-4 rounded-xl transition ${lowConf ? 'bg-amber-500/10 border border-amber-500/30' : 'bg-white/[0.025]'}">
                  <div class="flex items-center justify-between">
                    <span class="text-xs font-semibold text-white">${b.dia}</span>
                    <span class="font-mono-tech text-[10px] ${lowConf ? 'text-amber-400' : 'text-emerald-400'}">${Math.round(b.confianza * 100)}%</span>
                  </div>
                  <div class="font-mono-tech text-xs text-neutral-300 mt-1">${b.horaInicio} – ${b.horaFin}</div>
                  <div class="text-xs text-neutral-400 mt-0.5">${b.descripcion}</div>
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <!-- Derecha: 7 días editables -->
        <div class="lg:col-span-7 space-y-3">
          <h2 class="font-display text-xl uppercase font-semibold text-white">Borrador Semanal Editable</h2>
          <div class="space-y-2.5">
            ${draft.bloques.map(b => {
              const tareasDia = SIGTH_DATA.tareas.filter(t => t.fecha === b.fecha && t.activo);
              return `
                <div class="sx-surface p-4 space-y-3">
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <span class="text-sm font-semibold text-white">${b.dia}</span>
                    <div class="flex items-center gap-2 flex-wrap">
                      <input type="time" value="${b.horaInicio}" class="sx-input text-xs px-2.5 py-1 font-mono-tech" />
                      <span class="text-neutral-500 text-xs">–</span>
                      <input type="time" value="${b.horaFin}" class="sx-input text-xs px-2.5 py-1 font-mono-tech" />
                      <button onclick="openAddPlanActivityModal('${b.fecha}', '${b.dia}')" class="sx-btn-ghost py-1 px-3 text-[10px]">
                        + Actividad
                      </button>
                    </div>
                  </div>
                  <div class="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span class="px-2.5 py-1 rounded-full bg-white/[0.06] text-neutral-300">${b.descripcion}</span>
                    ${tareasDia.map(td => `
                      <span class="px-2.5 py-1 rounded-full ${td.habitoId ? 'bg-emerald-500/15 text-emerald-300' : 'bg-white/15 text-white'}">
                        ${td.titulo} · ${td.horaInicio || '--:--'}
                      </span>
                    `).join('')}
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderPlanificacionDetailScreen() {
  const plan = SIGTH_DATA.planificaciones[0];
  const dias = [
    { short: 'Lun', num: '30', label: 'Lunes 30/11', fecha: '2026-11-30' },
    { short: 'Mar', num: '01', label: 'Martes 01/12', fecha: '2026-12-01' },
    { short: 'Mié', num: '02', label: 'Miércoles 02/12', fecha: '2026-12-02' },
    { short: 'Jue', num: '03', label: 'Jueves 03/12', fecha: '2026-12-03' },
    { short: 'Vie', num: '04', label: 'Viernes 04/12', fecha: '2026-12-04' },
    { short: 'Sáb', num: '05', label: 'Sábado 05/12', fecha: '2026-12-05' },
    { short: 'Dom', num: '06', label: 'Domingo 06/12', fecha: '2026-12-06' },
  ];
  const selFecha = window.APP_STATE.selectedPlanDate || '2026-11-30';
  const showAll = window.APP_STATE.planShowAllDays;
  const visibleDias = showAll ? dias : dias.filter(d => d.fecha === selFecha);

  return `
    <div class="space-y-8 max-w-6xl mx-auto animate-reveal">
      <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <button onclick="navigate('/planificacion')" class="text-xs text-neutral-500 hover:text-white mb-2 inline-block">← Historial semanal</button>
          <h1 class="font-display text-4xl uppercase font-bold text-white">${plan.titulo}</h1>
          <p class="text-xs sm:text-sm text-neutral-400 mt-1">Elegí un día para enfocarte o activá la vista completa de los 7 días.</p>
        </div>
        <div class="flex items-center gap-2">
          <button onclick="window.APP_STATE.planShowAllDays = !window.APP_STATE.planShowAllDays; renderCurrentScreen();" class="sx-btn-ghost">
            ${showAll ? 'Enfocar 1 día' : 'Ver 7 días'}
          </button>
          <button onclick="showToast('Descargando planificacion-semana-2026-11-30.pdf...', 'success')" class="sx-btn">
            <i data-lucide="file-down" class="w-3.5 h-3.5"></i> PDF
          </button>
        </div>
      </div>

      <!-- Selector dinámico horizontal de días (elimina 7 cajas pesadas apiladas) -->
      <div class="flex items-center gap-2 overflow-x-auto pb-1">
        ${dias.map(d => {
          const active = !showAll && selFecha === d.fecha;
          const count = SIGTH_DATA.tareas.filter(t => t.fecha === d.fecha && t.activo).length;
          return `
            <button onclick="window.APP_STATE.planShowAllDays=false; window.APP_STATE.selectedPlanDate='${d.fecha}'; renderCurrentScreen();"
              class="flex-1 min-w-[78px] py-3 px-3 rounded-2xl text-center transition ${active ? 'bg-white text-black shadow-lg shadow-white/15' : 'bg-white/[0.04] text-neutral-300 hover:bg-white/[0.09]'}">
              <div class="font-mono-tech text-[10px] uppercase ${active ? 'text-black/60' : 'text-neutral-500'}">${d.short}</div>
              <div class="font-display text-2xl font-bold leading-tight">${d.num}</div>
              <div class="font-mono-tech text-[10px] mt-0.5 ${active ? 'text-black/70' : 'text-neutral-500'}">${count} act.</div>
            </button>
          `;
        }).join('')}
      </div>

      <!-- Aviso sutil de solapamiento -->
      ${(showAll || selFecha === '2026-11-30') ? `
        <div class="px-4 py-3 rounded-xl bg-amber-500/10 text-amber-300 text-xs flex items-center gap-2.5">
          <i data-lucide="alert-triangle" class="w-4 h-4 shrink-0"></i>
          <span><strong>Solapamiento el Lun 30/11:</strong> «Preparar presentación trimestral» (14:00–16:00) coincide con tu Turno Tarde (14:00–17:30).</span>
        </div>
      ` : ''}

      <!-- Contenido del día seleccionado (o los 7) -->
      <div class="space-y-8">
        ${visibleDias.map(d => {
          const bloques = SIGTH_DATA.bloquesSemana1.filter(b => b.fecha === d.fecha);
          const tareas = SIGTH_DATA.tareas.filter(t => t.fecha === d.fecha && t.activo);
          const animoDia = SIGTH_DATA.animoPorFecha[d.fecha] || { animo: 'neutral', nota: '' };
          return `
            <div class="space-y-5 animate-reveal">
              <div class="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/[0.08]">
                <div class="flex items-center gap-3">
                  <h2 class="font-display text-2xl uppercase font-semibold text-white">${d.label}</h2>
                  ${d.fecha === TODAY_ISO ? `<span class="font-mono-tech text-[10px] uppercase px-2.5 py-0.5 rounded-full bg-white text-black font-bold">Hoy</span>` : ''}
                </div>
                <div class="flex items-center gap-2 flex-wrap">
                  <button onclick="openAddPlanActivityModal('${d.fecha}', '${d.label}')" class="sx-btn-solid py-1.5 px-4 text-[10px]">
                    + Actividad / Tarea / Hábito
                  </button>
                  <button onclick="openBlockModal('${d.fecha}', '${d.label}')" class="sx-btn-ghost py-1.5 px-3 text-[10px]">
                    + Horario laboral
                  </button>
                  <select onchange="setAnimo('${d.fecha}', this.value)" class="sx-input text-xs px-3 py-1.5 font-mono-tech">
                    ${Object.entries(ANIMO_META).map(([k, m]) => `<option value="${k}" ${animoDia.animo === k ? 'selected' : ''}>Ánimo: ${m.label}</option>`).join('')}
                  </select>
                </div>
              </div>

              ${bloques.length ? `
                <div class="flex flex-wrap gap-2">
                  ${bloques.map(b => `
                    <div class="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/[0.05] font-mono-tech text-[11px] text-neutral-300">
                      <span class="text-white font-semibold">${b.horaInicio}–${b.horaFin}</span>
                      <span class="text-white/25">·</span>
                      <span>${b.descripcion}</span>
                      <button onclick="openBlockModal('${d.fecha}', '${d.label}', ${b.id})" title="Editar horario" class="text-neutral-400 hover:text-white ml-1"><i data-lucide="pencil" class="w-3 h-3"></i></button>
                      <button onclick="deleteWorkBlock(${b.id})" title="Eliminar horario" class="text-neutral-500 hover:text-rose-400"><i data-lucide="x" class="w-3 h-3"></i></button>
                    </div>
                  `).join('')}
                </div>
              ` : ''}

              ${tareas.length ? `
                <div>
                  ${tareas.map(t => {
                    const st = ESTADO_META[t.estado];
                    return `
                      <div class="sx-row py-3.5 px-2 rounded-lg flex items-center justify-between gap-3">
                        <div class="flex items-center gap-3 min-w-0">
                          <span class="w-2.5 h-2.5 rounded-full ${st.dot} shrink-0"></span>
                          <span class="text-sm text-white truncate">${t.titulo}</span>
                          <span class="font-mono-tech text-[11px] text-neutral-500 shrink-0">${t.horaInicio || ''} · ${formatDuration(t.duracionMinutos)}</span>
                          ${t.habitoId ? `<span class="font-mono-tech text-[9px] uppercase px-2 py-0.5 rounded-full bg-white/[0.06] text-neutral-300">Hábito</span>` : ''}
                        </div>
                        <div class="flex items-center gap-1.5 shrink-0">
                          <button onclick="setTaskStatus(${t.id}, 'completada')" title="Completada" class="w-7 h-7 rounded-full text-xs transition ${t.estado === 'completada' ? 'bg-emerald-500 text-black font-bold' : 'bg-white/[0.05] text-emerald-400 hover:bg-emerald-500/20'}">✓</button>
                          <button onclick="setTaskStatus(${t.id}, 'a_medias')" title="A medias" class="w-7 h-7 rounded-full text-xs transition ${t.estado === 'a_medias' ? 'bg-amber-500 text-black font-bold' : 'bg-white/[0.05] text-amber-400 hover:bg-amber-500/20'}">~</button>
                          <button onclick="setTaskStatus(${t.id}, 'incompleta')" title="Incompleta" class="w-7 h-7 rounded-full text-xs transition ${t.estado === 'incompleta' ? 'bg-rose-500 text-black font-bold' : 'bg-white/[0.05] text-rose-400 hover:bg-rose-500/20'}">✕</button>
                          <button onclick="openEditTaskModal(${t.id})" title="Editar actividad" class="w-7 h-7 rounded-full bg-white/[0.05] hover:bg-white hover:text-black text-neutral-300 flex items-center justify-center transition"><i data-lucide="pencil" class="w-3 h-3"></i></button>
                          <button onclick="confirmDeleteTask(${t.id})" title="Eliminar actividad" class="w-7 h-7 rounded-full bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-white flex items-center justify-center transition"><i data-lucide="trash-2" class="w-3 h-3"></i></button>
                        </div>
                      </div>
                    `;
                  }).join('')}
                </div>
              ` : `
                <div class="py-10 text-center space-y-3">
                  <p class="text-sm text-neutral-500">Todavía no hay actividades cargadas para este día.</p>
                  <button onclick="openAddPlanActivityModal('${d.fecha}', '${d.label}')" class="sx-btn">Agregar actividad, tarea o hábito</button>
                </div>
              `}
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;
}
