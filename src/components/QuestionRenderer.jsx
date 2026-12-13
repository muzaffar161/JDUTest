import ChoiceQuestion from './questions/ChoiceQuestion.jsx';
import TrueFalseQuestion from './questions/TrueFalseQuestion.jsx';
import InputQuestion from './questions/InputQuestion.jsx';

const QUESTION_COMPONENTS = {
  choice: ChoiceQuestion,
  truefalse: TrueFalseQuestion,
  input: InputQuestion,
};

export function registerQuestionType(type, Component) {
  QUESTION_COMPONENTS[type] = Component;
}

export default function QuestionRenderer({
  question,
  disabled,
  feedback,
  onAnswer,
}) {
  const Component = QUESTION_COMPONENTS[question.type];

  if (!Component) {
    return (
      <div className="unsupported">
        <p>
          Тип вопроса «{question.type}» пока не поддерживается. Добавьте
          компонент для него в <code>src/components/questions</code>.
        </p>
        <button
          type="button"
          className="btn"
          disabled={disabled}
          onClick={() => onAnswer(null)}
        >
          Пропустить вопрос
        </button>
      </div>
    );
  }

  return (
    <Component
      question={question}
      disabled={disabled}
      feedback={feedback}
      onAnswer={onAnswer}
    />
  );
}
