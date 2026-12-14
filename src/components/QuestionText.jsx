const SYNONYM_MARKER = '意味が最も近い';
const USAGE_MARKER = 'の使い方として';
const TARGET_IN_BRACKETS = /【(?!問題)([^】]+)】/;
const BLANK_MARKER = /［\s*\d+(?:\s*-\s*[a-zA-Z])?\s*］|\[\s*\d+(?:\s*-\s*[a-zA-Z])?\s*\]|（\s*）|\(\s*\)/g;

function findTarget(text) {
  if (text.includes(SYNONYM_MARKER) || text.includes(USAGE_MARKER)) {
    const quoted = text.match(/「[^」]+」/);
    if (quoted) {
      return {
        start: quoted.index,
        end: quoted.index + quoted[0].length,
        value: quoted[0],
      };
    }
  }

  if (text.includes(SYNONYM_MARKER)) {
    const bracketed = text.match(TARGET_IN_BRACKETS);
    if (bracketed) {
      return {
        start: bracketed.index + 1,
        end: bracketed.index + bracketed[0].length - 1,
        value: bracketed[1],
      };
    }
  }

  if (text.includes(USAGE_MARKER)) {
    const lastLine = text.split('\n').pop().trim();
    const start = lastLine ? text.lastIndexOf(lastLine) : -1;
    if (start !== -1 && lastLine !== text.trim()) {
      return { start, end: start + lastLine.length, value: lastLine };
    }
  }

  const bracketed = text.match(TARGET_IN_BRACKETS);
  if (bracketed) {
    return {
      start: bracketed.index + 1,
      end: bracketed.index + bracketed[0].length - 1,
      value: bracketed[1],
    };
  }

  return null;
}

function findBlankRanges(text) {
  const ranges = [];
  const pattern = new RegExp(BLANK_MARKER);
  let match;

  while ((match = pattern.exec(text)) !== null) {
    ranges.push({
      start: match.index,
      end: match.index + match[0].length,
      value: match[0],
      kind: 'blank',
    });
  }

  return ranges;
}

function findTermRanges(text, terms) {
  const ranges = [];

  terms.forEach((term) => {
    if (!term) return;
    let index = text.indexOf(term);

    while (index !== -1) {
      ranges.push({
        start: index,
        end: index + term.length,
        value: term,
        kind: 'target',
      });
      index = text.indexOf(term, index + term.length);
    }
  });

  return ranges;
}

const RANGE_PRIORITY = { target: 0, blank: 1 };

function mergeRanges(ranges) {
  const sorted = [...ranges].sort(
    (a, b) =>
      a.start - b.start ||
      RANGE_PRIORITY[a.kind] - RANGE_PRIORITY[b.kind] ||
      b.end - a.end
  );
  const result = [];
  let lastEnd = -1;

  sorted.forEach((range) => {
    if (range.start < lastEnd) return;
    result.push(range);
    lastEnd = range.end;
  });

  return result;
}

function renderRanges(text, ranges) {
  const nodes = [];
  let cursor = 0;

  ranges.forEach((range, index) => {
    if (range.start > cursor) nodes.push(text.slice(cursor, range.start));
    nodes.push(
      <mark
        key={`${range.kind}-${range.start}-${index}`}
        className={range.kind === 'blank' ? 'blank-marker' : 'target-word'}
      >
        {range.value}
      </mark>
    );
    cursor = range.end;
  });

  if (cursor < text.length) nodes.push(text.slice(cursor));

  return nodes;
}

export function highlightQuestionTarget(text) {
  if (typeof text !== 'string' || text === '') return text;

  const ranges = [];
  const target = findTarget(text);
  if (target) ranges.push({ ...target, kind: 'target' });
  ranges.push(...findBlankRanges(text));

  const merged = mergeRanges(ranges);
  return merged.length > 0 ? renderRanges(text, merged) : text;
}

export default function QuestionText({
  text,
  instruction,
  highlight,
  className = 'question-text',
}) {
  if (typeof text !== 'string') return null;

  const terms = Array.isArray(highlight)
    ? highlight.filter(Boolean)
    : highlight
    ? [highlight]
    : [];

  const ranges = [];

  if (terms.length > 0) {
    ranges.push(...findTermRanges(text, terms));
  } else {
    const target = findTarget(text);
    if (target) {
      ranges.push({ ...target, kind: 'target' });
    } else if (instruction && instruction.includes(USAGE_MARKER)) {
      ranges.push({ start: 0, end: text.length, value: text, kind: 'target' });
    }
  }

  ranges.push(...findBlankRanges(text));

  const merged = mergeRanges(ranges);
  const content = merged.length > 0 ? renderRanges(text, merged) : text;

  return (
    <>
      {instruction ? (
        <p className="question-instruction">{instruction}</p>
      ) : null}
      <p className={className}>{content}</p>
    </>
  );
}
