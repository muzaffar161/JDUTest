export function normalizeText(value) {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

export function checkAnswer(question, given) {
  if (!question) return false;

  const { type, answer } = question;

  if (type === 'truefalse') {
    return Boolean(given) === Boolean(answer);
  }

  if (type === 'input') {
    const accepted = Array.isArray(answer) ? answer : [answer];
    const value = normalizeText(given);
    if (!value) return false;
    return accepted.some((item) => normalizeText(item) === value);
  }

  if (Array.isArray(answer)) {
    const value = normalizeText(given);
    return answer.some((item) => normalizeText(item) === value);
  }

  return normalizeText(given) === normalizeText(answer);
}

export function formatAnswer(value) {
  if (typeof value === 'boolean') return value ? 'Верно' : 'Неверно';
  if (Array.isArray(value)) return value.join(' / ');
  return String(value ?? '');
}
