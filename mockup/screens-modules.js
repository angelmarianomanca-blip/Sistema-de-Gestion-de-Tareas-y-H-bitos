// ============================================================================
// SIGTH — Módulos Principales (Listas Abiertas, Fluidas, Sin Cuadros Pesados)
// 6. /tareas  7. /tareas/[id]  8. /habitos  9. /habitos/logrados
// 10. /calendario  11. /usuarios  12. /perfil
// ============================================================================

function renderTareasScreen() {
  const filterText = (window.APP_STATE.taskSearch || '').toLowerCase();
  const filterTipo = window.APP_STATE.taskFilter || 'todas';

  const tareasFiltradas = SIGTH_DATA.tareas.filter(t => {
    if (!t.activo) return false;
    if (filterText && !t.titulo.toLowerCase().includes(filterText)) return false;
    if (filterTipo === 'habitos' && !t.habitoId) return false;
    if (filterTipo === 'dependencias' && !t.tareaPadreId && !SIGTH_DATA.tareas.some(h => h.tareaPadreId === t.id)) return false;
    return true;
  });

  return `
    <div class="space-y-8 max-w-6xl mx-auto animate-reveal">
      <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div class="font-mono-tech text-[10px] uppercase tracking-[0.2em] text-neutral-500">EJECUCIÓN</div>
          <h1 class="font-display text-4xl sm:text-5xl font-bold uppercase text-white mt-1">Tareas y Dependencias</h1>
          <p class="text-xs sm:text-sm text-neutral-400 mt-1">Desplegá cualquier tarea padre para ver su cadena. Cada hija aparece también en su fecha destino.</p>
        </div>
        <button onclick="openNewTaskModal()" class="sx-btn-solid">
          <i data-lucide="plus" class="w-3.5 h-3.5"></i> Nueva tarea
        </button>
      </div>

      <!-- Barra de búsqueda y pills flotantes -->
      <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pb-4 border-b border-white/[0.08]">
        <div class="relative flex-1">
          <i data-lucide="search" class="w-4 h-4 text-neutral-500 absolute left-3.5 top-2.5"></i>
          <input type="text" placeholder="Buscar tarea..." value="${window.APP_STATE.taskSearch || ''}"
            oninput="window.APP_STATE.taskSearch = this.value; renderCurrentScreen();"
            class="sx-input w-full pl-10 pr-4 py-2 text-xs sm:text-sm rounded-full" />
        </div>
        <div class="flex items-center gap-1.5 flex-wrap">
          ${[
            ['todas', 'Todas'],
            ['dependencias', 'Dependencias'],
            ['habitos', 'Hábitos'],
          ].map(([k, lbl]) => `
            <button onclick="window.APP_STATE.taskFilter = '${k}'; renderCurrentScreen();"
              class="px-3.5 py-2 rounded-full text-xs font-medium transition ${filterTipo === k ? 'bg-white text-black' : 'bg-white/[0.05] text-neutral-400 hover:text-white'}">
              ${lbl}
            </button>
          `).join('')}
        </div>
      </div>

      <!-- Lista abierta sin cajas rodeando cada ítem -->
      <div>
        ${tareasFiltradas.map(t => {
          const hijas = SIGTH_DATA.tareas.filter(h => h.tareaPadreId === t.id && h.activo);
          const padre = t.tareaPadreId ? SIGTH_DATA.tareas.find(p => p.id === t.tareaPadreId) : null;
          const expanded = window.APP_STATE.expandedTaskIds.includes(t.id);
          const st = ESTADO_META[t.estado];
          const esf = ESFUERZO_META[t.tipoEsfuerzo];
          const desfasePadre = padre && padre.estado === 'incompleta';

          return `
            <div class="sx-row py-4 px-2 rounded-xl">
              <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div class="flex items-start gap-3.5 min-w-0">
                  <button onclick="cycleTaskStatus(${t.id})" class="mt-1 w-4 h-4 rounded-full ${st.bg} shrink-0 transition-transform hover:scale-125"></button>
                  <div class="min-w-0 space-y-1">
                    <div class="flex flex-wrap items-center gap-2">
                      <button onclick="navigate('/tareas/${t.id}')" class="text-sm sm:text-base font-medium text-white hover:underline underline-offset-4 text-left">
                        ${t.titulo}
                      </button>
                      ${t.habitoId ? `<span class="font-mono-tech text-[9px] uppercase px-2 py-0.5 rounded-full bg-white/[0.07] text-neutral-300">Hábito</span>` : ''}
                      ${padre ? `<span class="text-[11px] text-neutral-400">↳ de ${padre.titulo}</span>` : ''}
                    </div>
                    <div class="flex flex-wrap items-center gap-3 font-mono-tech text-[11px] text-neutral-500">
                      <span class="text-neutral-300">${formatDateAR(t.fecha)} · ${t.horaInicio || '--:--'}</span>
                      <span>${formatDuration(t.duracionMinutos)}</span>
                      <span>${esf.label}</span>
                      <span>Pausa ${t.descansoRecomendadoMin}m</span>
                    </div>
                    ${desfasePadre ? `
                      <div class="mt-1 inline-flex items-center gap-1.5 text-[11px] text-rose-400">
                        <i data-lucide="alert-circle" class="w-3.5 h-3.5"></i>
                        La tarea padre está incompleta — conviene revisar esta fecha.
                      </div>
                    ` : ''}
                  </div>
                </div>

                <div class="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                  ${hijas.length > 0 ? `
                    <button onclick="toggleTaskExpand(${t.id})" class="sx-btn-ghost py-1.5 px-3 text-[10px]">
                      <i data-lucide="${expanded ? 'chevron-up' : 'git-branch'}" class="w-3.5 h-3.5"></i>
                      ${hijas.length}
                    </button>
                  ` : ''}
                  <button onclick="openEditTaskModal(${t.id})" class="px-2.5 py-1 rounded-full bg-white/[0.06] hover:bg-white hover:text-black text-neutral-300 text-[11px] transition">Editar</button>
                  <button onclick="confirmDeleteTask(${t.id})" class="px-2.5 py-1 rounded-full bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-white text-[11px] transition">Eliminar</button>
                  <button onclick="navigate('/tareas/${t.id}')" class="text-xs text-neutral-400 hover:text-white px-2">Ver →</button>
                </div>
              </div>

              ${expanded ? `
                <div class="mt-3 ml-7 pl-4 border-l border-white/15 space-y-2 animate-reveal">
                  <div class="flex items-center justify-between">
                    <span class="font-mono-tech text-[10px] uppercase tracking-wider text-neutral-500">Dependientes</span>
                    <button onclick="openNewTaskModal(${t.id})" class="text-xs text-white/80 hover:text-white">+ Agregar dependiente</button>
                  </div>
                  ${hijas.map(h => {
                    const hst = ESTADO_META[h.estado];
                    return `
                      <div class="flex items-center justify-between gap-2 py-2 px-3 rounded-lg bg-white/[0.03] hover:bg-white/[0.06] transition">
                        <div>
                          <button onclick="navigate('/tareas/${h.id}')" class="text-xs font-medium text-white hover:underline">${h.titulo}</button>
                          <div class="font-mono-tech text-[10px] text-neutral-500">${formatDateAR(h.fecha)} · ${h.horaInicio || '--:--'}</div>
                        </div>
                        <span class="font-mono-tech text-[10px] uppercase px-2.5 py-0.5 rounded-full border ${hst.soft}">${hst.label}</span>
                      </div>
                    `;
                  }).join('')}
                </div>
              ` : ''}
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;
}

function renderTareaDetailScreen(taskId) {
  const t = SIGTH_DATA.tareas.find(x => x.id === Number(taskId)) || SIGTH_DATA.tareas[0];
  const padre = t.tareaPadreId ? SIGTH_DATA.tareas.find(x => x.id === t.tareaPadreId) : null;
  const hijas = SIGTH_DATA.tareas.filter(x => x.tareaPadreId === t.id && x.activo);
  const st = ESTADO_META[t.estado];
  const esf = ESFUERZO_META[t.tipoEsfuerzo];

  return `
    <div class="space-y-8 max-w-4xl mx-auto animate-reveal">
      <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-white/[0.08]">
        <div>
          <button onclick="navigate('/tareas')" class="text-xs text-neutral-500 hover:text-white mb-2 inline-block">← Volver a Tareas</button>
          <h1 class="font-display text-4xl uppercase font-bold text-white">${t.titulo}</h1>
        </div>
        <div class="flex items-center gap-2 flex-wrap">
          <button onclick="cycleTaskStatus(${t.id})" class="font-mono-tech text-[11px] uppercase px-4 py-1.5 rounded-full border ${st.soft}">
            ${st.label}
          </button>
          <button onclick="openEditTaskModal(${t.id})" class="sx-btn-ghost py-1.5">Editar</button>
          <button onclick="confirmDeleteTask(${t.id}, true)" class="px-3.5 py-1.5 rounded-full bg-rose-500/15 hover:bg-rose-500 text-rose-400 hover:text-white text-[11px] font-semibold uppercase tracking-wider transition">Eliminar</button>
        </div>
      </div>

      <p class="text-sm sm:text-base text-neutral-300 leading-relaxed">${t.descripcion}</p>

      <div class="grid grid-cols-2 sm:grid-cols-4 gap-6 py-5 border-y border-white/[0.08]">
        <div><div class="font-mono-tech text-[10px] uppercase text-neutral-500">Fecha</div><div class="text-sm font-medium text-white mt-1">${formatDateAR(t.fecha)} · ${t.horaInicio || '--:--'}</div></div>
        <div><div class="font-mono-tech text-[10px] uppercase text-neutral-500">Duración</div><div class="text-sm font-medium text-white mt-1">${formatDuration(t.duracionMinutos)}</div></div>
        <div><div class="font-mono-tech text-[10px] uppercase text-neutral-500">Esfuerzo</div><div class="text-sm font-medium text-white mt-1">${esf.label} · ${t.intensidad}</div></div>
        <div><div class="font-mono-tech text-[10px] uppercase text-neutral-500">Pausa recomendada</div><div class="text-sm font-semibold text-emerald-400 mt-1">${t.descansoRecomendadoMin} min</div></div>
      </div>

      <div class="sx-surface p-5 flex items-center gap-3 text-xs text-neutral-300">
        <i data-lucide="coffee" class="w-4 h-4 text-neutral-400 shrink-0"></i>
        <span>${t.sugerenciaDescanso}</span>
      </div>

      <div class="space-y-4">
        <div class="flex items-center justify-between">
          <h2 class="font-display text-2xl uppercase font-semibold text-white">Cadena de Dependencias</h2>
          <button onclick="openNewTaskModal(${t.id})" class="sx-btn py-1.5 px-4 text-[10px]">+ Agregar dependiente</button>
        </div>

        ${padre ? `
          <div class="py-3 px-4 rounded-xl bg-white/[0.04] flex items-center justify-between">
            <div>
              <span class="font-mono-tech text-[10px] uppercase text-neutral-500 block">Depende de</span>
              <button onclick="navigate('/tareas/${padre.id}')" class="text-sm font-semibold text-white hover:underline">${padre.titulo}</button>
            </div>
            <span class="font-mono-tech text-[10px] uppercase px-2.5 py-0.5 rounded-full border ${ESTADO_META[padre.estado].soft}">${ESTADO_META[padre.estado].label}</span>
          </div>
        ` : ''}

        <div class="space-y-2">
          ${hijas.length ? hijas.map(h => `
            <div class="sx-row py-3 px-2 flex items-center justify-between">
              <div>
                <button onclick="navigate('/tareas/${h.id}')" class="text-sm font-medium text-white hover:underline">${h.titulo}</button>
                <div class="font-mono-tech text-[11px] text-neutral-500">Agenda destino: ${formatDateAR(h.fecha)}</div>
              </div>
              <span class="font-mono-tech text-[10px] uppercase px-2.5 py-0.5 rounded-full border ${ESTADO_META[h.estado].soft}">${ESTADO_META[h.estado].label}</span>
            </div>
          `).join('') : `<p class="text-xs text-neutral-500">Sin tareas dependientes todavía.</p>`}
        </div>
      </div>
    </div>
  `;
}

function renderHabitosScreen() {
  const daysInMonth = 30;
  const mobileWeekMode = window.APP_STATE.habitViewMode === 'semana';
  const visibleDays = mobileWeekMode ? [24, 25, 26, 27, 28, 29, 30] : Array.from({ length: daysInMonth }, (_, i) => i + 1);

  return `
    <div class="space-y-8 max-w-7xl mx-auto animate-reveal">
      <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div class="font-mono-tech text-[10px] uppercase tracking-[0.2em] text-neutral-500">HÁBITOS // NOVIEMBRE 2026</div>
          <h1 class="font-display text-4xl sm:text-5xl font-bold uppercase text-white mt-1">Control de Hábitos</h1>
          <p class="text-xs sm:text-sm text-neutral-400 mt-1">Tocá cualquier punto para registrar el día. El día 30 sincroniza en vivo con Tareas.</p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <button onclick="navigate('/habitos/logrados')" class="sx-btn-ghost text-gold-300">Logrados (${SIGTH_DATA.habitosLogrados.length})</button>
          <button onclick="showToast('Descargando reporte-habitos-2026-11.pdf...', 'success')" class="sx-btn-ghost">PDF</button>
          <button onclick="openNewHabitModal()" class="sx-btn-solid">+ Nuevo hábito</button>
        </div>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/[0.08]">
        <div class="flex flex-wrap items-center gap-4 font-mono-tech text-[10px] uppercase text-neutral-400">
          <span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-full bg-emerald-400"></span> Completada</span>
          <span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-full bg-amber-400"></span> A medias</span>
          <span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-full bg-rose-500"></span> Incompleta</span>
          <span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-full bg-white/15"></span> Sin registro</span>
        </div>
        <div class="flex items-center bg-white/[0.05] rounded-full p-0.5">
          <button onclick="window.APP_STATE.habitViewMode='mes'; renderCurrentScreen();" class="px-3 py-1 rounded-full font-mono-tech text-[10px] uppercase transition ${!mobileWeekMode ? 'bg-white text-black font-semibold' : 'text-neutral-400'}">Mes</button>
          <button onclick="window.APP_STATE.habitViewMode='semana'; renderCurrentScreen();" class="px-3 py-1 rounded-full font-mono-tech text-[10px] uppercase transition ${mobileWeekMode ? 'bg-white text-black font-semibold' : 'text-neutral-400'}">Semana</button>
        </div>
      </div>

      <!-- Matriz abierta y fluida -->
      <div class="overflow-x-auto pb-2">
        <table class="w-full border-collapse text-left">
          <thead>
            <tr class="font-mono-tech text-[10px] text-neutral-500">
              <th class="sticky left-0 z-20 bg-[#050608] pr-4 py-3 uppercase min-w-[195px]">Hábito</th>
              ${visibleDays.map(d => `
                <th class="px-0.5 py-2 text-center min-w-[26px] ${d === 30 ? 'text-white font-bold' : ''}">${String(d).padStart(2, '0')}</th>
              `).join('')}
              <th class="pl-4 py-2 text-right uppercase min-w-[100px]">Meta</th>
            </tr>
          </thead>
          <tbody>
            ${SIGTH_DATA.habitos.map(h => {
              const registros = Object.values(h.registrosMes);
              const cumplidos = registros.filter(r => r === 'completada' || r === 'a_medias').length;
              const pct = Math.min(100, Math.round((cumplidos / h.duracionObjetivoDias) * 100));
              const puedeGraduar = pct >= 80;
              return `
                <tr class="sx-row">
                  <td class="sticky left-0 z-10 bg-[#050608] pr-4 py-4">
                    <div class="text-sm font-medium text-white">${h.nombre}</div>
                    <div class="mt-1.5 flex items-center gap-2">
                      <div class="flex-1 h-1 bg-white/[0.08] rounded-full overflow-hidden">
                        <div class="h-full ${puedeGraduar ? 'bg-gold-400' : 'bg-white'} rounded-full transition-all duration-500" style="width:${pct}%"></div>
                      </div>
                      <span class="font-mono-tech text-[10px] ${puedeGraduar ? 'text-gold-300' : 'text-neutral-500'}">${pct}%</span>
                    </div>
                  </td>
                  ${visibleDays.map(d => {
                    const st = h.registrosMes[d] || 'pendiente';
                    const cellBg = st === 'completada' ? 'bg-emerald-400' : st === 'a_medias' ? 'bg-amber-400' : st === 'incompleta' ? 'bg-rose-500' : 'bg-white/[0.12]';
                    return `
                      <td class="px-0.5 py-2 text-center">
                        <button onclick="cycleHabitDay(${h.id}, ${d})" title="${h.nombre} — Día ${d}/11 (${ESTADO_META[st].label})"
                          class="habit-dot w-3.5 h-3.5 rounded-full ${cellBg} inline-block align-middle cursor-pointer"></button>
                      </td>
                    `;
                  }).join('')}
                  <td class="pl-4 py-2 text-right">
                    <div class="inline-flex items-center gap-1.5">
                      <button onclick="openGraduateHabitModal(${h.id})"
                        class="px-2.5 py-1 rounded-full font-mono-tech text-[10px] uppercase transition ${puedeGraduar ? 'bg-gold-400 text-black font-semibold hover:bg-gold-300' : 'bg-white/[0.05] text-neutral-400 hover:text-white'}">
                        ${puedeGraduar ? 'Graduar' : 'Meta'}
                      </button>
                      <button onclick="openEditHabitModal(${h.id})" title="Editar hábito" class="p-1.5 rounded-full bg-white/[0.05] hover:bg-white hover:text-black text-neutral-300 transition"><i data-lucide="pencil" class="w-3 h-3"></i></button>
                      <button onclick="confirmDeleteHabit(${h.id})" title="Eliminar hábito" class="p-1.5 rounded-full bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-white transition"><i data-lucide="trash-2" class="w-3 h-3"></i></button>
                    </div>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function renderHabitosLogradosScreen() {
  return `
    <div class="space-y-8 max-w-6xl mx-auto animate-reveal">
      <div>
        <button onclick="navigate('/habitos')" class="text-xs text-neutral-500 hover:text-white mb-2 inline-block">← Hábitos activos</button>
        <h1 class="font-display text-4xl sm:text-5xl font-bold uppercase text-gold-300">Hábitos Logrados</h1>
        <p class="text-xs sm:text-sm text-neutral-400 mt-1">Tu recorrido consolidado de constancia personal.</p>
      </div>

      <div class="grid grid-cols-3 gap-6 py-4 border-y border-white/[0.08] mobile-stack">
        <div><div class="font-mono-tech text-[10px] uppercase text-neutral-500">Logrados</div><div class="font-display text-4xl font-bold text-gold-300 mt-1">${SIGTH_DATA.habitosLogrados.length}</div></div>
        <div><div class="font-mono-tech text-[10px] uppercase text-neutral-500">Días acumulados</div><div class="font-display text-4xl font-bold text-white mt-1">${SIGTH_DATA.habitosLogrados.reduce((a, b) => a + b.diasCumplidos, 0)}</div></div>
        <div><div class="font-mono-tech text-[10px] uppercase text-neutral-500">Éxito promedio</div><div class="font-display text-4xl font-bold text-emerald-400 mt-1">${Math.round(SIGTH_DATA.habitosLogrados.reduce((a, b) => a + b.porcentajeLogro, 0) / SIGTH_DATA.habitosLogrados.length)}%</div></div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-3 gap-5 mobile-stack">
        ${SIGTH_DATA.habitosLogrados.map(h => `
          <div class="sx-surface sx-surface-hover p-6 flex flex-col justify-between gap-5">
            <div>
              <div class="font-mono-tech text-[10px] uppercase text-gold-400">Graduado · ${h.fechaLogro}</div>
              <h3 class="font-display text-2xl uppercase font-semibold text-white mt-2">${h.nombre}</h3>
              <p class="text-xs text-neutral-400 mt-2 leading-relaxed">${h.descripcion}</p>
            </div>
            <div class="pt-4 border-t border-white/[0.06] flex items-center justify-between font-mono-tech text-xs">
              <div class="flex items-center gap-3">
                <span class="text-emerald-400 font-semibold">${h.porcentajeLogro}%</span>
                <span class="text-neutral-500">${h.diasCumplidos}/${h.duracionObjetivoDias}d</span>
              </div>
              <div class="flex items-center gap-1.5">
                <button onclick="openEditLogradoModal(${h.id})" class="px-2.5 py-1 rounded-full bg-white/[0.06] hover:bg-white hover:text-black text-neutral-300 text-[10px] uppercase transition">Editar</button>
                <button onclick="confirmDeleteLogrado(${h.id})" class="px-2.5 py-1 rounded-full bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-white text-[10px] uppercase transition">Eliminar</button>
              </div>
            </div>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

function renderCalendarioScreen() {
  const layers = window.APP_STATE.calendarLayers;
  const selDay = window.APP_STATE.selectedCalDay || 18;
  const days = Array.from({ length: 31 }, (_, i) => i + 1);
  const fechasDic = SIGTH_DATA.fechasImportantes.filter(f => f.fecha.startsWith('2026-12'));

  return `
    <div class="space-y-8 max-w-7xl mx-auto animate-reveal">
      <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div class="font-mono-tech text-[10px] uppercase tracking-[0.2em] text-neutral-500">CALENDARIO</div>
          <h1 class="font-display text-4xl sm:text-5xl font-bold uppercase text-white mt-1">Diciembre 2026</h1>
        </div>
        <button onclick="openNewDateModal()" class="sx-btn-solid">+ Fecha importante</button>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        ${[
          ['fechas', 'Fechas clave', 'bg-rose-500'],
          ['laboral', 'Laboral PDF', 'bg-neutral-400'],
          ['tareas', 'Tareas', 'bg-white'],
          ['habitos', 'Hábitos', 'bg-emerald-400'],
        ].map(([k, lbl, dot]) => `
          <button onclick="toggleCalLayer('${k}')"
            class="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs transition ${layers[k] ? 'bg-white/15 text-white' : 'bg-white/[0.03] text-neutral-500'}">
            <span class="w-2 h-2 rounded-full ${dot}"></span> ${lbl}
          </button>
        `).join('')}
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 mobile-stack">
        <div class="lg:col-span-8">
          <div class="grid grid-cols-7 gap-2 text-center font-mono-tech text-[10px] uppercase text-neutral-500 mb-3">
            <div>Lun</div><div>Mar</div><div>Mié</div><div>Jue</div><div>Vie</div><div>Sáb</div><div>Dom</div>
          </div>
          <div class="grid grid-cols-7 gap-2">
            <div></div>
            ${days.map(d => {
              const iso = `2026-12-${String(d).padStart(2, '0')}`;
              const hasFecha = fechasDic.find(f => f.fecha === iso);
              const hasTarea = SIGTH_DATA.tareas.some(t => t.fecha === iso);
              const isWeekday = ((d + 1) % 7) >= 2 && ((d + 1) % 7) <= 6;
              return `
                <button onclick="window.APP_STATE.selectedCalDay = ${d}; renderCurrentScreen();"
                  class="h-16 sm:h-20 p-2.5 rounded-2xl text-left flex flex-col justify-between transition ${selDay === d ? 'bg-white text-black shadow-lg shadow-white/15' : 'bg-white/[0.03] hover:bg-white/[0.08] text-neutral-300'}">
                  <span class="font-mono-tech text-xs font-semibold ${hasFecha && selDay !== d ? 'text-rose-400' : ''}">${String(d).padStart(2, '0')}</span>
                  <div class="flex flex-wrap gap-1">
                    ${layers.fechas && hasFecha ? `<span class="w-1.5 h-1.5 rounded-full bg-rose-500"></span>` : ''}
                    ${layers.laboral && isWeekday ? `<span class="w-1.5 h-1.5 rounded-full ${selDay === d ? 'bg-black/40' : 'bg-neutral-500'}"></span>` : ''}
                    ${layers.tareas && hasTarea ? `<span class="w-1.5 h-1.5 rounded-full ${selDay === d ? 'bg-black' : 'bg-white'}"></span>` : ''}
                    ${layers.habitos ? `<span class="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>` : ''}
                  </div>
                </button>
              `;
            }).join('')}
          </div>
        </div>

        <div class="lg:col-span-4 space-y-6">
          <div class="sx-surface p-5 space-y-3">
            <h2 class="font-display text-2xl uppercase font-semibold text-white">${String(selDay).padStart(2, '0')} de Diciembre</h2>
            ${(() => {
              const iso = `2026-12-${String(selDay).padStart(2, '0')}`;
              const f = fechasDic.find(x => x.fecha === iso);
              const ts = SIGTH_DATA.tareas.filter(x => x.fecha === iso);
              return `
                ${f ? `<div class="p-3.5 rounded-xl bg-rose-500/15 text-xs"><strong class="text-rose-300 block">${f.titulo}</strong><span class="text-neutral-300 mt-1 block">${f.descripcion}</span></div>` : ''}
                ${ts.map(x => `<div class="py-2 text-xs text-white border-b border-white/[0.06]">${x.horaInicio || '--:--'} · ${x.titulo}</div>`).join('')}
                <div class="text-xs text-emerald-400">5 hábitos activos para esta jornada</div>
              `;
            })()}
          </div>

          <div class="space-y-3">
            <h2 class="font-display text-xl uppercase font-semibold text-white">Fechas Clave</h2>
            <div class="space-y-1 max-h-64 overflow-y-auto pr-1">
              ${SIGTH_DATA.fechasImportantes.map(f => `
                <div class="sx-row py-2.5 px-2 rounded-lg flex items-center justify-between gap-2">
                  <div class="min-w-0">
                    <div class="text-xs font-medium text-white truncate">${f.titulo}</div>
                    <div class="font-mono-tech text-[10px] text-neutral-500">${formatDateAR(f.fecha)}</div>
                  </div>
                  <div class="flex items-center gap-1.5 shrink-0">
                    <span class="font-mono-tech text-[10px] px-2 py-0.5 rounded-full ${f.diasRestantes <= 30 ? 'bg-rose-500/15 text-rose-400' : 'bg-white/[0.06] text-neutral-400'}">
                      ${f.diasRestantes} d
                    </span>
                    <button onclick="openEditDateModal(${f.id})" title="Editar fecha" class="p-1.5 rounded-full bg-white/[0.05] hover:bg-white hover:text-black text-neutral-300 transition"><i data-lucide="pencil" class="w-3 h-3"></i></button>
                    <button onclick="confirmDeleteDate(${f.id})" title="Eliminar fecha" class="p-1.5 rounded-full bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-white transition"><i data-lucide="trash-2" class="w-3 h-3"></i></button>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderUsuariosScreen() {
  if (getCurrentUser().rol !== 'admin') {
    return `
      <div class="py-20 text-center max-w-md mx-auto space-y-4 animate-reveal">
        <div class="font-mono-tech text-xs uppercase tracking-[0.2em] text-rose-400">403 // SIN_PERMISO</div>
        <h2 class="font-display text-3xl uppercase font-bold text-white">Solo Administrador</h2>
        <p class="text-xs text-neutral-400">Cambiá a «Admin» en la barra superior del preview para gestionar usuarios.</p>
        <button onclick="navigate('/')" class="sx-btn">Volver al Inicio</button>
      </div>
    `;
  }

  return `
    <div class="space-y-8 max-w-6xl mx-auto animate-reveal">
      <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div class="font-mono-tech text-[10px] uppercase tracking-[0.2em] text-neutral-500">ADMINISTRACIÓN</div>
          <h1 class="font-display text-4xl sm:text-5xl font-bold uppercase text-white mt-1">Usuarios</h1>
        </div>
        <button onclick="openNewUserModal()" class="sx-btn-solid">+ Nuevo usuario</button>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse text-xs">
          <thead>
            <tr class="border-b border-white/[0.08] font-mono-tech text-[10px] uppercase tracking-wider text-neutral-500">
              <th class="py-3 pr-4">Usuario</th>
              <th class="py-3 px-3">Rol</th>
              <th class="py-3 px-3">Estado</th>
              <th class="py-3 px-3 hide-in-mobile">Último acceso</th>
              <th class="py-3 pl-3 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody>
            ${SIGTH_DATA.allUsersList.map(u => `
              <tr class="sx-row">
                <td class="py-4 pr-4">
                  <div class="text-sm font-medium text-white">${u.nombre} ${u.id === 1 ? '<span class="font-mono-tech text-[10px] text-gold-300 ml-1">Principal</span>' : ''}</div>
                  <div class="font-mono-tech text-[11px] text-neutral-500">${u.email}</div>
                </td>
                <td class="py-4 px-3 font-mono-tech text-[10px] uppercase text-neutral-300">${u.rol}</td>
                <td class="py-4 px-3">
                  <span class="font-mono-tech text-[10px] uppercase px-2.5 py-0.5 rounded-full ${u.activo ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-400'}">
                    ${u.activo ? 'Activo' : 'Inactivo'}
                  </span>
                </td>
                <td class="py-4 px-3 font-mono-tech text-[11px] text-neutral-500 hide-in-mobile">${u.ultimoAcceso}</td>
                <td class="py-4 pl-3 text-right">
                  <div class="inline-flex items-center gap-1.5 flex-wrap justify-end">
                    <button onclick="openEditUserModal(${u.id})" class="px-3 py-1 rounded-full bg-white/10 hover:bg-white hover:text-black text-white text-[11px] transition">Editar</button>
                    <button onclick="openResetPasswordModal('${u.nombre}')" class="px-3 py-1 rounded-full bg-white/[0.05] hover:bg-white/15 text-neutral-300 text-[11px] transition">Clave</button>
                    <button onclick="confirmDeleteUser(${u.id})" class="px-3 py-1 rounded-full text-[11px] transition ${u.id === 1 ? 'text-neutral-700 cursor-not-allowed' : 'bg-rose-500/10 text-rose-400 hover:bg-rose-500 hover:text-white'}">
                      Eliminar
                    </button>
                  </div>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function renderPerfilScreen() {
  const u = getCurrentUser();
  return `
    <div class="space-y-10 max-w-3xl mx-auto animate-reveal">
      <div>
        <div class="font-mono-tech text-[10px] uppercase tracking-[0.2em] text-neutral-500">CUENTA</div>
        <h1 class="font-display text-4xl sm:text-5xl font-bold uppercase text-white mt-1">Mi Perfil</h1>
      </div>

      <section class="space-y-5 pb-8 border-b border-white/[0.08]">
        <h2 class="font-display text-2xl uppercase font-semibold text-white">Datos y Alias PDF</h2>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 mobile-stack">
          <div>
            <label class="block font-mono-tech text-[10px] uppercase text-neutral-500 mb-1.5">Nombre</label>
            <input type="text" value="${u.nombre}" class="sx-input w-full px-4 py-2.5 text-sm" />
          </div>
          <div>
            <label class="block font-mono-tech text-[10px] uppercase text-neutral-500 mb-1.5">Correo</label>
            <input type="email" value="${u.email}" disabled class="sx-input w-full px-4 py-2.5 text-sm opacity-50" />
          </div>
        </div>
        <div>
          <label class="block font-mono-tech text-[10px] uppercase text-neutral-500 mb-2">Variantes de nombre en planillas PDF</label>
          <div class="flex flex-wrap items-center gap-2 mb-3">
            ${u.aliasPdf.map((alias, idx) => `
              <span class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.07] text-xs text-white">
                ${alias}
                <button onclick="removeAliasPdf(${idx})" class="text-neutral-400 hover:text-rose-400"><i data-lucide="x" class="w-3 h-3"></i></button>
              </span>
            `).join('')}
          </div>
          <div class="flex gap-2">
            <input id="new-alias-input" type="text" placeholder="Ej. L. Méndez" class="sx-input flex-1 px-4 py-2 text-xs" />
            <button onclick="addAliasPdf()" class="sx-btn py-1.5">Agregar</button>
          </div>
        </div>
      </section>

      <section class="space-y-4 pb-8 border-b border-white/[0.08]">
        <h2 class="font-display text-2xl uppercase font-semibold text-white">Alertas</h2>
        <div class="space-y-2.5 text-xs text-neutral-300">
          <label class="flex items-center gap-2.5"><input type="checkbox" checked disabled class="accent-white" /> Alerta principal a <strong>30 días</strong> (obligatoria)</label>
          <label class="flex items-center gap-2.5"><input type="checkbox" ${u.preferenciasAlertas.diasRefuerzo.includes(7) ? 'checked' : ''} class="accent-white" /> Refuerzo a <strong>7 días</strong></label>
          <label class="flex items-center gap-2.5"><input type="checkbox" ${u.preferenciasAlertas.diasRefuerzo.includes(1) ? 'checked' : ''} class="accent-white" /> Aviso <strong>1 día antes</strong></label>
          <label class="flex items-center gap-2.5"><input type="checkbox" ${u.preferenciasAlertas.pushHabilitado ? 'checked' : ''} class="accent-white" /> Notificaciones push PWA</label>
        </div>
        <button onclick="showToast('Preferencias guardadas', 'success')" class="sx-btn-solid">Guardar preferencias</button>
      </section>

      <section class="space-y-4">
        <h2 class="font-display text-2xl uppercase font-semibold text-white">Contraseña</h2>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 mobile-stack">
          <input type="password" placeholder="Actual" class="sx-input px-3.5 py-2.5 text-xs" />
          <input type="password" placeholder="Nueva" class="sx-input px-3.5 py-2.5 text-xs" />
          <input type="password" placeholder="Confirmar" class="sx-input px-3.5 py-2.5 text-xs" />
        </div>
        <button onclick="showToast('Contraseña actualizada', 'success')" class="sx-btn">Actualizar</button>
      </section>
    </div>
  `;
}
