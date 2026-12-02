import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { eq, sql } from 'drizzle-orm';
import { db } from './index';
import { runMigrations } from './migrate';
import {
  citasBiblicas,
  fechasImportantes,
  habitos,
  planificacionesSemanales,
  prioridades,
  tareas,
  usuarios,
} from './schema';
import { addDaysIso, getMondayOfWeek, getTodayArgentina } from '@/lib/format';
import { mapUsuarioToPublic } from '@/lib/session';
import { registrarAnimo } from '@/services/animo.service';
import { crearFechaImportante } from '@/services/calendario.service';
import {
  crearHabito,
  lograrHabito,
  registrarDiaHabito,
} from '@/services/habitos.service';
import { generarNotificacionesAnticipadas } from '@/services/notificaciones.service';
import {
  aceptarPlanificacion,
  crearPlanificacion,
} from '@/services/planificaciones.service';
import { crearPrioridad } from '@/services/prioridades.service';
import { cambiarEstadoTarea, crearTarea } from '@/services/tareas.service';

// 60 citas bíblicas reales en español (10 por cada una de las 6 temáticas: RF-IN1)
export const CATALOGO_60_CITAS: {
  referencia: string;
  texto: string;
  tematica: 'prosperidad' | 'animo' | 'aliento' | 'perseverancia' | 'fe' | 'confianza';
}[] = [
    // PROSPERIDAD (10)
    { referencia: 'Proverbios 16:3', tematica: 'prosperidad', texto: 'Encomienda a Jehová tus obras, y tus pensamientos serán afirmados.' },
    { referencia: 'Josué 1:8', tematica: 'prosperidad', texto: 'Nunca se apartará de tu boca este libro de la ley, sino que de día y de noche meditarás en él, para que guardes y hagas conforme a todo lo que en él está escrito; porque entonces harás prosperar tu camino, y todo te saldrá bien.' },
    { referencia: 'Jeremías 29:11', tematica: 'prosperidad', texto: 'Porque yo sé los pensamientos que tengo acerca de vosotros, dice Jehová, pensamientos de paz, y no de mal, para daros el fin que esperáis.' },
    { referencia: 'Salmos 1:3', tematica: 'prosperidad', texto: 'Será como árbol plantado junto a corrientes de aguas, que da su fruto en su tiempo, y su hoja no cae; y todo lo que hace, prosperará.' },
    { referencia: 'Proverbios 21:5', tematica: 'prosperidad', texto: 'Los pensamientos del diligente ciertamente tienden a la abundancia; mas todo el que se apresura alocadamente, de cierto va a la pobreza.' },
    { referencia: 'Deuteronomio 28:12', tematica: 'prosperidad', texto: 'Te abrirá Jehová su buen tesoro, el cielo, para enviar la lluvia a tu tierra en su tiempo, y para bendecir toda obra de tus manos.' },
    { referencia: '3 Juan 1:2', tematica: 'prosperidad', texto: 'Amado, yo deseo que tú seas prosperado en todas las cosas, y que tengas salud, así como prospera tu alma.' },
    { referencia: 'Proverbios 10:4', tematica: 'prosperidad', texto: 'La mano negligente empobrece; mas la mano de los diligentes enriquece.' },
    { referencia: 'Salmos 90:17', tematica: 'prosperidad', texto: 'Sea la luz de Jehová nuestro Dios sobre nosotros, y la obra de nuestras manos confirma sobre nosotros; sí, la obra de nuestras manos confirma.' },
    { referencia: 'Proverbios 13:4', tematica: 'prosperidad', texto: 'El alma del perezoso desea, y nada alcanza; mas el alma de los diligentes será prosperada.' },

    // ÁNIMO (10)
    { referencia: 'Josué 1:9', tematica: 'animo', texto: 'Mira que te mando que te esfuerces y seas valiente; no temas ni desmayes, porque Jehová tu Dios estará contigo en dondequiera que vayas.' },
    { referencia: 'Salmos 27:14', tematica: 'animo', texto: 'Aguarda a Jehová; esfuérzate, y aliéntese tu corazón; sí, espera a Jehová.' },
    { referencia: 'Deuteronomio 31:6', tematica: 'animo', texto: 'Esforzaos y cobrad ánimo; no temáis, ni tengáis miedo de ellos, porque Jehová tu Dios es el que va contigo; no te dejará, ni te desamparará.' },
    { referencia: 'Juan 16:33', tematica: 'animo', texto: 'Estas cosas os he hablado para que en mí tengáis paz. En el mundo tendréis aflicción; pero confiad, yo he vencido al mundo.' },
    { referencia: '1 Corintios 16:13', tematica: 'animo', texto: 'Velad, estad firmes en la fe; portaos varonilmente, y esforzaos.' },
    { referencia: 'Salmos 31:24', tematica: 'animo', texto: 'Esforzaos todos vosotros los que esperáis en Jehová, y tome aliento vuestro corazón.' },
    { referencia: '2 Crónicas 15:7', tematica: 'animo', texto: 'Pero esforzaos vosotros, y no desfallezcan vuestras manos, pues hay recompensa para vuestra obra.' },
    { referencia: 'Isaías 35:4', tematica: 'animo', texto: 'Decid a los de corazón apocado: Esforzaos, no temáis; he aquí que vuestro Dios viene con retribución, con pago; Dios mismo vendrá, y os salvará.' },
    { referencia: 'Nehemías 8:10', tematica: 'animo', texto: 'No os entristezcáis, porque el gozo de Jehová es vuestra fuerza.' },
    { referencia: 'Filipenses 4:13', tematica: 'animo', texto: 'Todo lo puedo en Cristo que me fortalece.' },

    // ALIENTO (10)
    { referencia: 'Isaías 40:31', tematica: 'aliento', texto: 'Pero los que esperan a Jehová tendrán nuevas fuerzas; levantarán alas como las águilas; correrán, y no se cansarán; caminarán, y no se fatigarán.' },
    { referencia: 'Mateo 11:28', tematica: 'aliento', texto: 'Venid a mí todos los que estáis trabajados y cargados, y yo os haré descansar.' },
    { referencia: 'Isaías 41:10', tematica: 'aliento', texto: 'No temas, porque yo estoy contigo; no desmayes, porque yo soy tu Dios que te esfuerzo; siempre te ayudaré, siempre te sustentaré con la diestra de mi justicia.' },
    { referencia: 'Salmos 23:1-3', tematica: 'aliento', texto: 'Jehová es mi pastor; nada me faltará. En lugares de delicados pastos me hará descansar; junto a aguas de reposo me pastoreará. Confortará mi alma.' },
    { referencia: '2 Corintios 1:3-4', tematica: 'aliento', texto: 'Bendito sea el Dios y Padre de nuestro Señor Jesucristo, Padre de misericordias y Dios de toda consolación, el cual nos consuela en todas nuestras tribulaciones.' },
    { referencia: 'Salmos 147:3', tematica: 'aliento', texto: 'Él sana a los quebrantados de corazón, y venda sus heridas.' },
    { referencia: 'Romanos 15:13', tematica: 'aliento', texto: 'Y el Dios de esperanza os llene de todo gozo y paz en el creer, para que abundéis en esperanza por el poder del Espíritu Santo.' },
    { referencia: 'Lamentaciones 3:22-23', tematica: 'aliento', texto: 'Por la misericordia de Jehová no hemos sido consumidos, porque nunca decayeron sus misericordias. Nuevas son cada mañana; grande es tu fidelidad.' },
    { referencia: 'Salmos 34:18', tematica: 'aliento', texto: 'Cercano está Jehová a los quebrantados de corazón; y salva a los contritos de espíritu.' },
    { referencia: '1 Pedro 5:7', tematica: 'aliento', texto: 'Echando toda vuestra ansiedad sobre él, porque él tiene cuidado de vosotros.' },

    // PERSEVERANCIA (10)
    { referencia: 'Gálatas 6:9', tematica: 'perseverancia', texto: 'No nos cansemos, pues, de hacer bien; porque a su tiempo segaremos, si no desmayamos.' },
    { referencia: 'Santiago 1:12', tematica: 'perseverancia', texto: 'Bienaventurado el varón que soporta la tentación; porque cuando haya resistido la prueba, recibirá la corona de vida.' },
    { referencia: 'Romanos 5:3-4', tematica: 'perseverancia', texto: 'Nos gloriamos en las tribulaciones, sabiendo que la tribulación produce paciencia; y la paciencia, prueba; y la prueba, esperanza.' },
    { referencia: 'Hebreos 12:1', tematica: 'perseverancia', texto: 'Corramos con paciencia la carrera que tenemos por delante, puestos los ojos en Jesús.' },
    { referencia: 'Filipenses 3:14', tematica: 'perseverancia', texto: 'Prosigo a la meta, al premio del supremo llamamiento de Dios en Cristo Jesús.' },
    { referencia: '1 Corintios 15:58', tematica: 'perseverancia', texto: 'Así que, hermanos míos amados, estad firmes y constantes, creciendo en la obra del Señor siempre, sabiendo que vuestro trabajo en el Señor no es en vano.' },
    { referencia: 'Colosenses 3:23', tematica: 'perseverancia', texto: 'Y todo lo que hagáis, hacedlo de corazón, como para el Señor y no para los hombres.' },
    { referencia: 'Santiago 1:4', tematica: 'perseverancia', texto: 'Mas tenga la paciencia su obra completa, para que seáis perfectos y cabales, sin que os falte cosa alguna.' },
    { referencia: 'Proverbios 24:16', tematica: 'perseverancia', texto: 'Porque siete veces cae el justo, y vuelve a levantarse.' },
    { referencia: 'Hebreos 10:36', tematica: 'perseverancia', texto: 'Porque os es necesaria la paciencia, para que habiendo hecho la voluntad de Dios, obtengáis la promesa.' },

    // FE (10)
    { referencia: 'Hebreos 11:1', tematica: 'fe', texto: 'Es, pues, la fe la certeza de lo que se espera, la convicción de lo que no se ve.' },
    { referencia: 'Marcos 9:23', tematica: 'fe', texto: 'Jesús le dijo: Si puedes creer, al que cree todo le es posible.' },
    { referencia: '2 Corintios 5:7', tematica: 'fe', texto: 'Porque por fe andamos, no por vista.' },
    { referencia: 'Mateo 17:20', tematica: 'fe', texto: 'Si tuviereis fe como un grano de mostaza, diréis a este monte: Pásate de aquí allá, y se pasará; y nada os será imposible.' },
    { referencia: 'Romanos 10:17', tematica: 'fe', texto: 'Así que la fe es por el oír, y el oír, por la palabra de Dios.' },
    { referencia: 'Marcos 11:24', tematica: 'fe', texto: 'Por tanto, os digo que todo lo que pidiereis orando, creed que lo recibiréis, y os vendrá.' },
    { referencia: 'Efesios 2:8', tematica: 'fe', texto: 'Porque por gracia sois salvos por medio de la fe; y esto no de vosotros, pues es don de Dios.' },
    { referencia: 'Santiago 1:6', tematica: 'fe', texto: 'Pero pida con fe, no dudando nada.' },
    { referencia: '1 Juan 5:4', tematica: 'fe', texto: 'Y esta es la victoria que ha vencido al mundo, nuestra fe.' },
    { referencia: 'Habacuc 2:4', tematica: 'fe', texto: 'Mas el justo por su fe vivirá.' },

    // CONFIANZA (10)
    { referencia: 'Proverbios 3:5-6', tematica: 'confianza', texto: 'Fíate de Jehová de todo tu corazón, y no te apoyes en tu propia prudencia. Reconócelo en todos tus caminos, y él enderezará tus veredas.' },
    { referencia: 'Salmos 37:5', tematica: 'confianza', texto: 'Encomienda a Jehová tu camino, y confía en él; y él hará.' },
    { referencia: 'Isaías 26:3', tematica: 'confianza', texto: 'Tú guardarás en completa paz a aquel cuyo pensamiento en ti persevera; porque en ti ha confiado.' },
    { referencia: 'Salmos 56:3', tematica: 'confianza', texto: 'En el día que temo, yo en ti confío.' },
    { referencia: 'Jeremías 17:7', tematica: 'confianza', texto: 'Bendito el varón que confía en Jehová, y cuya confianza es Jehová.' },
    { referencia: 'Salmos 91:2', tematica: 'confianza', texto: 'Diré yo a Jehová: Esperanza mía, y castillo mío; mi Dios, en quien confiaré.' },
    { referencia: 'Proverbios 29:25', tematica: 'confianza', texto: 'El temor del hombre pondrá lazo; mas el que confía en Jehová será exaltado.' },
    { referencia: 'Salmos 125:1', tematica: 'confianza', texto: 'Los que confían en Jehová son como el monte de Sion, que no se mueve, sino que permanece para siempre.' },
    { referencia: 'Nahúm 1:7', tematica: 'confianza', texto: 'Jehová es bueno, fortaleza en el día de la angustia; y conoce a los que en él confían.' },
    { referencia: 'Salmos 46:1', tematica: 'confianza', texto: 'Dios es nuestro amparo y fortaleza, nuestro pronto auxilio en las tribulaciones.' },
  ];

export async function seedDatabase() {
  await runMigrations();

  // 1. Sembrar 60 citas bíblicas (idempotente)
  const [{ citasCount }] = await db
    .select({ citasCount: sql<number>`count(*)` })
    .from(citasBiblicas);

  if (Number(citasCount) < 60) {
    for (let i = 0; i < CATALOGO_60_CITAS.length; i++) {
      const c = CATALOGO_60_CITAS[i];
      await db
        .insert(citasBiblicas)
        .values({
          referencia: c.referencia,
          texto: c.texto,
          tematica: c.tematica,
          ordenRotacion: i + 1,
        })
        .onConflictDoNothing();
    }
  }

  // 2. Sembrar 2 usuarios (admin y usuario estándar — Sección 8)
  let [adminRow] = await db
    .select()
    .from(usuarios)
    .where(eq(usuarios.email, 'admin@sigth.test'))
    .limit(1);

  if (!adminRow) {
    const hash = await bcrypt.hash('Admin1234!', 10);
    [adminRow] = await db
      .insert(usuarios)
      .values({
        email: 'admin@sigth.test',
        nombre: 'Laura Méndez',
        aliasPdf: JSON.stringify(['Laura Méndez', 'Méndez, L.']),
        passwordHash: hash,
        rol: 'admin',
        preferenciasAlertas: JSON.stringify({ diasRefuerzo: [7, 1], pushHabilitado: false }),
        activo: true,
      })
      .returning();
  }

  let [userRow] = await db
    .select()
    .from(usuarios)
    .where(eq(usuarios.email, 'usuario@sigth.test'))
    .limit(1);

  if (!userRow) {
    const hash = await bcrypt.hash('User1234!', 10);
    [userRow] = await db
      .insert(usuarios)
      .values({
        email: 'usuario@sigth.test',
        nombre: 'Pablo Ruiz',
        aliasPdf: JSON.stringify(['Pablo Ruiz', 'Ruiz, P.']),
        passwordHash: hash,
        rol: 'usuario',
        preferenciasAlertas: JSON.stringify({ diasRefuerzo: [7], pushHabilitado: false }),
        activo: true,
      })
      .returning();
  }

  const adminUser = mapUsuarioToPublic(adminRow);
  const hoy = getTodayArgentina();
  const lunesActual = getMondayOfWeek(hoy);

  // Verificar idempotencia de datos de dominio del admin
  const existingHabitos = await db
    .select({ id: habitos.id })
    .from(habitos)
    .where(eq(habitos.usuarioId, adminUser.id));

  if (existingHabitos.length === 0) {
    // 3. Sembrar 10 hábitos (7 activos + 3 graduados en Hábitos Logrados) usando servicios
    const inicio30 = addDaysIso(hoy, -30);
    const activosDefs = [
      { nombre: 'Hacer gimnasia', descripcion: 'Entrenamiento funcional o gimnasio.', duracionObjetivoDias: 30, horaSugerida: '18:30', duracionMinutos: 60, tipoEsfuerzo: 'fisico' as const, intensidad: 'alta' as const },
      { nombre: 'Leer 30 minutos', descripcion: 'Lectura técnica o personal antes de dormir.', duracionObjetivoDias: 30, horaSugerida: '21:30', duracionMinutos: 30, tipoEsfuerzo: 'mental' as const, intensidad: 'baja' as const },
      { nombre: 'Tomar 2 L de agua', descripcion: 'Hidratación constante durante la jornada.', duracionObjetivoDias: 21, horaSugerida: '10:00', duracionMinutos: 15, tipoEsfuerzo: 'ligero' as const, intensidad: 'baja' as const },
      { nombre: 'Orar / reflexionar', descripcion: 'Devocional matutino de 15 minutos.', duracionObjetivoDias: 66, horaSugerida: '07:15', duracionMinutos: 15, tipoEsfuerzo: 'ligero' as const, intensidad: 'baja' as const },
      { nombre: 'Estudiar inglés técnico', descripcion: 'Práctica de lectura y audio.', duracionObjetivoDias: 30, horaSugerida: '19:45', duracionMinutos: 45, tipoEsfuerzo: 'mental' as const, intensidad: 'media' as const },
      { nombre: 'Caminar 30 minutos', descripcion: 'Pausa activa al aire libre después del almuerzo.', duracionObjetivoDias: 30, horaSugerida: '13:15', duracionMinutos: 30, tipoEsfuerzo: 'fisico' as const, intensidad: 'baja' as const },
      { nombre: 'Ordenar escritorio al cerrar el día', descripcion: 'Dejar listo el espacio de trabajo.', duracionObjetivoDias: 21, horaSugerida: '17:45', duracionMinutos: 15, tipoEsfuerzo: 'ligero' as const, intensidad: 'baja' as const },
    ];

    const estadosPatron: ('completada' | 'a_medias' | 'incompleta')[] = [
      'completada', 'completada', 'completada', 'a_medias', 'completada', 'completada', 'incompleta',
    ];

    for (let hIdx = 0; hIdx < activosDefs.length; hIdx++) {
      const def = activosDefs[hIdx];
      const created = await crearHabito(adminUser, {
        ...def,
        fechaInicio: inicio30,
        frecuenciaTipo: 'diaria',
        diasSemana: [0, 1, 2, 3, 4, 5, 6],
        mantenerEnTareas: true,
      });

      // Cargar 30 días de registros en los 3 colores (verde/naranja/rojo) vía servicio sincronizado
      for (let d = 29; d >= 0; d--) {
        const fecha = addDaysIso(hoy, -d);
        const estado = estadosPatron[(d + hIdx * 2) % estadosPatron.length];
        await registrarDiaHabito(adminUser, created.id, { fecha, estado });
      }
    }

    // 3 hábitos graduados como "Hábitos Logrados"
    const logradosDefs = [
      { nombre: 'Desayuno saludable sin ultraprocesados', descripcion: 'Fruta, avena o proteína cada mañana.', duracionObjetivoDias: 30, mantenerEnTareas: true },
      { nombre: 'Sin pantallas 30 min antes de dormir', descripcion: 'Dejar el celular fuera de la mesa de luz.', duracionObjetivoDias: 21, mantenerEnTareas: false },
      { nombre: 'Registro semanal de gastos personales', descripcion: 'Control de presupuesto cada domingo.', duracionObjetivoDias: 21, mantenerEnTareas: true },
    ];

    for (const def of logradosDefs) {
      const created = await crearHabito(adminUser, {
        ...def,
        fechaInicio: addDaysIso(hoy, -45),
        frecuenciaTipo: 'diaria',
        diasSemana: [0, 1, 2, 3, 4, 5, 6],
        horaSugerida: '08:00',
        duracionMinutos: 20,
        tipoEsfuerzo: 'ligero',
        intensidad: 'baja',
      });
      for (let d = 26; d >= 1; d--) {
        await registrarDiaHabito(adminUser, created.id, {
          fecha: addDaysIso(hoy, -d),
          estado: d % 8 === 0 ? 'a_medias' : 'completada',
        });
      }
      await lograrHabito(adminUser, created.id, {
        mantenerEnTareas: def.mantenerEnTareas,
        forzar: false,
      });
    }
  }

  // 4. Sembrar 4 planificaciones semanales (3 aceptadas + 1 borrador) con bloques PDF y ánimo
  const existingPlans = await db
    .select({ id: planificacionesSemanales.id })
    .from(planificacionesSemanales)
    .where(eq(planificacionesSemanales.usuarioId, adminUser.id));

  if (existingPlans.length === 0) {
    const offsets = [-14, -7, 0, 7];
    const pdfNames = [
      'Horarios_Semana_Ant2.pdf',
      'Horarios_Semana_Ant1.pdf',
      'Cronograma_Guardias_Actual.pdf',
      'Turnos_Proxima_Semana_Borrador.pdf',
    ];
    const animosCiclo: ('excelente' | 'bien' | 'neutral' | 'cansado' | 'estresado' | 'bajo')[] = [
      'bien', 'excelente', 'bien', 'neutral', 'cansado', 'excelente', 'bien',
    ];

    for (let idx = 0; idx < offsets.length; idx++) {
      const semIni = addDaysIso(lunesActual, offsets[idx]);
      const isBorrador = idx === 3;
      const bloques = [0, 1, 2, 3, 4].map((d) => ({
        fecha: addDaysIso(semIni, d),
        horaInicio: d === 3 ? '09:00' : '08:30',
        horaFin: d === 4 ? '15:30' : '16:30',
        descripcion:
          d === 2
            ? 'Home Office — Planificación'
            : d === 3
              ? 'Turno Rotativo (revisar sede)'
              : 'Oficina Central — Jornada Regular',
        origenIa: true,
        confianzaIa: d === 3 ? 0.72 : 0.95,
      }));

      const createdPlan = await crearPlanificacion(adminUser, {
        semanaInicio: semIni,
        estado: 'borrador',
        origenPdfNombre: pdfNames[idx],
        observaciones: isBorrador
          ? 'Borrador generado desde PDF. Revisar bloque del jueves antes de aceptar.'
          : 'Planificación consolidada con bloques laborales y hábitos proyectados.',
        bloques,
      });

      if (!isBorrador) {
        await aceptarPlanificacion(adminUser, createdPlan.id);
        for (let d = 0; d < 7; d++) {
          const fecha = addDaysIso(semIni, d);
          if (fecha <= hoy) {
            await registrarAnimo(adminUser, {
              fecha,
              animo: animosCiclo[(d + idx) % animosCiclo.length],
              nota: d === 0 ? 'Buen inicio de semana.' : '',
              planificacionId: createdPlan.id,
            });
          }
        }
      }
    }
  }

  // 5. Sembrar 25+ tareas variadas con 3 cadenas de dependencias (incluyendo Turno médico clínico -> Estudio médico)
  const existingManualTasks = await db
    .select({ id: tareas.id })
    .from(tareas)
    .where(eq(tareas.usuarioId, adminUser.id));

  if (existingManualTasks.length < 30) {
    // Cadena 1 (explícita en especificación): Turno médico clínico -> Realizar estudio médico indicado (+5d) -> Enviar resultados (+10d)
    const { tarea: turnoMedico } = await crearTarea(adminUser, {
      titulo: 'Turno médico clínico',
      descripcion: 'Control anual clínico con Dra. Fernández. Llevar credencial y estudios previos.',
      fecha: addDaysIso(hoy, -10),
      horaInicio: '10:30',
      duracionMinutos: 60,
      tipoEsfuerzo: 'ligero',
      intensidad: 'media',
    });
    await cambiarEstadoTarea(adminUser, turnoMedico.id, { estado: 'completada' });

    const { tarea: estudioMedico } = await crearTarea(adminUser, {
      titulo: 'Realizar estudio médico indicado',
      descripcion: 'Análisis de laboratorio en ayunas (8 h) indicado en el turno clínico.',
      fecha: addDaysIso(hoy, -5),
      horaInicio: '08:00',
      duracionMinutos: 45,
      tipoEsfuerzo: 'ligero',
      intensidad: 'baja',
      tareaPadreId: turnoMedico.id,
    });
    await cambiarEstadoTarea(adminUser, estudioMedico.id, { estado: 'completada' });

    await crearTarea(adminUser, {
      titulo: 'Retirar resultados y enviar a la médica',
      descripcion: 'Descargar informe PDF del laboratorio y enviar por mail.',
      fecha: addDaysIso(hoy, 1),
      horaInicio: '14:00',
      duracionMinutos: 20,
      tipoEsfuerzo: 'mental',
      intensidad: 'baja',
      tareaPadreId: estudioMedico.id,
    });

    // Cadena 2 (con alerta de desfase activa: padre Incompleta -> hija pendiente)
    const { tarea: presentacion } = await crearTarea(adminUser, {
      titulo: 'Preparar presentación trimestral de métricas',
      descripcion: 'Consolidar indicadores, gráficos y conclusiones para dirección.',
      fecha: hoy,
      horaInicio: '14:00',
      duracionMinutos: 120,
      tipoEsfuerzo: 'mental',
      intensidad: 'alta',
    });
    await cambiarEstadoTarea(adminUser, presentacion.id, { estado: 'incompleta' });

    await crearTarea(adminUser, {
      titulo: 'Ensayo general con el equipo',
      descripcion: 'Validar tiempos y preguntas frecuentes antes de la exposición.',
      fecha: addDaysIso(hoy, 2),
      horaInicio: '11:00',
      duracionMinutos: 60,
      tipoEsfuerzo: 'mixto',
      intensidad: 'media',
      tareaPadreId: presentacion.id,
    });

    // Cadena 3: Trámite seguro vehicular
    const { tarea: seguro } = await crearTarea(adminUser, {
      titulo: 'Renovar seguro del vehículo',
      descripcion: 'Comparar 3 cotizaciones y revisar cobertura contra terceros completo.',
      fecha: addDaysIso(hoy, 3),
      horaInicio: '16:00',
      duracionMinutos: 45,
      tipoEsfuerzo: 'mental',
      intensidad: 'media',
    });

    await crearTarea(adminUser, {
      titulo: 'Imprimir póliza y guardar en guantera',
      descripcion: 'Descargar certificado de cobertura vigente.',
      fecha: addDaysIso(hoy, 5),
      horaInicio: '10:00',
      duracionMinutos: 20,
      tipoEsfuerzo: 'ligero',
      intensidad: 'baja',
      tareaPadreId: seguro.id,
    });

    // Tareas adicionales con recurrencia y variados tipos de esfuerzo
    await crearTarea(adminUser, {
      titulo: 'Revisión semanal de finanzas y facturas',
      descripcion: 'Verificar vencimientos de servicios y tarjeta.',
      fecha: addDaysIso(hoy, -7),
      horaInicio: '19:00',
      duracionMinutos: 45,
      tipoEsfuerzo: 'mental',
      intensidad: 'media',
      reglaRecurrencia: { tipo: 'semanal', ocurrencias: 4 },
    });

    const variadas = [
      { titulo: 'Compras de supermercado semanal', offset: -2, hora: '18:00', dur: 60, esf: 'fisico' as const, int: 'media' as const, est: 'completada' as const },
      { titulo: 'Actualizar CV y portafolio técnico', offset: -1, hora: '17:00', dur: 90, esf: 'mental' as const, int: 'alta' as const, est: 'a_medias' as const },
      { titulo: 'Limpieza profunda de cocina', offset: -3, hora: '11:00', dur: 75, esf: 'fisico' as const, int: 'alta' as const, est: 'completada' as const },
      { titulo: 'Responder correos pendientes de clientes', offset: 0, hora: '11:00', dur: 30, esf: 'mental' as const, int: 'baja' as const, est: 'completada' as const },
      { titulo: 'Organizar documentos impositivos', offset: 1, hora: '17:30', dur: 60, esf: 'mental' as const, int: 'media' as const, est: 'pendiente' as const },
      { titulo: 'Mantenimiento preventivo bicicleta', offset: 4, hora: '10:30', dur: 45, esf: 'fisico' as const, int: 'media' as const, est: 'pendiente' as const },
    ];

    for (const v of variadas) {
      const { tarea } = await crearTarea(adminUser, {
        titulo: v.titulo,
        descripcion: 'Tarea cargada en seed inicial.',
        fecha: addDaysIso(hoy, v.offset),
        horaInicio: v.hora,
        duracionMinutos: v.dur,
        tipoEsfuerzo: v.esf,
        intensidad: v.int,
      });
      if (v.est !== 'pendiente') {
        await cambiarEstadoTarea(adminUser, tarea.id, { estado: v.est });
      }
    }
  }

  // 6. Sembrar 6 fechas importantes (3 dentro de los próximos 30 días -> alertas activas)
  const existingFechas = await db
    .select({ id: fechasImportantes.id })
    .from(fechasImportantes)
    .where(eq(fechasImportantes.usuarioId, adminUser.id));

  if (existingFechas.length === 0) {
    const fechasSeed = [
      { titulo: 'Vencimiento Licencia de Conducir', descripcion: 'Sacar turno en centro de licencias y presentar libre deuda.', fecha: addDaysIso(hoy, 18), categoria: 'tramite' as const, recurrenteAnual: false },
      { titulo: 'Cumpleaños de Mamá', descripcion: 'Encargar torta y reservar mesa familiar.', fecha: addDaysIso(hoy, 24), categoria: 'celebracion' as const, recurrenteAnual: true },
      { titulo: 'Control Odontológico Semestral', descripcion: 'Limpieza y control de rutina.', fecha: addDaysIso(hoy, 28), categoria: 'salud' as const, recurrenteAnual: false },
      { titulo: 'Presentación Presupuesto Anual', descripcion: 'Reunión de objetivos con gerencia.', fecha: addDaysIso(hoy, 46), categoria: 'laboral' as const, recurrenteAnual: false },
      { titulo: 'Aniversario Familiar', descripcion: 'Organizar escapada de fin de semana.', fecha: addDaysIso(hoy, 75), categoria: 'personal' as const, recurrenteAnual: true },
      { titulo: 'Renovación VTV Automóvil', descripcion: 'Revisar luces, frenos y matafuegos.', fecha: addDaysIso(hoy, 98), categoria: 'tramite' as const, recurrenteAnual: true },
    ];

    for (const f of fechasSeed) {
      await crearFechaImportante(adminUser, { ...f, diasAnticipacion: 30 });
    }
  }

  await generarNotificacionesAnticipadas(adminUser.id);

  // 7. Sembrar prioridades iniciales del admin
  const existingPrioridades = await db
    .select({ id: prioridades.id })
    .from(prioridades)
    .where(eq(prioridades.usuarioId, adminUser.id));

  if (existingPrioridades.length === 0) {
    const priosSeed = [
      { titulo: 'Cerrar presentación trimestral sin solapamientos', descripcion: 'Terminar diapositivas y validar métricas con dirección.', nivel: 'alta' as const, fechaObjetivo: addDaysIso(hoy, 2) },
      { titulo: 'Organizar horarios laborales de la semana próxima', descripcion: 'Subir PDF de turnos y dejar bloqueados los descansos.', nivel: 'alta' as const, fechaObjetivo: addDaysIso(hoy, 3) },
      { titulo: 'Tramitar renovación de Licencia de Conducir', descripcion: 'Sacar turno online y reunir libre deuda.', nivel: 'media' as const, fechaObjetivo: addDaysIso(hoy, 15) },
      { titulo: 'Mantener constancia en gimnasio 4x semana', descripcion: 'No perder ritmo durante cierre de mes.', nivel: 'media' as const, fechaObjetivo: addDaysIso(hoy, 7) },
      { titulo: 'Ordenar archivos y comprobantes del mes', descripcion: 'Carpeta digital de facturas y recibos.', nivel: 'baja' as const, fechaObjetivo: addDaysIso(hoy, 10) },
    ];
    for (const p of priosSeed) {
      await crearPrioridad(adminUser, p);
    }
  }

  // Datos básicos de prueba para el usuario estándar (Pablo Ruiz) para validar aislamiento
  const pabloUser = mapUsuarioToPublic(userRow);
  const pabloTasks = await db
    .select({ id: tareas.id })
    .from(tareas)
    .where(eq(tareas.usuarioId, pabloUser.id));
  if (pabloTasks.length === 0) {
    await crearTarea(pabloUser, {
      titulo: 'Planificar semana personal de Pablo',
      descripcion: 'Tarea privada del usuario estándar.',
      fecha: hoy,
      horaInicio: '09:00',
      duracionMinutos: 45,
      tipoEsfuerzo: 'mental',
      intensidad: 'media',
    });
  }
}

const isDirect =
  typeof process !== 'undefined' &&
  process.argv[1] &&
  process.argv[1].endsWith('seed.ts');

if (isDirect) {
  seedDatabase()
    .then(() => {
      console.log('✅ Seed SIGTH ejecutado de forma idempotente (60 citas, 2 usuarios, 10 hábitos, 4 planificaciones, 25+ tareas, 6 fechas importantes).');
      process.exit(0);
    })
    .catch((err) => {
      console.error('❌ Error ejecutando seed:', err);
      process.exit(1);
    });
}
