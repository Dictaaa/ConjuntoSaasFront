import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { SessionService } from '../auth/session.service';
import { testUser } from '../testing';
import { environment } from '../../../environments/environment';
import { AssistantService } from './assistant.service';

describe('AssistantService', () => {
  let svc: AssistantService;
  let http: HttpTestingController;
  const url = (p: string) => environment.apiUrl + p;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    TestBed.inject(SessionService).set(testUser(), []);
    svc = TestBed.inject(AssistantService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('saluda con sugerencias del área y envía solo el texto de la conversación', () => {
    svc.welcome('portal');
    expect(svc.messages().length).toBe(1);
    expect(svc.messages()[0].suggestions?.length).toBeGreaterThan(0);

    svc.send('¿Cuánto debo?', 'portal');
    const req = http.expectOne(url('/assistant/chat'));
    // El saludo inicial (del asistente) no se envía: la conversación empieza por el usuario
    expect(req.request.body).toEqual({ area: 'portal', messages: [{ role: 'user', text: '¿Cuánto debo?' }] });
    req.flush({ data: { mode: 'rules', reply: 'En Pagos ves tu saldo.', guide: { target: 'nav:/portal/pagos', route: '/portal/pagos', label: 'Pagos' }, proposal: null } });

    expect(svc.mode()).toBe('rules');
    expect(svc.messages().at(-1)?.guide?.route).toBe('/portal/pagos');
    expect(svc.loading()).toBeFalse();
  });

  it('una acción propuesta solo se ejecuta al confirmar, y se puede cancelar', () => {
    svc.send('Reserva el salón', 'portal');
    http.expectOne(url('/assistant/chat')).flush({ data: {
      mode: 'ai', reply: 'Confirma abajo.', guide: null,
      proposal: { token: 'tok-123456789012345678901', action: 'crear_reserva', title: 'Reservar', lines: [], notes: null },
    } });
    const i = svc.messages().length - 1;
    expect(svc.messages()[i].proposalState).toBe('pending');
    http.expectNone(url('/assistant/confirm'));

    svc.confirm(i, 'portal');
    expect(svc.messages()[i].proposalState).toBe('running');
    const req = http.expectOne(url('/assistant/confirm'));
    expect(req.request.body).toEqual({ token: 'tok-123456789012345678901', area: 'portal' });
    req.flush({ data: { message: 'Listo', route: '/portal/reservas' } });
    expect(svc.messages()[i].proposalState).toBe('done');

    // Ya ejecutada: confirmar o cancelar otra vez no hace nada
    svc.confirm(i, 'portal');
    svc.cancel(i);
    http.expectNone(url('/assistant/confirm'));
    expect(svc.messages()[i].proposalState).toBe('done');
  });

  it('si el servidor falla, muestra un mensaje de error sin romper el chat', () => {
    svc.send('hola', 'admin');
    http.expectOne(url('/assistant/chat')).flush({ error: { message: 'x' } }, { status: 500, statusText: 'Error' });
    expect(svc.messages().at(-1)?.error).toBeTrue();
    expect(svc.loading()).toBeFalse();
  });
});
