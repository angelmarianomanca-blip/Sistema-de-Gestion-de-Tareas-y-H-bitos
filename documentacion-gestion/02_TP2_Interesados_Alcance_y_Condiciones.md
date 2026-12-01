# GESTIÓN DE DESARROLLO DE SOFTWARE
**Unidad N.º 3 · Alcance, interesados y condiciones del proyecto**

# TRABAJO PRÁCTICO N.º 2
## Interesados, Alcance y Condiciones del Proyecto

| Campo | Detalle |
| :--- | :--- |
| **Proyecto / TFI** | Sistema Integral de Gestión de Tareas, Planificación Semanal y Control de Hábitos (SIGTH) |
| **Fecha** | Noviembre de 2026 |

| PUNTO DE PARTIDA · TP N.º 1 |
| :--- |
| **Objetivo general:** lograr que los usuarios organicen de manera integrada sus jornadas laborales, tareas cotidianas, fechas clave y hábitos personales mediante una aplicación web instalable (PWA) con roles, IA para PDF laboral y sincronización Tareas $\leftrightarrow$ Hábitos.<br>**Objetivos específicos:** **OE1** Usuarios/roles y tareas con repeticiones, esfuerzo/descansos y dependencias · **OE2** Importación PDF laboral con Gemini, planificación semanal editable con historial mensual y estado de ánimo · **OE3** Control de hábitos con barra horizontal mensual (verde/naranja/rojo) y galería de «Hábitos Logrados» · **OE4** Sincronización bidireccional Tareas $\leftrightarrow$ Hábitos · **OE5** Calendario con alertas a 30 días, citas bíblicas diarias, diseño híbrido PWA y disponibilidad. |

---

## 1. Registro de interesados

| Interesado | Rol en el proyecto | Expectativa concreta | Objetivos |
| :--- | :--- | :--- | :--- |
| **Usuario Titular / Administrador Principal (Patrocinador)** | Define las reglas de productividad, valida el alcance, configura roles, carga su PDF laboral y utiliza la app a diario. | Ahorrar tiempo importando su horario laboral con Gemini, corregir y aceptar su semana, ver dependencias entre tareas, sostener hábitos con su barra mensual de colores, recibir alertas a 30 días y leer una cita bíblica cada mañana. | OE1 a OE5 |
| **Usuarios Estándar / Miembros Registrados** | Personas autorizadas (ej. familiares o colaboradores) con cuenta propia dentro de la plataforma según rol asignado. | Contar con un espacio privado e intuitivo para gestionar sus propias tareas, hábitos, estado de ánimo y fechas importantes sin mezclarse con otros usuarios. | OE1, OE3, OE4, OE5 |
| **Desarrollador / Equipo de Desarrollo** | Diseña la arquitectura, integra la API de Google Gemini, implementa la sincronización Tareas $\leftrightarrow$ Hábitos y despliega la PWA. | Contar con reglas de negocio claras (esquema JSON de Gemini, cálculo de descansos, estados de colores y reglas de graduación de hábitos) y lineamientos de UI/UX claros para PC y móvil. | OE1 a OE5 |
| **Proveedores de Servicios Cloud e IA (Google Gemini / Hosting)** | Proveen la API de procesamiento multimodal de PDF y la infraestructura de alojamiento web y base de datos. | Operar dentro de las cuotas gratuitas/económicas establecidas, protegiendo la clave API en backend y asegurando estabilidad operativa. | OE2, OE5 |

### Matriz de poder e interés

| | **INTERÉS BAJO** | **INTERÉS ALTO** |
| :--- | :--- | :--- |
| **PODER ALTO** | **Mantener satisfecho**<br>*Sin interesados en este cuadrante*<br>Al tratarse de una aplicación personal/a medida, quien define y aprueba las reglas del sistema es también su principal usuario diario. | **Gestionar de cerca**<br>*Usuario Titular / Administrador Principal · Equipo de Desarrollo*<br>Definen y validan el funcionamiento exacto de la lectura PDF con Gemini, dependencias de tareas, sincronización de hábitos, alertas a 30 días y diseño móvil/escritorio. |
| **PODER BAJO** | **Monitorear**<br>*Proveedores Cloud y API de Google Gemini*<br>Se monitorean límites de cuota gratuita, latencia de extracción PDF, uptime del servidor y backups automáticos. | **Mantener informados**<br>*Usuarios Estándar / Miembros Registrados*<br>Participan en pruebas de usabilidad móvil y escritorio para validar la claridad de la barra mensual de hábitos y el marcado diario de tareas y estado de ánimo. |

---

## 2. Documento de alcance

El proyecto entrega la versión 1.0 completamente funcional del sistema SIGTH, cubriendo de punta a punta los cinco objetivos específicos establecidos en el TP N.º 1.

### 2.1 Inclusiones

| Entregable | Qué incluye la primera versión (v1.0) | Objetivos |
| :--- | :--- | :--- |
| **Plataforma Web Híbrida Adaptativa + PWA + Usuarios/Roles** | Única base de código instalable en pantalla de inicio móvil (PWA), con **vista móvil operativa** (barra inferior fija, marcado rápido de tareas/hábitos y estado de ánimo) y **vista escritorio analítica** (barra lateral fija, planificación semanal amplia, importador PDF y matriz mensual completa de hábitos). Incluye autenticación segura y roles (*Administrador*, *Usuario Estándar*). | OE1, OE5 |
| **Módulo de Tareas Avanzadas (Repeticiones, Esfuerzo, Descansos y Dependencias)** | Alta, edición y eliminación de tareas con fecha, hora/duración, **repeticiones configurables** (diaria, semanal, días específicos, mensual), **tipo de esfuerzo** (físico, mental/cognitivo, ligero/mixto e intensidad) y cálculo de **descanso recomendado** antes de la próxima tarea. Soporte para **tareas dependientes**: al hacer clic en una tarea origen (ej. turno médico 10/11) se despliegan sus dependencias (ej. estudio médico 15/11), apareciendo estas igualmente en su fecha correspondiente. | OE1 |
| **Importador de Horario Laboral PDF con IA (Google Gemini)** | Carga de archivo PDF laboral en el sistema; el backend envía el documento a **Google Gemini** con un *prompt* estructurado para detectar el **nombre del usuario**, sus **días de trabajo** y **franjas horarias**, devolviendo un borrador de la planificación semanal listo para revisión. | OE2 |
| **Planificación Semanal Editable, Historial Mensual y Estado de Ánimo** | Vista de los 7 días de la semana para revisar lo importado desde PDF más las tareas y hábitos proyectados, realizar **modificaciones manuales**, **aceptar/confirmar** la planificación y almacenarla en un **registro histórico agrupado por mes**. Al entrar a cualquier semana guardada se pueden marcar tareas como **Completada** (verde), **A medias** (naranja) o **Incompleta** (rojo) y registrar el **estado de ánimo** de la jornada. | OE2, OE4 |
| **Módulo de Control de Hábitos, Barra Horizontal Mensual y «Hábitos Logrados»** | Módulo propio para cargar hábitos indicando nombre, **duración objetivo** (ej. 21, 30, 60 o 90 días), **frecuencia** y categoría/esfuerzo. Muestra el listado de hábitos con una **barra horizontal por cada hábito representando todos los días del mes** (1 al 28/30/31) coloreados en **verde** (completado), **naranja** (a medias) o **rojo** (incompleto). Al cumplir el tiempo de duración, permite graduarlo como **«Hábito Logrado»** y moverlo a una **lista/galería de progreso histórico**. | OE3 |
| **Motor de Sincronización Bidireccional Tareas $\leftrightarrow$ Hábitos** | Regla de negocio central: los hábitos activos se proyectan automáticamente como tareas en los días que correspondan según su frecuencia. Si el usuario marca la tarea (ej. *«Hacer gimnasia»*) como completada, a medias o incompleta dentro de la planificación semanal, el hábito se actualiza automáticamente en la barra mensual del módulo de Hábitos, y viceversa. | OE4 |
| **Calendario de Fechas Importantes (Alertas a 1 Mes) y Citas Bíblicas Diarias** | Calendario mensual unificado donde se cargan fechas importantes configurando **notificaciones automáticas con 30 días (1 mes) de anticipación** (en el centro de alertas in-app y notificación PWA). Además, tarjeta destacada en el inicio que muestra **una cita bíblica diferente cada día** filtrada en temáticas de *prosperidad, ánimo, aliento, perseverancia, fe y confianza*. | OE5 |

### 2.2 Lineamientos de Diseño UI/UX (Móvil vs. Computadora)

Para adaptarse a los momentos de planificación profunda (PC) y seguimiento rápido diario (celular), la interfaz aplica un enfoque **híbrido adaptativo**:

* **Vista Celular (Mobile-First operativo — Seguimiento Diario):**
  * *Navegación inferior fija (Bottom Bar):* 4 accesos directos (*Hoy / Inicio*, *Semana*, *Hábitos*, *Calendario*).
  * *Tarjeta de Cita Bíblica del Día:* Banner limpio en la pantalla de inicio con la cita diaria y su referencia bíblica.
  * *Marcado rápido en 1 toque:* Selector de estado tri-color (**Verde** Completada / **Naranja** A medias / **Rojo** Incompleta), selector visual de **estado de ánimo** (íconos claros) y barra horizontal de hábitos con desplazamiento táctil fluido centrado en el día actual.
* **Vista Computadora (Dashboard analítico — Planificación Semanal e Importación PDF):**
  * *Barra lateral izquierda fija (Sidebar):* Acceso a *Inicio*, *Importar PDF Laboral*, *Planificación Semanal (Historial por Mes)*, *Tareas y Dependencias*, *Control de Hábitos*, *Hábitos Logrados*, *Calendario* y *Usuarios/Roles*.
  * *Vista completa de matriz mensual de hábitos:* Muestra los 30/31 días del mes en una sola línea horizontal por hábito sin necesidad de scroll, facilitando la lectura visual de rachas y cumplimientos.
  * *Vista dividida de importación PDF:* A la izquierda, el archivo/resumen detectado por Gemini; a la derecha, la grilla semanal editable lista para corregir y aceptar.

### 2.3 Exclusiones explícitas

*Exclusión definitiva:* descartada por exceder la naturaleza del proyecto o generar costos externos innecesarios. *Exclusión pospuesta (Futuro Alcance):* no entra en v1.0 para proteger el plazo de 10 semanas, pero queda documentada para v1.1 / v2.0.

| Qué NO incluye | Tipo | Aclaración |
| :--- | :--- | :--- |
| **Envío de notificaciones por SMS o WhatsApp Business API** | Definitiva | Descartado para mantener costo \$0 de mensajería. Las alertas con 1 mes de anticipación funcionan mediante el centro de alertas in-app y notificaciones web/PWA. |
| **Publicación paga en tiendas Google Play / App Store** | Pospuesta | El acceso directo desde el celular se resuelve con tecnología **PWA instalable** sin costos de licencia de tiendas. |
| **Sincronización bidireccional con Google Calendar / Outlook / Apple Calendar** | Pospuesta | En v1.0 el calendario vive dentro de SIGTH. La integración OAuth bidireccional con calendarios externos queda para v1.1. |
| **Gamificación social (rankings entre amigos o red social pública)** | Definitiva | La aplicación prioriza el enfoque personal, privado y reflexivo; los roles administran cuentas independientes sin competencia social pública. |
| **Integración con wearables / relojes inteligentes (Garmin, Apple Health)** | Pospuesta | El registro de cumplimiento de hábitos físicos (ej. gimnasia) y esfuerzo se realiza manualmente en v1.0. |
| **Asistente conversacional de voz o chat libre con IA** | Pospuesta | En v1.0 la API de Google Gemini se utiliza de forma focalizada y estructurada para interpretar PDFs de horarios laborales. |

---

## 3. Criterios de aceptación

| N.º | Criterio de aceptación | Cómo se verifica (dato u observación concreta) | Objetivo |
| :--- | :--- | :--- | :--- |
| **CA1** | El sistema autentica usuarios según su rol y permite crear tareas con repeticiones, horas, tipo de esfuerzo, descanso recomendado y **dependencias desplegables** que muestran las tareas hijas al hacer clic y además las presentan en su fecha destino. | Prueba funcional con 2 roles y 20 tareas de prueba (incluyendo «Turno médico 10/11 $\to$ Estudio 15/11»): al hacer clic en el turno se despliega el estudio, y al abrir el 15/11 el estudio aparece listo para gestionar; el cálculo de descanso varía según esfuerzo/duración. | OE1 |
| **CA2** | Al subir un PDF laboral, Google Gemini reconoce el nombre del usuario, días de trabajo y franja horaria, carga el borrador en la planificación semanal, permite editarlo, aceptarlo y consultarlo en el historial agrupado por mes, marcando estados (verde/naranja/rojo) y estado de ánimo. | Prueba sobre 10 PDFs de horarios laborales distintos: extracción correcta $\ge 90\%$, edición manual de al menos 3 jornadas antes de aceptar, persistencia en el mes correspondiente y guardado correcto de estados de tarea y ánimo. | OE2 |
| **CA3** | El módulo de hábitos muestra el listado con su **barra horizontal mensual** por día en 3 colores (verde/naranja/rojo), respeta duración y frecuencia, y permite marcar un hábito cumplido como **«Hábito Logrado»** trasladándolo a la vista histórica de progreso. | Carga de 10 hábitos, registro de 30 días simulados con los 3 colores y graduación de 3 hábitos: verificación visual de la barra en PC y móvil y confirmación de traslado a la lista de Hábitos Logrados. | OE3 |
| **CA4** | Todo hábito activo se refleja como tarea en sus días correspondientes y marcar su estado (*completada*, *a medias*, *incompleta*) desde Tareas actualiza instantáneamente el estado en Hábitos, y viceversa. | Prueba cruzada de 15 cambios de estado en el hábito/tarea «Hacer gimnasia» desde ambos módulos: coincidencia del 100 % en base de datos e interfaz en $< 1\text{ s}$ sin duplicados. | OE4 |
| **CA5** | El calendario dispara alertas exactas con **1 mes (30 días) de anticipación** para fechas importantes; la pantalla de inicio muestra una **cita bíblica distinta cada día** acorde a las temáticas solicitadas; la PWA instala en celular y el servidor mantiene $\ge 99,5\%$ de uptime mensual. | Prueba de reloj/fechas sobre 5 eventos a 30 días, simulación de 30 ingresos diarios verificando citas bíblicas únicas y temáticas, instalación real PWA en celular y reporte de monitoreo externo $\ge 99,5\%$. | OE5 |

---

## 4. Supuestos y restricciones

### 4.1 Supuestos (lo que damos por cierto para planificar)
* **S1.** Los archivos PDF laborales que sube el usuario contienen texto legible (PDF nativo o escaneo claro) donde figura el nombre del usuario, los días y las franjas horarias.
* **S2.** El usuario cuenta con acceso a una clave API de **Google Gemini** (capa gratuita o de bajo costo) y conexión a Internet al momento de importar un PDF o sincronizar su planificación.
* **S3.** El usuario revisará y confirmará el borrador generado por la IA antes de aceptar definitivamente la planificación semanal, garantizando que cualquier particularidad del PDF quede corregida.
* **S4.** Los usuarios acceden desde navegadores modernos (Chrome, Edge o Safari) compatibles con PWA y notificaciones web.

### 4.2 Restricciones (límites fijos del proyecto)
* **R1. Tiempo:** La primera versión operativa (v1.0) debe completarse en un cronograma acotado de **10 semanas** de desarrollo.
* **R2. Presupuesto:** Proyecto de costo nulo o mínimo (*Free Tier* en hosting cloud, base de datos y cuota gratuita de Google Gemini API; \$0 en mensajería SMS/WhatsApp).
* **R3. Privacidad y Seguridad:** Los datos personales, horarios laborales, estado de ánimo y hábitos son estrictamente privados; la clave API de Gemini nunca se expone en el frontend y el acceso requiere autenticación y roles (RBAC).
* **R4. Multiplataforma con única base de código:** Interfaz web híbrida adaptativa (PC analítico + Mobile-First PWA) sin mantener aplicaciones nativas separadas.

---

## 5. Riesgos identificados de manera informal

| N.º | Situación que complicaría el proyecto | Objetivo afectado |
| :--- | :--- | :--- |
| **RI1** | **Variabilidad en formatos de PDF laboral:** tablas complejas, abreviaturas o PDFs escaneados que dificulten a Gemini identificar correctamente el nombre, día o franja horaria. | OE2 |
| **RI2** | **Desborde del alcance (*scope creep*):** incorporar durante el desarrollo funciones no pactadas (sincronización con Google Calendar, wearables, chat IA libre) retrasando los módulos centrales. | OE1 a OE5 |
| **RI3** | **Desincronización o duplicación en la regla Tareas $\leftrightarrow$ Hábitos:** que al editar una planificación semanal o cambiar la frecuencia de un hábito se generen tareas duplicadas o estados inconsistentes. | OE3, OE4 |
| **RI4** | **Sobrecarga visual en la barra horizontal mensual de hábitos en celular:** intentar mostrar 31 columnas en una pantalla angosta de teléfono dificultando tocar el día correcto. | OE3, OE5 |
| **RI5** | **Límites de cuota o latencia de la API de Google Gemini / caída del hosting:** demoras o fallos al interpretar el PDF laboral o imposibilidad de consultar la agenda. | OE2, OE5 |

---

## 6. Revisión cruzada y validación de reglas de negocio

| Pregunta de la revisión | Qué se observó en el análisis | Qué se ajustó / precisó en este documento |
| :--- | :--- | :--- |
| **¿Qué ocurre si Gemini interpreta mal un horario del PDF?** | Cargar directamente en firme sin revisión humana podría agendar turnos erróneos en la semana. | Se estableció como regla obligatoria en OE2 y CA2 un **paso de borrador editable y botón de aceptación explícita** antes de guardar la planificación semanal en el historial del mes. |
| **¿Cómo se comportan las tareas dependientes (ej. turno 10/11 $\to$ estudio 15/11)?** | Ocultar la tarea hija dentro de la padre haría que el usuario la olvide el día 15/11; desconectarlas perdería el contexto de origen. | Se definió representación dual en CA1: **desplegable jerárquico** al hacer clic en la tarea padre **y proyección independiente** en la agenda del día 15/11. |
| **¿Cómo evitar doble carga entre el módulo de Hábitos y las Tareas de la semana?** | Si el usuario tuviera que tildar «Hacer gimnasia» en dos pantallas distintas, abandonaría el registro. | Se fijó una **entidad sincronizada bidireccionalmente (OE4 / CA4)**: el estado (verde/naranja/rojo) marcado en cualquiera de los dos módulos actualiza instantáneamente al otro. |

---

## 7. Reflexión sobre el uso de IA

En esta instancia la inteligencia artificial ayudó a delimitar con precisión las fronteras entre el alcance v1.0 y las exclusiones pospuestas (como la integración con calendarios externos o wearables), además de diseñar salvaguardas prácticas frente a la propia IA (revisión humana del PDF de Gemini) y anticipar desafíos de ergonomía móvil en la barra horizontal de 31 días para el control de hábitos.
