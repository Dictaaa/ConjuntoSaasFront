import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed, fakeAsync, flush, tick } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { VisitQrPanelComponent } from './components/visit-qr-panel/visit-qr-panel.component';
import { QrCheckInPage } from './pages/qr-check-in/qr-check-in.page';

const TOKEN = 'a1b2c3d4e5f60718293a4b5c6d7e8f90';

describe('QR de visitas', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
  });
  afterEach(() => localStorage.clear());

  describe('panel del detalle', () => {
    const render = (row: unknown) => {
      const f = TestBed.createComponent(VisitQrPanelComponent);
      f.componentRef.setInput('row', row);
      f.detectChanges();
      return f;
    };

    it('dibuja la imagen del QR con el código mientras la visita puede entrar', async () => {
      const f = render({ status: 'preauthorized', qrToken: TOKEN, visitor: { fullName: 'Ana Ruiz' }, unit: { code: 'T1-502' } });
      await f.whenStable();
      await new Promise((r) => setTimeout(r, 50)); // la imagen se genera de forma asíncrona
      f.detectChanges();
      const el = f.nativeElement as HTMLElement;
      expect(el.querySelector('img')?.getAttribute('src')).toMatch(/^data:image\/png;base64,/);
      expect(el.textContent).toContain(TOKEN);
      expect(el.textContent).toContain('Ana Ruiz');
    });

    it('no se muestra si la visita ya entró, se canceló o no tiene código', () => {
      for (const row of [{ status: 'checked_in', qrToken: TOKEN }, { status: 'cancelled', qrToken: TOKEN }, { status: 'preauthorized', qrToken: null }]) {
        expect((render(row).nativeElement as HTMLElement).querySelector('section')).withContext(JSON.stringify(row)).toBeNull();
      }
    });
  });

  describe('ingreso en portería', () => {
    it('al leer un código lo valida contra la API y, en modo cámara, espera antes de leer otro', fakeAsync(() => {
      localStorage.setItem('gate.scanMode', 'reader');
      const f = TestBed.createComponent(QrCheckInPage);
      f.componentRef.setInput('visitsPath', '/gate/visitas');
      f.detectChanges();
      const page = f.componentInstance;
      const http = TestBed.inject(HttpTestingController);

      page.mode.set('camera'); // sin volver a pintar: la prueba no enciende la cámara
      page.onScanned(TOKEN);
      const req = http.expectOne((r) => r.url.endsWith('/visits/check-in-by-qr'));
      expect(req.request.body).toEqual(jasmine.objectContaining({ qrToken: TOKEN }));
      req.flush({ id: 'v1', visitType: 'guest', vehiclePlate: null, companionsCount: 0, visitor: { fullName: 'Ana Ruiz', documentType: 'CC', documentNumber: '1' } });
      expect(page.okVisit()?.visitor?.fullName).toBe('Ana Ruiz');

      // Mientras el portero ve el resultado, otro código (o el mismo) no se envía.
      page.onScanned(TOKEN);
      http.expectNone((r) => r.url.endsWith('/visits/check-in-by-qr'));
      tick(3000);
      page.onScanned('ffffffffffffffffffff');
      http.expectOne((r) => r.url.endsWith('/visits/check-in-by-qr'));
      flush();
    }));

    it('un código corto se rechaza sin llamar a la API', () => {
      localStorage.setItem('gate.scanMode', 'reader');
      const f = TestBed.createComponent(QrCheckInPage);
      f.componentRef.setInput('visitsPath', '/gate/visitas');
      f.detectChanges();
      f.componentInstance.onScanned('abc');
      TestBed.inject(HttpTestingController).expectNone((r) => r.url.endsWith('/visits/check-in-by-qr'));
      expect(f.componentInstance.failure()?.title).toBe('Código incompleto');
    });
  });
});
