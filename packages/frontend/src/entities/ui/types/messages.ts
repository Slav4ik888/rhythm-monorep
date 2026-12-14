/** Типы для MessageBar */
export enum MessageType {
  SUCCESS = 'success',
  INFO = 'info',
  WARNING = 'warning',
  ERROR = 'error',
}

/**
 * Коды системных сообщений. Нужны, чтобы отличать служебные сообщения от обычных
 * (напр. «Сессия истекла» снимается только после успешного входа).
 */
export enum MessageCode {
  SESSION_EXPIRED = 'session-expired',
}

export interface Message {
  type: MessageType;
  message: string;
  /** Время автозакрытия в мс. null — сообщение закрывает только пользователь (без таймера) */
  timeout?: number | null;
  /** Код системного сообщения, если оно служебное */
  code?: MessageCode;
}
