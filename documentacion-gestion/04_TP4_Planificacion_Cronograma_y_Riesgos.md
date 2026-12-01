# GESTIÓN DE DESARROLLO DE SOFTWARE
# TRABAJO PRÁCTICO N.º 4
## Planificación, Cronograma, Dependencias y Riesgos

**Proyecto:** Sistema Integral de Gestión de Tareas, Planificación Semanal y Control de Hábitos (SIGTH)

---

## 1. Cronograma de Tareas (Diagrama de Gantt)

Distribución de los **8 paquetes de trabajo** a lo largo de las **10 semanas** de capacidad neta calculadas en el TP N.º 3 (44,6 hs netas/semana, línea base adoptada: 435,5 hs), orientadas a entregar la versión 1.0 completamente operativa.

| Paquete de Trabajo | S1 | S2 | S3 | S4 | S5 | S6 | S7 | S8 | S9 | S10 |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **1. Plataforma Base, Diseño Híbrido, Roles, PWA y Citas** | ■ | ■ | | | | | | | | |
| **2. Tareas, Repeticiones, Esfuerzo/Descanso y Dependencias** | | ■ | ■ | | | | | | | |
| **3. Importador PDF con Gemini y Planificación Semanal** | | | | ■ | ■ | | | | | |
| **4. Control de Hábitos, Barra Mensual y «Hábitos Logrados»** | | | | | ■ | ■ | | | | |
| **5. Sincronización Bidireccional Tareas $\leftrightarrow$ Hábitos** | | | | | | ■ | ■ | | | |
| **6. Calendario y Notificaciones a 30 Días** | | | | | | | ■ | ■ | | |
| **7. Calidad, Testing Integral y Deploy Cloud** | | | | | | | | ■ | ■ | |
| **8. Gestión, Documentación y Cierre** | | | | | | | | | ■ | ■ |
| **Hitos de Control** | | ◆ **H1** | | | ◆ **H2** | | ◆ **H3** | | | ◆ **H4** |

*Leyenda:* ◆ Hito (H1 a H4) · ■ Paquetes de desarrollo, integración y puesta en producción.

---

## 2. Hitos del Proyecto

Se definen cuatro puntos de control objetivos alineados con los objetivos específicos (TP N.º 1) y la priorización MVP (TP N.º 3):

* **H1 — Arquitectura, Diseño Híbrido (PC + Móvil), Roles, PWA y Citas Diarias Aprobados (Fin Semana 2):** Entorno configurado, base de datos inicializada, diseño adaptativo aprobado (incluyendo prototipo de barra mensual de hábitos), autenticación con roles funcionando, manifiesto PWA instalable y rotación diaria de citas bíblicas validada (Paquete 1 cerrado).
* **H2 — MVP Tareas Avanzadas + Importador PDF con Gemini y Planificación Semanal (Fin Semana 5):** Tareas con repeticiones, horas, tipo de esfuerzo, descansos recomendados y dependencias desplegables (visibles en padre y fecha destino), sumado a la lectura de PDF laboral vía Google Gemini, edición/aceptación semanal, historial mensual y registro de estado de ánimo 100 % operativos (Cubre **OE1** y **OE2**).
* **H3 — Integración Total Control de Hábitos + Sincronización Bidireccional (Fin Semana 7):** Módulo de hábitos con barra horizontal diaria mensual (verde/naranja/rojo), duración/frecuencia, galería de «Hábitos Logrados» y sincronización bidireccional instantánea Tareas $\leftrightarrow$ Hábitos operando sin duplicados (Cubre **OE3** y **OE4**).
* **H4 — Pase a Producción, Alertas a 30 Días Activas y Cierre (Fin Semana 10):** Calendario de fechas importantes con notificaciones a 1 mes de anticipación verificadas, pruebas E2E aprobadas, despliegue cloud con SSL, API Key protegida, backups automáticos, monitoreo de uptime ($\ge 99,5\%$) y manual de usuario entregados (Cubre **OE5**).

---

## 3. Mapa de Dependencias

| Tarea / Módulo | Depende de... | Tipo de Dependencia | Justificación |
| :--- | :--- | :--- | :--- |
| **1.3 Maquetación responsive y PWA** | 1.2 Diseño UI/UX híbrido | Técnica | Requiere aprobar la ergonomía de la grilla semanal y la barra horizontal mensual de hábitos en PC y móvil antes de codificar. |
| **2.2 Motor de dependencias y descansos** | 2.1 Modelo de tareas, horas y esfuerzo | Técnica | El cálculo de descanso recomendado depende del tipo de esfuerzo/duración y las dependencias requieren la estructura base de tareas. |
| **3.1 Integración API Google Gemini** | Credenciales API Gemini y PDFs de muestra (S1 y S2 del TP 2) | Gestión (externa) | Requiere contar con al menos 3–5 ejemplos reales o representativos de PDFs laborales para calibrar el *prompt* estructurado. |
| **3.2 Revisión y aceptación semanal** | 2.1 Tareas y 3.1 Extractor PDF Gemini | Técnica | La grilla semanal editable consume el borrador JSON extraído del PDF y lo convierte en eventos/tareas editables del sistema. |
| **5.2 Sincronización Tareas $\leftrightarrow$ Hábitos** | 3.3 Planificación semanal y 4.1 Backend hábitos | Técnica | Para sincronizar estados (verde/naranja/rojo) sin duplicados deben existir ambos modelos de persistencia integrados. |
| **6.2 Motor de alertas a 30 días** | 6.1 Calendario y 1.3 Servicio PWA | Técnica | Las notificaciones anticipadas con 1 mes requieren fechas cargadas en el calendario y permisos/canales de alerta in-app/PWA. |
| **7.1 Pruebas funcionales E2E** | Paquetes 1 al 6 completos | Técnica | La validación de punta a punta exige que el flujo PDF $\to$ Semana $\to$ Hábitos $\to$ Calendario esté completamente integrado. |

---

## 4. Iteraciones (Sprints)

| Iteración 1: Núcleo de Tareas e IA (Semanas 1–5) | Iteración 2: Hábitos y Sincronización (Semanas 6–7) | Iteración 3: Calendario, Calidad y Cierre (Semanas 8–10) |
| :--- | :--- | :--- |
| **[Prioridad: Crítica]** | **[Prioridad: Alta]** | **[Prioridad: Complementaria / Estabilización]** |
| **Objetivo:** Habilitar plataforma base, roles, PWA, citas bíblicas diarias, tareas con esfuerzo/descansos/dependencias e importación de PDF laboral con Gemini y planificación semanal (OE1 y OE2). | **Objetivo:** Construir el módulo visual de hábitos (barra horizontal mensual y «Hábitos Logrados») y conectarlo bidireccionalmente con la planificación semanal de tareas (OE3 y OE4). | **Objetivo:** Incorporar calendario con notificaciones a 30 días, pruebas E2E integrales, despliegue cloud seguro y documentación final (OE5). |
| **Tareas:** Paquetes 1, 2, 3 e inicio de Paquete 4 (tareas 4.1 y 4.2). Cierra con **H1** (S2) y **H2** (S5). | **Tareas:** Cierre de Paquete 4 (4.3), Paquete 5 completo e inicio de Paquete 6 (6.1). Cierra con **H3** (S7). | **Tareas:** Cierre de Paquete 6 (6.2–6.3), Paquete 7 (testing y deploy) y Paquete 8 (documentación y puesta en marcha). Cierra con **H4** (S10). |

---

## 5. Registro Formal de Riesgos

### Matriz de Probabilidad e Impacto

| | **IMPACTO BAJO** | **IMPACTO MEDIO** | **IMPACTO ALTO** |
| :--- | :--- | :--- | :--- |
| **ALTA PROB.** | | **RI4** (Sobrecarga visual barra 31 días móvil) | **RI1** (Variabilidad en formatos de PDF laboral) |
| **MEDIA PROB.** | | **RI2** (Desborde de alcance / *scope creep*) | **RI3** (Desincronización Tareas $\leftrightarrow$ Hábitos) |
| **BAJA PROB.** | | | **RI5** (Cuota/latencia API Gemini o caída hosting) |

### Plan de Respuesta a Riesgos (Mitigación y Contingencia)

| ID | Descripción del Riesgo | Respuesta Prevista (Mitigación / Contingencia) |
| :--- | :--- | :--- |
| **RI1** | Formatos heterogéneos de PDF laboral (tablas complejas, nombres abreviados o escaneos) que generen errores de lectura en Google Gemini. | **Mitigar:** Diseñar un *prompt* con salida JSON estricta (esquema validado), exigir el nombre del usuario como parámetro de búsqueda y probar con 10 variantes de PDF.<br>**Contingencia:** Paso obligatorio de **revisión y edición manual** antes de aceptar la planificación semanal, más opción de carga manual directa. |
| **RI2** | Desborde del alcance (*scope creep*) por sumar funciones no pactadas (integración Google Calendar, wearables, chat IA libre) durante el desarrollo. | **Mitigar:** Mantener cerrada la lista de Exclusiones Pospuestas del TP N.º 2 y evaluar formalmente cualquier pedido nuevo.<br>**Contingencia:** Todo requerimiento adicional solo ingresa si se particiona sin superar el techo de 456,0 hs o se difiere a v1.1. |
| **RI3** | Desincronización o duplicación de registros al cambiar frecuencias de hábitos o editar estados desde Tareas y Hábitos simultáneamente. | **Mitigar:** Modelar una relación única (`habito_id + fecha`) como fuente única de verdad en base de datos y cubrirla con pruebas transaccionales automatizadas.<br>**Contingencia:** Rutina de reconciliación automática al cargar la semana que unifica estados por última marca de tiempo. |
| **RI4** | Dificultad táctil en celulares al visualizar la barra horizontal mensual de 30/31 días por cada hábito. | **Mitigar:** Implementar scroll horizontal suave con columna fija del nombre del hábito, auto-enfoque en la semana actual y celdas táctiles de tamaño adecuado ($\ge 36\text{ px}$).<br>**Contingencia:** Ofrecer un selector rápido *«Vista Semana (7 días) / Vista Mes completo»* en dispositivos móviles. |
| **RI5** | Agotamiento de cuota gratuita de Google Gemini, latencia elevada o indisponibilidad temporal del hosting. | **Mitigar:** Procesar PDFs únicamente bajo demanda (1 vez por semana), implementar reintentos con *backoff*, caché PWA para lectura diaria y monitor de uptime ($\ge 99,5\%$).<br>**Contingencia:** Habilitar modo de carga manual rápida de franja laboral si la API externa no responde. |
