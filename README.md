# SIGTH — Sistema Integral de Gestión de Tareas, Planificación Semanal y Control de Hábitos

Aplicación web full stack instalable (**PWA**) diseñada para gestionar tareas avanzadas con dependencias y descansos recomendados, planificar semanas manualmente o a partir de horarios laborales en PDF interpretados con **Google Gemini**, controlar hábitos con matriz horizontal mensual sincronizada bidireccionalmente con las tareas, recibir alertas automáticas con **30 días de anticipación** para fechas importantes y leer cada día una cita bíblica diferente.

---

## Stack tecnológico

- **Framework:** Next.js 15 (App Router, Route Handlers, Server Actions) + TypeScript (`strict: true`)
- **Interfaz:** Tailwind CSS, componentes propios reutilizables (`src/components/ui-primitives`), Lucide Icons, Sonner Toasts, Chart.js (`react-chartjs-2`)
- **Base de datos:** Drizzle ORM + `drizzle-kit` + `@libsql/client` (SQLite `file:./local.db` en desarrollo, Turso libSQL en producción)
- **Validación:** Zod compartido cliente/servidor (`src/schemas/`)
- **Autenticación:** Cookie `httpOnly` `SameSite=Lax` firmada con HMAC-SHA256 (`src/lib/session-token.ts`) + `bcryptjs` (coste 10)
- **IA (PDF laboral):** `@google/genai` (Google Gemini con JSON Schema estructurado en servidor)
- **Exportación PDF (CR-01):** `jspdf` + `jspdf-autotable` (descarga real sin Chromium)
- **PWA:** `public/manifest.webmanifest` + `public/sw.js` + íconos SVG instalables

---

## Arquitectura en capas

Toda regla de negocio vive exclusivamente en `src/services/`. Los Route Handlers (`src/app/api/`) y Server Actions (`src/actions/`) son adaptadores finos.

```text
src/
├── db/              # Esquema Drizzle (11 tablas), conexión libSQL/SQLite, migrador y seed idempotente
├── schemas/         # Esquemas Zod compartidos (con .strict() en PATCH)
├── services/        # 13 servicios de dominio con transacciones atómicas e invariantes centralizados
├── lib/             # ApiError, sesión HMAC, formatos Argentina (dd/mm/aaaa), wrappers API/Actions
├── middleware.ts    # Barrera 1 de protección de rutas privadas
├── actions/         # Server Actions
├── hooks/           # Hook común de formularios (use-form-action.ts)
├── components/      # Primitivas UI, AppShell híbrido (PC + Móvil PWA) y componentes por módulo
└── app/             # Páginas (Server Components) y 40+ rutas REST en src/app/api/
```

---

## Tabla de trazabilidad de requerimientos (`RF-xxx`)

| Código | Descripción | Implementación principal |
| --- | --- | --- |
| **RF-TA1..TA3** | Tareas avanzadas, recurrencias, esfuerzo/intensidad y cálculo automático de descansos | `src/services/tareas.service.ts` (`calcularDescansoRecomendado`) |
| **RF-TA4..TA5** | Dependencias duales padre/hija, anti-ciclo y alerta de desfase | `src/services/tareas.service.ts` (`validarDependenciaSinCiclos`), `/tareas`, `/tareas/[id]` |
| **RF-TA6..TA7** | Insignia de tareas proyectadas desde hábitos y detección de solapamientos horarios | `src/services/tareas.service.ts` (`detectarSolapamientosRango`) |
| **RF-PL1..PL4** | Importación de PDF laboral con Gemini, borrador editable, degradación elegante y aceptación transaccional | `src/services/gemini-pdf.service.ts`, `src/services/planificaciones.service.ts`, `/planificacion/importar-pdf` |
| **RF-PL5..PL7** | Historial mensual, marcado tri-color, estado de ánimo y exportación PDF semanal (CR-01) | `src/services/planificaciones.service.ts`, `src/services/animo.service.ts`, `src/services/exportacion-pdf.service.ts` |
| **RF-HA1..HA4** | Módulo de hábitos, barra horizontal mensual `1..31`, proyección automática y sincronización bidireccional Tareas ↔ Hábitos | `src/services/habitos.service.ts`, `src/services/sincronizacion.service.ts` (`sincronizarEstadoTareaHabito`) |
| **RF-HA5..HA7** | Graduación a «Hábito Logrado», galería histórica y exportación PDF mensual (CR-01) | `src/services/habitos.service.ts`, `/habitos/logrados`, `/api/habitos/exportar-pdf` |
| **RF-CA1..CA4** | Calendario unificado, CRUD de fechas importantes, alertas idempotentes a 30 días y centro de notificaciones | `src/services/calendario.service.ts`, `src/services/notificaciones.service.ts` (`generarNotificacionesAnticipadas`) |
| **RF-IN1..IN4** | Cita bíblica diaria rotativa (60 citas en 6 temáticas), KPIs, 3 gráficos Chart.js y agenda rápida de hoy | `src/services/citas.service.ts`, `src/services/tablero.service.ts`, `/` |
| **RF-US1..US5** | Login, registro, recuperación, protección en 3 barreras, administración de usuarios y perfil con `aliasPdf` | `src/services/auth.service.ts`, `src/services/usuarios.service.ts`, `/login`, `/usuarios`, `/perfil` |

---

## Variables de entorno

Copiá `.env.example` a `.env`:

```env
DATABASE_URL="file:./local.db"
DATABASE_AUTH_TOKEN=""
SESSION_SECRET="cambia-esta-clave-secreta-de-al-menos-32-caracteres"
GEMINI_API_KEY=""
GEMINI_MODEL="gemini-2.5-flash"
```

---

## Puesta en marcha local

```bash
pnpm install
cp .env.example .env
pnpm run db:migrate
pnpm run db:seed
pnpm run dev
```

Comandos de verificación:

```bash
pnpm test            # Ejecuta la suite automatizada de servicios y reglas de negocio
pnpm run typecheck   # Verifica TypeScript estricto
pnpm run build       # Genera el build de producción
```

---

## Usuarios iniciales del seed (`pnpm run db:seed`)

| Rol | Email | Contraseña | Alias PDF |
| --- | --- | --- | --- |
| `admin` | `admin@sigth.test` | `Admin1234!` | `["Laura Méndez", "Méndez, L."]` |
| `usuario` | `usuario@sigth.test` | `User1234!` | `["Pablo Ruiz", "Ruiz, P."]` |

---

## Despliegue en Vercel + Turso

1. Creá una base de datos en **Turso** (`turso db create sigth`) y obtené `DATABASE_URL` (`libsql://...`) y `DATABASE_AUTH_TOKEN`.
2. Cargá las variables de entorno en **Vercel** (`DATABASE_URL`, `DATABASE_AUTH_TOKEN`, `SESSION_SECRET`, `GEMINI_API_KEY`, `GEMINI_MODEL`).
3. Ejecutá las migraciones y el seed contra Turso (`pnpm run db:migrate && pnpm run db:seed`).
4. Desplegá en Vercel con el preset estándar de **Next.js** y `pnpm`.
