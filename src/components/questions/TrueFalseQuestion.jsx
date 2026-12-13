export default function TrueFalseQuestion({
  question,
  disabled,
  feedback,
  onAnswer,
}) {
  const given = feedback?.given;
  const correct = Boolean(question.answer);

  const buildClass = (value) => {
    const classes = ['option', 'option-tf'];
    if (feedback) {
      if (value === correct) classes.push('option-correct');
      else if (value === given) classes.push('option-wrong');
    }
    return classes.join(' ');
  };

  return (
    <div className="options options-tf">
      <button
        type="button"
        className={buildClass(true)}
        disabled={disabled}
        onClick={() => onAnswer(true)}
      >
        <span className="option-key" aria-hidden="true">
          ✓
        </span>
        <span>Верно</span>
      </button>
      <button
        type="button"
        className={buildClass(false)}
        disabled={disabled}
        onClick={() => onAnswer(false)}
      >
        <span className="option-key" aria-hidden="true">
          ✕
        </span>
        <span>Неверно</span>
      </button>
    </div>
  );
}
