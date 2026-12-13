import { readSetting } from '../utils/storage.js';
import { countLabel } from '../utils/format.js';

function Stat({ value, label, hint }) {
  return (
    <div className="stat">
      <span className="stat-value">{value}</span>
      <span className="stat-label">{label}</span>
      {hint && <span className="stat-hint">{hint}</span>}
    </div>
  );
}

export default function HomePage({ lessons, tests, onNavigate }) {
  const totalWords = lessons.reduce((sum, lesson) => sum + lesson.words.length, 0);
  const totalQuestions = tests.reduce(
    (sum, test) => sum + test.questions.length,
    0
  );
  const storedBest = readSetting('tests.best', {});
  const best =
    storedBest && typeof storedBest === 'object' ? storedBest.combined : null;

  return (
    <div className="stack">
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">Тренажёр японского</p>
          <h1>
            Слова, которые
            <br />
            <span className="accent">запоминаются</span>
          </h1>
          <p className="lead">
            Карточки с переворотом, тесты с мгновенной проверкой и полный
            контроль над порядком. Всё работает в браузере, без регистрации.
          </p>
          <div className="hero-actions">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => onNavigate('words')}
            >
              Учить слова
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => onNavigate('tests')}
            >
              Пройти тест
            </button>
          </div>
          {typeof best === 'number' && (
            <p className="hero-best">
              Лучший результат по всем тестам: <strong>{best}%</strong>
            </p>
          )}
        </div>
        <div className="hero-kanji" aria-hidden="true">
          言葉
        </div>
      </section>

      <section className="stats" aria-label="Содержимое курса">
        <Stat
          value={lessons.length}
          label="Уроки"
          hint={countLabel(totalWords, ['слово', 'слова', 'слов'])}
        />
        <Stat value={totalWords} label="Слова" hint="во всех уроках" />
        <Stat
          value={tests.length}
          label="Тесты"
          hint={countLabel(totalQuestions, ['вопрос', 'вопроса', 'вопросов'])}
        />
        <Stat value={totalQuestions} label="Вопросы" hint="во всех тестах" />
      </section>

      <section className="panel">
        <div className="panel-head">
          <h2>Как учиться</h2>
          <p className="muted">Три шага без лишнего</p>
        </div>
        <ol className="steps">
          <li>
            <span className="step-number">01</span>
            <div>
              <h3>Выберите уроки</h3>
              <p>
                Один урок, несколько или все сразу. Слова можно мешать или
                сохранять порядок из файла.
              </p>
            </div>
          </li>
          <li>
            <span className="step-number">02</span>
            <div>
              <h3>Переворачивайте карточки</h3>
              <p>
                Лицо — японское слово или перевод. Обратная сторона — кана,
                ромадзи и значение. Стрелки листают, пробел переворачивает.
              </p>
            </div>
          </li>
          <li>
            <span className="step-number">03</span>
            <div>
              <h3>Закрепите тестом</h3>
              <p>
                Мгновенная проверка, разбор ошибок и повтор только тех вопросов,
                где вы ошиблись.
              </p>
            </div>
          </li>
        </ol>
      </section>
    </div>
  );
}
