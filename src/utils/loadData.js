const WORD_FILES = import.meta.glob('../assets/words/*.json', {
  eager: true,
  query: '?raw',
  import: 'default',
});

const TEST_FILES = import.meta.glob('../assets/tests/*.json', {
  eager: true,
  query: '?raw',
  import: 'default',
});

const asText = (value, fallback = '') => {
  if (typeof value === 'string') return value;
  if (value === null || value === undefined) return fallback;
  return String(value);
};

const fileNameOf = (path) => path.split('/').pop();

const numberOfName = (fileName) => {
  const match = fileName.match(/(\d+)/);
  return match ? Number(match[1]) : null;
};

const resolveNumber = (value, fileName) => {
  if (value !== null && value !== undefined && value !== '') {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return numberOfName(fileName) ?? 0;
};

const fallbackTitle = (prefix, number) => (number ? `${prefix} ${number}` : prefix);

function readJson(modules, path) {
  const fileName = fileNameOf(path);
  const raw = modules[path];

  if (typeof raw !== 'string') {
    if (raw && typeof raw === 'object') return { fileName, data: raw };
    throw new Error('Не удалось прочитать файл');
  }

  if (raw.trim() === '') {
    throw new Error('Файл пустой');
  }

  try {
    return { fileName, data: JSON.parse(raw) };
  } catch (error) {
    throw new Error(`Некорректный JSON: ${error.message}`);
  }
}

function normalizeWord(word, lessonNumber, index) {
  if (!word || typeof word !== 'object' || Array.isArray(word)) return null;

  const japanese = asText(word.japanese).trim();
  const translation = asText(word.translation).trim();
  if (!japanese && !translation) return null;

  return {
    id: asText(word.id).trim() || `l${lessonNumber}-${index + 1}`,
    japanese,
    kana: asText(word.kana).trim(),
    romaji: asText(word.romaji).trim(),
    translation,
  };
}

function hasValidAnswer(question, type, options) {
  const { answer } = question;
  const normalize = (value) => asText(value).trim().toLowerCase();

  if (type === 'truefalse') {
    return typeof answer === 'boolean';
  }

  if (type === 'input') {
    if (typeof answer === 'string') return answer.trim() !== '';
    return (
      Array.isArray(answer) &&
      answer.some(
        (variant) => typeof variant === 'string' && variant.trim() !== ''
      )
    );
  }

  if (type === 'choice') {
    if (!options || options.length === 0) return false;
    const optionSet = new Set(options.map(normalize));
    const isPrimitive = (value) =>
      ['string', 'number', 'boolean'].includes(typeof value);

    if (Array.isArray(answer)) {
      return (
        answer.length > 0 &&
        answer.every(
          (variant) => isPrimitive(variant) && optionSet.has(normalize(variant))
        )
      );
    }

    return (
      isPrimitive(answer) &&
      answer !== '' &&
      optionSet.has(normalize(answer))
    );
  }

  return true;
}

const normalizeHighlight = (value) => {
  const values = Array.isArray(value) ? value : [value];
  return values.map((item) => asText(item).trim()).filter(Boolean);
};

function normalizeQuestion(question, testNumber, index) {
  if (!question || typeof question !== 'object' || Array.isArray(question)) {
    return null;
  }

  const type = asText(question.type).trim() || 'choice';
  const text = asText(question.question).trim();
  if (!text) return null;

  if (!Object.prototype.hasOwnProperty.call(question, 'answer')) return null;

  const instruction = asText(question.instruction).trim();
  const highlight = normalizeHighlight(question.highlight);

  const options = Array.isArray(question.options)
    ? question.options
        .map((option) => asText(option))
        .filter((option) => option !== '')
    : undefined;

  if (!hasValidAnswer(question, type, options)) return null;

  return {
    id: asText(question.id).trim() || `t${testNumber}-${index + 1}`,
    type,
    question: text,
    instruction: instruction || undefined,
    highlight: highlight.length > 0 ? highlight : undefined,
    options,
    answer: question.answer,
  };
}

function loadWords() {
  const lessons = [];
  const errors = [];

  Object.keys(WORD_FILES)
    .sort()
    .forEach((path) => {
      const fileName = fileNameOf(path);

      try {
        const { data } = readJson(WORD_FILES, path);

        if (!data || typeof data !== 'object' || Array.isArray(data)) {
          throw new Error('Ожидался объект с полем "words"');
        }
        if (!Array.isArray(data.words)) {
          throw new Error('Поле "words" должно быть массивом');
        }

        const lessonNumber = resolveNumber(data.lesson, fileName);
        const words = data.words
          .map((word, index) => normalizeWord(word, lessonNumber, index))
          .filter(Boolean);
        const skipped = data.words.length - words.length;

        lessons.push({
          id: fileName,
          fileName,
          lesson: lessonNumber,
          title:
            asText(data.title).trim() || fallbackTitle('Урок', lessonNumber),
          words,
        });

        if (skipped > 0) {
          errors.push({
            fileName,
            level: 'warning',
            message: `Пропущено записей с некорректным форматом: ${skipped}`,
          });
        }
      } catch (error) {
        errors.push({ fileName, level: 'error', message: error.message });
      }
    });

  lessons.sort(
    (a, b) => a.lesson - b.lesson || a.fileName.localeCompare(b.fileName)
  );

  return { lessons, errors };
}

function loadTests() {
  const tests = [];
  const errors = [];

  Object.keys(TEST_FILES)
    .sort()
    .forEach((path) => {
      const fileName = fileNameOf(path);

      try {
        const { data } = readJson(TEST_FILES, path);

        if (!data || typeof data !== 'object' || Array.isArray(data)) {
          throw new Error('Ожидался объект с полем "questions"');
        }
        if (!Array.isArray(data.questions)) {
          throw new Error('Поле "questions" должно быть массивом');
        }

        const testNumber = resolveNumber(data.test, fileName);
        const questions = data.questions
          .map((question, index) => normalizeQuestion(question, testNumber, index))
          .filter(Boolean);
        const skipped = data.questions.length - questions.length;

        tests.push({
          id: fileName,
          fileName,
          test: testNumber,
          title: asText(data.title).trim() || fallbackTitle('Тест', testNumber),
          questions,
        });

        if (skipped > 0) {
          errors.push({
            fileName,
            level: 'warning',
            message: `Пропущено вопросов с некорректным форматом: ${skipped}`,
          });
        }
      } catch (error) {
        errors.push({ fileName, level: 'error', message: error.message });
      }
    });

  tests.sort(
    (a, b) => a.test - b.test || a.fileName.localeCompare(b.fileName)
  );

  return { tests, errors };
}

export function loadData() {
  const words = loadWords();
  const tests = loadTests();

  return {
    lessons: words.lessons,
    tests: tests.tests,
    errors: [...words.errors, ...tests.errors],
  };
}
