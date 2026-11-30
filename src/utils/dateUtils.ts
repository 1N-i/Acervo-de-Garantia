import { WarrantyStatus } from '@/src/types';

const MS_PER_DAY = 1000 * 60 * 60 * 24;
const EXPIRING_SOON_THRESHOLD_DAYS = 30;

/**
 * Aplica máscara DD/MM/AAAA enquanto o usuário digita.
 */
export function applyDateMask(rawValue: string): string {
  const digits = rawValue.replace(/\D/g, '').slice(0, 8);

  if (digits.length <= 2) {
    return digits;
  }
  if (digits.length <= 4) {
    return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  }
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

/**
 * Valida se uma string no formato DD/MM/AAAA representa uma data real de calendário.
 */
export function isValidBrazilianDate(brDate: string): boolean {
  const regex = /^(\d{2})\/(\d{2})\/(\d{4})$/;
  const match = brDate.trim().match(regex);
  if (!match) {
    return false;
  }

  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);

  if (year < 1990 || year > 2100) {
    return false;
  }
  if (month < 1 || month > 12) {
    return false;
  }

  const daysInMonth = new Date(year, month, 0).getDate();
  return day >= 1 && day <= daysInMonth;
}

/**
 * Converte DD/MM/AAAA para YYYY-MM-DD.
 */
export function brDateToIso(brDate: string): string {
  const [day, month, year] = brDate.trim().split('/');
  return `${year}-${month}-${day}`;
}

/**
 * Converte YYYY-MM-DD para DD/MM/AAAA.
 */
export function isoToBrDate(isoDate: string): string {
  if (!isoDate || !isoDate.includes('-')) {
    return '';
  }
  const [year, month, day] = isoDate.split('T')[0].split('-');
  return `${day}/${month}/${year}`;
}

/**
 * Cria um objeto Date local normalizado à meia-noite (00:00:00)
 * para evitar erros de 1 dia causados por fusos horários UTC.
 */
function parseIsoToLocalMidnight(isoDate: string): Date {
  const [year, month, day] = isoDate.split('T')[0].split('-').map(Number);
  return new Date(year, month - 1, day, 0, 0, 0, 0);
}

/**
 * Calcula quantos dias faltam até a data limite da garantia.
 * Valores negativos indicam dias após o vencimento.
 */
export function calculateDaysRemaining(expirationIsoDate: string): number {
  const now = new Date();
  const todayMidnight = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    0,
    0,
    0,
    0
  );
  const expirationMidnight = parseIsoToLocalMidnight(expirationIsoDate);
  const diffMs = expirationMidnight.getTime() - todayMidnight.getTime();
  return Math.round(diffMs / MS_PER_DAY);
}

/**
 * Determina o status da garantia com base nos dias restantes:
 * - Menor que 0: Expirada
 * - Entre 0 e 30 dias: Vencendo em breve
 * - Maior que 30 dias: Ativa
 */
export function getWarrantyStatus(expirationIsoDate: string): WarrantyStatus {
  const daysRemaining = calculateDaysRemaining(expirationIsoDate);

  if (daysRemaining < 0) {
    return 'Expirada';
  }
  if (daysRemaining <= EXPIRING_SOON_THRESHOLD_DAYS) {
    return 'Vencendo em breve';
  }
  return 'Ativa';
}

/**
 * Retorna texto descritivo amigável dos dias restantes.
 */
export function formatRemainingDaysLabel(expirationIsoDate: string): string {
  const days = calculateDaysRemaining(expirationIsoDate);

  if (days < -1) {
    return `Expirada há ${Math.abs(days)} dias`;
  }
  if (days === -1) {
    return 'Expirada ontem';
  }
  if (days === 0) {
    return 'Vence hoje';
  }
  if (days === 1) {
    return 'Vence amanhã (1 dia restante)';
  }
  return `${days} dias restantes`;
}

/**
 * Retorna uma data ISO deslocada em N dias a partir de hoje (útil para seed inicial).
 */
export function getOffsetIsoDate(offsetDays: number): string {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
