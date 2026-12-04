import type { Action, Band, Cause, Confidence, RecoveryVerdict } from '@/entities/plot/analytics';

export const causeLabel: Record<Cause, string> = { human: 'Человек: выпас и хозяйственная нагрузка', drought: 'Засуха', mixed: 'Смешанная причина', none: 'Значимого снижения нет' };
export const causeShort: Record<Cause, string> = { human: 'Человек', drought: 'Засуха', mixed: 'Смешанная', none: 'Без снижения' };
export const confLabel: Record<Confidence, string> = { low: 'низкая', medium: 'средняя', high: 'высокая' };
export const actionLabel: Record<Action, string> = { invest: 'Вложить', wait: 'Подождать', ok: 'Норма' };
export const bandLabel: Record<Band, string> = { below: 'ниже нормы', normal: 'в норме', above: 'выше нормы' };
export const verdictLabel: Record<RecoveryVerdict, string> = { recovered: 'Получилось', partial: 'Частично', failed: 'Не получилось', too_early: 'Рано судить', no_intervention: 'Мер не было', nothing_to_restore: 'Восстанавливать нечего' };
export const fmtDM = (md: string) => md.split('-').reverse().join('.');
export const fmtCost = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(1).replace('.', ',')} тыс.` : `${Math.round(n)}`) + ' у.е.';
