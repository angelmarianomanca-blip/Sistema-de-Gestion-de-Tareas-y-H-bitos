# GESTIÓN DE DESARROLLO DE SOFTWARE — UNIDAD N.º 6
# TRABAJO PRÁCTICO N.º 5
## PARTE A: SEGUIMIENTO Y CONTROL

| Ficha de Control | Datos y Parámetros del Proyecto |
| :--- | :--- |
| **Proyecto / TFI** | Sistema Integral de Gestión de Tareas, Planificación Semanal y Control de Hábitos (SIGTH) |
| **Punto de Control** | Auditoría al Cierre de la Semana 5 (50 % del Cronograma Global) |
| **Hito Auditado** | Hito H2 — MVP Tareas Avanzadas + Importador PDF con Gemini y Planificación Semanal |
| **Línea Base del Proyecto (TP 3 / TP 4)** | 10 Semanas · 8 Paquetes (26 tareas) · $BAC = 415,0\text{ hs}$ PERT ($\sigma = 13,5\text{ hs}$) / $456,0\text{ hs}$ Juicio de Expertos (Línea base adoptada: $435,5\text{ hs}$) |
| **Capacidad Neta Semanal** | 44,6 hs/semana (52,5 hs brutas con factor de productividad real del 85 %) |
| **Fecha de Corte / Control** | Fin de Semana 5 (Mitad exacta del cronograma de 10 semanas) |
| **Diagnóstico Integrado** | **EN CONTROL** — Desvío técnico leve dentro del margen de Juicio de Expertos (0 % Riesgos Materializados) |

---

## 1. Indicadores de Seguimiento a la Fecha de Corte (Fin de Semana 5)

Se establece como fecha de corte formal el cierre de la **Semana 5** (punto de auditoría del Hito H2). Según la línea base planificada en el TP N.º 4 ($BAC_{\text{PERT}} = 415,0\text{ hs}$ / $435,5\text{ hs}$ adoptadas), a esta fecha debían encontrarse finalizados los Paquetes 1, 2 y 3, más las tareas 4.1 y 4.2 del Paquete 4 ($16,0 + 19,0 = 35,0\text{ hs}$). Esto configuraba un Valor Planificado acumulado de **$PV = 233,0\text{ hs}$**, equivalente al **56,1 %** del BAC PERT.

| Dimensión | Indicador y Fórmula | Meta / Línea Base | Valor Real al Corte | Estado y Diagnóstico |
| :--- | :--- | :--- | :--- | :--- |
| **1. Cronograma**<br>*(Físico y Temporal)* | • Avance Planificado ($PV\%$)<br>• Avance Físico Real ($EV\%$)<br>• Variación ($SV = EV - PV$)<br>• Desempeño ($SPI = EV / PV$)<br>• Cumplimiento Hitos H1 y H2 | • $PV = 233,0\text{ hs}$ (56,1 %)<br>• $SPI$ meta $\ge 0,95$<br>• H1 (S2) y H2 (S5) al 100 % | • $EV = 219,7\text{ hs}$ (52,9 %)<br>• $SV = -13,3\text{ hs}$ (-3,2 %)<br>• $SPI = 0,943$ (94,3 %)<br>• H1: 100 % \| H2: 100 % (Tareas + IA) | **DESVÍO LEVE (ÁMBAR)**<br>Hito H2 cumplido en Tareas e Importador PDF Gemini; atraso de 13,3 hs (~1,5 días laborables) en el cierre de la barra horizontal mensual de hábitos (tarea 4.2 al 30 %). |
| **2. Esfuerzo / Costo**<br>*(Horas-Hombre)* | • Esfuerzo Real Imputado ($AC$)<br>• Variación Esfuerzo ($CV = EV - AC$)<br>• Eficiencia ($CPI = EV / AC$)<br>• Proyección ($EAC = BAC / CPI$) | • $PV$ a S5 $= 233,0\text{ hs}$<br>• $BAC_{\text{PERT}} = 415,0\text{ hs}$<br>• Techo J. Exp. $= 456,0\text{ hs}$<br>• $CPI$ meta $\ge 0,95$ | • $AC = 236,0\text{ hs}$ (56,9 %)<br>• $CV = -16,3\text{ hs}$<br>• $CPI = 0,931$ (93,1 %)<br>• $EAC = 445,8\text{ hs}$ | **DENTRO DEL TECHO (VERDE)**<br>Se consumieron 16,3 hs más que PERT, proyectando un cierre ($EAC = 445,8\text{ hs}$) cómodamente por debajo del techo de 456,0 hs de Juicio de Expertos. |
| **3. Riesgos**<br>*(Matriz TP N.º 4)* | • Tasa Materialización<br>• Efectividad Mitigaciones<br>• Desvíos por Causas Externas | • 5 riesgos (RI1 a RI5)<br>• Meta: 0 riesgos críticos materializados | • **0 de 5 materializados (0,0 %)**<br>• Mitigaciones RI1 y RI2 100 % efectivas | **ÓPTIMO (VERDE)**<br>Ningún riesgo se materializó. El desvío es estrictamente técnico y responde al ajuste fino del extractor PDF con Gemini y del motor de dependencias. |

### Interpretación Conjunta y Diagnóstico Metodológico
El 0 % de riesgos materializados demuestra que la calibración temprana de *prompts* estructurados para PDFs laborales (RI1) y el control del alcance (RI2) evitaron bloqueos. Al contrastar $AC = 236,0\text{ hs}$ contra $PV = 233,0\text{ hs}$, se confirma que el equipo mantuvo su capacidad semanal planificada (+3,0 hs). El valor ganado ($EV = 219,7\text{ hs}$, $SPI = 0,943$, $CPI = 0,931$) evidencia que los Paquetes 1, 2 y 3 convergieron en la práctica hacia las estimaciones de **Juicio de Expertos** (83, 67 y 65 hs reales frente a 84, 67 y 65 hs de J. Exp.), ratificando la solidez de la banda de estimación definida en el TP N.º 3.

---

## 2. Comparación Planificado vs. Real (Semanas 1 a 5)

### 2.1 Evolución Semanal Acumulada (Línea Base PERT vs. Valor Ganado y Esfuerzo Real)

| Semana / Hito | Planificado ($PV$) | Real Ganado ($EV$) | Esfuerzo Real ($AC$) | Variaciones y Estado de Tareas |
| :--- | :--- | :--- | :--- | :--- |
| **Semana 1** | 44,0 hs \| **44,0 hs** (10,6 %) | 44,0 hs \| **44,0 hs** (10,6 %) | 46,0 hs \| **46,0 hs** | $SV = 0,0\text{h}$ ($SPI\ 1,00$) \| $CV = -2,0\text{h}$ ($CPI\ 0,96$)<br>1.1, 1.2 y avance de 1.3 cerrados. Diseño de grilla semanal y barra mensual insumió 21 hs (J. Exp.). |
| **Semana 2 (★ H1)** | 45,0 hs \| **89,0 hs** (21,4 %) | 45,0 hs \| **89,0 hs** (21,4 %) | 48,0 hs \| **94,0 hs** | $SV = 0,0\text{h}$ ($SPI\ 1,00$) \| $CV = -5,0\text{h}$ ($CPI\ 0,95$)<br>Paquete 1 cerrado al 100 % (★ Hito H1 cumplido, citas bíblicas activas) e inicio de 2.1. |
| **Semana 3** | 48,0 hs \| **137,0 hs** (33,0 %) | 44,0 hs \| **133,0 hs** (32,0 %) | 47,0 hs \| **141,0 hs** | $SV = -4,0\text{h}$ ($SPI\ 0,97$) \| $CV = -8,0\text{h}$ ($CPI\ 0,94$)<br>2.1 y 2.2 (dependencias desplegables + descansos recomendados) cerrados con precisión J. Exp. |
| **Semana 4** | 48,0 hs \| **185,0 hs** (44,6 %) | 44,0 hs \| **177,0 hs** (42,7 %) | 48,0 hs \| **189,0 hs** | $SV = -8,0\text{h}$ ($SPI\ 0,96$) \| $CV = -12,0\text{h}$ ($CPI\ 0,94$)<br>Se cierra Paquete 2 (100 %) y se completan 3.1 y 3.2 (integración PDF Gemini y borrador editable). |
| **Semana 5 (★ H2)** | 48,0 hs \| **233,0 hs** (56,1 %) | 42,7 hs \| **219,7 hs** (52,9 %) | 47,0 hs \| **236,0 hs** | $SV = -13,3\text{h}$ ($SPI\ 0,943$) \| $CV = -16,3\text{h}$ ($CPI\ 0,931$)<br>Se cierra Paquete 3 (100 %, ★ Hito H2 aprobado) y 4.1. Resta 70 % de 4.2 (13,3 hs). |

### 2.2 Desempeño Acumulado por Paquete de Trabajo al Corte (Fin S5)

| Paquete de Trabajo | Planificado ($PV$) | Ganado Real ($EV$) | Esfuerzo Real ($AC$) | Estado al Corte |
| :--- | :---: | :---: | :---: | :--- |
| Paquete 1: Plataforma Base, Diseño Híbrido, PWA y Citas | 78,0 hs (100 %) | 78,0 hs (100 %) | 83,0 hs | **COMPLETADO** (J. Exp.: 84 hs) |
| Paquete 2: Tareas, Esfuerzo/Descansos y Dependencias | 61,0 hs (100 %) | 61,0 hs (100 %) | 67,0 hs | **COMPLETADO** (J. Exp.: 67 hs) |
| Paquete 3: Importador PDF Gemini y Planif. Semanal | 59,0 hs (100 %) | 59,0 hs (100 %) | 65,0 hs | **COMPLETADO** (J. Exp.: 65 hs) |
| Paquete 4: Control de Hábitos (4.1 y 4.2) | 35,0 hs (72,9 %) | 21,7 hs (45,2 %) | 21,0 hs | **EN CURSO** (Resta 70 % de 4.2) |
| **TOTALES AL CORTE (S5)** | **233,0 hs** | **219,7 hs** | **236,0 hs** | **Desvío: -13,3 hs en cronograma** |

---

## 3. Análisis de Desvíos y Causa Raíz

* **Descarte de bloqueos externos (0 % riesgos activados):** Los PDFs laborales de muestra y credenciales de Google Gemini estuvieron disponibles a tiempo, y no se incorporaron cambios no autorizados.
* **Causa Raíz Primaria — Convergencia de horas hacia Juicio de Expertos en el motor de IA y dependencias:**
  * **Paquete 2 (Tareas, Esfuerzo/Descansos y Dependencias):** PERT estimaba 61,0 hs frente a 67,0 hs de Juicio de Expertos. Garantizar el despliegue jerárquico de tareas hijas (ej. turno médico 10/11 $\to$ estudio 15/11) manteniendo su proyección independiente en el día destino y calibrar las reglas de descanso por tipo de esfuerzo consumió exactamente 67,0 hs reales.
  * **Paquete 3 (Importador PDF Gemini y Planificación Semanal):** PERT estimaba 59,0 hs frente a 65,0 hs de Juicio de Expertos. Ajustar el esquema JSON de salida de Gemini para reconocer correctamente nombres, turnos partidos y franjas horarias en distintos diseños de PDF demandó 65,0 hs reales.
  * **Efecto de desplazamiento:** Esas ~16 hs adicionales respecto a PERT desplazaron 13,3 hs de la interfaz de barra horizontal mensual de hábitos (tarea 4.2) al arranque de la Semana 6.

---

## 4. Plan de Acción Correctiva y Recuperación

| Código y Acción Correctiva | Causa Raíz que Resuelve | Implementación Operativa Concreta | Impacto Cuantificable |
| :--- | :--- | :--- | :--- |
| **AC-1: Reutilización de componentes de grilla/estados en Hábitos (4.2/4.3) y automatización de pruebas de sincronización (5.1/5.2)** | Desfasaje de -13,3 hs al cierre de S5 por mayor esfuerzo en el motor de tareas y extracción PDF con Gemini. | • Reutilizar el selector de estados tri-color (verde/naranja/rojo) y componentes de tabla ya probados en la planificación semanal para acelerar la barra horizontal mensual y la galería de «Hábitos Logrados» (ahorro de **5,0 hs** en Paquete 4).<br>• Aplicar plantillas *seed* de hábitos recurrentes y pruebas automatizadas de sincronización bidireccional para acelerar la integración en S6–S7 (ahorro de **6,0 hs** en Paquete 5). | • Recupera **11,0 hs netas** antes del Hito H3 (Fin S7).<br>• Eleva el $SPI$ nuevamente por encima de $0,98$. |
| **AC-2: Absorción del margen restante en la holgura de Semanas 9 y 10** | Brecha residual de esfuerzo (+9,9 % entre PERT y Juicio de Expertos). | • En el Gantt (TP 4), las Semanas 9 y 10 conservan holgura frente a la capacidad neta de 44,6 hs/sem.<br>• Se asigna esa reserva para absorber el saldo remanente sin estrés ni costos adicionales. | • Garantiza el cierre del Hito H4 en la Semana 10 dentro de la línea base adoptada (435,5 hs) y bajo el techo de 456,0 hs. |

---

## 5. Reporte de Avance para Interesados Clave (1 Página Ejecutiva)

> **REPORTE EJECUTIVO DE AVANCE N.º 02 — CORTE SEMANA 5 (MITAD DE PROYECTO)**  
> **Estado:** EN CONTROL · **52,9 % Avance Físico Real** · **0 % Riesgos Materializados**  
> **Para:** Usuario Titular / Administración del Proyecto SIGTH

1. **Resumen de Estado:** Al cumplirse la mitad exacta del cronograma (Semana 5 de 10), el sistema registra un avance real del 52,9 % frente al 56,1 % planificado, manteniendo intacta la fecha de entrega final al cierre de la Semana 10.
2. **Módulos Ya Completados y Operativos (100 %):**
   * **Plataforma Base, Roles, PWA y Citas Bíblicas Diarias:** Acceso privado por rol, diseño adaptativo PC/Móvil, instalación directa en celular y rotación diaria de citas bíblicas (prosperidad, ánimo, aliento, perseverancia, fe y confianza) validados.
   * **Motor Avanzado de Tareas:** Repeticiones, horas, tipo de esfuerzo, descansos recomendados y tareas con dependencias desplegables proyectadas en su fecha destino al 100 %.
   * **Importador PDF con Google Gemini y Planificación Semanal:** Reconocimiento automático de nombre, días y franja laboral desde PDF, edición/aceptación humana, historial semanal agrupado por mes, estados (verde/naranja/rojo) y registro de estado de ánimo al 100 %.
3. **Explicación de la Leve Variación (~1,5 días):** La diferencia de 13,3 horas se destinó a perfeccionar la precisión de lectura de PDFs laborales con Gemini y las dependencias entre tareas. Se mantiene dentro del margen previsto de Juicio de Expertos (456 hs máximas), sin costos extra ni impacto en la fecha final.
4. **Próximo Punto de Control (Fin Semana 7 — Hito H3):** Entregaremos el módulo completo de Control de Hábitos (barra horizontal mensual de colores y lista de «Hábitos Logrados») conectado con sincronización bidireccional automática hacia las tareas semanales.
