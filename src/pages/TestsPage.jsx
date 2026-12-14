import { useMemo, useState } from 'react';
import QuestionRenderer from '../components/QuestionRenderer.jsx';
import QuestionText from '../components/QuestionText.jsx';
import { shuffle } from '../utils/shuffle.js';
import { readSetting, writeSetting } from '../utils/storage.js';
import { checkAnswer, formatAnswer } from '../utils/answers.js';
import { countLabel } from '../utils/format.js';

function prepareQuestions(questions, shuffleOn) {
  const prepared = questions.map((question, index) => ({
    ...question,
    options: Array.isArray(question.options)
      ? shuffleOn
        ? shuffle(question.options)
        : [...question.options]
      : question.options,
    key: `${question.key}:run:${Date.now()}:${index}`,
  }));

  return shuffleOn ? shuffle(prepared) : prepared;
}

function buildRun(testsToUse, shuffleOn) {
  const questions = [];

  testsToUse.forEach((test) => {
    test.questions.forEach((question, index) => {
      questions.push({
        ...question,
        key: `${test.id}:${question.id}:${index}`,
        testId: test.id,
        testTitle: test.title,
      });
    });
  });

  return {
    questions: prepareQuestions(questions, shuffleOn),
    index: 0,
    answers: [],
    finished: false,
  };
}

export default function TestsPage({ tests }) {
  const testsWithQuestions = useMemo(
    () => tests.filter((test) => test.questions.length > 0),
    [tests]
  );

  const [selectedIds, setSelectedIds] = useState(
    () => new Set(testsWithQuestions.map((test) => test.id))
  );
  const [shuffleOn, setShuffleOn] = useState(() =>
    Boolean(readSetting('tests.shuffle', true))
  );
  const [best, setBest] = useState(() => {
    const stored = readSetting('tests.best', {});
    return stored && typeof stored === 'object' && !Array.isArray(stored)
      ? stored
      : {};
  });
  const [run, setRun] = useState(null);

  const selectedTests = tests.filter(
    (test) => selectedIds.has(test.id) && test.questions.length > 0
  );
  const selectedQuestionCount = selectedTests.reduce(
    (sum, test) => sum + test.questions.length,
    0
  );
  const totalAllQuestions = testsWithQuestions.reduce(
    (sum, test) => sum + test.questions.length,
    0
  );

  const toggleTest = (testId) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(testId)) next.delete(testId);
      else next.add(testId);
      return next;
    });
  };

  const selectAll = () => {
    setSelectedIds(new Set(testsWithQuestions.map((test) => test.id)));
  };

  const clearSelection = () => {
    setSelectedIds(new Set());
  };

  const toggleShuffle = () => {
    setShuffleOn((prev) => {
      const next = !prev;
      writeSetting('tests.shuffle', next);
      return next;
    });
  };

  const startTests = (testsToUse) => {
    const usable = testsToUse.filter((test) => test.questions.length > 0);
    if (usable.length === 0) return;
    setRun(buildRun(usable, shuffleOn));
  };

  const startAll = () => {
    selectAll();
    startTests(testsWithQuestions);
  };

  const currentQuestion =
    run && !run.finished ? run.questions[run.index] : null;
  const feedback = run ? run.answers[run.index] : null;

  const handleAnswer = (given) => {
    if (!run || run.finished || feedback) return;

    const correct = checkAnswer(currentQuestion, given);

    setRun((prev) => {
      if (!prev || prev.finished || prev.answers[prev.index]) return prev;
      const answers = [...prev.answers];
      answers[prev.index] = { given, correct };
      return { ...prev, answers };
    });
  };

  const finishRun = () => {
    if (!run) return;

    const total = run.questions.length;
    const answered = run.questions
      .map((_, index) => run.answers[index])
      .filter(Boolean);
    const correctCount = answered.filter((item) => item.correct).length;
    const percent = total ? Math.round((correctCount / total) * 100) : 0;

    const perTest = {};
    run.questions.forEach((question, index) => {
      const answer = run.answers[index];
      if (!answer) return;
      if (!perTest[question.testId]) {
        perTest[question.testId] = { correct: 0, total: 0 };
      }
      perTest[question.testId].total += 1;
      if (answer.correct) perTest[question.testId].correct += 1;
    });

    const nextBest = { ...best };
    Object.entries(perTest).forEach(([testId, value]) => {
      const testPercent = value.total
        ? Math.round((value.correct / value.total) * 100)
        : 0;
      if (typeof nextBest[testId] !== 'number' || testPercent > nextBest[testId]) {
        nextBest[testId] = testPercent;
      }
    });

    const testIds = new Set(run.questions.map((question) => question.testId));
    if (testIds.size > 1) {
      if (
        typeof nextBest.combined !== 'number' ||
        percent > nextBest.combined
      ) {
        nextBest.combined = percent;
      }
    }

    writeSetting('tests.best', nextBest);
    setBest(nextBest);
    setRun((prev) => ({ ...prev, finished: true }));
  };

  const goNext = () => {
    if (!run) return;
    if (run.index >= run.questions.length - 1) {
      finishRun();
      return;
    }
    setRun((prev) => ({ ...prev, index: prev.index + 1 }));
  };

  const restartMistakes = () => {
    if (!run) return;

    const mistakeQuestions = run.questions.filter((question, index) => {
      const answer = run.answers[index];
      return answer && !answer.correct;
    });
    if (mistakeQuestions.length === 0) return;

    setRun({
      questions: prepareQuestions(mistakeQuestions, shuffleOn),
      index: 0,
      answers: [],
      finished: false,
    });
  };

  if (run) {
    if (run.finished) {
      const total = run.questions.length;
      const correctCount = run.answers.filter(
        (answer) => answer && answer.correct
      ).length;
      const percent = total ? Math.round((correctCount / total) * 100) : 0;
      const mistakes = run.questions
        .map((question, index) => ({
          question,
          answer: run.answers[index],
        }))
        .filter((item) => item.answer && !item.answer.correct);

      return (
        <div className="stack">
          <section className="panel">
            <div className="result">
              <p className="eyebrow">Результат</p>
              <h2 className="result-score">{percent}%</h2>
              <p className="muted">
                Верно {correctCount} из {total} ·{' '}
                {countLabel(total, ['вопрос', 'вопроса', 'вопросов'])}
              </p>

              <div
                className="result-track"
                role="img"
                aria-label={`Верно ${correctCount} из ${total}`}
              >
                <span
                  className="result-known"
                  style={{ width: `${percent}%` }}
                />
              </div>

              {mistakes.length === 0 ? (
                <p className="success-box">
                  Ошибок нет — отличная работа. Результат сохранён в локальные
                  лучшие результаты.
                </p>
              ) : (
                <div className="mistakes">
                  <h3>Ошибки ({mistakes.length})</h3>
                  <ul>
                    {mistakes.map((item, index) => (
                      <li key={`${item.question.key}-${index}`}>
                        <QuestionText
                          text={item.question.question}
                          instruction={item.question.instruction}
                          highlight={item.question.highlight}
                          className="mistake-question"
                        />
                        <div className="mistake-row">
                          <span>Ваш ответ</span>
                          <span>
                            {formatAnswer(item.answer.given) || 'Нет ответа'}
                          </span>
                        </div>
                        <div className="mistake-row mistake-correct">
                          <span>Правильный ответ</span>
                          <span>{formatAnswer(item.question.answer)}</span>
                        </div>
                        <span className="mistake-test">
                          {item.question.testTitle}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="result-actions">
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={mistakes.length === 0}
                  onClick={restartMistakes}
                >
                  Пройти ошибки заново ({mistakes.length})
                </button>
                <button
                  type="button"
                  className="btn"
                  onClick={() => setRun(null)}
                >
                  К списку тестов
                </button>
              </div>
            </div>
          </section>
        </div>
      );
    }

    const total = run.questions.length;
    const correctCount = run.answers.filter(
      (answer) => answer && answer.correct
    ).length;
    const progress = ((run.index + 1) / total) * 100;

    return (
      <div className="stack">
        <section className="panel">
          <div className="session-head">
            <div>
              <p className="eyebrow">{currentQuestion.testTitle}</p>
              <h2>Вопрос {run.index + 1}</h2>
            </div>
            <div className="session-progress">
              <span className="progress-count">
                {run.index + 1} / {total}
              </span>
              <span className="muted">Верно: {correctCount}</span>
            </div>
          </div>

          <div className="progress-track" aria-hidden="true">
            <span className="progress-fill" style={{ width: `${progress}%` }} />
          </div>

          <div className="question-box">
            <QuestionText
              text={currentQuestion.question}
              instruction={currentQuestion.instruction}
              highlight={currentQuestion.highlight}
            />
            <QuestionRenderer
              key={currentQuestion.key}
              question={currentQuestion}
              disabled={Boolean(feedback)}
              feedback={feedback}
              onAnswer={handleAnswer}
            />
          </div>

          {feedback && (
            <div
              className={`feedback ${
                feedback.correct ? 'is-correct' : 'is-wrong'
              }`}
              aria-live="polite"
            >
              <strong>{feedback.correct ? 'Верно!' : 'Неверно.'}</strong>
              {!feedback.correct && (
                <span>
                  {' '}
                  Правильный ответ: {formatAnswer(currentQuestion.answer)}
                </span>
              )}
            </div>
          )}

          <div className="run-actions">
            {feedback ? (
              <button
                type="button"
                className="btn btn-primary"
                onClick={goNext}
              >
                {run.index >= total - 1
                  ? 'Показать результат'
                  : 'Следующий вопрос'}
              </button>
            ) : (
              <p className="muted">Выберите ответ — проверка будет сразу.</p>
            )}
          </div>

          <button
            type="button"
            className="link-button"
            onClick={() => setRun(null)}
          >
            Прервать и вернуться к тестам
          </button>
        </section>
      </div>
    );
  }

  return (
    <div className="stack">
      <section className="panel">
        <div className="panel-head">
          <div>
            <p className="eyebrow">Проверка</p>
            <h2>Выберите тесты</h2>
          </div>
          <p className="muted">
            {selectedTests.length} из {tests.length} тестов ·{' '}
            {countLabel(selectedQuestionCount, [
              'вопрос',
              'вопроса',
              'вопросов',
            ])}
          </p>
        </div>

        <div className="toolbar">
          <label className="switch">
            <input
              type="checkbox"
              checked={shuffleOn}
              onChange={toggleShuffle}
            />
            <span className="switch-track" aria-hidden="true" />
            <span className="switch-text">Shuffle</span>
          </label>
          {typeof best.combined === 'number' && (
            <span className="best-note">
              Лучший результат по всем тестам: <strong>{best.combined}%</strong>
            </span>
          )}
        </div>

        {tests.length === 0 ? (
          <p className="muted">
            Файлы тестов не найдены. Добавьте JSON в{' '}
            <code>src/assets/tests</code>.
          </p>
        ) : (
          <>
            <div className="lesson-grid">
              {tests.map((test) => {
                const isEmpty = test.questions.length === 0;
                const isSelected = selectedIds.has(test.id);
                const testBest = best[test.id];

                return (
                  <label
                    key={test.id}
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
                      onChange={() => toggleTest(test.id)}
                    />
                    <span className="lesson-body">
                      <span className="lesson-name">{test.title}</span>
                      <span className="lesson-meta">
                        {isEmpty
                          ? 'Пустой тест'
                          : countLabel(test.questions.length, [
                              'вопрос',
                              'вопроса',
                              'вопросов',
                            ])}
                        {typeof testBest === 'number' && (
                          <span className="best-badge"> · лучший {testBest}%</span>
                        )}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>

            <div className="row row-wrap">
              <button
                type="button"
                className="btn btn-small"
                onClick={selectAll}
              >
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

            <div className="test-actions">
              <button
                type="button"
                className="btn btn-primary"
                disabled={selectedQuestionCount === 0}
                onClick={() => startTests(selectedTests)}
              >
                Начать выбранные ({selectedQuestionCount})
              </button>
              <button
                type="button"
                className="btn"
                disabled={totalAllQuestions === 0}
                onClick={startAll}
              >
                Все тесты подряд ({totalAllQuestions})
              </button>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
