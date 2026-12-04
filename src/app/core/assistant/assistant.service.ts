import { Injectable, computed, inject, signal } from '@angular/core';
import { ApiService } from '../http/api.service';
import { SessionService } from '../auth/session.service';
import { ComplexContextService } from '../context/complex-context.service';
import { isApiError } from '../../shared/models/api-error';

export type AssistantArea = 'admin' | 'portal' | 'gate';

/** Dónde está algo en pantalla: elemento a resaltar (data-tour) y/o ruta a la que ir. */
/** Dónde está algo; `task` es el id del tutorial "Hazlo conmigo" y de su guía en el Centro de ayuda. */
export interface AssistantGuide { target: string | null; route: string | null; label: string; task?: string | null; }

/** Acción propuesta por el asistente: se ejecuta solo si el usuario la confirma. */
export interface AssistantProposal {
  token: string;
  action: string;
  title: string;
  lines: { label: string; value: string }[];
  notes: string | null;
}

export type ProposalState = 'pending' | 'running' | 'done' | 'cancelled' | 'error';

export interface AssistantMessage {
  role: 'user' | 'assistant';
  text: string;
  guide?: AssistantGuide | null;
  proposal?: AssistantProposal | null;
  proposalState?: ProposalState;
  /** Resultado de la acción confirmada (mensaje y a dónde ir a verla). */
  result?: { message: string; route: string | null } | null;
  startTour?: boolean;
  suggestions?: string[];
  error?: boolean;
}

interface ChatReply {
  mode: 'ai' | 'rules';
  reply: string;
  guide: AssistantGuide | null;
  proposal: AssistantProposal | null;
  startTour?: boolean;
  suggestions?: string[];
}

/** Preguntas de ejemplo de cada área (primera vez que se abre el chat). */
const STARTERS: Record<AssistantArea, string[]> = {
  portal: ['¿Cuánto debo?', 'Quiero reservar el salón social', 'Autorizar una visita', 'Tengo una queja'],
  admin: ['¿Por dónde empiezo?', '¿Cómo genero la facturación?', '¿Dónde veo la cartera?', '¿Cómo invito a mi equipo?'],
  gate: ['¿Cómo escaneo un QR?', 'Registrar una visita', '¿Quién está dentro?'],
};

/**
 * Conversación con el asistente virtual (POST /assistant/chat). La conversación vive en memoria mientras la app está
 * abierta y se reinicia al cambiar de usuario o de conjunto. Las acciones propuestas se confirman con /assistant/confirm.
 */
@Injectable({ providedIn: 'root' })
export class AssistantService {
  private readonly api = inject(ApiService);
  private readonly session = inject(SessionService);
  private readonly ctx = inject(ComplexContextService);

  readonly messages = signal<AssistantMessage[]>([]);
  readonly loading = signal(false);
  /** 'rules' = sin IA (cupo gratuito agotado o sin configurar): responde el bot de preguntas frecuentes. */
  readonly mode = signal<'ai' | 'rules' | null>(null);
  readonly hasConversation = computed(() => this.messages().some((m) => m.role === 'user'));

  private owner = '';

  /** Reinicia si cambió el usuario o el conjunto (no se mezclan conversaciones). */
  private ensureOwner(): void {
    const key = `${this.session.user()?.id ?? ''}:${this.ctx.active()?.complex?.id ?? ''}`;
    if (key !== this.owner) {
      this.owner = key;
      this.messages.set([]);
      this.mode.set(null);
    }
  }

  welcome(area: AssistantArea): void {
    this.ensureOwner();
    if (this.messages().length) return;
    const name = this.session.user()?.firstName;
    this.messages.set([{
      role: 'assistant',
      text: `¡Hola${name ? `, ${name}` : ''}! Soy el asistente de Habirah. Pregúntame dónde está algo o cómo se hace y te lo muestro. También puedo hacer algunas gestiones por ti, siempre con tu autorización.`,
      suggestions: STARTERS[area],
    }]);
  }

  reset(area: AssistantArea): void {
    this.messages.set([]);
    this.welcome(area);
  }

  send(text: string, area: AssistantArea): void {
    const clean = text.trim();
    if (!clean || this.loading()) return;
    this.ensureOwner();
    this.messages.update((list) => [...list, { role: 'user', text: clean }]);
    this.loading.set(true);

    // Solo el texto viaja al servidor (sin tarjetas ni datos de la interfaz)
    const history = this.messages()
      .filter((m) => !m.error && m.text)
      .slice(-20)
      .map((m) => ({ role: m.role, text: m.text.slice(0, 2000) }));
    while (history.length && history[0].role !== 'user') history.shift();

    this.api.post<ChatReply>('/assistant/chat', { area, messages: history }, { silent: true }).subscribe({
      next: (r) => {
        this.mode.set(r.mode);
        this.messages.update((list) => [...list, {
          role: 'assistant', text: r.reply, guide: r.guide, proposal: r.proposal,
          proposalState: r.proposal ? 'pending' : undefined, startTour: r.startTour, suggestions: r.suggestions,
        }]);
        this.loading.set(false);
      },
      error: () => {
        this.messages.update((list) => [...list, { role: 'assistant', text: 'No pude responder en este momento. Intenta de nuevo en un momento.', error: true }]);
        this.loading.set(false);
      },
    });
  }

  confirm(index: number, area: AssistantArea): void {
    const msg = this.messages()[index];
    if (!msg?.proposal || msg.proposalState !== 'pending') return;
    this.patch(index, { proposalState: 'running' });
    this.api.post<{ message: string; route: string | null }>('/assistant/confirm', { token: msg.proposal.token, area }, { silent: true }).subscribe({
      next: (r) => this.patch(index, { proposalState: 'done', result: r }),
      error: (e) => this.patch(index, {
        proposalState: 'error',
        result: { message: isApiError(e) ? e.message : 'No se pudo completar la acción.', route: null },
      }),
    });
  }

  cancel(index: number): void {
    const msg = this.messages()[index];
    if (msg?.proposalState === 'pending' || msg?.proposalState === 'error') this.patch(index, { proposalState: 'cancelled' });
  }

  private patch(index: number, change: Partial<AssistantMessage>): void {
    this.messages.update((list) => list.map((m, i) => (i === index ? { ...m, ...change } : m)));
  }
}
