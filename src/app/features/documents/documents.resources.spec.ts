import { notificationLink } from '../../core/notifications/notification.service';
import { checkFile, fileSize } from '../../shared/crud/file-upload/file-upload.component';
import { FormSection } from '../../shared/crud/resource.models';
import { PORTAL_ROUTES } from '../portal/portal.routes';
import { documentPayload, documentStatus, documentsResources, parseTags } from './documents.resources';
import { DOCUMENTS_ROUTES } from './documents.routes';

const admin = documentsResources('/admin/documentos', { staff: true });
const portal = documentsResources('/portal/documentos');
const keys = (s: FormSection[]) => s.flatMap((x) => x.fields).map((f) => f.key);

describe('Documentos', () => {
  it('estado: "por vencer" dentro de los días de aviso y "vencido" con la fecha pasada', () => {
    const today = '2026-12-03';
    expect(documentStatus({ status: 'active', expiresAt: null }, today)).toBe('active');
    expect(documentStatus({ status: 'active', expiresAt: '2026-12-02' }, today)).toBe('expired');
    expect(documentStatus({ status: 'active', expiresAt: '2026-12-20', reminderDays: 30 }, today)).toBe('expiring');
    expect(documentStatus({ status: 'active', expiresAt: '2026-12-20', reminderDays: 7 }, today)).toBe('active');
    expect(documentStatus({ status: 'archived', expiresAt: '2020-01-01' }, today)).toBe('archived');
  });

  it('formulario → cuerpo: etiquetas como lista; sin archivo ni visibilidad, el backend decide', () => {
    expect(parseTags(' manual, 2026,, manual ')).toEqual(['manual', '2026']);
    expect(documentPayload({ title: 'Reglamento', tags: 'ph', fileId: null, visibility: null }, 'create')).toEqual({ title: 'Reglamento', tags: ['ph'] });
    expect(documentPayload({ title: 'X', tags: '', fileId: 'f1' }, 'create')).toEqual({ title: 'X', tags: [], fileId: 'f1' });
  });

  it('el archivo se sube al crear; al editar se cambia con versiones', () => {
    expect(keys(admin.documents.form)).toContain('fileId');
    expect(keys(admin.documents.editForm!)).not.toContain('fileId');
    expect(keys(admin.documents.editForm!)).toContain('status');
    expect(admin.documents.toForm!({ tags: ['a', 'b'] })['tags']).toBe('a, b');
  });

  it('el portal solo consulta: sin pestañas, sin acciones ni filtros del personal', () => {
    expect(portal.tabs).toEqual([]);
    expect(portal.documents.creatable).toBeFalse();
    expect(portal.documents.actions).toEqual([]);
    expect(portal.documents.columns.map((c) => c.key)).not.toContain('visibility');
    expect(admin.tabs.map((t) => t.link)).toEqual(['/admin/documentos', '/admin/documentos/categorias']);
  });

  it('acceso por roles conserva los accesos por usuario', () => {
    const access = admin.documents.actions!.find((a) => a.key === 'access')!;
    const row = { id: 'd1', documentPermissions: [{ roleId: 'r1', canDownload: false }, { userId: 'u1', canDownload: true, canEdit: false }] };
    expect(access.initial!(row)).toEqual({ entries: [{ roleId: 'r1', canDownload: false }] });
    expect(access.request!(row, { entries: [{ roleId: 'r2', canDownload: true }] }).body).toEqual({
      entries: [{ roleId: 'r2', canDownload: true }, { userId: 'u1', canDownload: true, canEdit: false }],
    });
  });

  it('rutas: categorías antes del detalle; el portal reemplaza su página provisional', () => {
    const paths = DOCUMENTS_ROUTES.map((r) => r.path);
    expect(paths[0]).toBe('categorias');
    const portalDocs = PORTAL_ROUTES.find((r) => r.path === 'documentos')!;
    expect(portalDocs.children!.map((c) => c.path)).toEqual(['', 'nuevo', ':id', ':id/editar']);
    expect(notificationLink({ entityType: 'documents', entityId: 'd1' }, 'portal')).toBe('/portal/documentos/d1');
  });
});

describe('Campo de archivo', () => {
  it('valida tamaño y tipo antes de subir', () => {
    const pdf = { name: 'Acta.PDF', size: 1000, type: 'application/pdf' };
    expect(checkFile(pdf, 20, '.pdf,image/*')).toBeNull();
    expect(checkFile({ name: 'foto.png', size: 10, type: 'image/png' }, 20, '.pdf,image/*')).toBeNull();
    expect(checkFile({ name: 'x.exe', size: 10, type: 'application/x-msdownload' }, 20, '.pdf,image/*')).toBe('Tipo de archivo no permitido');
    expect(checkFile({ ...pdf, size: 21 * 1024 * 1024 }, 20)).toContain('máximo es 20 MB');
    expect(checkFile({ ...pdf, size: 0 }, 20)).toBe('El archivo está vacío');
    expect(fileSize(1536 * 1024)).toBe('1,5 MB');
  });
});
