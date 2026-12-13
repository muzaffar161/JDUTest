import { useEffect, useRef, useState } from 'react';

export default function InputQuestion({
  question,
  disabled,
  feedback,
  onAnswer,
}) {
  const [value, setValue] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    if (!disabled) inputRef.current?.focus();
  }, [disabled]);

  const handleSubmit = (event) => {
    event.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) return;
    onAnswer(trimmed);
  };

  return (
    <form className="input-answer" onSubmit={handleSubmit}>
      <label className="sr-only" htmlFor={`answer-${question.id}`}>
        Ваш ответ
      </label>
      <input
        id={`answer-${question.id}`}
        ref={inputRef}
        type="text"
        value={feedback ? feedback.given ?? '' : value}
        placeholder="Введите ответ"
        autoComplete="off"
        autoCapitalize="off"
        spellCheck="false"
        disabled={disabled}
        onChange={(event) => setValue(event.target.value)}
      />
      <button
        type="submit"
        className="btn btn-primary"
        disabled={disabled || !value.trim()}
      >
        Ответить
      </button>
    </form>
  );
}
