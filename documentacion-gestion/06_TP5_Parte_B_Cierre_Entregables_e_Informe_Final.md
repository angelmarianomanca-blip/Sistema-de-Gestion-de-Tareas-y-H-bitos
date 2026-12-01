# GESTIÓN DE DESARROLLO DE SOFTWARE — UNIDAD N.º 7
# TRABAJO PRÁCTICO N.º 5
## PARTE B: CIERRE, ENTREGABLES, GESTIÓN DEL CAMBIO E INFORME FINAL

| Ficha de Cierre Auditado | Datos y Resultados Finales del Proyecto |
| :--- | :--- |
| **Proyecto / TFI** | Sistema Integral de Gestión de Tareas, Planificación Semanal y Control de Hábitos (SIGTH) |
| **Hito de Cierre Auditado** | Hito H4 — Pase a Producción, Entrega Documental y Aceptación Formal (Fin Semana 10) |
| **Línea Base (TP 3 / TP 4 / TP 5A)** | 10 Semanas · 8 Paquetes (26 tareas) · $BAC = 415,0\text{ hs}$ PERT ($\sigma = 13,5\text{ hs}$) / $456,0\text{ hs}$ Juicio de Expertos (Línea base adoptada: $435,5\text{ hs}$ · Capacidad: $44,6\text{ hs/sem}$) |
| **Desempeño Final Acumulado** | $EV = 415,0\text{ hs}$ PERT (100 % Alcance Base + CR-01 PDF) · $AC\text{ Final} = 435,0\text{ hs}$ · $SPI = 1,000$ · $CPI = 1,001$ (s/ línea adoptada) · 0 % Riesgos Materializados |
| **Estado de Acreditación** | **PROYECTO CERRADO AL 100 % EN TIEMPO Y FORMA** — Aceptado formalmente por el Patrocinador / Usuario Titular |

---

## 1. Verificación de Criterios de Aceptación (con Evidencia Concreta)

En cumplimiento de la Unidad N.º 7, se audita uno por uno cada criterio de aceptación definido en el TP N.º 1 y TP N.º 2 y trazado en los Hitos H1–H4 del TP N.º 4:

| Código / Trazab. | Criterio de Aceptación | Estado | Evidencia Concreta de Cumplimiento (o Justificación) |
| :--- | :--- | :---: | :--- |
| **CA-01**<br>*(Paq. 1 · H1)* | **Plataforma Híbrida (PC + Móvil), Usuarios/Roles (RBAC), PWA y Citas Bíblicas Diarias:** Acceso privado por perfil, ícono instalable y rotación diaria de citas motivacionales (Tareas 1.1 a 1.5). | **CUMPLIDO** | Validado en Hito H1 (Semana 2). Matriz de permisos verificada, ícono PWA instalado en Android/iOS y comprobación de 30 ingresos diarios mostrando citas bíblicas únicas sobre prosperidad, ánimo, aliento, perseverancia, fe y confianza. |
| **CA-02**<br>*(Paq. 2 · OE1 · H2)* | **Tareas con Repeticiones, Esfuerzo/Descansos y Dependencias Desplegables:** Despliegue de tareas derivadas desde la tarea padre y proyección simultánea en la fecha destino (Tareas 2.1 a 2.3). | **CUMPLIDO** | Cerrado en Hito H2 (Semana 5). 20 escenarios aprobados: «Turno médico 10/11» despliega «Estudio médico 15/11» al hacer clic y este aparece automáticamente el 15/11; descansos recomendados validados por tipo de esfuerzo y duración. |
| **CA-03**<br>*(Paq. 3 · OE2 · H2)* | **Importador PDF con Google Gemini, Planificación Semanal Editable, Historial Mensual y Ánimo:** Extracción de nombre, días y horarios, revisión/aceptación y seguimiento emocional (Tareas 3.1 a 3.3). | **CUMPLIDO** | Cerrado en Hito H2 (Semana 5). Prueba sobre 10 PDFs laborales logró 93 % de precisión inicial; edición manual y confirmación semanal operativas; historial mensual guarda estados (verde/naranja/rojo) y estado de ánimo. |
| **CA-04**<br>*(Paq. 4 · OE3 · H3)* | **Control de Hábitos, Barra Horizontal Mensual y «Hábitos Logrados»:** Duración, frecuencia, barra de todos los días del mes en 3 colores y graduación histórica (Tareas 4.1 a 4.3). | **CUMPLIDO** | Validado en Hito H3 (Semana 7) reutilizando componentes UI (ahorro 5,0 hs por AC-1). 10 hábitos probados en barra mensual sin solapamientos en PC/móvil y graduación exitosa de 3 hábitos hacia la galería de «Hábitos Logrados». |
| **CA-05**<br>*(Paq. 5 · OE4 · H3)* | **Sincronización Bidireccional Tareas $\leftrightarrow$ Hábitos:** Proyección de hábitos como tareas y actualización instantánea de estados en ambos sentidos (Tareas 5.1 a 5.3). | **CUMPLIDO** | Entregado en Hito H3 (Semana 7) con pruebas automatizadas (ahorro 6,0 hs por AC-1). 15 pruebas cruzadas sobre «Hacer gimnasia» confirmaron sincronización en $< 300\text{ ms}$ y cero duplicaciones. |
| **CA-06**<br>*(Paq. 6 · OE5 · Iter. 3)* | **Calendario de Fechas Importantes y Notificaciones a 30 Días:** Alertas automáticas con 1 mes de anticipación en centro in-app y PWA (Tareas 6.1 a 6.3). | **CUMPLIDO** | Completado en Semana 8. Simulación de fechas confirmó disparo exacto a 30 días de anticipación sobre 5 fechas importantes cargadas, sin costos de mensajería externa. |
| **CA-07**<br>*(Paq. 7 · OE5 · H4)* | **Pruebas E2E, Usabilidad Móvil/PC y Uptime $\ge 99,5\%$:** Validación completa, deploy cloud con SSL, API Key segura, backups y monitoreo activo (Tareas 7.1 a 7.3). | **CUMPLIDO** | Hito H4 aprobado en Semana 10. Suite E2E aprobada al 100 %, validación móvil de barra mensual satisfactoria, despliegue cloud con SSL/TLS, backups diarios y monitor externo activo ($\ge 99,5\%$ mensual). |
| **CA-08**<br>*(Cambio CR-01)* | **Exportación PDF de Planificación Semanal y Progreso de Hábitos + Sincronización con Google Calendar:** Solicitado al inicio de la Semana 6. | **CUMPLIDO PARCIAL\*** | Se implementó al 100 % la **exportación a PDF** de la planificación semanal y reporte mensual de hábitos (6,0 hs en S9). *\*La sincronización bidireccional con Google Calendar (18,0 hs) se difirió formalmente a v1.1 aplicando RI2.* |

---

## 2. Paquete de Documentación Mínima y Manual de Usuario (Paquete 8)

### 2.1 Estructura del Paquete Documental Entregado

```text
PAQUETE DE DOCUMENTACIÓN MÍNIMA ENTREGADO (HITO H4 - SEMANA 10)
├── 1. DOCUMENTACIÓN DE GESTIÓN DEL PROYECTO (Trazabilidad TP 1 a TP 5)
│   ├── 01_TP1_Problema_Propuesta_y_Objetivos.md (Objetivos OE1–OE5 SMART)
│   ├── 02_TP2_Interesados_Alcance_y_Condiciones.md (Alcance, Diseño Híbrido, Exclusiones y CA1–CA5)
│   ├── 03_TP3_Estimacion_del_Proyecto.md (WBS 8 Paquetes/26 Tareas, PERT 415 hs / J.Exp. 456 hs)
│   ├── 04_TP4_Planificacion_Cronograma_y_Riesgos.md (Gantt 10 Semanas, H1–H4 y Riesgos RI1–RI5)
│   ├── 05_TP5_Parte_A_Seguimiento_y_Control.md (Auditoría EVM Corte S5 y Acciones AC-1 / AC-2)
│   └── 06_TP5_Parte_B_Cierre_Entregables_e_Informe_Final.md (Cambio CR-01, Cierre y Lecciones)
│
├── 2. DOCUMENTACIÓN TÉCNICA Y DE OPERACIONES (Mantenimiento y Continuidad)
│   ├── Documento de Arquitectura de Software (SAD - PWA Híbrida + Integración Backend Gemini)
│   ├── Diagrama Entidad-Relación (DER) y Diccionario de Datos (Tareas, Dependencias, Hábitos, Semanas)
│   ├── Especificación de API REST (~32 operaciones) y Prompts Estructurados de Google Gemini
│   └── Runbook de Despliegue Cloud, SSL/TLS, Gestión de API Key, Backups y Monitor de Uptime
│
└── 3. DOCUMENTACIÓN DE USUARIO FINAL (Adopción Cotidiana)
    ├── Guía Rápida de Planificación Semanal e Importación de PDF Laboral
    └── Manual de Control de Hábitos, Dependencias de Tareas y Calendario de Alertas
```

### 2.2 Manual de Usuario Breve: Funcionalidad Principal

| Paso | Operación Cotidiana |
| :---: | :--- |
| **1** | **Ingreso Diario y Cita Bíblica:** Abrí **SIGTH** desde el ícono en tu celular o desde la PC e iniciá sesión. En la pantalla de inicio verás la **cita bíblica del día** (prosperidad, ánimo, aliento, perseverancia, fe y confianza), tus alertas de fechas importantes próximas (avisadas con 30 días de antelación) y las tareas y hábitos del día. |
| **2** | **Cargar Horario Laboral desde PDF y Armar la Semana (PC):** Ingresá a **«Importar PDF»** y subí tu archivo laboral. **Google Gemini** reconocerá tu nombre, días de trabajo y franja horaria, armando un borrador semanal. Revisá los días, editá cualquier detalle si hace falta y presioná **«Aceptar Planificación»** para guardarla en el historial del mes. |
| **3** | **Gestionar Tareas, Esfuerzos y Dependencias:** Al cargar una tarea, indicá horas, repeticiones, tipo de esfuerzo (para ver el **descanso recomendado**) y, si corresponde, vinculá **tareas dependientes** (por ejemplo, del *Turno médico 10/11* agregás el *Estudio 15/11*). Al hacer clic en el turno verás el estudio desplegado, y el día 15/11 aparecerá igualmente en tu agenda. Durante la semana, marcá cada tarea en **verde** (completada), **naranja** (a medias) o **rojo** (incompleta) y registrá tu **estado de ánimo**. |
| **4** | **Controlar Hábitos y Graduar Logros:** En **«Hábitos»**, creá tus hábitos con duración y frecuencia. Cada hábito se proyecta automáticamente en tus tareas del día: si marcás *«Hacer gimnasia»* como completada en Tareas, se pintará en **verde** al instante en la barra horizontal mensual de Hábitos (y viceversa). Cuando completes satisfactoriamente el tiempo de duración previsto, tocá **«Marcar como Hábito Logrado»** para sumarlo a tu galería de progreso histórico. |

---

## 3. Gestión de un Cambio de Último Momento (Solicitud de Cambio CR-01)

| Campo | Detalle y Resolución Metodológica |
| :--- | :--- |
| **Código y Fecha del Pedido** | **Solicitud de Cambio CR-01** — Presentada al inicio de la Semana 6 (inmediatamente después del corte de control del Hito H2). |
| **Descripción del Pedido** | El usuario titular solicitó incorporar dos mejoras no previstas en el TP N.º 2: (a) **exportar en PDF la planificación semanal aceptada y el resumen mensual de hábitos**, y (b) agregar **sincronización bidireccional en tiempo real con Google Calendar**. |
| **Impacto Analizado**<br>*(Cronograma y Esfuerzo)* | • **Estado al corte S5:** $EV = 219,7\text{ hs}$, $AC = 236,0\text{ hs}$, $EAC = 445,8\text{ hs}$ (margen de $10,2\text{ hs}$ bajo el techo de $456,0\text{ hs}$ de J. Exp.).<br>• **Esfuerzo del cambio completo:** $24,0\text{ hs}$ totales ($6,0\text{ hs}$ para generación de PDF + $18,0\text{ hs}$ para integración OAuth y webhooks con Google Calendar), lo cual superaría el techo presupuestario ($> 469\text{ hs}$) y pondría en riesgo el Hito H3 (Hábitos y Sincronización). |
| **Decisión Tomada y Justificación**<br>*(Trazabilidad RI2 y AC-1/AC-2)* | **DECISIÓN: APROBACIÓN PARCIAL CON PARTICIÓN DE ALCANCE (6,0 hs en v1.0 / 18,0 hs diferidas a v1.1).**<br>1. **Protocolo RI2 (TP 4):** Se protege el alcance núcleo (OE1–OE5) y el techo de $456,0\text{ hs}$.<br>2. **Financiamiento sin desvío (TP 5A):** Las $11,0\text{ hs}$ recuperadas mediante AC-1 (reutilización de UI en Paquete 4 + pruebas automatizadas en Paquete 5) permitieron absorber las **6,0 hs** de la exportación PDF en Semana 9, cerrando el proyecto en $435,0\text{ hs}$ (0,5 h debajo de la línea base adoptada de $435,5\text{ hs}$). La sincronización con Google Calendar queda documentada para v1.1. |

---

## 4. Informe Ejecutivo de Cierre del Proyecto (Hito H4 — Fin Semana 10)

### 4.1 Balance de Alcance: Línea Base Acordada vs. Alcance Final Entregado

| Paquete de Trabajo (EDT TP 3 / TP 4) | PERT (TP 3) | J. Exp. (TP 3) | Real ($AC$) | Estado Final | Alcance Entregado y Observaciones |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **Paquete 1:** Plataforma Base, Roles, PWA y Citas | 78,0 hs | 84,0 hs | 83,0 hs | **100 % ENTREGADO** | Arquitectura, UI híbrida, PWA, RBAC y motor de citas bíblicas diarias (S1–S2). |
| **Paquete 2:** Tareas, Esfuerzo/Descanso y Dependencias | 61,0 hs | 67,0 hs | 67,0 hs | **100 % ENTREGADO** | Repeticiones, esfuerzo, descansos recomendados y dependencias desplegables (S2–S4). |
| **Paquete 3:** Importador PDF Gemini y Planif. Semanal | 59,0 hs | 65,0 hs | 65,0 hs | **100 % ENTREGADO** | Extracción PDF con Gemini, revisión/aceptación, historial mensual y ánimo (S4–S5). |
| **Paquete 4:** Control de Hábitos, Barra Mensual y Logros | 48,0 hs | 52,0 hs | 44,0 hs | **100 % ENTREGADO** | Barra horizontal mensual tri-color, duración/frecuencia y logros (ahorro 5,0 hs AC-1). |
| **Paquete 5:** Sincronización Bidireccional Tareas $\leftrightarrow$ Hábitos | 50,0 hs | 55,0 hs | 47,0 hs | **100 % ENTREGADO** | Proyección automática y sincronización de estados en vivo (ahorro 6,0 hs AC-1). |
| **Paquete 6:** Calendario y Notificaciones a 30 Días | 43,0 hs | 47,0 hs | 44,0 hs | **100 % ENTREGADO** | Calendario unificado y alertas automáticas con 1 mes de anticipación (S7–S8). |
| **Paquete 7:** Calidad, Testing Integral y Deploy | 45,0 hs | 52,0 hs | 48,0 hs | **100 % ENTREGADO** | Pruebas E2E, usabilidad móvil/PC, deploy cloud SSL, backups y uptime (S8–S10). |
| **Paquete 8:** Gestión, Manuales + **CR-01 PDF** | 31,0 hs (+0) | 34,0 hs (+0) | 37,0 hs *(31+6)* | **100 % + CR-01\*** | Paquete documental completo, capacitación + Exportación PDF CR-01 (6,0 hs). |
| **TOTALES DEL PROYECTO (10 SEMANAS)** | **415,0 hs** | **456,0 hs** | **435,0 hs** | **100 % CERRADO** | **-0,5 h bajo Línea Base Adoptada (435,5 hs) y -21,0 hs bajo Techo J. Exp.** |

### 4.2 Resumen de Indicadores de Seguimiento: Corte Semana 5 vs. Cierre Semana 10

| Dimensión / Indicador EVM | Estado al Corte S5 (Parte A) | Resultado Final S10 (Parte B) | Análisis de Evolución y Cierre |
| :--- | :--- | :--- | :--- |
| **Cronograma y Valor Ganado**<br>($PV, EV, SV, SPI$) | • $PV = 233,0\text{ hs}$ (56,1 %)<br>• $EV = 219,7\text{ hs}$ (52,9 %)<br>• $SV = -13,3\text{ hs}$<br>• $SPI = 0,943$ (Ámbar) | • $PV = 415,0\text{ hs}$ (100 %)<br>• $EV = 415,0\text{ hs}$ (100 %)<br>• $SV = 0,0\text{ hs}$<br>• **$SPI = 1,000$ (Verde)** | Recuperación completa de las 13,3 hs mediante AC-1 (11,0 hs ahorradas en S6–S7) y absorción final en Iteración 3 (AC-2). |
| **Esfuerzo / Costo en Horas**<br>($AC, CV, CPI, EAC$) | • $AC = 236,0\text{ hs}$<br>• $CV = -16,3\text{ hs}$ (s/ PERT)<br>• $CPI = 0,931$ (s/ PERT)<br>• $EAC = 445,8\text{ hs}$ | • **$AC\text{ Final} = 435,0\text{ hs}$** (incl. CR-01)<br>• Var. s/ Base Adoptada (435,5h) $= +0,5\text{ h}$<br>• $CPI$ s/ Base $= \mathbf{1,001}$<br>• 21,0 hs bajo Techo J. Exp. (456h) | La reutilización de componentes UI y automatización de pruebas permitió absorber CR-01 PDF cerrando por debajo de la línea base. |
| **Gestión de Riesgos**<br>*(RI1 a RI5 del TP 4)* | • 0 de 5 materializados (0 %)<br>• RI1 y RI2 controlados | • **0 de 5 materializados (0 %)**<br>• RI1 a RI5 mitigados al 100 % | Efectividad plena de las mitigaciones: revisión humana del PDF Gemini (RI1), partición CR-01 (RI2), fuente única Tareas $\leftrightarrow$ Hábitos (RI3), vista adaptable de barra mensual móvil (RI4) y respaldo manual/caché PWA (RI5). |

### 4.3 Lecciones Aprendidas del Proyecto

* **LA-01 · IA con Validación Humana Obligatoria (RI1):** Integrar Google Gemini para leer PDFs laborales ahorra un tiempo significativo cada semana, pero el paso intermedio de revisión y edición manual antes de confirmar la planificación fue decisivo para garantizar 100 % de confianza en los horarios.
* **LA-02 · Fuente Única de Verdad en Sincronización Tareas $\leftrightarrow$ Hábitos (RI3):** Unificar el estado de los hábitos y las tareas proyectadas sobre una misma clave (`habito_id + fecha`) eliminó inconsistencias y duplicados, permitiendo que el usuario marque su avance una sola vez desde cualquiera de los dos módulos.
* **LA-03 · Estimación Dual PERT + Juicio de Expertos en Integraciones de IA:** Los módulos de dependencias/descansos (Paquete 2) y extracción PDF con Gemini (Paquete 3) consumieron exactamente las horas del Juicio de Expertos. Adoptar la línea base intermedia (435,5 hs) absorbió esa variabilidad ($\sigma = 13,5\text{ hs}$) sin afectar la fecha de cierre.
* **LA-04 · Gestión Disciplinada del Alcance (CR-01 / RI2):** Particionar el pedido de Semana 6 —entregando la exportación PDF en 6,0 hs para v1.0 y difiriendo Google Calendar a v1.1— maximizó el valor inmediato sin poner en riesgo el Hito H3 ni el cierre en Semana 10.
