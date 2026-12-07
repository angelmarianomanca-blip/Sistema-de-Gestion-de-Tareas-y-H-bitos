import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  formatDateAR,
  formatDuration,
  formatFullDateAR,
  formatMonthYearAR,
  getTodayArgentina,
} from '@/lib/format';
import type { SessionUser } from '@/lib/session';
import { listarHabitosConMes, listarHabitosLogrados } from './habitos.service';
import { obtenerPlanificacionPorId } from './planificaciones.service';
import { listarReflexiones } from './reflexiones.service';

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

/**
 * Exportación editorial a PDF del Diario de Reflexiones con diseño grabado SIGTH.
 * Soporta exportar todas las fechas o una fecha puntual (`fechaFiltro`).
 */
export async function generarPdfReflexiones(
  usuarioActual: SessionUser,
  fechaFiltro?: string
): Promise<{ buffer: Uint8Array; filename: string }> {
  const items = await listarReflexiones(usuarioActual, { fecha: fechaFiltro });

  // Agrupar por fecha (ya viene ordenado por fecha DESC, hora ASC, id ASC)
  const grupos = new Map<string, typeof items>();
  for (const item of items) {
    const arr = grupos.get(item.fecha) ?? [];
    arr.push(item);
    grupos.set(item.fecha, arr);
  }

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = 210;
  const pageH = 297;
  const marginX = 16;
  const contentW = pageW - marginX * 2;
  const bottomLimit = pageH - 20;

  // Encabezado principal estilo grabado SIGTH
  const drawCoverHeader = () => {
    doc.setFillColor(10, 12, 16);
    doc.rect(0, 0, pageW, 38, 'F');

    // Doble filete dorado grabado
    doc.setFillColor(212, 175, 55);
    doc.rect(0, 38, pageW, 1.2, 'F');
    doc.setFillColor(180, 145, 70);
    doc.rect(marginX, 11, 14, 0.8, 'F');

    doc.setTextColor(212, 175, 55);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text('SIGTH  //  DIARIO PERSONAL DE REFLEXIONES', marginX, 9);

    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(19);
    doc.text(
      fechaFiltro ? `Reflexiones — ${formatDateAR(fechaFiltro)}` : 'Libro de Reflexiones Diarias',
      marginX,
      21
    );

    doc.setTextColor(200, 205, 215);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    const resumen = `${usuarioActual.nombre}   ·   ${grupos.size} ${
      grupos.size === 1 ? 'día' : 'días'
    }   ·   ${items.length} ${items.length === 1 ? 'reflexión' : 'reflexiones'}   ·   Emitido: ${formatDateAR(
      getTodayArgentina()
    )}`;
    doc.text(resumen, marginX, 30);
  };

  const drawContinuationHeader = () => {
    doc.setFillColor(10, 12, 16);
    doc.rect(0, 0, pageW, 13, 'F');
    doc.setFillColor(212, 175, 55);
    doc.rect(0, 13, pageW, 0.6, 'F');
    doc.setTextColor(212, 175, 55);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.text('SIGTH  //  DIARIO DE REFLEXIONES', marginX, 8.5);
    doc.setTextColor(200, 205, 215);
    doc.setFont('helvetica', 'normal');
    doc.text(usuarioActual.nombre, pageW - marginX, 8.5, { align: 'right' });
  };

  drawCoverHeader();
  let y = 48;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > bottomLimit) {
      doc.addPage();
      drawContinuationHeader();
      y = 22;
    }
  };

  if (items.length === 0) {
    doc.setFillColor(246, 247, 249);
    doc.setDrawColor(220, 224, 232);
    doc.roundedRect(marginX, y, contentW, 24, 3, 3, 'FD');
    doc.setTextColor(90, 96, 110);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10.5);
    doc.text(
      'Todavía no hay reflexiones registradas para el período seleccionado.',
      pageW / 2,
      y + 13.5,
      { align: 'center' }
    );
  } else {
    for (const [fecha, lista] of grupos.entries()) {
      // Encabezado de fecha (aseguramos espacio para el banner + al menos el inicio de la primera reflexión)
      ensureSpace(34);

      doc.setFillColor(18, 22, 30);
      doc.roundedRect(marginX, y, contentW, 10.5, 2, 2, 'F');
      doc.setFillColor(212, 175, 55);
      doc.rect(marginX, y, 2.4, 10.5, 'F');

      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.text(formatFullDateAR(fecha).toUpperCase(), marginX + 6, y + 6.8);

      doc.setTextColor(212, 175, 55);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      const countTxt = `${lista.length} ${lista.length === 1 ? 'REFLEXIÓN' : 'REFLEXIONES'}`;
      doc.text(countTxt, pageW - marginX - 4, y + 6.8, { align: 'right' });

      y += 14;

      for (const ref of lista) {
        const innerX = marginX + 6;
        const innerW = contentW - 10;

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11);
        const titleLines: string[] = doc.splitTextToSize(ref.titulo, innerW - 18);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9.5);
        const bodyLines: string[] = doc.splitTextToSize(ref.contenido, innerW);

        const titleH = titleLines.length * 5.2;
        const bodyLineH = 4.7;
        const paddingTop = 5;
        const paddingBottom = 5;
        const dividerGap = 4;
        const totalBoxH = paddingTop + titleH + dividerGap + bodyLines.length * bodyLineH + paddingBottom;

        // Si cabe entera en la página actual o en una página nueva, dibujamos tarjeta grabada completa
        if (totalBoxH <= bottomLimit - 24) {
          ensureSpace(totalBoxH + 4);

          doc.setFillColor(249, 250, 252);
          doc.setDrawColor(222, 226, 234);
          doc.setLineWidth(0.3);
          doc.roundedRect(marginX, y, contentW, totalBoxH, 2.5, 2.5, 'FD');

          // Filete vertical izquierdo grabado
          doc.setFillColor(180, 145, 70);
          doc.rect(marginX, y + 1.5, 1.4, totalBoxH - 3, 'F');

          // Título y hora
          let cursorY = y + paddingTop + 3.5;
          doc.setTextColor(18, 22, 30);
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(11);
          doc.text(titleLines, innerX, cursorY);

          if (ref.hora) {
            doc.setTextColor(135, 110, 45);
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(8.5);
            doc.text(ref.hora, pageW - marginX - 4, cursorY, { align: 'right' });
          }

          cursorY += titleH - 1.5;
          doc.setDrawColor(232, 235, 240);
          doc.setLineWidth(0.25);
          doc.line(innerX, cursorY, pageW - marginX - 4, cursorY);

          cursorY += dividerGap + 1.5;
          doc.setTextColor(45, 52, 66);
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(9.5);
          doc.text(bodyLines, innerX, cursorY, { lineHeightFactor: 1.35 });

          y += totalBoxH + 4;
        } else {
          // Reflexión extra larga: dividir limpiamente entre páginas conservando el filete lateral
          ensureSpace(22);
          doc.setTextColor(18, 22, 30);
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(11);
          doc.text(titleLines, innerX, y + 4);
          if (ref.hora) {
            doc.setTextColor(135, 110, 45);
            doc.setFontSize(8.5);
            doc.text(ref.hora, pageW - marginX - 4, y + 4, { align: 'right' });
          }
          y += titleH + 4;
          doc.setDrawColor(212, 175, 55);
          doc.setLineWidth(0.35);
          doc.line(innerX, y - 1.5, pageW - marginX - 4, y - 1.5);
          y += 3;

          doc.setTextColor(45, 52, 66);
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(9.5);
          for (const line of bodyLines) {
            ensureSpace(bodyLineH + 2);
            doc.setFillColor(180, 145, 70);
            doc.rect(marginX + 1.5, y - 3.3, 0.9, bodyLineH, 'F');
            doc.text(line, innerX, y);
            y += bodyLineH;
          }
          y += 6;
        }
      }

      y += 4;
    }
  }

  // Pie de página grabado en todas las hojas
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(220, 224, 232);
    doc.setLineWidth(0.3);
    doc.line(marginX, pageH - 13, pageW - marginX, pageH - 13);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(120, 128, 142);
    doc.text(
      `SIGTH · Diario de Reflexiones · ${usuarioActual.nombre}`,
      marginX,
      pageH - 8
    );
    doc.text(`Página ${p} de ${totalPages}`, pageW - marginX, pageH - 8, { align: 'right' });
  }

  const arrayBuf = doc.output('arraybuffer');
  const suffix = fechaFiltro ? fechaFiltro : getTodayArgentina();
  return {
    buffer: new Uint8Array(arrayBuf),
    filename: `reflexiones-${suffix}.pdf`,
  };
}
