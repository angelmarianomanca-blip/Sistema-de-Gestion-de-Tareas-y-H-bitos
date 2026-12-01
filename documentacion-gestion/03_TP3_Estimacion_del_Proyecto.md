# TRABAJO PRÁCTICO N.º 3
## ESTIMACIÓN DEL PROYECTO
### Sistema Integral de Gestión de Tareas, Planificación Semanal y Control de Hábitos (SIGTH — Versión 1.0)
**Materia / Metodología:** Gestión de Desarrollo de Software

---

## 0. Restricciones del Proyecto (insumo del TP N.º 2)

Las estimaciones se realizaron considerando las siguientes restricciones del alcance:

| N.º | Restricción |
| :--- | :--- |
| **R1** | El desarrollo de la versión 1.0 debe completarse dentro de un horizonte de **10 semanas** de trabajo neto. |
| **R2** | Proyecto de costo nulo o mínimo: herramientas Open Source, alojamiento cloud *Free Tier*, cuota gratuita de API de Google Gemini y \$0 en mensajería externa (SMS/WhatsApp). |
| **R3** | Toda la información personal, laboral y emocional permanece 100 % privada bajo autenticación segura, control de roles (RBAC) y resguardo de la API Key de Gemini en backend. |
| **R4** | Única base de código web con diseño híbrido adaptativo (Dashboard analítico PC + Mobile-First táctil en PWA instalable con ícono directo). |

---

## 1. Estructura de Descomposición del Trabajo (WBS / EDT)

Se desglosó el alcance de la versión 1.0 en **8 paquetes de trabajo (Nivel 1)** y **26 tareas estimables (Nivel 2)**:

| ID | Paquete / Tarea | Restricción |
| :--- | :--- | :--- |
| **1** | **Plataforma Web Base, Diseño Híbrido, Usuarios/Roles, PWA y Citas Diarias** | **R1, R3, R4** |
| 1.1 | Configuración de entorno, repositorio, base de datos y arquitectura base | R1, R2 |
| 1.2 | Diseño UI/UX híbrido (Dashboard PC + Mobile-First táctil y barra mensual de hábitos) | R4 |
| 1.3 | Maquetación responsive adaptativa y configuración PWA (manifiesto, ícono móvil, caché) | R4 |
| 1.4 | Módulo de autenticación segura, usuarios y control de roles (RBAC) | R3 |
| 1.5 | Motor diario de citas bíblicas motivacionales (prosperidad, ánimo, aliento, perseverancia, fe y confianza) | R2, R4 |
| **2** | **Gestión de Tareas, Repeticiones, Esfuerzo/Descansos y Dependencias (OE1)** | **R3, R4** |
| 2.1 | Backend: Modelo de datos y API de tareas, repeticiones, horas estimadas y tipo de esfuerzo | R3 |
| 2.2 | Motor de dependencias desplegables (origen $\to$ fecha destino) y algoritmo de descansos recomendados | R3 |
| 2.3 | Frontend: Panel de tareas, despliegue interactivo de dependencias y sugerencias de descanso | R4 |
| **3** | **Importador de PDF Laboral con Gemini y Planificación Semanal (OE2)** | **R2, R3** |
| 3.1 | Integración backend con API de Google Gemini (extracción de nombre, días y franja horaria desde PDF) | R2, R3 |
| 3.2 | Interfaz de revisión, edición manual y aceptación de la planificación semanal | R4 |
| 3.3 | Historial mensual de planificaciones semanales, marcado de estados (verde/naranja/rojo) y estado de ánimo | R3, R4 |
| **4** | **Control de Hábitos, Barra Horizontal Mensual y «Hábitos Logrados» (OE3)** | **R4** |
| 4.1 | Backend: CRUD de hábitos (duración, frecuencia, registro diario y graduación a «Hábito Logrado») | R2, R3 |
| 4.2 | Frontend: Listado de hábitos con barra horizontal diaria mensual (semáforo verde/naranja/rojo) | R4 |
| 4.3 | Sección de progreso histórico y galería de «Hábitos Logrados» | R4 |
| **5** | **Sincronización Bidireccional Tareas $\leftrightarrow$ Hábitos (OE4)** | **R3** |
| 5.1 | Motor de proyección automática de hábitos activos en los días correspondientes de la semana | R3 |
| 5.2 | Regla de sincronización bidireccional de estados (completada/a medias/incompleta) entre Tareas y Hábitos | R3 |
| 5.3 | Validación visual de solapamientos (franja laboral PDF vs. hábitos y descansos recomendados) | R4 |
| **6** | **Calendario de Fechas Importantes y Notificaciones a 30 Días (OE5)** | **R2, R4** |
| 6.1 | Calendario mensual unificado (fechas importantes, tareas con dependencias y jornadas laborales) | R4 |
| 6.2 | Motor de alertas y notificaciones automáticas con 1 mes (30 días) de anticipación | R2, R3 |
| 6.3 | Centro de notificaciones in-app/PWA y preferencias de recordatorios por usuario | R4 |
| **7** | **Calidad, Testing Integral y Puesta en Producción (OE5)** | **R1, R2, R4** |
| 7.1 | Pruebas funcionales E2E (PDF Gemini, dependencias, sincronización Tareas $\leftrightarrow$ Hábitos y alertas 30 días) | R3 |
| 7.2 | Pruebas de usabilidad móvil/PC (barra horizontal mensual, instalación PWA y marcado de ánimo) | R4 |
| 7.3 | Despliegue cloud con SSL/TLS, resguardo de credenciales Gemini, backups y monitoreo de uptime | R2, R3 |
| **8** | **Gestión del Proyecto, Documentación y Puesta en Marcha** | **R1** |
| 8.1 | Documentación de gestión y trazabilidad metodológica (TP 1 a TP 5) | R1 |
| 8.2 | Documentación técnica (SAD, DER, API, prompts Gemini) y Manual Breve de Uso | R1 |
| 8.3 | Puesta en marcha asistida y capacitación de usuarios | R1 |

---

## 2. Estimación por Dos Técnicas (PERT y Juicio de Expertos)

**Capacidad estimada del equipo de trabajo:** 52,5 hs brutas/semana (equivalente a una célula de 3 roles o dedicación concentrada) con un factor de productividad real del 85 % $\implies$ **44,6 hs netas/semana**.

**Fórmulas PERT:** $E_{\text{PERT}} = \dfrac{O + 4M + P}{6}$  |  Desviación estándar por tarea: $\sigma = \dfrac{P - O}{6}$  |  Global: $\sigma_{\text{total}} = \sqrt{\sum \sigma_i^2}$

| ID | Paquete / Tarea | $O$ | $M$ | $P$ | $E_{\text{PERT}}$ | $\sigma$ | Juicio Exp. |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **1** | **Plataforma Base, Diseño Híbrido, Roles, PWA y Citas** | — | — | — | **78.0** | **5.8** | **84.0** |
| 1.1 | Configuración entorno, repo, BD y arquitectura | 8 | 12 | 22 | 13.0 | 2.3 | 14.0 |
| 1.2 | Diseño UI/UX híbrido (PC + Móvil + barra hábitos) | 12 | 18 | 30 | 19.0 | 3.0 | 21.0 |
| 1.3 | Maquetación responsive y configuración PWA | 12 | 18 | 30 | 19.0 | 3.0 | 20.0 |
| 1.4 | Autenticación, usuarios y roles (RBAC) | 10 | 16 | 28 | 17.0 | 3.0 | 18.0 |
| 1.5 | Motor diario de citas bíblicas motivacionales | 6 | 10 | 14 | 10.0 | 1.3 | 11.0 |
| **2** | **Tareas, Repeticiones, Esfuerzo/Descanso y Dependencias** | — | — | — | **61.0** | **5.6** | **67.0** |
| 2.1 | Backend tareas, repeticiones, horas y tipo de esfuerzo | 12 | 18 | 30 | 19.0 | 3.0 | 21.0 |
| 2.2 | Motor de dependencias desplegables y descansos recom. | 14 | 22 | 36 | 23.0 | 3.7 | 25.0 |
| 2.3 | Frontend panel de tareas, dependencias y descansos | 12 | 18 | 30 | 19.0 | 3.0 | 21.0 |
| **3** | **Importador PDF con Gemini y Planificación Semanal** | — | — | — | **59.0** | **5.6** | **65.0** |
| 3.1 | Integración API Google Gemini para PDF laboral | 14 | 22 | 36 | 23.0 | 3.7 | 26.0 |
| 3.2 | Revisión, edición manual y aceptación de semana | 12 | 18 | 30 | 19.0 | 3.0 | 21.0 |
| 3.3 | Historial mensual, estados (3 colores) y estado de ánimo | 10 | 16 | 28 | 17.0 | 3.0 | 18.0 |
| **4** | **Control de Hábitos, Barra Mensual y Logros** | — | — | — | **48.0** | **4.6** | **52.0** |
| 4.1 | Backend hábitos (duración, frecuencia y graduación) | 10 | 15 | 26 | 16.0 | 2.7 | 17.0 |
| 4.2 | Frontend listado con barra horizontal diaria mensual | 12 | 18 | 30 | 19.0 | 3.0 | 21.0 |
| 4.3 | Progreso histórico y galería de «Hábitos Logrados» | 8 | 12 | 22 | 13.0 | 2.3 | 14.0 |
| **5** | **Sincronización Bidireccional Tareas $\leftrightarrow$ Hábitos** | — | — | — | **50.0** | **4.7** | **55.0** |
| 5.1 | Proyección automática de hábitos en días de la semana | 10 | 16 | 28 | 17.0 | 3.0 | 19.0 |
| 5.2 | Sincronización bidireccional de estados (Tareas $\leftrightarrow$ Hábitos) | 12 | 18 | 30 | 19.0 | 3.0 | 21.0 |
| 5.3 | Validación visual de solapamientos horarios y descansos | 8 | 14 | 20 | 14.0 | 2.0 | 15.0 |
| **6** | **Calendario y Notificaciones a 30 Días** | — | — | — | **43.0** | **4.2** | **47.0** |
| 6.1 | Calendario unificado (fechas importantes y agenda) | 10 | 16 | 28 | 17.0 | 3.0 | 18.0 |
| 6.2 | Motor de notificaciones con 1 mes (30 días) anticipación | 10 | 15 | 26 | 16.0 | 2.7 | 18.0 |
| 6.3 | Centro de notificaciones in-app/PWA y preferencias | 6 | 10 | 14 | 10.0 | 1.3 | 11.0 |
| **7** | **Calidad, Testing Integral y Despliegue Cloud** | — | — | — | **45.0** | **4.5** | **52.0** |
| 7.1 | Pruebas funcionales E2E (Gemini, deps., sincronización) | 12 | 18 | 30 | 19.0 | 3.0 | 22.0 |
| 7.2 | Pruebas de usabilidad móvil/PC (PWA y barra hábitos) | 8 | 12 | 22 | 13.0 | 2.3 | 15.0 |
| 7.3 | Despliegue cloud con SSL, API Key segura y uptime | 8 | 12 | 22 | 13.0 | 2.3 | 15.0 |
| **8** | **Gestión, Documentación y Puesta en Marcha** | — | — | — | **31.0** | **2.2** | **34.0** |
| 8.1 | Documentación de gestión (TP 1 a TP 5) | 8 | 12 | 16 | 12.0 | 1.3 | 13.0 |
| 8.2 | Documentación técnica (SAD/DER/Prompts) y Manual | 8 | 13 | 18 | 13.0 | 1.7 | 14.0 |
| 8.3 | Puesta en marcha y capacitación de usuarios | 4 | 6 | 8 | 6.0 | 0.7 | 7.0 |
| | **TOTAL DEL PROYECTO (26 TAREAS)** | — | — | — | **415.0 hs** | **13.5 hs** | **456.0 hs** |

---

## 3. Comparación y Justificación de la Estimación Única

| Paquete | PERT (hs) | Juicio Exp. (hs) | Diferencia | $\Delta\%$ |
| :--- | :---: | :---: | :---: | :---: |
| 1. Plataforma Base, Diseño Híbrido, Roles, PWA y Citas | 78.0 | 84.0 | +6.0 | +7.7 % |
| 2. Tareas, Repeticiones, Esfuerzo/Descanso y Dependencias | 61.0 | 67.0 | +6.0 | +9.8 % |
| 3. Importador PDF con Gemini y Planificación Semanal | 59.0 | 65.0 | +6.0 | +10.2 % |
| 4. Control de Hábitos, Barra Mensual y Logros | 48.0 | 52.0 | +4.0 | +8.3 % |
| 5. Sincronización Bidireccional Tareas $\leftrightarrow$ Hábitos | 50.0 | 55.0 | +5.0 | +10.0 % |
| 6. Calendario y Notificaciones a 30 Días | 43.0 | 47.0 | +4.0 | +9.3 % |
| 7. Calidad, Testing Integral y Despliegue Cloud | 45.0 | 52.0 | +7.0 | +15.6 % |
| 8. Gestión, Documentación y Puesta en Marcha | 31.0 | 34.0 | +3.0 | +9.7 % |
| **TOTAL GENERAL** | **415.0 hs** | **456.0 hs** | **+41.0 hs** | **+9.9 %** |

**Análisis de diferencias:** La brecha global del +9,9 % refleja consistencia sólida entre ambos métodos. Las mayores reservas del Juicio de Expertos se ubican en **Calidad y Testing (+15,6 %)** —por la necesidad de probar PDFs heterogéneos con Gemini y escenarios complejos de sincronización— y en los paquetes **3 (+10,2 %)** y **5 (+10,0 %)**, vinculados al ajuste de *prompts* estructurados de IA y a evitar duplicaciones en la sincronización bidireccional Tareas $\leftrightarrow$ Hábitos.

**Decisión de estimación única (Línea Base Adoptada):** Se adopta el promedio aritmético exacto entre PERT y Juicio de Expertos: $(415,0 + 456,0) / 2 = \mathbf{435,5\text{ horas-persona}}$. Este valor cae cómodamente dentro del intervalo de confianza del 95 % de PERT ($415,0 \pm 2 \times 13,5 \implies [388,0\text{ a }442,0\text{ hs}]$), equilibrando rigor cuantitativo con margen preventivo ante la integración con IA.

---

## 4. Esfuerzo, Duración y Costo

### A. Duración del Proyecto

| Recurso / Parámetro | Detalle | Valor |
| :--- | :--- | :--- |
| Capacidad Bruta Semanal | Dedicación equivalente de equipo (3 roles / 5 días) | 52,5 hs/semana |
| Factor de Productividad Real | Coordinación, revisiones y pruebas de validación (15 %) | 85 % |
| **Capacidad Neta Semanal** | $52,5\text{ hs} \times 0,85$ | **44,6 hs/semana** |
| **Duración Calculada** | $435,5\text{ hs} / 44,6\text{ hs/semana}$ | **9,8 semanas (~10 semanas)** |

### B. Presupuesto y Costos

Al apoyarse en herramientas Open Source, alertas web/PWA sin SMS pagos y la capa gratuita de Google Gemini API (R2), el desembolso real se limita a infraestructura opcional, junto con el valor de mercado simulado como referencia de gestión:

| Concepto de Costo | Monto |
| :--- | :--- |
| Hosting Web + Base de Datos Cloud (capas gratuitas / VPS económico 3 meses) | \$0 – \$30 USD |
| API de Google Gemini (uso personal semanal dentro de *Free Tier* / bajo consumo) | \$0 – \$5 USD |
| Dominio personalizado opcional (.com / .app, 1 año) | \$15 USD |
| Certificado SSL/TLS (Let's Encrypt / automático en PaaS) y alertas PWA | \$0 USD |
| **TOTAL COSTO REAL DE INFRAESTRUCTURA** | **\$15 – \$50 USD** |
| Costo de Oportunidad Simulado ($435,5\text{ hs} \times \$10\text{ USD/h}$) | \$4.355 USD |
| **PRESUPUESTO TOTAL SIMULADO DE MERCADO** | **\$4.405 USD** |

---

## 5. Análisis de Restricciones y Priorización hacia MVP

| Prioridad | Módulos Incluidos | Esfuerzo Base (PERT) | Tiempo Acum. | Justificación |
| :--- | :--- | :---: | :---: | :--- |
| **Crítica (P1)** | 1. Base/Roles/PWA/Citas + 2. Tareas/Esfuerzo/Dependencias + 3. PDF Gemini y Planificación Semanal | 198,0 hs | ~4,5 semanas | Núcleo de agenda laboral inteligente, tareas encadenadas y seguimiento semanal. |
| **Alta (P2)** | + 4. Control de Hábitos (Barra Mensual y Logros) + 5. Sincronización Tareas $\leftrightarrow$ Hábitos | 296,0 hs | ~6,7 semanas | Completa el circuito integrado entre rutina diaria y consolidación de hábitos. |
| **Alta (P3)** | + 6. Calendario de Fechas Importantes y Alertas a 30 Días | 339,0 hs | ~7,6 semanas | Incorpora previsión temprana de fechas clave. |
| **Complementaria (P4)** | + 7. Testing Integral/Deploy + 8. Documentación y Capacitación | 415,0 hs | 10 semanas | Asegura estabilidad, privacidad, respaldo y adopción cotidiana. |

---

## 6. Métricas de Software Seleccionadas

1. **Cantidad de Pantallas / Vistas Únicas (14 vistas):** Inicio con Cita Bíblica del Día y Resumen, Login/Registro, Gestión de Usuarios y Roles, Panel de Tareas con Desplegable de Dependencias, Alta/Edición de Tarea (Repeticiones/Esfuerzo/Descanso), Importador de PDF Laboral con Gemini (Vista Dividida), Planificación Semanal Editable, Historial Mensual de Semanas (con Estado de Ánimo), Listado de Hábitos con Barra Horizontal Mensual, Alta/Edición de Hábito (Duración/Frecuencia), Galería de «Hábitos Logrados», Calendario de Fechas Importantes, Centro de Notificaciones a 30 Días y Perfil/Configuración.
2. **Endpoints / Operaciones de API (~32 operaciones):** Autenticación/RBAC, CRUD de tareas y reglas de recurrencia, motor de dependencias y cálculo de descansos, procesamiento de PDF vía Google Gemini y confirmación de semana, historial mensual y registro emocional, CRUD de hábitos y graduación, sincronización transaccional Tareas $\leftrightarrow$ Hábitos, calendario/alertas a 30 días y servicio de citas bíblicas diarias.

---

## 7. Cono de Incertidumbre

En fase de especificación de requisitos, el Cono de Incertidumbre se ubica en un rango de $0,67\times$ a $1,50\times$ (entre $292\text{ y }653\text{ hs}$ sobre la base de $435,5\text{ hs}$). Las tareas con mayor variabilidad inicial son la **Integración con Google Gemini para lectura de PDF laboral (Tarea 3.1, $\sigma = 3,7\text{ hs}$)** y el **Motor de dependencias desplegables con descansos recomendados (Tarea 2.2, $\sigma = 3,7\text{ hs}$)**. Al finalizar la Iteración 1, la incertidumbre se comprimirá al rango $0,85\times$ a $1,15\times$, habilitando el seguimiento de valor ganado en el TP N.º 4 y TP N.º 5.
