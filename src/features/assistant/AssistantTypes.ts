import type { SupportedLanguage } from '@/types';

export type AssistantSender = 'user' | 'assistant';

export interface AssistantMessage {
  id: string;
  sender: AssistantSender;
  content: string;
  timestamp: string;
  toolsUsed?: string[];
  isPreviewOnly?: boolean;
}

export interface AssistantQuickAction {
  id: string;
  label: string;
  prompt: string;
}

export interface AssistantQueryRequest {
  query: string;
  language: SupportedLanguage;
}

export interface AssistantQueryResponse {
  status:
  | 'PREVIEW_ONLY'
  | 'BACKEND_READY'
  | 'AUTH_REQUIRED'
  | 'FORBIDDEN'
  | 'BACKEND_ERROR';
  message: string;
  language: SupportedLanguage;
  toolsUsed?: string[];
}
