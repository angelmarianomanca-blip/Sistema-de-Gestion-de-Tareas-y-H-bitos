'use client';

import React from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Filler,
  Tooltip,
  Legend,
} from 'chart.js';
import { Bar, Doughnut, Line } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Filler,
  Tooltip,
  Legend
);

interface DashboardChartsProps {
  cumplimientoDiario30Dias: { fecha: string; label: string; porcentaje: number }[];
  distribucionEstadosMes: { completada: number; aMedias: number; incompleta: number };
  animoVsCumplimientoSemanal: { label: string; cumplimiento: number; animoScore: number }[];
}

export function DashboardCharts({
  cumplimientoDiario30Dias,
  distribucionEstadosMes,
  animoVsCumplimientoSemanal,
}: DashboardChartsProps) {
  const grid = 'rgba(255,255,255,0.05)';
  const tick = '#6B7280';

  return (
    <section className="grid grid-cols-1 lg:grid-cols-3 gap-6 pt-4 animate-reveal delay-3">
      <div className="sx-surface p-5">
        <div className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-neutral-400 mb-3">
          Cumplimiento 30 días
        </div>
        <div className="h-44">
          <Line
            data={{
              labels: cumplimientoDiario30Dias.map((d, i) => (i % 3 === 0 ? d.label : '')),
              datasets: [
                {
                  label: '% Cumplimiento',
                  data: cumplimientoDiario30Dias.map((d) => d.porcentaje),
                  borderColor: '#FFFFFF',
                  backgroundColor: 'rgba(255,255,255,0.06)',
                  borderWidth: 1.5,
                  fill: true,
                  tension: 0.32,
                  pointRadius: 0,
                },
              ],
            }}
            options={{
              responsive: true,
              maintainAspectRatio: false,
              plugins: { legend: { display: false } },
              scales: {
                x: { ticks: { color: tick, font: { size: 9 } }, grid: { display: false } },
                y: { min: 0, max: 100, ticks: { color: tick, font: { size: 9 } }, grid: { color: grid } },
              },
            }}
          />
        </div>
      </div>

      <div className="sx-surface p-5">
        <div className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-neutral-400 mb-3">
          Estados del mes
        </div>
        <div className="h-44">
          <Doughnut
            data={{
              labels: ['Completada', 'A medias', 'Incompleta'],
              datasets: [
                {
                  data: [
                    distribucionEstadosMes.completada,
                    distribucionEstadosMes.aMedias,
                    distribucionEstadosMes.incompleta,
                  ],
                  backgroundColor: ['#34d399', '#fbbf24', '#f43f5e'],
                  borderWidth: 0,
                },
              ],
            }}
            options={{
              responsive: true,
              maintainAspectRatio: false,
              cutout: '72%',
              plugins: {
                legend: {
                  position: 'bottom',
                  labels: { color: '#9CA3AF', boxWidth: 8, usePointStyle: true, font: { size: 10 } },
                },
              },
            }}
          />
        </div>
      </div>

      <div className="sx-surface p-5">
        <div className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-neutral-400 mb-3">
          Ánimo vs. Cumplimiento
        </div>
        <div className="h-44">
          <Bar
            data={{
              labels: animoVsCumplimientoSemanal.map((s) => s.label),
              datasets: [
                {
                  label: 'Cumpl.',
                  data: animoVsCumplimientoSemanal.map((s) => s.cumplimiento),
                  backgroundColor: '#FFFFFF',
                  borderRadius: 6,
                },
                {
                  label: 'Ánimo',
                  data: animoVsCumplimientoSemanal.map((s) => s.animoScore),
                  backgroundColor: 'rgba(255,255,255,0.22)',
                  borderRadius: 6,
                },
              ],
            }}
            options={{
              responsive: true,
              maintainAspectRatio: false,
              plugins: {
                legend: {
                  position: 'bottom',
                  labels: { color: '#9CA3AF', boxWidth: 8, usePointStyle: true, font: { size: 10 } },
                },
              },
              scales: {
                x: { ticks: { color: tick, font: { size: 9 } }, grid: { display: false } },
                y: { min: 0, max: 100, ticks: { color: tick, font: { size: 9 } }, grid: { color: grid } },
              },
            }}
          />
        </div>
      </div>
    </section>
  );
}
