export enum WhatsAppTemplateCategory {
  UTILITY = 'UTILITY',
  MARKETING = 'MARKETING',
  AUTHENTICATION = 'AUTHENTICATION',
}

export enum HeaderFormat {
  TEXT = 'TEXT',
  IMAGE = 'IMAGE',
  VIDEO = 'VIDEO',
  DOCUMENT = 'DOCUMENT',
}

export enum ButtonType {
  QUICK_REPLY = 'QUICK_REPLY',
  URL = 'URL',
  PHONE_NUMBER = 'PHONE_NUMBER',
}

export enum ButtonsGroupType {
  QUICK_REPLY = 'QUICK_REPLY',
  CALL_TO_ACTION = 'CALL_TO_ACTION',
}

export interface HeaderComponentInput {
  format: HeaderFormat | 'TEXT' | 'IMAGE' | 'VIDEO' | 'DOCUMENT';
  text?: string;
  url?: string;
  filename?: string;
  sampleText?: string;
}

export interface BodyComponentInput {
  text: string;
  sampleValues?: string[];
}

export interface FooterComponentInput {
  text: string;
}

export interface TemplateButtonInput {
  id?: string;
  type: ButtonType | 'QUICK_REPLY' | 'URL' | 'PHONE_NUMBER';
  text: string;
  url?: string;
  phone?: string;
}

export interface ButtonsComponentInput {
  type: ButtonsGroupType | 'QUICK_REPLY' | 'CALL_TO_ACTION';
  buttons: TemplateButtonInput[];
}

export interface CreateWhatsAppTemplateDto {
  name: string;
  category: WhatsAppTemplateCategory | string;
  language: string;
  description?: string;
  isDraft?: boolean;
  createRevision?: boolean;

  // Component-based structure
  header?: HeaderComponentInput | null;
  body: BodyComponentInput | string;
  footer?: FooterComponentInput | string | null;
  buttons?: ButtonsComponentInput | TemplateButtonInput[] | null;

  // Sample values map (e.g. { "1": "Venkat", "2": "BCA" })
  sampleValues?: Record<string, string> | string[];

  // Legacy / backward-compatibility fields
  bodyText?: string;
  mediaHeader?: any;
  footerText?: string;
  templateType?: string;
  variables?: string[];
}

export interface MetaComponentPayload {
  type: 'HEADER' | 'BODY' | 'FOOTER' | 'BUTTONS';
  format?: 'TEXT' | 'IMAGE' | 'VIDEO' | 'DOCUMENT';
  text?: string;
  example?: {
    header_text?: string[];
    header_handle?: string[];
    body_text?: string[][];
  };
  buttons?: Array<{
    type: 'QUICK_REPLY' | 'URL' | 'PHONE_NUMBER';
    text: string;
    url?: string;
    phone_number?: string;
    example?: string[];
  }>;
}

export interface MetaTemplatePayload {
  name: string;
  category: string;
  language: string;
  components: MetaComponentPayload[];
}
