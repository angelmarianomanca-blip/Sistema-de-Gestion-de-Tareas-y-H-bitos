import Link from 'next/link';
import { UsuariosClient } from '@/components/usuarios/UsuariosClient';
import { ErrorState, Row, Stack } from '@/components/ui-primitives';
import { requireSessionUser } from '@/lib/session';
import { listarUsuarios } from '@/services/usuarios.service';

export const dynamic = 'force-dynamic';

export default async function UsuariosPage() {
  const user = await requireSessionUser();

  if (user.rol !== 'admin') {
    return (
      <Stack className="max-w-lg mx-auto py-16">
        <ErrorState
          title="403 — Acceso restringido"
          message="La gestión de cuentas es exclusiva para usuarios con rol Administrador."
        />
        <Row className="justify-center">
          <Link href="/" className="sx-btn">
            Volver al Inicio
          </Link>
        </Row>
      </Stack>
    );
  }

  const usuarios = await listarUsuarios(user);
  return <UsuariosClient currentUserId={user.id} initialUsuarios={usuarios} />;
}
