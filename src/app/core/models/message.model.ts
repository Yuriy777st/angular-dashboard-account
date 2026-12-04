export type MessageTag = 'New' | 'Responded';

export interface Attachment {
  id: number;
  name: string;
  sizeKb: number;
}

export interface MessageReply {
  id: number;
  from: string;
  /** ISO date-time. */
  sentAt: string;
  body: string;
}

export interface Message {
  id: number;
  accountId: number;
  subject: string;
  from: string;
  /** ISO date-time. */
  sentAt: string;
  tag: MessageTag | null;
  body: string;
  attachments: Attachment[];
  replies: MessageReply[];
}
