import { CdkMenu, CdkMenuGroup, CdkMenuItemRadio, CdkMenuTrigger } from '@angular/cdk/menu';
import { DatePipe } from '@angular/common';
import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  signal,
  viewChild,
} from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { Message, MessageTag } from '../../../core/models/message.model';
import { dataOf } from '../../../core/state/load-state';
import { Badge } from '../../../shared/ui/badge/badge';
import { Icon } from '../../../shared/ui/icon/icon';
import { Skeleton } from '../../../shared/ui/skeleton/skeleton';
import { StateMessage } from '../../../shared/ui/state-message/state-message';
import { Tone } from '../../../shared/ui/tone';
import { AccountStore } from '../account-store';

export type MessageFilter = MessageTag | 'Untagged' | null;
export type MessageGrouping = 'tag' | 'from' | null;

export const MESSAGE_FILTERS: readonly Exclude<MessageFilter, null>[] = [
  'New',
  'Responded',
  'Untagged',
];
export const MESSAGE_TAG_TONE: Record<MessageTag, Tone> = { New: 'accent', Responded: 'danger' };

export interface MessageGroup {
  key: string;
  title: string | null;
  messages: Message[];
}

export const REPLY_MAX_LENGTH = 2000;

/** Messages about the account: search, filter by tag, group, attachments and replies. */
@Component({
  selector: 'app-communication',
  imports: [
    CdkMenu,
    CdkMenuGroup,
    CdkMenuItemRadio,
    CdkMenuTrigger,
    DatePipe,
    ReactiveFormsModule,
    Badge,
    Icon,
    Skeleton,
    StateMessage,
  ],
  templateUrl: './communication.html',
  styleUrl: './communication.scss',
})
export class Communication {
  protected readonly store = inject(AccountStore);
  private readonly injector = inject(Injector);

  protected readonly filters = MESSAGE_FILTERS;
  protected readonly tagTone = MESSAGE_TAG_TONE;
  protected readonly replyMax = REPLY_MAX_LENGTH;

  protected readonly search = signal('');
  protected readonly filter = signal<MessageFilter>(null);
  protected readonly grouping = signal<MessageGrouping>(null);
  /** Message whose attachments are listed. */
  protected readonly openAttachments = signal<number | null>(null);
  /** Message with the reply form open. */
  protected readonly replyingTo = signal<number | null>(null);
  protected readonly sending = signal(false);

  protected readonly reply = new FormControl('', {
    nonNullable: true,
    validators: [
      Validators.required,
      Validators.pattern(/\S/),
      Validators.maxLength(REPLY_MAX_LENGTH),
    ],
  });
  private readonly replyField = viewChild<ElementRef<HTMLTextAreaElement>>('replyField');

  protected readonly all = computed(() => dataOf(this.store.messages()) ?? []);

  protected readonly visible = computed(() => {
    const query = this.search().trim().toLowerCase();
    const filter = this.filter();
    return this.all().filter(
      (message) =>
        (filter === null ||
          (filter === 'Untagged' ? message.tag === null : message.tag === filter)) &&
        (!query ||
          [message.subject, message.from, message.body].some((text) =>
            text.toLowerCase().includes(query),
          )),
    );
  });

  protected readonly groups = computed<MessageGroup[]>(() => {
    const grouping = this.grouping();
    const messages = this.visible();
    if (!grouping) return [{ key: 'all', title: null, messages }];
    const byKey = new Map<string, Message[]>();
    for (const message of messages) {
      const key = grouping === 'tag' ? (message.tag ?? 'Untagged') : message.from;
      byKey.set(key, [...(byKey.get(key) ?? []), message]);
    }
    return [...byKey].map(([key, items]) => ({ key, title: key, messages: items }));
  });

  protected readonly summary = computed(() => {
    const shown = this.visible().length;
    const total = this.all().length;
    return shown === total ? `${total} messages` : `${shown} of ${total} messages`;
  });

  protected toggleAttachments(id: number): void {
    this.openAttachments.update((open) => (open === id ? null : id));
  }

  protected startReply(message: Message): void {
    if (!this.store.canEdit()) return;
    this.reply.reset();
    this.replyingTo.set(message.id);
    // Focus the field once the form has rendered.
    afterNextRender(() => this.replyField()?.nativeElement.focus(), { injector: this.injector });
  }

  protected cancelReply(): void {
    this.replyingTo.set(null);
  }

  protected async send(message: Message, event: Event): Promise<void> {
    event.preventDefault();
    if (this.reply.invalid) {
      this.reply.markAsTouched();
      this.replyField()?.nativeElement.focus();
      return;
    }
    this.sending.set(true);
    const sent = await this.store.reply(message, this.reply.value.trim());
    this.sending.set(false);
    if (sent) this.replyingTo.set(null);
  }

  protected clear(): void {
    this.search.set('');
    this.filter.set(null);
  }
}
