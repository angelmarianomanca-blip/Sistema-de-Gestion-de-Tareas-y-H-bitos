import { beforeAll, afterAll, describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { eq, and } from 'drizzle-orm';
import { db, getRawClient, resetDbSingleton } from '@/db';
import { runMigrations } from '@/db/migrate';
import { seedDatabase } from '@/db/seed';
import { registrosHabitos, tareas, usuarios } from '@/db/schema';
import { ApiError } from '@/lib/errors';
import { addDaysIso, getTodayArgentina } from '@/lib/format';
import { mapUsuarioToPublic, type SessionUser } from '@/lib/session';
import { registrarAnimo, listarAnimo } from '@/services/animo.service';
import { crearFechaImportante } from '@/services/calendario.service';
import { obtenerCitaDelDia } from '@/services/citas.service';
import {
  crearHabito,
  listarHabitosConMes,
  registrarDiaHabito,
} from '@/services/habitos.service';
import {
  generarNotificacionesAnticipadas,
  listarNotificaciones,
} from '@/services/notificaciones.service';
import {
  aceptarPlanificacion,
  crearPlanificacion,
  eliminarPlanificacion,
  obtenerPlanificacionPorId,
} from '@/services/planificaciones.service';
import { detectarMimeArchivoHorario } from '@/services/gemini-pdf.service';
import {
  actualizarReflexion,
  crearReflexion,
  eliminarReflexion,
  listarReflexiones,
} from '@/services/reflexiones.service';
import { generarPdfReflexiones } from '@/services/exportacion-pdf.service';
import {
  actualizarTarea,
  calcularDescansoRecomendado,
  cambiarEstadoTarea,
  crearTarea,
  listarTareas,
  obtenerTareaPorId,
} from '@/services/tareas.service';
import {
  actualizarUsuario,
  eliminarUsuario,
  listarUsuarios,
} from '@/services/usuarios.service';

const TEST_DB_PATH = path.resolve(process.cwd(), 'test-sigth.db');
const TEST_DB_URL = `file:${TEST_DB_PATH.replace(/\\/g, '/')}`;

let adminUser: SessionUser;
let standardUser: SessionUser;

describe('SIGTH — Suite de Verificación de Servicios y Reglas de Negocio', () => {
  beforeAll(async () => {
    if (fs.existsSync(TEST_DB_PATH)) fs.unlinkSync(TEST_DB_PATH);
    process.env.DATABASE_URL = TEST_DB_URL;
    resetDbSingleton(TEST_DB_URL);
    await runMigrations();
    await seedDatabase();

    const [aRow] = await db
      .select()
      .from(usuarios)
      .where(eq(usuarios.email, 'admin@sigth.test'))
      .limit(1);
    const [uRow] = await db
      .select()
      .from(usuarios)
      .where(eq(usuarios.email, 'usuario@sigth.test'))
      .limit(1);

    adminUser = mapUsuarioToPublic(aRow);
    standardUser = mapUsuarioToPublic(uRow);
  }, 30000);

  afterAll(() => {
    try {
      getRawClient().close();
    } catch {
      // ignore close errors
    }
    if (fs.existsSync(TEST_DB_PATH)) {
      try {
        fs.unlinkSync(TEST_DB_PATH);
      } catch {
        // Windows lock cleanup ignorado
      }
    }
  });

  // (a) Separación de módulos (Tareas vs Hábitos) + sincronización manual sin duplicados
  it('(a) separa módulos Tareas/Hábitos al crear y sincroniza si el usuario coloca el hábito manualmente en su semana', async () => {
    const hoy = getTodayArgentina();
    const habito = await crearHabito(adminUser, {
      nombre: 'Hacer gimnasia test sync',
      descripcion: 'Test separación y sincronización manual',
      duracionObjetivoDias: 30,
      fechaInicio: hoy,
      frecuenciaTipo: 'diaria',
      diasSemana: [0, 1, 2, 3, 4, 5, 6],
      horaSugerida: '18:00',
      duracionMinutos: 60,
      tipoEsfuerzo: 'fisico',
      intensidad: 'alta',
      mantenerEnTareas: true,
    });

    // 1. Crear hábito NO proyecta automáticamente tareas en el módulo Tareas
    expect(habito.tareasProyectadas).toBe(0);
    const autoTasks = await db
      .select()
      .from(tareas)
      .where(and(eq(tareas.habitoId, habito.id), eq(tareas.fecha, hoy)));
    expect(autoTasks).toHaveLength(0);

    // 2. El usuario coloca manualmente el hábito en un día al armar su semana
    const { tarea: tareaManualHabito } = await crearTarea(adminUser, {
      titulo: habito.nombre,
      fecha: hoy,
      horaInicio: '18:00',
      duracionMinutos: 60,
      tipoEsfuerzo: 'fisico',
      intensidad: 'alta',
      habitoId: habito.id,
    });

    // El listado de tareas independientes (/tareas) NO mezcla el hábito
    const soloIndep = await listarTareas(adminUser, { soloIndependientes: true, pageSize: 100 });
    expect(soloIndep.data.every((t) => t.habitoId === null)).toBe(true);

    // 3. Marcar desde Hábitos -> actualiza la tarea colocada manualmente en ese día
    await registrarDiaHabito(adminUser, habito.id, {
      fecha: hoy,
      estado: 'completada',
    });
    const [tareaSync1] = await db
      .select()
      .from(tareas)
      .where(eq(tareas.id, tareaManualHabito.id))
      .limit(1);
    expect(tareaSync1.estado).toBe('completada');

    // 4. Marcar desde la planificación como 'a_medias' -> actualiza registros_habitos sin duplicar
    await cambiarEstadoTarea(adminUser, tareaSync1.id, { estado: 'a_medias' });

    const regs = await db
      .select()
      .from(registrosHabitos)
      .where(
        and(eq(registrosHabitos.habitoId, habito.id), eq(registrosHabitos.fecha, hoy))
      );
    expect(regs).toHaveLength(1);
    expect(regs[0].estado).toBe('a_medias');

    // 5. Verificar en listado mensual de hábitos
    const [y, m] = hoy.split('-').map(Number);
    const mensual = await listarHabitosConMes(adminUser, y, m);
    const found = mensual.habitos.find((h) => h.id === habito.id);
    expect(found?.registrosMes[hoy]).toBe('a_medias');
  });

  // (b) Cálculo determinista de descansos recomendados (RF-TA3, Regla 4)
  it('(b) calcula descansos recomendados deterministas según esfuerzo, intensidad y duración', () => {
    const ligero = calcularDescansoRecomendado('ligero', 'baja', 30);
    expect(ligero.descansoRecomendadoMin).toBe(10);

    const medio = calcularDescansoRecomendado('mental', 'media', 60);
    expect(medio.descansoRecomendadoMin).toBe(15);

    const altoMental = calcularDescansoRecomendado('mental', 'alta', 120);
    expect(altoMental.descansoRecomendadoMin).toBe(30);
    expect(altoMental.sugerenciaDescanso.toLowerCase()).toContain('caminata');

    const altoFisico = calcularDescansoRecomendado('fisico', 'alta', 90);
    expect(altoFisico.descansoRecomendadoMin).toBe(25);
    expect(altoFisico.sugerenciaDescanso.toLowerCase()).toContain('hidratarse');
  });

  // (c) Dependencias padre/hija y rechazo de ciclos (RF-TA4, Regla 2)
  it('(c) soporta dependencias duales padre/hija y rechaza ciclos con 422 DEPENDENCIA_CIRCULAR', async () => {
    const { tarea: padre } = await crearTarea(adminUser, {
      titulo: 'Turno médico test',
      fecha: '2026-11-10',
      horaInicio: '10:00',
      duracionMinutos: 60,
      tipoEsfuerzo: 'ligero',
      intensidad: 'media',
    });

    const { tarea: hija } = await crearTarea(adminUser, {
      titulo: 'Estudio médico indicado test',
      fecha: '2026-11-15',
      horaInicio: '08:00',
      duracionMinutos: 45,
      tipoEsfuerzo: 'ligero',
      intensidad: 'baja',
      tareaPadreId: padre.id,
    });

    // Verificación dual: aparece desplegada en la padre Y aparece independientemente en el día 15/11
    const detallePadre = await obtenerTareaPorId(adminUser, padre.id);
    expect(detallePadre.dependenciasCount).toBe(1);
    expect(detallePadre.dependencias[0].id).toBe(hija.id);

    const agenda15 = await listarTareas(adminUser, {
      desde: '2026-11-15',
      hasta: '2026-11-15',
    });
    expect(agenda15.data.some((t) => t.id === hija.id)).toBe(true);

    // Intento de ciclo A -> B -> A rechazado con 422 DEPENDENCIA_CIRCULAR
    await expect(
      actualizarTarea(adminUser, padre.id, { tareaPadreId: hija.id })
    ).rejects.toMatchObject({
      status: 422,
      code: 'DEPENDENCIA_CIRCULAR',
    });

    // Intento de auto-dependencia A -> A rechazado
    await expect(
      actualizarTarea(adminUser, padre.id, { tareaPadreId: padre.id })
    ).rejects.toMatchObject({
      status: 422,
      code: 'DEPENDENCIA_CIRCULAR',
    });
  });

  // (d) Confirmación de planificación semanal y registro de ánimo (RF-PL4, RF-PL6)
  it('(d) crea borrador semanal, confirma la planificación y registra estado de ánimo', async () => {
    const plan = await crearPlanificacion(adminUser, {
      semanaInicio: '2027-02-01',
      estado: 'borrador',
      observaciones: 'Semana de prueba',
      bloques: [
        {
          fecha: '2027-02-01',
          horaInicio: '08:30',
          horaFin: '16:30',
          descripcion: 'Jornada oficina',
          origenIa: false,
        },
      ],
    });
    expect(plan.estado).toBe('borrador');

    const aceptada = await aceptarPlanificacion(adminUser, plan.id);
    expect(aceptada.estado).toBe('aceptada');
    expect(aceptada.bloquesLaborales).toHaveLength(1);

    const animo = await registrarAnimo(adminUser, {
      fecha: '2027-02-01',
      animo: 'excelente',
      nota: 'Día muy productivo',
      planificacionId: plan.id,
    });
    expect(animo.animo).toBe('excelente');

    const animos = await listarAnimo(adminUser, '2027-02-01', '2027-02-07');
    expect(animos).toHaveLength(1);

    // También debe permitir eliminar una semana que tiene bloques, tareas y ánimo vinculados
    await crearTarea(adminUser, {
      titulo: 'Tarea vinculada a semana eliminable',
      fecha: '2027-02-01',
      horaInicio: '18:00',
      duracionMinutos: 30,
      tipoEsfuerzo: 'ligero',
      intensidad: 'baja',
      planificacionId: plan.id,
    });
    const delRes = await eliminarPlanificacion(adminUser, plan.id);
    expect(delRes.eliminada).toBe(true);
    await expect(obtenerPlanificacionPorId(adminUser, plan.id)).rejects.toMatchObject({
      status: 404,
      code: 'NO_ENCONTRADO',
    });
  });

  // (e) Alertas exactas a 30 días idempotentes (RF-CA3, Regla 6)
  it('(e) genera alertas exactas a 30 días de forma idempotente sin duplicados', async () => {
    const hoy = getTodayArgentina();
    const fechaEn20Dias = addDaysIso(hoy, 20);

    const f = await crearFechaImportante(standardUser, {
      titulo: 'Renovación DNI test',
      descripcion: 'Turno registro civil',
      fecha: fechaEn20Dias,
      categoria: 'tramite',
      recurrenteAnual: false,
      diasAnticipacion: 30,
    });

    await generarNotificacionesAnticipadas(standardUser.id, hoy);
    await generarNotificacionesAnticipadas(standardUser.id, hoy);

    const res = await listarNotificaciones(standardUser);
    const matching = res.notificaciones.filter((n) => n.fechaImportanteId === f.id);
    expect(matching).toHaveLength(1);
    expect(matching[0].tipo).toBe('alerta_30_dias');
    expect(matching[0].diasRestantes).toBe(20);
  });

  // (f) Rotación diaria determinista de citas bíblicas (RF-IN1, Regla 7)
  it('(f) rota diariamente citas bíblicas distintas de manera determinista', async () => {
    const c1 = await obtenerCitaDelDia(adminUser, '2026-11-01');
    const c2 = await obtenerCitaDelDia(adminUser, '2026-11-02');
    const c3 = await obtenerCitaDelDia(adminUser, '2026-11-03');
    const c1Repeat = await obtenerCitaDelDia(adminUser, '2026-11-01');

    expect(c1.citaDelDia).not.toBeNull();
    expect(c2.citaDelDia).not.toBeNull();
    expect(c3.citaDelDia).not.toBeNull();
    expect(c1.citaDelDia?.id).toBe(c1Repeat.citaDelDia?.id);
    expect(c1.citaDelDia?.id).not.toBe(c2.citaDelDia?.id);
    expect(c2.citaDelDia?.id).not.toBe(c3.citaDelDia?.id);
  });

  // (g) Autorización 403 para usuario estándar en rutas de admin + autoprotección admin (Regla 8 y 11)
  it('(g) rechaza con 403 SIN_PERMISO a usuario estándar en administración y protege al admin titular', async () => {
    await expect(listarUsuarios(standardUser)).rejects.toThrow(ApiError);
    await expect(listarUsuarios(standardUser)).rejects.toMatchObject({
      status: 403,
      code: 'SIN_PERMISO',
    });

    // Autoprotección admin: no puede desactivarse ni eliminarse
    await expect(
      actualizarUsuario(adminUser, adminUser.id, { activo: false })
    ).rejects.toMatchObject({
      status: 422,
      code: 'OPERACION_SOBRE_SI_MISMO',
    });

    await expect(eliminarUsuario(adminUser, adminUser.id)).rejects.toMatchObject({
      status: 422,
      code: 'OPERACION_SOBRE_SI_MISMO',
    });
  });

  // (h) Tareas independientes con duración en días (sin recurrencia rígida)
  it('(h) crea tareas independientes para N días consecutivos según duracionDias sin marcarlas como recurrentes', async () => {
    const res = await crearTarea(standardUser, {
      titulo: 'Curso intensivo 3 días',
      fecha: '2027-03-10',
      horaInicio: '14:00',
      duracionMinutos: 60,
      tipoEsfuerzo: 'mental',
      intensidad: 'media',
      duracionDias: 3,
    });

    expect(res.ocurrenciasCreadas).toBe(3);
    expect(res.tarea.esRecurrente).toBe(false);

    const listado = await listarTareas(standardUser, {
      q: 'Curso intensivo 3 días',
      soloIndependientes: true,
    });
    expect(listado.data).toHaveLength(3);
    const fechas = listado.data.map((t) => t.fecha).sort();
    expect(fechas).toEqual(['2027-03-10', '2027-03-11', '2027-03-12']);
    expect(listado.data.every((t) => t.esRecurrente === false && t.habitoId === null)).toBe(true);
  });

  // (i) Validación de archivos de horario laboral: acepta PDF + Fotos (JPG, PNG, WEBP, HEIC)
  it('(i) valida magic bytes de PDF y fotos (JPEG, PNG, WEBP, HEIC) y rechaza archivos inválidos', () => {
    expect(detectarMimeArchivoHorario(Buffer.from('%PDF-1.7\n...'))).toBe('application/pdf');
    expect(detectarMimeArchivoHorario(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]))).toBe('image/jpeg');
    expect(
      detectarMimeArchivoHorario(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
    ).toBe('image/png');
    expect(detectarMimeArchivoHorario(Buffer.from('RIFF\x00\x00\x00\x00WEBP'))).toBe('image/webp');
    expect(detectarMimeArchivoHorario(Buffer.from('\x00\x00\x00\x18ftypheic'))).toBe('image/heic');
    expect(detectarMimeArchivoHorario(Buffer.from('texto invalido no es pdf ni imagen'))).toBeNull();
  });

  // (j) Advertencias de solapamiento incluyen ID único estable para "Ignorar advertencia"
  it('(j) genera IDs únicos en advertencias de solapamiento para poder ignorarlas individualmente', async () => {
    const plan = await crearPlanificacion(standardUser, {
      semanaInicio: '2027-04-05',
      estado: 'aceptada',
      bloques: [
        {
          fecha: '2027-04-05',
          horaInicio: '10:00',
          horaFin: '14:00',
          descripcion: 'Turno oficina',
          origenIa: false,
        },
      ],
    });
    await crearTarea(standardUser, {
      titulo: 'Trámite superpuesto',
      fecha: '2027-04-05',
      horaInicio: '11:00',
      duracionMinutos: 60,
      tipoEsfuerzo: 'ligero',
      intensidad: 'baja',
      planificacionId: plan.id,
    });

    const detalle = await obtenerPlanificacionPorId(standardUser, plan.id);
    expect(detalle.solapamientos.length).toBeGreaterThanOrEqual(1);
    expect(detalle.solapamientos[0].id).toContain('2027-04-05:laboral:');
  });

  // (k) Módulo independiente Reflexiones: múltiples por fecha, edición, baja y PDF grabado
  it('(k) gestiona múltiples reflexiones por fecha de forma independiente y genera PDF grabado rápido', async () => {
    const r1 = await crearReflexion(standardUser, {
      fecha: '2026-12-07',
      hora: '09:15',
      titulo: 'Paz al comenzar la mañana',
      contenido: 'Arranqué la jornada agradecido y con foco claro en lo importante.',
    });
    const r2 = await crearReflexion(standardUser, {
      fecha: '2026-12-07',
      hora: '21:40',
      titulo: 'Cierre y aprendizaje del día',
      contenido: 'Aprendí a frenar antes de responder y priorizar a mi familia.',
    });
    const r3 = await crearReflexion(standardUser, {
      fecha: '2026-12-06',
      hora: '19:00',
      titulo: 'Reflexión del domingo',
      contenido: 'Descansar también es parte del progreso.',
    });

    // Listado ordenado: 2026-12-07 primero (09:15 luego 21:40), luego 2026-12-06
    const todas = await listarReflexiones(standardUser);
    expect(todas).toHaveLength(3);
    expect(todas.map((x) => x.id)).toEqual([r1.id, r2.id, r3.id]);

    // Actualizar reflexión
    const editada = await actualizarReflexion(standardUser, r1.id, {
      titulo: 'Paz y gratitud al amanecer',
    });
    expect(editada.titulo).toBe('Paz y gratitud al amanecer');

    // Exportar PDF completo y PDF de un solo día (y verificar cabecera %PDF- y velocidad)
    const t0 = Date.now();
    const pdfTodo = await generarPdfReflexiones(standardUser);
    const pdfDia = await generarPdfReflexiones(standardUser, '2026-12-07');
    const elapsedMs = Date.now() - t0;

    expect(Buffer.from(pdfTodo.buffer).subarray(0, 5).toString('ascii')).toBe('%PDF-');
    expect(Buffer.from(pdfDia.buffer).subarray(0, 5).toString('ascii')).toBe('%PDF-');
    expect(pdfTodo.buffer.length).toBeGreaterThan(1000);
    expect(pdfDia.filename).toBe('reflexiones-2026-12-07.pdf');
    expect(elapsedMs).toBeLessThan(2000);

    // Verificar baja lógica
    await eliminarReflexion(standardUser, r3.id);
    const restantes = await listarReflexiones(standardUser);
    expect(restantes).toHaveLength(2);
  });
});
