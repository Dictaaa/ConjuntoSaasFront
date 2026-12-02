import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { errorInterceptor } from '../../../core/http/error.interceptor';
import { ComplexContextService } from '../../../core/context/complex-context.service';
import { SessionService } from '../../../core/auth/session.service';
import { SettingsConfig, SettingsPage } from './settings.page';

const CFG: SettingsConfig = {
  endpoint: '/prefs',
  title: 'Preferencias',
  updatePermission: 'settings.update',
  sections: [{ title: 'General', fields: [
    { key: 'dueDay', label: 'Día de vencimiento', type: 'number', min: 1, max: 31, required: true },
    { key: 'footer', label: 'Pie', type: 'text' },
  ] }],
};

const access = (permissions: string[]) => ({
  complexId: 'c1', companyId: 'co', roles: ['complex_admin'], permissions, isPlatformAdmin: false, timezone: 'America/Bogota',
  subscription: { status: 'active' as const, isLive: true, planCode: 'p', planName: 'P', trialEndsAt: null, currentPeriodEnd: null },
  features: {},
});

describe('SettingsPage', () => {
  let http: HttpTestingController;
  let ctx: ComplexContextService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(withInterceptors([errorInterceptor])), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    ctx = TestBed.inject(ComplexContextService);
    TestBed.inject(SessionService).set({ id: 'u', email: 'a@b.co', firstName: 'A', lastName: 'B', phone: null, avatarUrl: null, locale: 'es-CO',
      timezone: 'America/Bogota', isPlatformAdmin: false, mfaEnabled: false, mustChangePassword: false }, []);
  });

  afterEach(() => http.verify());

  const open = () => {
    const fx = TestBed.createComponent(SettingsPage);
    fx.componentRef.setInput('settings', CFG);
    fx.detectChanges();
    http.expectOne((r) => r.method === 'GET' && r.url.endsWith('/prefs')).flush({ data: { id: 's', dueDay: 10, footer: 'Gracias' } });
    fx.detectChanges();
    return fx;
  };

  it('sin permiso de edición queda en solo lectura', () => {
    ctx.access.set(access(['settings.view']));
    const fx = open();
    expect(fx.componentInstance.form()!.group.disabled).toBeTrue();
    expect(fx.nativeElement.textContent).toContain('solo lectura');
    expect(fx.nativeElement.querySelector('button[type="submit"]')).toBeNull();
  });

  it('guarda con PATCH solo los campos cambiados', () => {
    ctx.access.set(access(['settings.view', 'settings.update']));
    const fx = open();
    const page = fx.componentInstance;
    const due = page.form()!.group.get('dueDay')!;
    due.setValue(15);
    due.markAsDirty();
    expect(page.hasPendingChanges()).toBeTrue();

    page.save();
    const req = http.expectOne((r) => r.method === 'PATCH' && r.url.endsWith('/prefs'));
    expect(req.request.body).toEqual({ dueDay: 15 });
    req.flush({ data: { id: 's', dueDay: 15, footer: 'Gracias' } });
    expect(page.hasPendingChanges()).toBeFalse();
  });
});
