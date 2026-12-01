import { z } from 'zod';
import { rolSchema } from './common.schema';

export const loginSchema = z.object({
  email: z.string().trim().email('Ingresá un correo electrónico válido.'),
  password: z.string().min(1, 'Ingresá tu contraseña.'),
});

export const registerSchema = z.object({
  nombre: z.string().trim().min(2, 'El nombre debe tener al menos 2 caracteres.').max(120),
  email: z.string().trim().email('Ingresá un correo electrónico válido.'),
  password: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres.').max(100),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Ingresá un correo electrónico válido.'),
});

export const changePasswordSchema = z.object({
  passwordActual: z.string().min(1, 'Ingresá tu contraseña actual.'),
  passwordNueva: z.string().min(8, 'La nueva contraseña debe tener al menos 8 caracteres.').max(100),
});

export const preferenciasAlertasSchema = z.object({
  diasRefuerzo: z.array(z.number().int().min(1).max(30)).default([7, 1]),
  pushHabilitado: z.boolean().default(false),
});

export const updatePerfilSchema = z
  .object({
    nombre: z.string().trim().min(2, 'El nombre es demasiado corto.').max(120).optional(),
    aliasPdf: z.array(z.string().trim().min(1).max(80)).max(15).optional(),
    preferenciasAlertas: preferenciasAlertasSchema.optional(),
  })
  .strict();

export const createUsuarioSchema = z.object({
  nombre: z.string().trim().min(2, 'El nombre es obligatorio.').max(120),
  email: z.string().trim().email('Correo electrónico inválido.'),
  password: z.string().min(8, 'Mínimo 8 caracteres.').max(100),
  rol: rolSchema.default('usuario'),
  aliasPdf: z.array(z.string().trim().min(1)).optional(),
});

export const updateUsuarioSchema = z
  .object({
    nombre: z.string().trim().min(2).max(120).optional(),
    email: z.string().trim().email().optional(),
    rol: rolSchema.optional(),
    activo: z.boolean().optional(),
    aliasPdf: z.array(z.string().trim().min(1)).optional(),
  })
  .strict();
