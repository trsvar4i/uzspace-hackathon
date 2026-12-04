import { usePageTitle } from '@/shared/hooks/usePageTitle';
import { Link } from 'react-router';
import { Panel } from '@/shared/ui/Panel';
import { Header } from '@/widgets/header/Header';

const data = [
  ['Территория', 'Идентификатор, название и граница в GeoJSON'],
  ['Снимки', 'Два изображения или комплекта тайлов, даты, источник и данные для размещения на карте'],
  ['Зона изменений', 'Полигон GeoJSON, идентификатор, подпись и изменение показателя; если зон нет — пустой список'],
  ['Сводка', 'Значения NDVI для двух дат, пояснение и признак демонстрационного набора'],
  ['Метаданные', 'Источник, покрытие и ограничения сравнения'],
];

export default function AboutPage() {
  usePageTitle('О проекте');
  return (
    <div className="min-h-dvh">
      <Header />
      <main id="main" className="mx-auto max-w-2xl p-6 pb-16">
        <h1 className="text-4xl font-medium tracking-tight">О проекте</h1>
        <p className="mt-3 text-lg leading-relaxed text-fg-2">UZSPACE помогает специалисту сравнить спутниковые снимки одной территории за две даты и понять, <span className="text-fg-1">какой участок проверить первым</span>.</p>

        <Panel title="Как читать результат" className="mt-8">
          <ul className="list-disc space-y-2 pl-5 leading-relaxed text-fg-1/90">
            <li><b>NDVI</b> — индекс растительности: чем выше значение, тем гуще и здоровее растительность.</li>
            <li>Разница считается как значение «После» минус значение «До». Например, 0,60 − 0,52 = +0,08.</li>
            <li>Среднее по территории может расти, пока отдельный участок ухудшается. Поэтому карта выделяет зону отдельно.</li>
            <li>Причину изменения специалист проверяет отдельно: приложение показывает, где смотреть, но не ставит диагноз.</li>
          </ul>
        </Panel>

        <Panel title="Четыре метода на странице «Участки»">
          <dl className="space-y-3 text-sm leading-relaxed">
            {[['Своя норма участка', 'Норма и коридор строятся по прошлым годам самого участка. Так участок сравнивается с собой, а не со средним по территории.'],
              ['Засуха или человек', 'Две гипотезы сравниваются по шести признакам: погода, синхронность соседей, локальность, резкость спада, граница участка, нагрузка выпаса. Результат: вероятная причина, уверенность и доказательства.'],
              ['Сработала ли мера', 'Эффект меры считается относительно участков без мер, чтобы отделить его от погоды и сезона.'],
              ['Куда направить деньги', 'Тяжесть, устойчивость, площадь и возвращаемость дают пользу; очередь строится по пользе на единицу стоимости и режется бюджетом.']].map(([k, v]) => (
              <div key={k}><dt className="font-medium">{k}</dt><dd className="text-fg-2">{v}</dd></div>
            ))}
          </dl>
          <Link to="/plots" className="mt-3 inline-block underline decoration-line-2 underline-offset-4 hover:text-fg-1">Открыть страницу участков</Link>
          <p className="mt-2 text-xs text-fg-3">Это правила для показа, а не обученная модель. Пороги и веса не откалиброваны на реальных данных.</p>
        </Panel>

        <Panel title="Данные в этой версии" className="border-straw/40">
          <p className="leading-relaxed">Все данные в прототипе <b className="text-straw">демонстрационные</b>: снимки и результаты сгенерированы скриптом и не получены из реальных спутниковых снимков. Территория и границы вымышлены. Порог выделения зон (ΔNDVI ≤ −0,10) выбран для показа и не утверждён ответственным за данные.</p>
        </Panel>

        <Panel title="Что нужно для реального набора">
          <table className="w-full text-sm"><tbody>{data.map(([k, v]) => <tr key={k} className="border-t border-line first:border-0"><th className="w-36 py-2.5 pr-3 text-left align-top font-medium">{k}</th><td className="py-2.5 text-fg-2">{v}</td></tr>)}</tbody></table>
          <p className="mt-3 text-xs text-fg-3">Перед подключением команда сверяет границы, соответствие дат и слоёв, сопоставимость снимков и пригодность участков для анализа.</p>
        </Panel>

        <Panel title="Работа без интернета">
          <p className="leading-relaxed text-fg-2">Карта не использует внешние подложки и тайлы: снимки, шрифты и данные лежат в сборке. Если карта недоступна, включите «Резервное сравнение» в настройках показа.</p>
        </Panel>

        <Link to="/workspace" className="mt-6 inline-block underline decoration-line-2 underline-offset-4 hover:text-fg-1">Открыть рабочий экран</Link>
      </main>
    </div>
  );
}
