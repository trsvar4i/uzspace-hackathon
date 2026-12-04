import { CFG } from '@/entities/plot/analytics';

/** Формулы и допущения прямо в интерфейсе: чтобы вывод можно было проверить и оспорить. */
export function HowItWorks() {
  const A = CFG.attribution, S = CFG.signature, R = CFG.recovery, P = CFG.priority;
  return (
    <details className="group mt-8 border-t border-line pt-4 text-sm">
      <summary className="cursor-pointer text-fg-2 transition-colors duration-150 hover:text-fg-1">Как это считается и какие допущения</summary>
      <div className="mt-3 space-y-3 leading-relaxed text-fg-2">
        <p className="border-l-2 border-straw pl-3 text-straw">Данные и допущения демонстрационные. Пороги и веса не откалиброваны на реальных данных и не утверждены ответственным за данные.</p>
        <p><b className="text-fg-1">Норма участка.</b> Среднее по прошлым годам на каждую дату сезона. Коридор: норма ± {S.sigmaK}σ, не уже ±{S.minBand}. Выбранный год в норму не входит. Статус «по средней территории»: участок ниже или выше среднего на {S.regionGap} и более.</p>
        <p><b className="text-fg-1">Причина.</b> Два набора признаков дают оценки «человек» и «засуха»: погода, синхронность соседей, локальность, резкость спада, граница участка (последний сезон), нагрузка выпаса. Веса: {Object.entries(A.weights).map(([k, v]) => `${k} ${v}`).join(', ')}. Если оценки отличаются меньше чем на {A.mixedMargin}, причина «смешанная». Снижение меньше {A.minDrop} от нормы причиной не разбирается.</p>
        <p><b className="text-fg-1">Восстановление.</b> Лето участка за {R.beforeYears} года до меры и все годы после, минус то же у участков без мер (медиана). «Получилось»: эффект от {R.effectOk} и закрыто от {Math.round(R.ratioOk * 100)}% отставания; «частично»: от {R.effectPartial} и {Math.round(R.ratioPartial * 100)}%.</p>
        <p><b className="text-fg-1">Приоритет.</b> Тяжесть × (0,6 + 0,4 × устойчивость) × площадь × возвращаемость (человек {P.recoverability.human}, смешанная {P.recoverability.mixed}, засуха {P.recoverability.drought}). Стоимость: площадь × цена меры (в условных единицах). Очередь по пользе на единицу стоимости; вложения идут по порядку, пока следующий участок помещается в бюджет.</p>
      </div>
    </details>
  );
}
