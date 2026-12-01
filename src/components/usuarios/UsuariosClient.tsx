'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import {
  ConfirmDialog,
  FormField,
  ModalShell,
  PageHeader,
} from '@/components/ui-primitives';
import { formatDateAR } from '@/lib/format';
import type { UsuarioAdminDTO } from '@/services/usuarios.service';

export function UsuariosClient({
  currentUserId,
  initialUsuarios,
}: {
  currentUserId: number;
  initialUsuarios: UsuarioAdminDTO[];
}) {
  const router = useRouter();
  const [usuarios, setUsuarios] = useState(initialUsuarios);
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<UsuarioAdminDTO | null>(null);
  const [deleting, setDeleting] = useState<UsuarioAdminDTO | null>(null);
  const [tempPasswordInfo, setTempPasswordInfo] = useState<{
    email: string;
    passwordTemporal: string;
  } | null>(null);
  const [saving, setSaving] = useState(false);

  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rol, setRol] = useState<'admin' | 'usuario'>('usuario');

  const reload = async () => {
    const res = await fetch('/api/usuarios');
    if (res.ok) {
      const json = await res.json();
      setUsuarios(json.data || []);
    }
    router.refresh();
  };

  const openCreate = () => {
    setNombre('');
    setEmail('');
    setPassword('');
    setRol('usuario');
    setCreateOpen(true);
  };

  const handleCreate = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/usuarios', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nombre, email, password, rol }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(json?.error?.message || 'Error al crear usuario');
        return;
      }
      toast.success(`Usuario «${json.nombre}» creado`);
      setCreateOpen(false);
      await reload();
    } finally {
      setSaving(false);
    }
  };

  const openEdit = (u: UsuarioAdminDTO) => {
    setEditing(u);
    setNombre(u.nombre);
    setEmail(u.email);
    setRol(u.rol);
  };

  const handleSaveEdit = async () => {
    if (!editing) return;
    setSaving(true);
    try {
      const body: Record<string, unknown> = { nombre, email };
      if (!editing.esAdminPrincipal && editing.id !== currentUserId) {
        body.rol = rol;
      }
      const res = await fetch(`/api/usuarios/${editing.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(json?.error?.message || 'Error al actualizar usuario');
        return;
      }
      toast.success('Usuario actualizado');
      setEditing(null);
      await reload();
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActivo = async (u: UsuarioAdminDTO) => {
    const res = await fetch(`/api/usuarios/${u.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ activo: !u.activo }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      toast.error(json?.error?.message || 'Operación rechazada');
      return;
    }
    toast.success(`Usuario ${u.activo ? 'desactivado' : 'reactivado'}`);
    await reload();
  };

  const handleResetPassword = async (u: UsuarioAdminDTO) => {
    const res = await fetch(`/api/usuarios/${u.id}/reset-password`, { method: 'POST' });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      toast.error(json?.error?.message || 'No se pudo restablecer la clave');
      return;
    }
    setTempPasswordInfo({
      email: json.email,
      passwordTemporal: json.passwordTemporal,
    });
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/usuarios/${deleting.id}`, { method: 'DELETE' });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(json?.error?.message || 'No se pudo eliminar');
        return;
      }
      toast.success(`Usuario «${deleting.nombre}» eliminado`);
      setDeleting(null);
      await reload();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8 max-w-6xl mx-auto animate-reveal">
      <PageHeader
        eyebrow="ADMINISTRACIÓN"
        title="Usuarios"
        description="Alta, edición, baja lógica, restablecimiento de contraseña y eliminación protegiendo al administrador principal."
        actions={
          <button type="button" onClick={openCreate} className="sx-btn-solid">
            <Plus className="w-3.5 h-3.5" /> Nuevo usuario
          </button>
        }
      />

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-white/[0.08] font-mono-tech text-[10px] uppercase tracking-wider text-neutral-500">
              <th className="py-3 pr-4">Usuario</th>
              <th className="py-3 px-3">Rol</th>
              <th className="py-3 px-3">Estado</th>
              <th className="py-3 px-3 hidden sm:table-cell">Alta</th>
              <th className="py-3 pl-3 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {usuarios.map((u) => {
              const isProtected = u.esAdminPrincipal || u.id === currentUserId;
              return (
                <tr key={u.id} className="sx-row">
                  <td className="py-4 pr-4">
                    <div className="text-sm font-medium text-white">
                      {u.nombre}{' '}
                      {u.esAdminPrincipal && (
                        <span className="font-mono-tech text-[10px] text-gold-300 ml-1">
                          Principal
                        </span>
                      )}
                    </div>
                    <div className="font-mono-tech text-[11px] text-neutral-500">{u.email}</div>
                  </td>
                  <td className="py-4 px-3 font-mono-tech text-[10px] uppercase text-neutral-300">
                    {u.rol}
                  </td>
                  <td className="py-4 px-3">
                    <span
                      className={`font-mono-tech text-[10px] uppercase px-2.5 py-0.5 rounded-full ${
                        u.activo
                          ? 'bg-emerald-500/15 text-emerald-400'
                          : 'bg-rose-500/15 text-rose-400'
                      }`}
                    >
                      {u.activo ? 'Activo' : 'Inactivo'}
                    </span>
                  </td>
                  <td className="py-4 px-3 font-mono-tech text-[11px] text-neutral-500 hidden sm:table-cell">
                    {formatDateAR(u.createdAt)}
                  </td>
                  <td className="py-4 pl-3 text-right">
                    <div className="inline-flex items-center gap-1.5 flex-wrap justify-end">
                      <button
                        type="button"
                        onClick={() => openEdit(u)}
                        className="px-3 py-1 rounded-full bg-white/10 hover:bg-white hover:text-black text-white text-[11px] transition"
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => handleResetPassword(u)}
                        className="px-3 py-1 rounded-full bg-white/[0.05] hover:bg-white/15 text-neutral-300 text-[11px] transition"
                      >
                        Clave
                      </button>
                      <button
                        type="button"
                        disabled={isProtected}
                        onClick={() => handleToggleActivo(u)}
                        className={`px-3 py-1 rounded-full text-[11px] transition ${
                          isProtected
                            ? 'text-neutral-700 cursor-not-allowed'
                            : 'bg-amber-500/10 text-amber-300 hover:bg-amber-500 hover:text-black'
                        }`}
                      >
                        {u.activo ? 'Pausar' : 'Activar'}
                      </button>
                      <button
                        type="button"
                        disabled={isProtected}
                        onClick={() => setDeleting(u)}
                        title={
                          isProtected
                            ? 'El administrador principal no puede eliminarse'
                            : 'Eliminar usuario'
                        }
                        className={`px-3 py-1 rounded-full text-[11px] transition ${
                          isProtected
                            ? 'text-neutral-700 cursor-not-allowed'
                            : 'bg-rose-500/10 text-rose-400 hover:bg-rose-500 hover:text-white'
                        }`}
                      >
                        Eliminar
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Modal Alta */}
      <ModalShell
        open={createOpen}
        title="Nuevo usuario"
        onClose={() => setCreateOpen(false)}
        footer={
          <>
            <button type="button" onClick={() => setCreateOpen(false)} className="sx-btn-ghost">
              Cancelar
            </button>
            <button type="button" disabled={saving} onClick={handleCreate} className="sx-btn-solid">
              Crear
            </button>
          </>
        }
      >
        <div className="space-y-3">
          <FormField label="Nombre completo">
            <input
              type="text"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              className="sx-input w-full px-3.5 py-2.5"
            />
          </FormField>
          <FormField label="Correo">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="sx-input w-full px-3.5 py-2.5"
            />
          </FormField>
          <FormField label="Contraseña inicial (mín. 8 caracteres)">
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="sx-input w-full px-3.5 py-2.5"
            />
          </FormField>
          <FormField label="Rol">
            <select
              value={rol}
              onChange={(e) => setRol(e.target.value as 'admin' | 'usuario')}
              className="sx-input w-full px-3 py-2.5"
            >
              <option value="usuario">Usuario</option>
              <option value="admin">Administrador</option>
            </select>
          </FormField>
        </div>
      </ModalShell>

      {/* Modal Editar */}
      <ModalShell
        open={!!editing}
        title={`Editar — ${editing?.nombre ?? ''}`}
        onClose={() => setEditing(null)}
        footer={
          <>
            <button type="button" onClick={() => setEditing(null)} className="sx-btn-ghost">
              Cancelar
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleSaveEdit}
              className="sx-btn-solid"
            >
              Guardar
            </button>
          </>
        }
      >
        {editing && (
          <div className="space-y-3">
            <FormField label="Nombre">
              <input
                type="text"
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                className="sx-input w-full px-3.5 py-2.5"
              />
            </FormField>
            <FormField label="Correo">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="sx-input w-full px-3.5 py-2.5"
              />
            </FormField>
            <FormField label="Rol">
              <select
                value={rol}
                disabled={editing.esAdminPrincipal || editing.id === currentUserId}
                onChange={(e) => setRol(e.target.value as 'admin' | 'usuario')}
                className="sx-input w-full px-3 py-2.5 disabled:opacity-50"
              >
                <option value="usuario">Usuario</option>
                <option value="admin">Administrador</option>
              </select>
              {(editing.esAdminPrincipal || editing.id === currentUserId) && (
                <p className="text-[11px] text-amber-400 mt-1">
                  El administrador principal no puede degradar su propio rol.
                </p>
              )}
            </FormField>
          </div>
        )}
      </ModalShell>

      {/* Modal Contraseña Temporal */}
      <ModalShell
        open={!!tempPasswordInfo}
        title="Contraseña temporal generada"
        onClose={() => setTempPasswordInfo(null)}
        footer={
          <button
            type="button"
            onClick={() => setTempPasswordInfo(null)}
            className="sx-btn-solid"
          >
            Entendido
          </button>
        }
      >
        {tempPasswordInfo && (
          <div className="space-y-3">
            <p className="text-neutral-300">
              Clave temporal visible una sola vez para <strong>{tempPasswordInfo.email}</strong>:
            </p>
            <div className="p-3.5 rounded-xl bg-black text-emerald-400 font-mono-tech text-center text-sm font-bold tracking-widest select-all">
              {tempPasswordInfo.passwordTemporal}
            </div>
          </div>
        )}
      </ModalShell>

      <ConfirmDialog
        open={!!deleting}
        title="Eliminar usuario"
        description={`¿Eliminar definitivamente a ${deleting?.nombre ?? ''} (${deleting?.email ?? ''})?`}
        confirmLabel="Eliminar"
        danger
        loading={saving}
        onCancel={() => setDeleting(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
