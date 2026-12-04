import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { SessionService } from '../../core/auth/session.service';
import { PermissionsService } from '../../core/context/permissions.service';
import { PlanFeaturesService } from '../../core/context/plan-features.service';
import { testUser } from '../../core/testing';
import { TASK_TOURS } from '../../core/tour/tasks';
import { GuideShotComponent } from './components/guide-shot/guide-shot.component';
import { GUIDES, START_HERE, guideById } from './help.guides';
import { HelpService } from './help.service';
import { GuidePage } from './pages/guide/guide.page';
import { HelpCenterPage } from './pages/help-center/help-center.page';

describe('Centro de ayuda', () => {
  describe('guías (datos)', () => {
    it('ids únicos; cada guía tiene pasos con ilustración y su "siguiente" existe', () => {
      const ids = GUIDES.map((g) => g.id);
      expect(new Set(ids).size).toBe(ids.length);
      for (const g of GUIDES) {
        expect(g.steps.length).withContext(g.id).toBeGreaterThan(0);
        for (const s of g.steps) expect(s.title && s.text && s.shot.screen).withContext(g.id).toBeTruthy();
        if (g.next) expect(guideById(g.next)?.area).withContext(`${g.id} → ${g.next}`).toBe(g.area);
      }
    });

    it('cada tutorial "Hazlo conmigo" tiene su guía ilustrada en la misma área', () => {
      for (const t of TASK_TOURS) expect<string | undefined>(guideById(t.id)?.area).withContext(t.id).toBe(t.area);
    });

    it('"Empieza aquí" solo apunta a guías existentes de su área', () => {
      for (const [area, ids] of Object.entries(START_HERE)) {
        for (const id of ids) expect(guideById(id)?.area).withContext(id).toBe(area as 'admin' | 'portal');
      }
    });

    it('el campo resaltado de cada ilustración existe en el formulario dibujado', () => {
      for (const g of GUIDES) {
        for (const s of g.steps) {
          if (s.shot.focus === 'field') expect(s.shot.fields?.[s.shot.field ?? -1]).withContext(`${g.id}: ${s.title}`).toBeTruthy();
          if (s.shot.focus === 'button') expect(s.shot.button).withContext(`${g.id}: ${s.title}`).toBeTruthy();
          if (s.shot.focus === 'menu') expect(s.shot.menu).withContext(`${g.id}: ${s.title}`).toContain(s.shot.active!);
        }
      }
    });
  });

  describe('HelpService y páginas', () => {
    let help: HelpService;
    let granted: Set<string>;

    beforeEach(() => {
      localStorage.clear();
      granted = new Set();
      TestBed.configureTestingModule({
        providers: [
          provideRouter([]),
          provideHttpClient(),
          provideHttpClientTesting(),
          { provide: PermissionsService, useValue: { can: (p?: string | string[]) => !p || (typeof p === 'string' ? granted.has(p) : p.some((c) => granted.has(c))) } },
          { provide: PlanFeaturesService, useValue: { enabled: (f?: string) => !f } },
        ],
      });
      TestBed.inject(SessionService).set(testUser(), []);
      help = TestBed.inject(HelpService);
    });

    afterEach(() => localStorage.clear());

    it('solo muestra las guías que el usuario puede usar', () => {
      expect(help.guidesFor('admin').map((g) => g.id)).toEqual(['primeros-pasos']);
      expect(help.guide('facturar')).toBeNull();
      granted.add('invoices.view');
      expect(help.guide('facturar')?.title).toBe('Generar la facturación del mes');
    });

    it('busca sin tildes ni mayúsculas, también dentro de los pasos', () => {
      granted.add('invoices.view');
      expect(help.search('admin', 'FACTURACIÓN').map((g) => g.id)).toContain('facturar');
      expect(help.search('admin', 'emitir borrador').map((g) => g.id)).toEqual(['facturar']);
      expect(help.search('admin', 'xyz123')).toEqual([]);
    });

    it('el avance se guarda por usuario', () => {
      help.toggleDone('primeros-pasos');
      expect(help.isDone('primeros-pasos')).toBeTrue();
      TestBed.inject(SessionService).set(testUser({ id: 'u2' }), []);
      expect(help.isDone('primeros-pasos')).toBeFalse();
      TestBed.inject(SessionService).set(testUser(), []);
      expect(help.isDone('primeros-pasos')).toBeTrue();
      help.toggleDone('primeros-pasos');
      expect(help.isDone('primeros-pasos')).toBeFalse();
    });

    it('el Centro de ayuda muestra "Empieza aquí" con el avance', () => {
      granted.add('units.view');
      const f = TestBed.createComponent(HelpCenterPage);
      f.componentRef.setInput('area', 'admin');
      f.detectChanges();
      const text = (f.nativeElement as HTMLElement).textContent ?? '';
      expect(text).toContain('Empieza aquí');
      expect(text).toContain('Crear torres e inmuebles');
      expect(f.componentInstance.progress()).toEqual({ done: 0, total: 2, pct: 0 });
    });

    it('la guía dibuja una ilustración por paso y ofrece "Hazlo conmigo" si hay tutorial', () => {
      granted.add('invoices.view').add('invoices.create');
      const f = TestBed.createComponent(GuidePage);
      f.componentRef.setInput('area', 'admin');
      f.componentRef.setInput('id', 'facturar');
      f.detectChanges();
      const el = f.nativeElement as HTMLElement;
      expect(el.querySelectorAll('app-guide-shot').length).toBe(guideById('facturar')!.steps.length);
      expect(el.textContent).toContain('Hazlo conmigo');
    });

    it('una guía de otra área o sin permiso muestra el aviso', () => {
      const f = TestBed.createComponent(GuidePage);
      f.componentRef.setInput('area', 'portal');
      f.componentRef.setInput('id', 'facturar');
      f.detectChanges();
      expect((f.nativeElement as HTMLElement).textContent).toContain('No encontramos esta guía');
    });

    it('la ilustración resalta el elemento del paso', () => {
      const f = TestBed.createComponent(GuideShotComponent);
      f.componentRef.setInput('shot', { screen: 'list', title: 'Facturas', button: 'Generar mes', focus: 'button', menu: ['Facturas'], active: 'Facturas' });
      f.detectChanges();
      const hl = (f.nativeElement as HTMLElement).querySelector('.hl');
      expect(hl?.textContent).toContain('Generar mes');
      expect(hl?.querySelector('.pointer')).not.toBeNull();
    });
  });
});
