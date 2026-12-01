import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { formatDateAR, formatDuration, formatMonthYearAR } from '@/lib/format';
import type { SessionUser } from '@/lib/session';
import { listarHabitosConMes, listarHabitosLogrados } from './habitos.service';
import { obtenerPlanificacionPorId } from './planificaciones.service';

const ESTADO_TXT: Record<string, string> = {
  completada: 'Completada',
  a_medias: 'A medias',
  incompleta: 'Incompleta',
  pendiente: 'Pendiente',
};

const ANIMO_TXT: Record<string, string> = {
  excelente: 'Óptimo',
  bien: 'Estable',
  neutral: 'Neutral',
  cansado: 'Fatiga',
  estresado: 'Tensión',
  bajo: 'Bajo',
};

/**
 * Implementa RF-PL7 (CR-01): Exportación real a PDF de la planificación semanal sin Chromium.
 */
export async function generarPdfPlanificacionSemanal(
  usuarioActual: SessionUser,
  planificacionId: number
): Promise<{ buffer: Uint8Array; filename: string }> {
  const plan = await obtenerPlanificacionPorId(usuarioActual, planificacionId);
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  doc.setFillColor(10, 12, 16);
  doc.rect(0, 0, 210, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.text('SIGTH — Planificación Semanal', 14, 13);
  doc.setFontSize(9);
  doc.text(
    `Titular: ${usuarioActual.nombre}  |  Semana: ${formatDateAR(plan.semanaInicio)} al ${formatDateAR(plan.semanaFin)}  |  Estado: ${plan.estado.toUpperCase()}`,
    14,
    21
  );

  doc.setTextColor(30, 35, 45);
  doc.setFontSize(10);
  doc.text(
    `Cumplimiento: ${plan.cumplimientoPct}%   ·   Horas laborales: ${plan.horasLaborales} h   ·   Observaciones: ${plan.observaciones || '-'}`,
    14,
    36
  );

  const rows: string[][] = [];
  for (const dia of plan.dias) {
    const laboralStr =
      dia.bloquesLaborales.length > 0
        ? dia.bloquesLaborales
            .map((b) => `${b.horaInicio}-${b.horaFin} ${b.descripcion}`)
            .join('\n')
        : 'Sin bloque laboral';
    const tareasStr =
      dia.tareas.length > 0
        ? dia.tareas
            .map(
              (t) =>
                `[${ESTADO_TXT[t.estado] ?? t.estado}] ${t.horaInicio ?? '--:--'} ${t.titulo} (${formatDuration(t.duracionMinutos)}, pausa ${t.descansoRecomendadoMin}m)`
            )
            .join('\n')
        : 'Sin tareas';
    const animoStr = dia.animo
      ? `${ANIMO_TXT[dia.animo.animo] ?? dia.animo.animo}${dia.animo.nota ? ` — ${dia.animo.nota}` : ''}`
      : 'Sin registro';

    rows.push([dia.label, laboralStr, tareasStr, animoStr]);
  }

  autoTable(doc, {
    startY: 42,
    head: [['Día', 'Jornada Laboral', 'Tareas, Hábitos y Descansos', 'Ánimo']],
    body: rows,
    styles: { fontSize: 8, cellPadding: 2.5, overflow: 'linebreak' },
    headStyles: { fillColor: [18, 22, 30], textColor: [255, 255, 255] },
    columnStyles: {
      0: { cellWidth: 28 },
      1: { cellWidth: 45 },
      2: { cellWidth: 82 },
      3: { cellWidth: 27 },
    },
  });

  const arrayBuf = doc.output('arraybuffer');
  return {
    buffer: new Uint8Array(arrayBuf),
    filename: `planificacion-semana-${plan.semanaInicio}.pdf`,
  };
}

/**
 * Implementa RF-HA7 (CR-01): Exportación real a PDF del reporte mensual de hábitos y logrados.
 */
export async function generarPdfHabitosMensual(
  usuarioActual: SessionUser,
  anio?: number,
  mes?: number
): Promise<{ buffer: Uint8Array; filename: string }> {
  const [mensual, logrados] = await Promise.all([
    listarHabitosConMes(usuarioActual, anio, mes),
    listarHabitosLogrados(usuarioActual),
  ]);

  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const periodo = formatMonthYearAR(mensual.anio, mensual.mes);

  doc.setFillColor(10, 12, 16);
  doc.rect(0, 0, 297, 24, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(15);
  doc.text(`SIGTH — Reporte Mensual de Hábitos (${periodo})`, 14, 12);
  doc.setFontSize(9);
  doc.text(
    `Titular: ${usuarioActual.nombre}  |  Hábitos activos: ${mensual.habitos.length}  |  Logrados acumulados: ${logrados.estadisticas.totalLogrados}`,
    14,
    19
  );

  const dayHeaders = Array.from({ length: mensual.diasEnMes }, (_, i) =>
    String(i + 1)
  );
  const head = [['Hábito', ...dayHeaders, 'Avance']];
  const monthStr = String(mensual.mes).padStart(2, '0');

  const body = mensual.habitos.map((h) => {
    const cells = Array.from({ length: mensual.diasEnMes }, (_, i) => {
      const iso = `${mensual.anio}-${monthStr}-${String(i + 1).padStart(2, '0')}`;
      const st = h.registrosMes[iso];
      if (st === 'completada') return 'V';
      if (st === 'a_medias') return 'N';
      if (st === 'incompleta') return 'R';
      return '-';
    });
    return [h.nombre, ...cells, `${h.progreso.porcentaje}%`];
  });

  autoTable(doc, {
    startY: 30,
    head,
    body,
    styles: { fontSize: 6.5, halign: 'center', cellPadding: 1.2 },
    headStyles: { fillColor: [18, 22, 30], textColor: [255, 255, 255] },
    columnStyles: { 0: { halign: 'left', cellWidth: 48 } },
    didParseCell(data) {
      if (data.section === 'body' && data.column.index > 0 && data.column.index <= mensual.diasEnMes) {
        if (data.cell.raw === 'V') {
          data.cell.styles.fillColor = [16, 185, 129];
          data.cell.styles.textColor = [255, 255, 255];
        } else if (data.cell.raw === 'N') {
          data.cell.styles.fillColor = [245, 158, 11];
          data.cell.styles.textColor = [0, 0, 0];
        } else if (data.cell.raw === 'R') {
          data.cell.styles.fillColor = [244, 63, 94];
          data.cell.styles.textColor = [255, 255, 255];
        }
      }
    },
  });

  if (logrados.habitos.length > 0) {
    const finalY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 120;
    doc.setTextColor(30, 35, 45);
    doc.setFontSize(11);
    doc.text('Hábitos Logrados (Archivo Histórico)', 14, finalY + 10);

    autoTable(doc, {
      startY: finalY + 14,
      head: [['Hábito Logrado', 'Inicio', 'Fecha Logro', 'Días Cumplidos', 'Éxito']],
      body: logrados.habitos.map((h) => [
        h.nombre,
        formatDateAR(h.fechaInicio),
        formatDateAR(h.fechaLogro),
        `${h.diasCumplidos}/${h.duracionObjetivoDias}`,
        `${h.porcentajeLogro}%`,
      ]),
      styles: { fontSize: 8 },
      headStyles: { fillColor: [180, 145, 70], textColor: [0, 0, 0] },
    });
  }

  const arrayBuf = doc.output('arraybuffer');
  return {
    buffer: new Uint8Array(arrayBuf),
    filename: `reporte-habitos-${mensual.anio}-${monthStr}.pdf`,
  };
}
