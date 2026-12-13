import { useCallback, useEffect, useMemo, useState } from 'react';
import Flashcard from '../components/Flashcard.jsx';
import { shuffle } from '../utils/shuffle.js';
import { readSetting, writeSetting } from '../utils/storage.js';
import { countLabel } from '../utils/format.js';

const keyOf = (word) => `${word.lessonId}:${word.id}`;

export default function WordsPage({ lessons }) {
  const [selectedIds, setSelectedIds] = useState(
    () =>
      new Set(
        lessons.filter((lesson) => lesson.words.length > 0).map((l) => l.id)
      )
  );
  const [direction, setDirection] = useState(() =>
    readSetting('words.direction', 'ja-ru')
  );
  const [shuffleOn, setShuffleOn] = useState(() =>
    Boolean(readSetting('words.shuffle', true))
  );

  const [cycle, setCycle] = useState(null);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [marks, setMarks] = useState({});
  const [finished, setFinished] = useState(false);

  const selectionKey = useMemo(
    () => [...selectedIds].sort().join('|'),
    [selectedIds]
  );

  const basePool = useMemo(() => {
    const words = [];
    lessons.forEach((lesson) => {
      if (!selectedIds.has(lesson.id)) return;
      lesson.words.forEach((word) => {
        words.push({
          ...word,
          lessonId: lesson.id,
          lessonTitle: lesson.title,
        });
      });
    });
    return shuffleOn ? shuffle(words) : words;
  }, [lessons, selectionKey, shuffleOn]);

  const activePool = cycle ? cycle.words : basePool;

  const resetProgress = useCallback(() => {
    setIndex(0);
    setFlipped(false);
    setMarks({});
    setFinished(false);
  }, []);

  const resetSession = useCallback(() => {
    setCycle(null);
    resetProgress();
  }, [resetProgress]);

  const toggleLesson = (lessonId) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(lessonId)) next.delete(lessonId);
      else next.add(lessonId);
      return next;
    });
    resetSession();
  };

  const selectAll = () => {
    setSelectedIds(
      new Set(
        lessons.filter((lesson) => lesson.words.length > 0).map((l) => l.id)
      )
    );
    resetSession();
  };

  const clearSelection = () => {
    setSelectedIds(new Set());
    resetSession();
  };

  const toggleShuffle = () => {
    setShuffleOn((prev) => {
      const next = !prev;
      writeSetting('words.shuffle', next);
      return next;
    });
    resetSession();
  };

  const changeDirection = (nextDirection) => {
    if (nextDirection === direction) return;
    setDirection(nextDirection);
    writeSetting('words.direction', nextDirection);
    setFlipped(false);
  };

  const startSession = (words) => {
    if (words.length === 0) return;
    setCycle({
      words: shuffleOn ? shuffle(words) : words,
      nonce: Date.now(),
    });
    resetProgress();
  };

  const goPrev = () => {
    setFlipped(false);
    if (finished) {
      setFinished(false);
      return;
    }
    setIndex((prev) => Math.max(0, prev - 1));
  };

  const goNext = () => {
    setFlipped(false);
    if (finished) return;
    if (index >= activePool.length - 1) setFinished(true);
    else setIndex((prev) => prev + 1);
  };

  const advance = (mark) => {
    const word = activePool[index];
    if (!word) return;

    if (mark) {
      setMarks((prev) => ({ ...prev, [keyOf(word)]: mark }));
    }

    if (index >= activePool.length - 1) setFinished(true);
    else {
      setIndex(index + 1);
      setFlipped(false);
    }
  };

  useEffect(() => {
    const handleKeyDown = (event) => {
      const tag = event.target?.tagName;
      if (['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON'].includes(tag)) return;

      if (event.code === 'Space' || event.key === ' ') {
        event.preventDefault();
        if (!finished && activePool.length > 0) {
          setFlipped((prev) => !prev);
        }
        return;
      }

      if (event.key === 'ArrowRight') {
        event.preventDefault();
        goNext();
      }

      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        goPrev();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activePool, finished, index]);

  const selectedWordCount = useMemo(
    () =>
      lessons.reduce(
        (sum, lesson) =>
          selectedIds.has(lesson.id) ? sum + lesson.words.length : sum,
        0
      ),
    [lessons, selectionKey, selectedIds]
  );

  const selectedLessons = lessons.filter(
    (lesson) => selectedIds.has(lesson.id) && lesson.words.length > 0
  ).length;

  const currentWord = activePool[index];
  const knownCount = activePool.filter(
    (word) => marks[keyOf(word)] === 'known'
  ).length;
  const unknownWords = activePool.filter(
    (word) => marks[keyOf(word)] !== 'known'
  );
  const position = finished
    ? activePool.length
    : Math.min(index + 1, activePool.length);
  const progress =
    activePool.length > 0 ? (position / activePool.length) * 100 : 0;

  return (
    <div className="stack">
      <section className="panel">
        <div className="panel-head">
          <div>
            <p className="eyebrow">Карточки</p>
            <h2>Выберите уроки</h2>
          </div>
          <p className="muted">
            {selectedLessons} из {lessons.length} уроков ·{' '}
            {countLabel(selectedWordCount, ['слово', 'слова', 'слов'])}
          </p>
        </div>

        <div className="toolbar">
          <div
            className="segmented"
            role="group"
            aria-label="Направление карточек"
          >
            <button
              type="button"
              className={direction === 'ja-ru' ? 'is-active' : ''}
              aria-pressed={direction === 'ja-ru'}
              onClick={() => changeDirection('ja-ru')}
            >
              Японский → русский
            </button>
            <button
              type="button"
              className={direction === 'ru-ja' ? 'is-active' : ''}
              aria-pressed={direction === 'ru-ja'}
              onClick={() => changeDirection('ru-ja')}
            >
              Русский → японский
            </button>
          </div>

          <label className="switch">
            <input
              type="checkbox"
              checked={shuffleOn}
              onChange={toggleShuffle}
            />
            <span className="switch-track" aria-hidden="true" />
            <span className="switch-text">Shuffle</span>
          </label>
        </div>

        {lessons.length === 0 ? (
          <p className="muted">
            Файлы уроков не найдены. Добавьте JSON в{' '}
            <code>src/assets/words</code>.
          </p>
        ) : (
          <>
            <div className="lesson-grid">
              {lessons.map((lesson) => {
                const isEmpty = lesson.words.length === 0;
                const isSelected = selectedIds.has(lesson.id);

                return (
                  <label
                    key={lesson.id}
                    className={[
                      'lesson-card',
                      isSelected ? 'is-selected' : '',
                      isEmpty ? 'is-disabled' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                  >
                    <input
                      type="checkbox"
                      checked={isSelected}
                      disabled={isEmpty}
                      onChange={() => toggleLesson(lesson.id)}
                    />
                    <span className="lesson-body">
                      <span className="lesson-name">{lesson.title}</span>
                      <span className="lesson-meta">
                        {isEmpty
                          ? 'Пустой урок'
                          : countLabel(lesson.words.length, [
                              'слово',
                              'слова',
                              'слов',
                            ])}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>

            <div className="row">
              <button type="button" className="btn btn-small" onClick={selectAll}>
                Выбрать все
              </button>
              <button
                type="button"
                className="btn btn-small"
                onClick={clearSelection}
              >
                Снять выбор
              </button>
            </div>
          </>
        )}
      </section>

      <section className="panel">
        {activePool.length === 0 ? (
          <div className="empty-state">
            <span className="empty-kanji" aria-hidden="true">
              空
            </span>
            <h2>Нет слов для тренировки</h2>
            <p className="muted">
              Выберите хотя бы один урок со словами. Счётчики обновляются
              автоматически по содержимому JSON-файлов.
            </p>
          </div>
        ) : finished ? (
          <div className="result">
            <p className="eyebrow">Круг завершён</p>
            <h2 className="result-score">
              {knownCount} из {activePool.length}
            </h2>
            <p className="muted">
              Отмечено как «Знаю». Незнакомых слов:{' '}
              <strong>{activePool.length - knownCount}</strong>.
            </p>

            <div
              className="result-track"
              role="img"
              aria-label={`Знаю: ${knownCount}, повторить: ${
                activePool.length - knownCount
              }`}
            >
              <span
                className="result-known"
                style={{
                  width: `${
                    activePool.length
                      ? (knownCount / activePool.length) * 100
                      : 0
                  }%`,
                }}
              />
            </div>

            <div className="result-actions">
              <button
                type="button"
                className="btn btn-primary"
                disabled={unknownWords.length === 0}
                onClick={() => startSession(unknownWords)}
              >
                Повторить только незнакомые ({unknownWords.length})
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => startSession(activePool)}
              >
                Пройти заново
              </button>
            </div>

            <button
              type="button"
              className="link-button"
              onClick={() => {
                setFinished(false);
                setIndex(activePool.length - 1);
              }}
            >
              Вернуться к последней карточке
            </button>
          </div>
        ) : (
          <>
            <div className="session-head">
              <div>
                <p className="eyebrow">Тренировка</p>
                <h2>{currentWord.lessonTitle}</h2>
              </div>
              <div className="session-progress">
                <span className="progress-count">
                  {position} / {activePool.length}
                </span>
                <span className="muted">Знаю: {knownCount}</span>
              </div>
            </div>

            <div className="progress-track" aria-hidden="true">
              <span className="progress-fill" style={{ width: `${progress}%` }} />
            </div>

            <Flashcard
              word={currentWord}
              direction={direction}
              flipped={flipped}
              onFlip={() => setFlipped((prev) => !prev)}
            />

            <div className="session-controls">
              <button type="button" className="btn" onClick={goPrev}>
                ← Назад
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => setFlipped((prev) => !prev)}
              >
                Перевернуть
              </button>
              <button type="button" className="btn" onClick={goNext}>
                Вперёд →
              </button>
            </div>

            <div className="session-controls">
              <button
                type="button"
                className="btn btn-repeat"
                onClick={() => advance('unknown')}
              >
                Повторить
              </button>
              <button
                type="button"
                className="btn btn-know"
                onClick={() => advance('known')}
              >
                Знаю
              </button>
            </div>

            <p className="keyboard-hint">
              Стрелки ← → листают, пробел переворачивает карточку
            </p>
          </>
        )}
      </section>
    </div>
  );
}
