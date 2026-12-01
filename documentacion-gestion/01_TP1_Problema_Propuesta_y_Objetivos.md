# GESTIÓN DE DESARROLLO DE SOFTWARE
**Unidad N.º 2 · Del problema a la propuesta de proyecto**

# TRABAJO PRÁCTICO N.º 1
## Problema, Propuesta y Objetivos

| Campo | Detalle |
| :--- | :--- |
| **Proyecto / TFI** | Sistema Integral de Gestión de Tareas, Planificación Semanal y Control de Hábitos (SIGTH) |
| **Área de Aplicación** | Productividad Personal, Planificación Laboral/Cotidiana, Bienestar Emocional y Formación de Hábitos |
| **Fecha de Inicio Documental** | Noviembre de 2026 |

---

## 1. Análisis del problema u oportunidad

En la rutina diaria, las personas deben coordinar simultáneamente sus jornadas laborales (muchas veces rotativas o entregadas en archivos PDF semanales/mensuales), compromisos personales, trámites con fechas clave, tareas encadenadas que generan nuevas obligaciones (por ejemplo, asistir a un turno médico y luego realizarse estudios indicados) y el sostenimiento de hábitos saludables a mediano y largo plazo. Sin embargo, en la práctica esta organización suele fragmentarse en múltiples herramientas desconectadas: calendarios básicos, notas sueltas en el celular, archivos PDF laborales que deben transcribirse manualmente y aplicaciones de hábitos separadas de la agenda diaria.

El síntoma visible es la sobrecarga mental y operativa («transcribir horarios laborales todas las semanas», «olvidar fechas importantes hasta que ya es tarde», «perder de vista qué estudio o trámite surgió de una tarea anterior», «acumular tareas de alto esfuerzo sin contemplar descansos» y «marcar un hábito dos veces o abandonar el seguimiento»). La **causa de fondo** es que **no existe una plataforma unificada que integre automáticamente la jornada laboral (interpretada desde PDF con IA), las tareas con sus repeticiones, esfuerzo/descanso y dependencias, el registro emocional semanal y el control visual mensual de hábitos bajo una única regla de sincronización bidireccional**, acompañada además de un componente diario de motivación espiritual y emocional.

* **A quién afecta:** A personas con horarios laborales variables y múltiples compromisos personales que necesitan planificar cada semana con realismo, controlar su desgaste físico/mental y consolidar hábitos duraderos; y a usuarios secundarios o acompañantes (según roles configurados) que deseen gestionar su propia agenda dentro del mismo entorno privado.
* **Resultados esperados:** Que el usuario pueda autenticarse según su rol y cargar un **PDF con su cronograma laboral** para que la inteligencia artificial (**Google Gemini**) reconozca automáticamente su nombre, días de trabajo y franja horaria, proponiendo la planificación semanal para revisarla, corregirla si fuera necesario, aceptarla y guardarla en un historial mensual; gestionar **tareas con repeticiones, horas, tipo de esfuerzo, descansos recomendados y dependencias desplegables** (donde una tarea hija, como un estudio médico el 15/11 derivado de un turno el 10/11, se visualice desde la tarea origen y aparezca igualmente en su propia fecha); registrar el estado de cada tarea (*completada*, *a medias* o *incompleta*) y su **estado de ánimo**; mantener un **módulo de control de hábitos** con matriz horizontal diaria por mes (verde/naranja/rojo), duración, frecuencia y graduación a **«Hábito Logrado»** sincronizado automáticamente con las tareas del día; recibir **notificaciones con un mes de anticipación** para fechas importantes en el calendario; y encontrar cada día una **cita bíblica diferente** orientada a la prosperidad, ánimo, aliento, perseverancia, fe y confianza.
* **Beneficios de fondo:** Ahorro de tiempo en la carga semanal de horarios mediante IA, prevención del agotamiento mediante descansos acordes al esfuerzo, trazabilidad completa de compromisos encadenados, coherencia total entre la agenda diaria y la consolidación de hábitos a largo plazo, y refuerzo diario de la constancia y el bienestar integral.

---

## 2. Objetivo general

Lograr que los usuarios organicen de manera integrada, inteligente y sostenible sus jornadas laborales, tareas cotidianas, fechas clave y hábitos personales mediante una aplicación web instalable (PWA) con gestión de usuarios y roles, que combine interpretación automática de cronogramas laborales en PDF mediante Google Gemini, planificación semanal revisable con historial mensual y registro de estado de ánimo, tareas con repeticiones, tipo de esfuerzo, descansos recomendados y dependencias desplegables, calendario con alertas a un mes de anticipación, control visual mensual de hábitos sincronizado bidireccionalmente con las tareas y graduación de hábitos logrados, junto con citas bíblicas diarias de aliento y perseverancia.

---

## 3. Objetivos específicos SMART

Los plazos «al momento del lanzamiento», «primer mes de uso» y «primeros 3 meses en funcionamiento» se contabilizan a partir de la puesta en producción de la versión 1.0 al cierre de la Semana 10 del proyecto.

| N.º | Objetivo específico (SMART) | Cómo se mide su cumplimiento |
| :--- | :--- | :--- |
| **OE1** | **Gestión de usuarios/roles y motor avanzado de tareas (repeticiones, esfuerzo, descansos y dependencias)**<br>Disponer, al finalizar las 10 semanas de desarrollo, de un módulo de autenticación con roles y gestión de tareas que soporte repeticiones configurables, horas estimadas, tipo de esfuerzo, recomendación automática de descanso para la siguiente tarea y **dependencias desplegables** que muestren las tareas derivadas al hacer clic en la tarea origen sin dejar de proyectarlas en su fecha correspondiente. | Suite de pruebas funcionales sobre 20 escenarios de agenda (tareas recurrentes diarias/semanales, combinaciones de esfuerzo físico/mental con cálculo de descanso y 5 cadenas de dependencias como «Turno médico 10/11 $\to$ Estudio 15/11»): el 100 % despliega correctamente la relación en la tarea padre y aparece simultáneamente en el día destino. |
| **OE2** | **Importación inteligente de horarios PDF con Gemini y planificación semanal con historial mensual y estado de ánimo**<br>Implementar, al cierre del desarrollo, un importador de archivos PDF integrado con la API de **Google Gemini** capaz de identificar el nombre del usuario, sus días de trabajo y franja horaria para volcarlos en una propuesta de planificación semanal editable, confirmable y almacenable dentro de un historial agrupado por mes, permitiendo marcar tareas (*completada*, *a medias*, *incompleta*) y registrar el **estado de ánimo**. | Prueba controlada sobre 10 archivos PDF reales/simulados de distintos formatos de grilla laboral: precisión $\ge 90\%$ en la extracción automática de nombre, días y franjas horarias, edición y aceptación del 100 % de las planificaciones en interfaz y verificación de almacenamiento histórico mensual con estados de tareas y ánimo. |
| **OE3** | **Control de hábitos con barra horizontal mensual, duración/frecuencia y galería de «Hábitos Logrados»**<br>Contar, para la primera versión, con un módulo independiente de hábitos donde el usuario configure nombre, duración y frecuencia, visualice todos los días del mes en una **barra horizontal por hábito** con código de colores (**verde** completado, **naranja** a medias, **rojo** incompleto) y pueda marcar como **«Hábito Logrado»** aquellos que completen satisfactoriamente su ciclo para pasarlos a una lista histórica de progreso. | Carga de al menos 10 hábitos con distintas frecuencias y duraciones (ej. 21, 30 y 60 días), simulación de registros diarios durante 1 mes completo con los 3 estados cromáticos y graduación de 3 hábitos: el 100 % renderiza la barra mensual sin solapamientos y traslada correctamente los hábitos logrados a la vista de progreso histórico. |
| **OE4** | **Sincronización bidireccional Tareas $\leftrightarrow$ Hábitos y coherencia operativa**<br>Garantizar, al finalizar el proyecto, la regla de negocio de sincronización automática entre el módulo de Hábitos y la Planificación Semanal de Tareas: cada hábito activo se proyecta automáticamente como tarea en los días correspondientes y cualquier cambio de estado (*completada*, *a medias* o *incompleta*) en la tarea actualiza en menos de 1 segundo el estado del hábito en su barra mensual (y viceversa). | Prueba de integración de 15 eventos cruzados (marcar «Hacer gimnasia» como completada, a medias o incompleta desde Tareas y desde Hábitos): el 100 % refleja el estado idéntico en ambos módulos en $< 1\text{ s}$ sin duplicar registros ni perder el historial mensual. |
| **OE5** | **Calendario con alertas a 1 mes, citas bíblicas diarias, diseño híbrido PWA y alta disponibilidad**<br>Asegurar un calendario de fechas importantes con **notificaciones automáticas con 30 días de anticipación**, rotación diaria de **citas bíblicas** (prosperidad, ánimo, aliento, perseverancia, fe y confianza) al ingresar a la app, interfaz híbrida adaptativa (PC analítico + Celular PWA instalable) y una disponibilidad $\ge 99,5\%$ mensual durante los primeros 3 meses de uso. | Verificación de disparo de alertas exactas a 30 días sobre 5 fechas importantes cargadas, comprobación de rotación sin repetición inmediata de citas bíblicas durante 30 días simulados, instalación PWA en celular y reporte de monitoreo externo con uptime $\ge 99,5\%$ mensual ($< 3,6\text{ hs}$ de caída/mes). |

**Alcance del objetivo general:** OE1 resuelve la base de usuarios/roles y la riqueza estructural de las tareas (repeticiones, esfuerzo, descansos y dependencias); OE2 automatiza la carga laboral desde PDF con Gemini y ordena el seguimiento semanal y emocional dentro de cada mes; OE3 brinda el tablero visual mensual de hábitos y la motivación por logros; OE4 une ambos mundos mediante la sincronización bidireccional obligatoria; y OE5 aporta previsión a 30 días, acompañamiento espiritual diario y acceso multiplataforma confiable.

---

## 4. Propuesta de proyecto preliminar

### 4.1 Nombre del proyecto
**Sistema Integral de Gestión de Tareas, Planificación Semanal y Control de Hábitos (SIGTH).**

### 4.2 Antecedentes y justificación
La mayoría de las aplicaciones de productividad obligan al usuario a elegir entre un gestor de tareas rígido o un rastreador de hábitos aislado, dejando por fuera tres realidades cotidianas fundamentales: (1) los horarios laborales suelen recibirse en documentos PDF externos que quitan tiempo al pasarlos a mano; (2) las tareas reales no son todas iguales —algunas demandan alto esfuerzo físico o cognitivo y requieren descansos, y otras generan tareas dependientes en fechas futuras—; y (3) el cumplimiento de la semana está estrechamente ligado al estado de ánimo y al acompañamiento motivacional diario.

Frente a esta oportunidad, se propone desarrollar una aplicación web progresiva (PWA) con **diseño híbrido adaptativo** (escritorio analítico para cargar el PDF laboral, revisar la planificación semanal y analizar la matriz mensual de hábitos; móvil táctil instalable para tildar tareas, marcar estados en verde/naranja/rojo, registrar el estado de ánimo y leer la cita bíblica del día). La incorporación de **Google Gemini** con un paso explícito de revisión y aceptación humana garantiza velocidad sin perder control sobre la agenda, mientras que la sincronización automática Tareas $\leftrightarrow$ Hábitos elimina la doble carga.

### 4.3 Objetivo general y objetivos específicos
* **Objetivo general:** el redactado en la sección 2.
* **Objetivos específicos (redacción SMART y forma de medición en la sección 3):**
  * **OE1:** Usuarios/roles y tareas con repeticiones, horas, tipo de esfuerzo, descansos recomendados y dependencias desplegables proyectadas en fecha destino.
  * **OE2:** Lectura de PDF laboral con IA (Gemini), revisión/edición/aceptación de la planificación semanal, historial por mes, estados (*completada/a medias/incompleta*) y estado de ánimo.
  * **OE3:** Módulo de hábitos con barra horizontal diaria mensual (verde/naranja/rojo), duración, frecuencia y graduación a lista de «Hábitos Logrados».
  * **OE4:** Sincronización bidireccional en tiempo real entre Tareas y Hábitos (regla de negocio central).
  * **OE5:** Calendario con notificaciones a 1 mes de anticipación, citas bíblicas diarias temáticas, diseño híbrido PWA y disponibilidad $\ge 99,5\%$ mensual.

---

## 5. Reflexión sobre el uso de IA

Se empleó inteligencia artificial como asistente metodológico para estructurar los objetivos SMART y detectar decisiones críticas de diseño antes del desarrollo. Este análisis permitió definir el flujo de **validación humana obligatoria** tras la lectura del PDF laboral con Google Gemini (evitando errores silenciosos en la agenda), precisar la representación dual de las tareas dependientes (visibles en el desplegable de la tarea origen y también en su propia fecha), establecer la regla de sincronización bidireccional Tareas $\leftrightarrow$ Hábitos como fuente única de verdad y diseñar una matriz horizontal mensual legible tanto en PC como en dispositivos móviles.
