# PROMPT ÚNICO DE DESARROLLO FULL STACK — SIGTH (v1.0)
## Sistema Integral de Gestión de Tareas, Planificación Semanal y Control de Hábitos

> **Instrucción para el agente / desarrollador IA:** Construí de punta a punta, en un solo intento, la aplicación web full stack **SIGTH (Sistema Integral de Gestión de Tareas, Planificación Semanal y Control de Hábitos)** cumpliendo al 100 % las especificaciones funcionales, reglas de negocio, modelo de datos, arquitectura en capas, contratos de API REST, interfaz híbrida adaptativa (PC + Móvil PWA) y criterios de verificación detallados a continuación. No dejes funcionalidades a medias, datos hardcodeados en pantalla, `TODO`s ni código de ejemplo sin conectar a la base de datos. Al finalizar, ejecutá migraciones, seed, build de producción y verificación completa.

---

## 1. Objetivo y stack tecnológico

Desarrollar y dejar lista para publicar una aplicación web full stack instalable (PWA) de gestión personal de tareas, planificación semanal inteligente a partir de horarios laborales en PDF y control visual de hábitos con acompañamiento motivacional diario.

El proyecto integra:
- Interfaz con **React**, **shadcn/ui** para los componentes y **Tailwind CSS** para la presentación.
- Lógica de servidor, renderizado y API REST con **Next.js (App Router)**.
- Base de datos relacional con **Drizzle ORM** y **drizzle-kit**, usando **SQLite** local en desarrollo y **libSQL remota (Turso)** en producción.
- Gráficos analíticos con **Chart.js (`react-chartjs-2`)**.
- Validación compartida cliente/servidor con **Zod**.
- Extracción inteligente de cronogramas laborales en PDF mediante la API oficial de **Google Gemini (`@google/genai`)** con salida JSON estructurada en el servidor.
- Exportación real a PDF de la planificación semanal y del resumen mensual de hábitos (Cambio aprobado **CR-01**).
- Despliegue listo para **Vercel** + **Turso**, con soporte **PWA** (manifiesto e ícono instalable en celular).

La implementación debe garantizar:
- Modelado relacional sólido e invariantes consistentes: los estados entre **Tareas** y **Hábitos** siempre cuadran al 100 % mediante una fuente única de verdad.
- Autenticación real con cookie `httpOnly` firmada, permisos por rol verificados en el servidor y aislamiento estricto de datos privados por usuario.
- Operaciones compuestas (sincronización tarea ↔ hábito, aceptación de planificación semanal, graduación de hábito logrado, expansión de tareas con dependencias) resueltas en **transacciones atómicas**.
- Producto con aspecto profesional, adaptable desde `360 px` hasta escritorio, funcionando en local con una secuencia reproducible de comandos y listo para Vercel + Turso.

---

## 2. Descripción general y alcance

El sistema lo utiliza un usuario titular (administrador) y usuarios estándar autorizados con cuenta propia privada. Cada persona gestiona sus tareas con repeticiones, horas, tipo de esfuerzo, descansos recomendados y dependencias encadenadas; sube su archivo PDF de horarios laborales para que **Google Gemini** detecte su nombre, días de trabajo y franjas horarias y arme un borrador semanal editable; confirma y archiva cada semana dentro de su historial mensual registrando cumplimiento tri-color y estado de ánimo; controla sus hábitos en un módulo aparte con una barra horizontal diaria por mes (verde/naranja/rojo) sincronizada bidireccionalmente con las tareas y gradúa los cumplidos como **«Hábitos Logrados»**; gestiona un calendario de fechas importantes con **alertas a 1 mes (30 días) de anticipación**; y recibe cada día una **cita bíblica diferente** de aliento y perseverancia.

### Dentro del alcance (v1.0 + CR-01)
- Autenticación, usuarios, roles (`admin` y `usuario`), perfil propio con cambio de contraseña y alias de nombre para lectura PDF.
- Gestión avanzada de tareas: repeticiones, duración/horas, tipo de esfuerzo, intensidad, cálculo automático de descanso recomendado y **dependencias desplegables** proyectadas también en su fecha destino.
- Importación de PDF laboral mediante **Google Gemini** en servidor con paso obligatorio de revisión, edición manual y aceptación de la planificación semanal.
- Historial mensual de planificaciones semanales, marcado tri-color de tareas (*completada* verde, *a medias* naranja, *incompleta* rojo) y registro de **estado de ánimo**.
- Módulo independiente de **Control de Hábitos** con barra horizontal diaria de todos los días del mes (verde/naranja/rojo), duración objetivo, frecuencia y graduación a **«Hábitos Logrados»** con galería histórica de progreso.
- **Sincronización bidireccional automática Tareas ↔ Hábitos** (regla de negocio central).
- Calendario mensual unificado con fechas importantes y **notificaciones automáticas con 30 días (1 mes) de anticipación** (in-app y soporte PWA).
- Motor diario de **citas bíblicas** sin repetición inmediata sobre *prosperidad, ánimo, aliento, perseverancia, fe y confianza*.
- Tablero de inicio con indicadores KPI y gráficos de Chart.js.
- **Exportación en PDF** de la planificación semanal aceptada y del reporte mensual de hábitos (**CR-01**).
- Interfaz híbrida adaptativa (PC analítico + Celular PWA instalable).

### Fuera del alcance (NO implementar)
- Envío de notificaciones por SMS, WhatsApp Business API o Telegram (sin costos de mensajería externa).
- Sincronización bidireccional con Google Calendar, Outlook o Apple Calendar (pospuesto a v1.1).
- Integración con wearables o relojes inteligentes (Apple Health, Garmin).
- Gamificación social pública o rankings entre usuarios.
- Asistente conversacional libre o chat por voz con IA (Gemini se usa únicamente de forma estructurada para interpretar PDFs laborales).
- Empaquetado nativo para tiendas Google Play / App Store (se resuelve con PWA).

---

## 3. Usuarios y roles

El sistema tiene dos roles: `admin` (Administrador) y `usuario` (Usuario Estándar). Cada usuario accede exclusivamente a su propia agenda, tareas, planificaciones, hábitos, ánimo, calendario y notificaciones (aislamiento por `usuarioId`). El `admin` además gestiona las cuentas y roles del sistema. **Los permisos y la propiedad de los recursos se verifican siempre en el servidor**, nunca solo ocultando botones.

| Acción | `admin` | `usuario` |
| --- | :---: | :---: |
| Ver tablero de inicio, cita bíblica diaria y gráficos propios | Sí | Sí |
| Gestionar tareas propias (repeticiones, esfuerzo, descansos, dependencias) | Sí | Sí |
| Importar PDF laboral con Gemini, editar, aceptar y exportar planificaciones propias | Sí | Sí |
| Marcar estados de tareas y registrar estado de ánimo propio | Sí | Sí |
| Gestionar hábitos propios, barra mensual, logros y exportar PDF mensual | Sí | Sí |
| Gestionar fechas importantes propias y notificaciones a 30 días | Sí | Sí |
| Editar su propio perfil (alias PDF, preferencias) y cambiar su contraseña | Sí | Sí |
| Gestionar cuentas de usuarios (alta, edición, baja lógica, roles y reset password) | Sí | No |

---

## 4. Estructura de la aplicación y diseño híbrido (PC + Móvil PWA)

La aplicación usa el **App Router de Next.js** con enrutamiento basado en archivos. Todas las rutas privadas comparten un layout autenticado con diseño híbrido adaptativo:
- **Escritorio (PC — modo analítico):** panel lateral izquierdo fijo (*Sidebar*) con módulo activo resaltado + barra superior con buscador/acceso rápido, campana de notificaciones (contador de alertas a 30 días no leídas), nombre/rol del usuario y botón Salir.
- **Móvil (`360 px` a `767 px` — modo operativo):** barra superior compacta con menú desplegable para módulos secundarios + **barra inferior fija (*Bottom Bar*)** de 4 accesos directos al alcance del pulgar: **Inicio**, **Semana**, **Hábitos** y **Calendario**.
- `/login` queda fuera de ese layout como única página pública.

| Módulo | Pantallas | Rutas sugeridas | Rol |
| --- | --- | --- | --- |
| Inicio | Tablero con Cita Bíblica del Día, alertas a 30 días, resumen del día, KPIs y gráficos | `/` | Ambos |
| Planificación | Historial mensual de semanas · Importar PDF con Gemini (vista dividida editable) · Detalle semanal (estados tri-color, ánimo y exportar PDF) | `/planificacion`, `/planificacion/importar-pdf`, `/planificacion/[id]` | Ambos |
| Tareas | Listado filtrable con despliegue de dependencias · Ficha/detalle con cadena padre/hijas y descansos | `/tareas`, `/tareas/[id]` | Ambos |
| Hábitos | Listado con barra horizontal mensual (días 1..31 en verde/naranja/rojo) · Galería histórica de «Hábitos Logrados» | `/habitos`, `/habitos/logrados` | Ambos |
| Calendario | Calendario mensual unificado · Fechas importantes con alertas a 30 días · Centro de notificaciones | `/calendario` | Ambos |
| Usuarios | Listado · Alta, edición, desactivación y reset de contraseña | `/usuarios` | `admin` |
| Perfil | Cambio de contraseña · Alias de nombre para lectura PDF con Gemini · Preferencias de recordatorios | `/perfil` | Ambos |
| Acceso | Inicio de sesión (única pública) | `/login` | Público |

---

## 5. Requerimientos funcionales

Cada requerimiento tiene un código único (`RF-xxx`) que debe citarse en comentarios de la capa de servicios y en el `README.md`.

### Tareas avanzadas (RF-TA)
- **RF-TA1 Gestión de tareas.** Listado paginado y filtrable (por texto, fecha/rango, estado, tipo de esfuerzo, origen hábito/manual) con alta, edición y baja lógica (`activo: false`). Incluye fecha, hora de inicio y duración estimada en minutos/horas.
- **RF-TA2 Repeticiones configurables.** Permite definir recurrencia (`ninguna`, `diaria`, `semanal`, `dias_semana`, `mensual`) con fecha de finalización o cantidad de ocurrencias, generando sus instancias en el horizonte planificado sin duplicados.
- **RF-TA3 Tipo de esfuerzo y descansos recomendados.** Cada tarea especifica `tipoEsfuerzo` (`fisico`, `mental`, `ligero`, `mixto`) e `intensidad` (`baja`, `media`, `alta`). El servidor calcula automáticamente `descansoRecomendadoMin` y una recomendación breve para la siguiente tarea (ej. alternar esfuerzo mental con pausa activa o descanso de 20–30 min tras carga alta).
- **RF-TA4 Tareas con dependencias (representación dual).** Permite vincular una tarea hija a una tarea padre (ejemplo real: *«Turno médico»* el `10/11` → *«Estudio médico indicado»* el `15/11`). Al hacer clic en la tarea padre, se despliega en línea (acordeón/panel) el listado de tareas dependientes con su fecha y estado, más un botón rápido **«+ Agregar tarea dependiente»**. Simultáneamente, la tarea hija aparece de forma normal e independiente en la agenda y planificación de su fecha destino (`15/11`).
- **RF-TA5 Alerta por desfase de dependencia.** Si una tarea padre se marca como *Incompleta* o cambia de fecha, la interfaz y el servicio exponen un aviso visible sobre sus tareas dependientes sugiriendo revisar o reprogramar su fecha.
- **RF-TA6 Tareas proyectadas desde hábitos.** Las tareas generadas automáticamente desde hábitos activos se identifican con una insignia visual («Hábito») y muestran su vínculo al hábito de origen.
- **RF-TA7 Detección de solapamientos horarios.** Al visualizar una jornada, el sistema advierte visualmente si una tarea o hábito se superpone con una franja laboral importada del PDF o si no respeta el descanso recomendado respecto a la tarea anterior.

### Importador de PDF laboral con Gemini y planificación semanal (RF-PL)
- **RF-PL1 Carga de PDF e interpretación con Google Gemini.** En `/planificacion/importar-pdf`, el usuario selecciona la semana (o deja que Gemini detecte fechas) y sube un archivo PDF (máx. 10 MB). El servidor envía el PDF a la API de **Google Gemini** junto con el nombre y alias configurados del usuario, exigiendo respuesta JSON estructurada con: nombre detectado, días de trabajo, `horaInicio`, `horaFin`, puesto/nota y nivel de `confianza` (`0` a `1`) por bloque.
- **RF-PL2 Modo borrador y degradación elegante.** La importación crea una planificación en estado `borrador` sin impactar aún el historial confirmado. Si `GEMINI_API_KEY` no está configurada o la API falla/excede cuota, el servidor informa claramente el error y permite crear/editar el borrador semanal manualmente sin bloquear al usuario.
- **RF-PL3 Revisión y edición manual en vista dividida.** En escritorio, la pantalla muestra a la izquierda el resumen detectado del PDF (resaltando en ámbar bloques con `confianza < 0.8`) y a la derecha los 7 días de la semana editables (lunes a domingo) con bloques laborales, tareas agendadas y hábitos proyectados. El usuario puede agregar, editar o eliminar cualquier bloque o tarea antes de confirmar.
- **RF-PL4 Aceptación y consolidación.** Al presionar **«Aceptar planificación»**, el servidor ejecuta una transacción que valida la semana, cambia su estado a `aceptada`, consolida los bloques laborales y asegura la proyección de los hábitos activos de esos 7 días.
- **RF-PL5 Historial mensual de planificaciones semanales.** En `/planificacion`, las semanas aceptadas y borradores se organizan agrupadas por **Año y Mes** (ej. *Noviembre 2026 → Semanas 1 a 4*), mostrando porcentaje de cumplimiento semanal, horas laborales y estado de ánimo predominante.
- **RF-PL6 Seguimiento semanal y estado de ánimo.** Al ingresar a `/planificacion/[id]`, el usuario ve los 7 días de la semana, puede marcar cada tarea en tres estados visuales (**Verde** = `completada`, **Naranja** = `a_medias`, **Rojo** = `incompleta`, o `pendiente`) y registrar su **estado de ánimo** por día (`excelente`, `bien`, `neutral`, `cansado`, `estresado`, `bajo`) con una breve nota reflexiva opcional.
- **RF-PL7 Exportación PDF de la planificación semanal (CR-01).** Botón «Exportar PDF» en `/planificacion/[id]` que descarga un archivo PDF prolijo y listo para archivar o imprimir con los 7 días, franjas laborales, tareas, descansos recomendados, estados y registro emocional de la semana.

### Control de hábitos y sincronización bidireccional (RF-HA)
- **RF-HA1 Módulo independiente de hábitos.** En `/habitos`, el usuario da de alta, edita y desactiva hábitos indicando: `nombre`, `descripcion`, `duracionObjetivoDias` (ej. 21, 30, 66 o 90 días), `fechaInicio`, `frecuenciaTipo` (`diaria`, `dias_semana`, `semanal`), `diasSemana` (ej. lunes, miércoles, viernes), `horaSugerida`, `duracionMinutos`, `tipoEsfuerzo` e `intensidad`.
- **RF-HA2 Barra horizontal mensual por hábito.** El listado muestra cada hábito activo con una **barra horizontal que despliega todos los días del mes seleccionado** (del 1 al 28/29/30/31) coloreados según el estado registrado: **Verde** (`completada`), **Naranja** (`a_medias`), **Rojo** (`incompleta`) y neutro para días futuros o no programados. Al hacer clic en cualquier día se puede seleccionar o ciclar el estado. En PC se ven todos los días en una línea; en móvil se mantiene fija a la izquierda la columna del nombre del hábito con scroll táctil suave centrado en hoy + interruptor *«Vista Mes / Vista Semana»*.
- **RF-HA3 Proyección automática en tareas.** Todo hábito en estado `activo` (o `logrado` con `mantenerEnTareas = true`) se proyecta automáticamente como tarea en la planificación y agenda de los días que correspondan a su frecuencia.
- **RF-HA4 Sincronización bidireccional Tareas ↔ Hábitos (Regla central).** Si el usuario tiene el hábito *«Hacer gimnasia»* y marca esa tarea como *Completada*, *A medias* o *Incompleta* en la planificación semanal o en Tareas, **automáticamente** se actualiza con el mismo color/estado en la barra horizontal del módulo de Hábitos; y viceversa, marcar un día en la barra de Hábitos actualiza inmediatamente el estado de la tarea de ese día.
- **RF-HA5 Graduación a «Hábito Logrado».** Cada hábito exhibe su barra de avance contra `duracionObjetivoDias` y su tasa de cumplimiento. Cuando cumple el ciclo de duración satisfactoriamente (ver regla 5), el usuario puede presionar **«Marcar como Hábito Logrado»** (con modal de confirmación donde elige si desea mantenerlo o no proyectado como tarea de mantenimiento).
- **RF-HA6 Galería histórica de «Hábitos Logrados».** En `/habitos/logrados` se listan todos los hábitos graduados con fecha de inicio, fecha de logro, días totales cumplidos, porcentaje de éxito y resumen del progreso histórico del usuario.
- **RF-HA7 Exportación PDF del reporte mensual de hábitos (CR-01).** Botón «Exportar PDF mensual» en `/habitos` que descarga un PDF con la matriz mensual de cumplimiento de todos los hábitos, porcentajes y lista de hábitos logrados del período.

### Calendario de fechas importantes y notificaciones (RF-CA)
- **RF-CA1 Calendario mensual unificado.** En `/calendario`, vista mensual navegable con capas filtrables: *Fechas importantes*, *Jornadas laborales (PDF)*, *Tareas y dependencias* y *Hábitos*. Al hacer clic en un día se despliega el detalle completo de la jornada.
- **RF-CA2 Gestión de fechas importantes.** Alta, edición y baja lógica de fechas clave (`titulo`, `fecha`, `descripcion`, `categoria`, `recurrenteAnual`, `diasAnticipacion` con valor por defecto `30`).
- **RF-CA3 Motor de notificaciones con 1 mes (30 días) de anticipación.** El servidor evalúa automáticamente las fechas importantes del usuario (en zona horaria de Argentina) y genera una notificación idempotente exactamente al entrar en la ventana de **30 días de anticipación** (configurable por usuario en perfil si desea además avisos de refuerzo a 7 días y 1 día antes).
- **RF-CA4 Centro de notificaciones in-app y PWA.** Campana en la barra superior con badge de no leídas, panel desplegable con opción de marcar una o todas como leídas, e integración opcional con la Notification API del navegador/PWA si el usuario otorga permiso.

### Inicio y citas bíblicas diarias (RF-IN)
- **RF-IN1 Cita bíblica diaria rotativa.** Tarjeta destacada en `/` que muestra cada día una cita bíblica diferente (rotación determinista diaria sin repetición inmediata hasta agotar el catálogo) perteneciente a las temáticas: `prosperidad`, `animo`, `aliento`, `perseverancia`, `fe` y `confianza`. Permite marcar/quitar como favorita y consultar el listado de citas favoritas.
- **RF-IN2 Indicadores (KPIs).** Tarjetas resumen: tareas completadas hoy y esta semana, porcentaje de cumplimiento mensual de hábitos, total de hábitos logrados, fechas importantes próximas (ventana de 30 días) y tendencia de estado de ánimo semanal.
- **RF-IN3 Gráficos (Chart.js).** Tres gráficos interactivos con `react-chartjs-2`:
  1. Cumplimiento diario de tareas y hábitos de los últimos 30 días (30 puntos continuos, `0` en días sin registros).
  2. Distribución mensual de estados (Completada Verde / A medias Naranja / Incompleta Rojo).
  3. Evolución y correlación del estado de ánimo vs. tasa de cumplimiento semanal.
- **RF-IN4 Agenda de hoy y accesos rápidos.** Panel con las tareas/hábitos de hoy listos para tildar en 1 clic, selector rápido del estado de ánimo de hoy y accesos a «Importar PDF» y «Calendario».

### Usuarios y acceso (RF-US)
- **RF-US1 Sesión.** Inicio con email y contraseña; cierre de sesión borrando la cookie.
- **RF-US2 Protección.** Toda página y toda ruta de `/api` exige sesión válida, salvo `/login` y `POST /api/auth/login`.
- **RF-US3 Primer administrador.** Lo crea el script de seed inicial junto a un usuario estándar de prueba.
- **RF-US4 Gestión de usuarios (solo `admin`).** Alta, edición, asignación de rol (`admin` o `usuario`) y baja lógica (`activo: false`). Un usuario desactivado pierde el acceso de inmediato.
- **RF-US5 Contraseñas y perfil.** El `admin` puede restablecer contraseñas generando una contraseña temporal visible una sola vez; cada usuario puede cambiar su contraseña y configurar sus `aliasPdf` (ej. `["Juan Pérez", "Pérez, J."]`) en `/perfil`.

---

## 6. Reglas de negocio (validadas siempre en el servidor)

1. **Fuente única de verdad Tareas ↔ Hábitos.** Todo cambio de estado (`completada`, `a_medias`, `incompleta`, `pendiente`) sobre una tarea vinculada a un hábito o sobre un día en la barra mensual de hábitos pasa obligatoriamente por una **única función de servicio transaccional (`sincronizarEstadoTareaHabito`)**. La tabla `registros_habitos` tiene índice único `(habitoId, fecha)`: jamás se crean registros duplicados y ambos módulos reflejan siempre exactamente el mismo estado.
2. **Integridad y representación dual de dependencias.** Una tarea no puede depender de sí misma ni formar ciclos (`A -> B -> A`), lo cual el servidor rechaza con `422 DEPENDENCIA_CIRCULAR`. La tarea padre y la hija deben pertenecer al mismo `usuarioId`. La hija conserva su propia fecha destino y aparece tanto en el desplegable de la padre como en la agenda de su fecha.
3. **Validación humana obligatoria de la IA (Gemini).** El importador de PDF jamás modifica una planificación `aceptada` sin confirmación: crea o actualiza un `borrador`, permitiendo editar todos los bloques antes de invocar la acción transaccional `aceptarPlanificacion()`.
4. **Cálculo determinista de descansos recomendados.** Vive en una única función `calcularDescansoRecomendado(tipoEsfuerzo, intensidad, duracionMinutos)`:
   - Esfuerzo `ligero` o intensidad `baja` (< 45 min): **10 min** (pausa breve de hidratación/estiramiento).
   - Intensidad `media` o duración entre 45 y 89 min: **15 min** (desconexión corta antes de la próxima tarea).
   - Intensidad `alta` o duración ≥ 90 min: **25–30 min** (pausa larga; si el esfuerzo fue `mental`, sugerir pausa física/caminata; si fue `fisico`, sugerir reposo e hidratación).
   El cliente nunca envía arbitrariamente el descanso calculado si no fue sobreescrito explícitamente por regla permitida.
5. **Graduación de «Hábito Logrado».** Solo un hábito en estado `activo` puede graduarse. Debe haber transcurrido su `duracionObjetivoDias` (o alcanzado al menos el 80 % de los días objetivo registrados como `completada` o `a_medias`); si el usuario intenta graduarlo antes sin cumplir el criterio mínimo, el servidor devuelve `422 DURACION_MINIMA_NO_CUMPLIDA` (a menos que confirme graduación anticipada explícita con `forzar: true` si ya superó el 50 % de avance, dejando constancia en el registro). Un hábito ya graduado responde `409 HABITO_YA_LOGRADO`.
6. **Ventana exacta de alertas a 30 días.** Las notificaciones de fechas importantes se calculan en zona horaria `America/Argentina/Buenos_Aires`. Para una fecha importante `F`, cuando `0 <= diasRestantes(hoy, F) <= diasAnticipacion` (por defecto 30 días), se crea exactamente una notificación por ciclo/año (clave idempotente por `fechaImportanteId + anio + diasAnticipacion`), sin duplicados al recargar.
7. **Rotación diaria determinista de citas bíblicas.** Para una fecha `AAAA-MM-DD` (en hora de Argentina) y un `usuarioId`, el servicio selecciona una cita de forma determinista recorriendo todo el catálogo ordenado sin repetir hasta agotar las ≥ 60 citas.
8. **Aislamiento de datos por usuario.** Ningún usuario puede leer, editar ni eliminar recursos cuyo `usuarioId` no coincida con su sesión (`403 SIN_PERMISO` o `404 NO_ENCONTRADO`).
9. **Seguridad de credenciales e IA.** `GEMINI_API_KEY` y `SESSION_SECRET` solo se leen en el servidor desde variables de entorno. Las contraseñas se guardan con hash `bcryptjs` (coste ≥ 10); la sesión usa cookie `httpOnly`, `SameSite=Lax`, firmada con HMAC-SHA256.
10. **Bajas lógicas.** Usuarios, tareas con historial/dependencias, hábitos y fechas importantes se desactivan con `activo: false`; nunca se pierde trazabilidad histórica ni se rompen claves foráneas.
11. **Autoprotección del administrador.** Un `admin` no puede desactivarse a sí mismo ni quitarse el rol `admin` (`422 OPERACION_SOBRE_SI_MISMO`).
12. **Formatos locales consistentes.** Fechas de negocio almacenadas como `AAAA-MM-DD` (interpretadas en hora de Argentina `America/Argentina/Buenos_Aires`), timestamps en ISO 8601 UTC y presentación siempre en formato argentino (`dd/mm/aaaa`, `HH:mm`).

---

## 7. Modelo de datos (Drizzle ORM — SQLite / Turso)

Todas las tablas incluyen `id` entero autoincremental y `createdAt` (timestamp ISO UTC). Definir relaciones Drizzle completas y migraciones con `drizzle-kit`.

| Tabla | Campos principales | Relaciones, índices y notas |
| --- | --- | --- |
| `usuarios` | `email` (único), `nombre`, `aliasPdf` (JSON array de strings), `passwordHash`, `rol`, `preferenciasAlertas` (JSON: `{ diasRefuerzo: [7, 1], pushHabilitado: false }`), `activo`, `createdAt`, `updatedAt` | `rol`: `admin` \| `usuario` |
| `planificaciones_semanales` | `usuarioId`, `anio`, `mes`, `semanaInicio` (`AAAA-MM-DD`, lunes), `semanaFin` (`AAAA-MM-DD`, domingo), `estado`, `origenPdfNombre` (nullable), `observaciones`, `createdAt`, `updatedAt` | FK `usuarios`. `estado`: `borrador` \| `aceptada`. Índice único `(usuarioId, semanaInicio)` |
| `bloques_laborales` | `planificacionId`, `usuarioId`, `fecha` (`AAAA-MM-DD`), `horaInicio` (`HH:mm`), `horaFin` (`HH:mm`), `descripcion`, `origenIa` (boolean), `confianzaIa` (real nullable), `createdAt` | FK `planificaciones_semanales` (cascade), FK `usuarios` |
| `habitos` | `usuarioId`, `nombre`, `descripcion`, `duracionObjetivoDias`, `fechaInicio` (`AAAA-MM-DD`), `frecuenciaTipo`, `diasSemana` (JSON array `0..6` donde `1`=lunes), `horaSugerida` (`HH:mm` nullable), `duracionMinutos`, `tipoEsfuerzo`, `intensidad`, `estado`, `fechaLogro` (nullable), `porcentajeLogro` (real nullable), `mantenerEnTareas` (boolean), `activo`, `createdAt`, `updatedAt` | FK `usuarios`. `frecuenciaTipo`: `diaria` \| `dias_semana` \| `semanal`. `estado`: `activo` \| `logrado` \| `pausado` |
| `registros_habitos` | `habitoId`, `usuarioId`, `fecha` (`AAAA-MM-DD`), `estado`, `nota`, `updatedAt` | FK `habitos`, FK `usuarios`. `estado`: `completada` \| `a_medias` \| `incompleta`. **Índice único `(habitoId, fecha)`** (fuente única de verdad) |
| `tareas` | `usuarioId`, `planificacionId` (nullable), `tareaPadreId` (self-FK nullable), `habitoId` (FK nullable), `titulo`, `descripcion`, `fecha` (`AAAA-MM-DD`), `horaInicio` (`HH:mm` nullable), `duracionMinutos`, `tipoEsfuerzo`, `intensidad`, `descansoRecomendadoMin`, `sugerenciaDescanso`, `esRecurrente` (boolean), `reglaRecurrencia` (JSON nullable), `serieRecurrenciaId` (string nullable), `estado`, `activo`, `createdAt`, `updatedAt` | FK `usuarios`, `planificaciones_semanales`, `tareas` (padre), `habitos`. `tipoEsfuerzo`: `fisico` \| `mental` \| `ligero` \| `mixto`. `intensidad`: `baja` \| `media` \| `alta`. `estado`: `pendiente` \| `completada` \| `a_medias` \| `incompleta`. Índice único parcial o validación sobre `(habitoId, fecha)` cuando `habitoId IS NOT NULL` |
| `registros_animo` | `usuarioId`, `planificacionId` (nullable), `fecha` (`AAAA-MM-DD`), `animo`, `nota`, `createdAt`, `updatedAt` | FK `usuarios`, `planificaciones_semanales`. `animo`: `excelente` \| `bien` \| `neutral` \| `cansado` \| `estresado` \| `bajo`. **Índice único `(usuarioId, fecha)`** |
| `fechas_importantes` | `usuarioId`, `titulo`, `descripcion`, `fecha` (`AAAA-MM-DD`), `categoria`, `recurrenteAnual` (boolean), `diasAnticipacion` (default `30`), `activo`, `createdAt`, `updatedAt` | FK `usuarios`. `categoria`: `personal` \| `salud` \| `laboral` \| `tramite` \| `celebracion` \| `otro` |
| `notificaciones` | `usuarioId`, `fechaImportanteId` (nullable), `claveIdempotencia` (única), `tipo`, `titulo`, `mensaje`, `fechaEvento` (`AAAA-MM-DD`), `diasRestantes`, `leida` (boolean), `createdAt` | FK `usuarios`, `fechas_importantes`. `tipo`: `alerta_30_dias` \| `refuerzo` \| `dependencia` \| `sistema` |
| `citas_biblicas` | `texto`, `referencia`, `tematica`, `ordenRotacion` (único) | `tematica`: `prosperidad` \| `animo` \| `aliento` \| `perseverancia` \| `fe` \| `confianza` |
| `citas_favoritas` | `usuarioId`, `citaId`, `createdAt` | FK `usuarios`, `citas_biblicas`. **Índice único `(usuarioId, citaId)`** |

---

## 8. Requerimientos de interfaz, PWA y calidad

- **Diseño propio, profesional y consistente:** Desarrollado con **shadcn/ui** y **Tailwind CSS**. Paleta sobria y armoniosa (modo claro de alto contraste con acentos semánticos claros: verde esmeralda para *Completada*, naranja/ámbar para *A medias*, rojo coral para *Incompleta*, índigo/pizarra para estructura y dorado cálido sutil para la tarjeta de *Cita Bíblica* y *Hábitos Logrados*).
- **Adaptable y PWA instalable:** Usable desde `360 px` hasta pantallas anchas. Incluir `public/manifest.webmanifest`, íconos PNG/SVG de la app, metadatos PWA en `app/layout.tsx` y `public/sw.js` con registro seguro en cliente para caché básica de activos e instalación directa en celular.
- **Estados completos y feedback:** Todos los listados y vistas manejan estados de carga (*skeletons*), estado vacío informativo con botón de acción y estado de error recuperable. Cada acción muestra notificación visual (*toast* con Sonner / shadcn).
- **Validación en ambos lados:** Los formularios validan con los mismos esquemas de **Zod** del servidor mostrando mensajes claros junto a cada campo.
- **Confirmación de acciones irreversibles:** Modal de confirmación obligatorio antes de desactivar usuarios/tareas/hábitos, aceptar definitivamente una planificación o graduar un hábito como *«Hábito Logrado»*.
- **Ergonomía de la barra mensual de hábitos:** En PC se visualizan los 28–31 días en una sola fila horizontal por hábito con encabezados numéricos y resalte del día actual; en móvil se mantiene fija a la izquierda la columna del nombre con scroll horizontal fluido y un selector rápido *«Mes / Semana»*.
- **Formatos locales:** Fechas `dd/mm/aaaa`, horas `HH:mm`, duraciones legibles (`1 h 30 min`) y hora de Argentina centralizados en un único módulo `src/lib/format.ts`.
- **Datos de prueba realistas e idempotentes (`pnpm run db:seed`):** El seed debe ejecutar los **mismos servicios del sistema** y cargar:
  - 2 usuarios: `admin@sigth.test` (`Admin1234!`, rol `admin`, alias `["Laura Méndez", "Méndez, L."]`) y `usuario@sigth.test` (`User1234!`, rol `usuario`, alias `["Pablo Ruiz", "Ruiz, P."]`).
  - **60 citas bíblicas reales en español** (10 por cada temática: *prosperidad, ánimo, aliento, perseverancia, fe, confianza*).
  - **10 hábitos** para el usuario principal (incluyendo *«Hacer gimnasia»*, *«Leer 30 minutos»*, *«Tomar 2 L de agua»*, *«Orar / reflexionar»*, etc.), de los cuales **7 están activos** con registros de los últimos 30 días en los 3 colores (verde/naranja/rojo) y **3 ya están graduados en «Hábitos Logrados»**.
  - **4 planificaciones semanales** del mes actual y anterior (3 `aceptada` y 1 `borrador`) con bloques laborales simulados de PDF y registros de **estado de ánimo** repartidos en los últimos 30 días.
  - **25+ tareas** variadas con repeticiones, distintos tipos de esfuerzo/descansos y al menos **3 cadenas de dependencias reales**, incluyendo explícitamente *«Turno médico clínico»* → *«Realizar estudio médico indicado»* (5 días después).
  - **6 fechas importantes**, de las cuales al menos **3 caen dentro de los próximos 30 días** para que el centro de notificaciones y el tablero muestren alertas activas desde el primer arranque.

---

## 9. Requerimientos técnicos y puesta en marcha

| Capa | Tecnología | Carácter |
| --- | --- | --- |
| Lenguaje | TypeScript (`strict: true`) | Obligatorio |
| Framework | Next.js (App Router + Route Handlers + Server Actions) | Obligatorio |
| Estilos | Tailwind CSS | Obligatorio |
| Componentes UI | shadcn/ui + Lucide Icons | Obligatorio |
| Gráficos | Chart.js + `react-chartjs-2` | Obligatorio |
| Base de datos | SQLite (`file:./local.db`) en dev; libSQL remota (Turso) en prod | Obligatorio |
| Acceso a datos | Drizzle ORM + `drizzle-kit` + `@libsql/client` | Obligatorio |
| Validación | Zod compartido entre cliente y servidor | Obligatorio |
| Autenticación | Sesión propia en cookie `httpOnly` firmada (HMAC-SHA256) + `bcryptjs` | Obligatorio |
| IA (PDF laboral) | `@google/genai` (Google Gemini con JSON Schema estructurado) | Obligatorio |
| Exportación PDF | `jspdf` + `jspdf-autotable` o `pdf-lib` (descarga real sin Chromium) | Obligatorio |
| PWA | `manifest.webmanifest` + Service Worker (`public/sw.js`) | Obligatorio |
| Hosting | Vercel + Turso | Obligatorio |
| Gestor de paquetes | `pnpm` | Obligatorio |

**Variables de entorno (`.env.example`):**
```env
DATABASE_URL="file:./local.db"
DATABASE_AUTH_TOKEN=""
SESSION_SECRET="cambia-esta-clave-secreta-de-al-menos-32-caracteres"
GEMINI_API_KEY=""
GEMINI_MODEL="gemini-2.5-flash"
```

**Puesta en marcha local obligatoria (sin pasos manuales extra):**
```bash
pnpm install
cp .env.example .env
pnpm run db:migrate
pnpm run db:seed
pnpm run dev
```

---

## 10. Pautas arquitectónicas estrictas

El principio rector es absoluto: **cada regla de negocio vive en un único lugar: la capa de servicios (`src/services`)**. Las demás capas son adaptadores finos.

### 10.1 Separación de capas
| Capa | Ubicación sugerida | Qué hace | Qué NO hace |
| --- | --- | --- | --- |
| Acceso a datos | `src/db/` | Esquema Drizzle, migraciones y conexión SQLite/Turso | No contiene reglas de negocio |
| Esquemas | `src/schemas/` | Esquemas Zod compartidos (con `.strict()` en `PATCH`) | No accede a la BD ni a HTTP |
| Servicios | `src/services/` | Valida con Zod, verifica rol/propiedad, aplica reglas, abre transacciones y devuelve DTOs públicos | No conoce `NextRequest`, cookies ni componentes React |
| Adaptadores | `src/app/api/` y `src/actions/` | Exigen sesión, leen parámetros/cuerpo, llaman a un servicio y traducen resultado o `ApiError` | No repiten validaciones ni reglas |
| Interfaz | `src/app/` y `src/components/` | Muestra datos, adelanta validación Zod y avisa resultados | No reemplaza controles del servidor |

### 10.2 Servicios e invariantes
- Módulos de dominio en `src/services/`: `auth.service.ts`, `usuarios.service.ts`, `tareas.service.ts`, `planificaciones.service.ts`, `gemini-pdf.service.ts`, `habitos.service.ts`, `sincronizacion.service.ts`, `animo.service.ts`, `calendario.service.ts`, `notificaciones.service.ts`, `citas.service.ts`, `tablero.service.ts`, `exportacion-pdf.service.ts`.
- Cada función recibe `(usuarioActual, inputSinValidar)` y sigue el orden estricto: **validar Zod → verificar rol y propiedad → aplicar reglas en transacción si toca más de una tabla → devolver DTO público**.
- Invariantes centralizados en una única función:
  - `sincronizarEstadoTareaHabito()` (única puerta para cambiar estado entre `tareas` y `registros_habitos`).
  - `calcularDescansoRecomendado()` (única regla de esfuerzo/duración → descanso).
  - `validarDependenciaSinCiclos()` (única verificación anti-ciclo en `tareas`).
  - `generarNotificacionesAnticipadas()` (única regla de disparo idempotente a 30 días).
- Cada función lleva un comentario JSDoc citando el requerimiento o regla (ej. `// Implementa RF-HA4 y Regla 1`).

### 10.3 Adaptadores, validación y errores
- `src/lib/api-handler.ts`: envoltorio común para Route Handlers que resuelve sesión desde BD, parsea JSON/multipart, captura `ApiError` y errores de Zod y devuelve el formato estándar de la sección 11.1.
- `src/lib/action-handler.ts`: envoltorio equivalente para Server Actions que devuelve `{ ok: true, data } | { ok: false, error }`.
- `src/lib/errors.ts`: clase única `ApiError(status, code, message, details?)`. Errores inesperados se registran con `console.error` en servidor y responden `500 ERROR_INTERNO` sin filtrar trazas.

### 10.4 Sesión y seguridad en tres barreras
1. `src/middleware.ts` (proxy de Next.js): redirige a `/login` si falta cookie firmada en rutas privadas.
2. Layout/páginas Server Components: resuelven el usuario **contra la base de datos** (`activo === true`, rol actualizado).
3. Cada servicio verifica rol y pertenencia (`usuarioId`), devolviendo `403 SIN_PERMISO` ante accesos directos a la API.

### 10.5 Interfaz limpia
- Páginas de lectura como **Server Components** que consultan servicios directamente; búsqueda, filtros, mes/año y paginado viven en los `searchParams` de la URL.
- Componentes interactivos como **Client Components** pequeños.
- Primitivas de maquetación propias en `src/components/ui-primitives/` (`Stack`, `Row`, `Grid`, `Heading`, `Text`, `PageHeader`, `EmptyState`, `ErrorState`, `LoadingState`, `ConfirmDialog`, `FormField`, `StatusBadge`, `Pagination`). **Las páginas (`page.tsx`) no llevan etiquetas HTML sueltas**; todo se compone con shadcn/ui, primitivas propias y componentes de dominio usando Tailwind CSS.
- Hook común de formularios (`src/hooks/use-form-action.ts`) para errores Zod + errores del servidor por campo + estado de carga + toast.

### 10.6 Lista de control obligatoria (verificar antes de finalizar)
1. Ninguna ruta `/api` ni Server Action contiene lógica de negocio.
2. Un `usuario` estándar que llama a `/api/usuarios` recibe `403 SIN_PERMISO`.
3. Marcar «Hacer gimnasia» como completada/a medias/incompleta en Tareas actualiza instantáneamente la barra horizontal en Hábitos, y viceversa, sin duplicados.
4. Al hacer clic en una tarea padre (ej. Turno médico `10/11`) se despliega la hija (Estudio `15/11`), y al abrir el día `15/11` aparece igualmente para realizarla.
5. Subir un PDF laboral crea un borrador editable (no pisa semanas aceptadas); tras editar y aceptar queda archivado en el historial del mes.
6. Una fecha importante dentro de los próximos 30 días genera su alerta exacta sin duplicarse al recargar.
7. Cada día muestra una cita bíblica distinta según las 6 temáticas.
8. Los scripts `pnpm run db:migrate`, `pnpm run db:seed`, `pnpm run build` y tests automatizados de servicios pasan sin errores.

---

## 11. Especificación de la API REST (39 rutas)

### 11.1 Convenciones
- Base `/api`, JSON (`Content-Type: application/json`), campos en `camelCase` (salvo `POST /api/planificaciones/importar-pdf` que acepta `multipart/form-data`, y los endpoints `exportar-pdf` que devuelven `application/pdf`).
- Sesión en cookie `httpOnly` `SameSite=Lax`. Toda ruta exige sesión salvo `POST /api/auth/login` (sin sesión → `401 NO_AUTENTICADO`).
- Fechas de agenda en `AAAA-MM-DD` (hora de Argentina); timestamps en ISO 8601 UTC.
- Paginación estándar: `page` (default `1`) y `pageSize` (default `20`, máx. `100`) devolviendo `{ "data": [], "page": 1, "pageSize": 20, "total": 0 }`.
- Formato único de error:
```json
{
  "error": {
    "code": "VALIDACION",
    "message": "Hay campos con errores.",
    "details": [{ "campo": "titulo", "mensaje": "Es obligatorio." }]
  }
}
```

### 11.2 Resumen de endpoints (39 rutas)

| Método | Ruta | Rol | Requerimiento |
| --- | --- | --- | --- |
| POST | `/api/auth/login` | Público | RF-US1 |
| POST | `/api/auth/logout` | Ambos | RF-US1 |
| GET | `/api/auth/me` | Ambos | RF-US2 |
| PUT | `/api/auth/password` | Ambos | RF-US5 |
| PATCH | `/api/auth/perfil` | Ambos | RF-US5, RF-PL1 |
| GET | `/api/usuarios` | Admin | RF-US4 |
| POST | `/api/usuarios` | Admin | RF-US4 |
| PATCH | `/api/usuarios/[id]` | Admin | RF-US4 |
| POST | `/api/usuarios/[id]/reset-password` | Admin | RF-US5 |
| GET | `/api/tareas` | Ambos | RF-TA1, RF-TA6 |
| GET | `/api/tareas/[id]` | Ambos | RF-TA4, RF-TA5 |
| POST | `/api/tareas` | Ambos | RF-TA1 a RF-TA4 |
| PATCH | `/api/tareas/[id]` | Ambos | RF-TA1 a RF-TA5 |
| PATCH | `/api/tareas/[id]/estado` | Ambos | RF-PL6, RF-HA4 |
| POST | `/api/planificaciones/importar-pdf` | Ambos | RF-PL1, RF-PL2 |
| GET | `/api/planificaciones` | Ambos | RF-PL5 |
| POST | `/api/planificaciones` | Ambos | RF-PL2, RF-PL3 |
| GET | `/api/planificaciones/[id]` | Ambos | RF-PL3, RF-PL5, RF-PL6 |
| PATCH | `/api/planificaciones/[id]` | Ambos | RF-PL3 |
| POST | `/api/planificaciones/[id]/aceptar` | Ambos | RF-PL4 |
| GET | `/api/planificaciones/[id]/exportar-pdf` | Ambos | RF-PL7 (CR-01) |
| GET | `/api/animo` | Ambos | RF-PL6 |
| PUT | `/api/animo` | Ambos | RF-PL6 |
| GET | `/api/habitos` | Ambos | RF-HA1, RF-HA2 |
| POST | `/api/habitos` | Ambos | RF-HA1, RF-HA3 |
| PATCH | `/api/habitos/[id]` | Ambos | RF-HA1 |
| PUT | `/api/habitos/[id]/registro` | Ambos | RF-HA2, RF-HA4 |
| POST | `/api/habitos/[id]/lograr` | Ambos | RF-HA5 |
| GET | `/api/habitos/logrados` | Ambos | RF-HA6 |
| GET | `/api/habitos/exportar-pdf` | Ambos | RF-HA7 (CR-01) |
| GET | `/api/calendario` | Ambos | RF-CA1 |
| POST | `/api/fechas-importantes` | Ambos | RF-CA2 |
| PATCH | `/api/fechas-importantes/[id]` | Ambos | RF-CA2 |
| GET | `/api/notificaciones` | Ambos | RF-CA3, RF-CA4 |
| PATCH | `/api/notificaciones/[id]/leer` | Ambos | RF-CA4 |
| POST | `/api/notificaciones/leer-todas` | Ambos | RF-CA4 |
| GET | `/api/citas/hoy` | Ambos | RF-IN1 |
| POST | `/api/citas/[id]/favorita` | Ambos | RF-IN1 |
| GET | `/api/tablero` | Ambos | RF-IN1 a RF-IN4 |

### 11.3 Detalle de contratos clave

- **Auth y Perfil:**
  - `POST /api/auth/login`: `{ email, password }` → `200` con `{ id, nombre, email, rol, aliasPdf }` + cookie `Set-Cookie`. `401 CREDENCIALES_INVALIDAS` (mismo mensaje si no existe, clave mal o inactivo).
  - `PATCH /api/auth/perfil`: `{ nombre?, aliasPdf?, preferenciasAlertas? }` → `200` con usuario actualizado.
  - `PATCH /api/usuarios/[id]` (`admin`): rechaza con `422 OPERACION_SOBRE_SI_MISMO` si se auto-desactiva o quita su rol `admin`.
- **Tareas y Dependencias:**
  - `GET /api/tareas`: filtros `q`, `desde`, `hasta`, `estado`, `tipoEsfuerzo`, `soloHabitos`, `incluirInactivas`, paginación. Cada tarea incluye `dependenciasCount`, `dependencias` (resumen desplegable de hijas) y `tareaPadre` (si tiene).
  - `POST /api/tareas`: calcula automáticamente `descansoRecomendadoMin` y `sugerenciaDescanso` en servidor; si incluye `tareaPadreId`, valida propiedad y anti-ciclo (`422 DEPENDENCIA_CIRCULAR`); si incluye `reglaRecurrencia`, crea las ocurrencias en transacción.
  - `PATCH /api/tareas/[id]/estado`: `{ estado: "pendiente" | "completada" | "a_medias" | "incompleta", nota? }` → invoca `sincronizarEstadoTareaHabito()`, devolviendo la tarea y, si corresponde, el `registroHabito` sincronizado.
- **Importación PDF con Gemini y Planificación Semanal:**
  - `POST /api/planificaciones/importar-pdf`: `multipart/form-data` con campo `archivo` (PDF ≤ 10 MB) y opcional `semanaInicio` (`AAAA-MM-DD`). Valida magic bytes `%PDF-`, extrae con Google Gemini usando el `nombre` y `aliasPdf` del usuario, guarda/actualiza el borrador semanal y responde `201` con `{ planificacion, bloquesDetectados, nombreReconocido, advertencias }`.
  - `GET /api/planificaciones`: filtros `anio`, `mes`, `estado`. Devuelve las semanas ordenadas y un resumen agrupado por mes.
  - `GET /api/planificaciones/[id]`: devuelve la semana completa con los 7 días, bloques laborales, tareas (incluyendo hábitos proyectados y dependencias desplegables), solapamientos detectados y registros de estado de ánimo de esa semana.
  - `POST /api/planificaciones/[id]/aceptar`: consolida la semana como `aceptada` en transacción y devuelve la planificación confirmada.
  - `GET /api/planificaciones/[id]/exportar-pdf`: responde `200` con `Content-Type: application/pdf` y `Content-Disposition: attachment; filename="planificacion-semana-....pdf"`.
- **Hábitos y Sincronización:**
  - `GET /api/habitos?anio=2026&mes=11`: devuelve hábitos activos/pausados con su `progreso` (`diasCumplidos`, `duracionObjetivoDias`, `porcentaje`, `puedeGraduar`) y el mapa diario `registrosMes` (`"2026-11-01": "completada" | "a_medias" | "incompleta"`) para dibujar la barra horizontal mensual completa.
  - `PUT /api/habitos/[id]/registro`: `{ fecha: "AAAA-MM-DD", estado: "completada" | "a_medias" | "incompleta", nota? }` → invoca `sincronizarEstadoTareaHabito()` actualizando `registros_habitos` y la tarea proyectada correspondiente en la misma transacción.
  - `POST /api/habitos/[id]/lograr`: `{ mantenerEnTareas?: boolean, forzar?: boolean }` → gradúa el hábito a `logrado`, registra `fechaLogro` y `porcentajeLogro`.
  - `GET /api/habitos/logrados`: devuelve la galería histórica con estadísticas globales de progreso.
  - `GET /api/habitos/exportar-pdf?anio=2026&mes=11`: descarga el PDF del reporte mensual de hábitos.
- **Calendario, Notificaciones, Citas y Tablero:**
  - `GET /api/calendario?anio=2026&mes=11`: devuelve unificados `fechasImportantes`, `bloquesLaborales`, `tareas` y `habitosResumen` del mes.
  - `GET /api/notificaciones`: dispara internamente `generarNotificacionesAnticipadas(usuarioId)` antes de listar para garantizar que toda alerta a 30 días esté al día sin cron externo obligatorio.
  - `GET /api/citas/hoy`: devuelve `{ citaDelDia, esFavorita, favoritasCount }` y opcionalmente `favoritas`.
  - `GET /api/tablero`: devuelve en una sola llamada `{ citaDelDia, hoy, kpis, alertasProximas30Dias, cumplimientoDiario30Dias, distribucionEstadosMes, animoVsCumplimientoSemanal }`.

### 11.4 Códigos de error estándar
| HTTP | `code` | Significado |
| --- | --- | --- |
| 400 | `JSON_INVALIDO` | El cuerpo no es JSON válido |
| 400 | `PDF_INVALIDO` | Archivo faltante, no es PDF válido o supera 10 MB |
| 401 | `NO_AUTENTICADO` | Falta sesión o venció |
| 401 | `CREDENCIALES_INVALIDAS` | Login rechazado |
| 403 | `SIN_PERMISO` | Rol insuficiente o recurso ajeno |
| 404 | `NO_ENCONTRADO` | Recurso inexistente |
| 409 | `EMAIL_DUPLICADO` | Email de usuario ya registrado |
| 409 | `SEMANA_DUPLICADA` | Ya existe una planificación para esa semana |
| 409 | `HABITO_YA_LOGRADO` | El hábito ya fue graduado previamente |
| 422 | `VALIDACION` | Campos faltantes o inválidos (`details` por campo) |
| 422 | `DEPENDENCIA_CIRCULAR` | Se intentó crear una dependencia cíclica o sobre sí misma |
| 422 | `DURACION_MINIMA_NO_CUMPLIDA` | El hábito aún no cumple el criterio mínimo para graduarse |
| 422 | `CONTRASENA_ACTUAL_INCORRECTA` | Cambio de contraseña rechazado |
| 422 | `OPERACION_SOBRE_SI_MISMO` | Un admin intenta desactivarse o quitarse su propio rol |
| 503 | `SERVICIO_IA_NO_DISPONIBLE` | Falta `GEMINI_API_KEY` o falla temporal de la API de Gemini |
| 500 | `ERROR_INTERNO` | Falla inesperada registrada solo en el servidor |

### 11.5 Árbol de rutas `src/app/api/`
```text
src/app/api/
├── auth/
│   ├── login/route.ts
│   ├── logout/route.ts
│   ├── me/route.ts
│   ├── password/route.ts
│   └── perfil/route.ts
├── usuarios/
│   ├── route.ts
│   └── [id]/
│       ├── route.ts
│       └── reset-password/route.ts
├── tareas/
│   ├── route.ts
│   └── [id]/
│       ├── route.ts
│       └── estado/route.ts
├── planificaciones/
│   ├── route.ts
│   ├── importar-pdf/route.ts
│   └── [id]/
│       ├── route.ts
│       ├── aceptar/route.ts
│       └── exportar-pdf/route.ts
├── animo/route.ts
├── habitos/
│   ├── route.ts
│   ├── logrados/route.ts
│   ├── exportar-pdf/route.ts
│   └── [id]/
│       ├── route.ts
│       ├── registro/route.ts
│       └── lograr/route.ts
├── calendario/route.ts
├── fechas-importantes/
│   ├── route.ts
│   └── [id]/route.ts
├── notificaciones/
│   ├── route.ts
│   ├── leer-todas/route.ts
│   └── [id]/leer/route.ts
├── citas/
│   ├── hoy/route.ts
│   └── [id]/favorita/route.ts
└── tablero/route.ts
```

---

## 12. Plan de ejecución en un solo intento y definición de terminado

Ejecutá la construcción en este orden estricto, sin saltarte validaciones:

1. **Inicialización y base:** Configurar Next.js (App Router, TypeScript strict), Tailwind CSS, shadcn/ui, Drizzle ORM (`SQLite`/`Turso`), Zod, Chart.js, `@google/genai`, `bcryptjs`, `jspdf` + `jspdf-autotable`, `lucide-react`, `sonner` y soporte PWA (`manifest.webmanifest` + `sw.js`). Configurar `package.json` con scripts `db:generate`, `db:migrate`, `db:seed`, `test`, `dev`, `build`.
2. **Capa de datos y esquemas:** Crear `src/db/schema.ts`, `src/db/index.ts`, migraciones iniciales y todos los esquemas compartidos en `src/schemas/`.
3. **Capa de servicios y seguridad:** Implementar autenticación (`src/lib/session.ts`, `src/middleware.ts`), `ApiError`, `src/lib/format.ts` y todos los servicios de dominio en `src/services/` respetando los invariantes de la sección 6 y comentando cada `RF-xxx` y `Regla N`.
4. **Adaptadores (API REST + Server Actions):** Implementar las 39 rutas en `src/app/api/` y las Server Actions necesarias llamando exclusivamente a los servicios.
5. **Seed e Idempotencia:** Implementar `src/db/seed.ts` usando los servicios del sistema (2 usuarios, 60 citas bíblicas reales, 10 hábitos con 3 logrados y 30 días de registros, 4 planificaciones semanales con ánimo, 25+ tareas con dependencias incluyendo turno médico → estudio médico, 6 fechas importantes con alertas a 30 días activas).
6. **Interfaz completa (PC + Móvil PWA):** Construir las primitivas de maquetación, el layout híbrido (Sidebar PC + Bottom Bar móvil + campana de alertas) y todas las pantallas: `/login`, `/`, `/planificacion`, `/planificacion/importar-pdf`, `/planificacion/[id]`, `/tareas`, `/tareas/[id]`, `/habitos`, `/habitos/logrados`, `/calendario`, `/usuarios` y `/perfil`.
7. **Pruebas y verificación final:**
   - Crear una suite automatizada (`pnpm test` con Vitest o Node test runner) que verifique: (a) sincronización bidireccional Tareas ↔ Hábitos sin duplicados, (b) cálculo de descansos recomendados, (c) dependencias padre/hija y rechazo de ciclos, (d) confirmación de planificación semanal y registro de ánimo, (e) alertas exactas a 30 días idempotentes, (f) rotación diaria de citas bíblicas, y (g) autorización `403` para usuario estándar en rutas de `admin`.
   - Ejecutar `pnpm run db:migrate`, `pnpm run db:seed`, `pnpm test` y `pnpm run build` verificando **cero errores de TypeScript, cero errores de lint y build de producción limpio**.
   - Redactar un `README.md` completo con: descripción del proyecto, arquitectura, tabla de trazabilidad `RF-xxx`, variables de entorno, comandos de instalación local, usuarios de prueba por rol y guía de despliegue en Vercel + Turso.
