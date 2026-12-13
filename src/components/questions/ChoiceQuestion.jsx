export default function ChoiceQuestion({
  question,
  disabled,
  feedback,
  onAnswer,
}) {
  const options = Array.isArray(question.options) ? question.options : [];
  const answer = question.answer;
  const given = feedback?.given;

  return (
    <div className="options">
      {options.map((option, index) => {
        const isCorrectOption = Array.isArray(answer)
          ? answer.includes(option)
          : option === answer;
        const isPicked = given === option;

        const classes = ['option'];
        if (feedback) {
          if (isCorrectOption) classes.push('option-correct');
          else if (isPicked) classes.push('option-wrong');
        }

        return (
          <button
            key={`${option}-${index}`}
            type="button"
            className={classes.join(' ')}
            disabled={disabled}
            onClick={() => onAnswer(option)}
          >
            <span className="option-key" aria-hidden="true">
              {String.fromCharCode(65 + index)}
            </span>
            <span>{option}</span>
          </button>
        );
      })}
    </div>
  );
}
