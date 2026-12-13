function BackRow({ label, value, japanese = false }) {
  if (!value) return null;

  return (
    <div className="card-row">
      <span className="card-label">{label}</span>
      <span className={`card-value${japanese ? ' card-value--ja' : ''}`}>
        {value}
      </span>
    </div>
  );
}

export default function Flashcard({ word, direction, flipped, onFlip }) {
  const japaneseFirst = direction === 'ja-ru';
  const front = japaneseFirst ? word.japanese : word.translation;

  const handleKeyDown = (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      onFlip();
    }
  };

  return (
    <div
      className={`flashcard${flipped ? ' is-flipped' : ''}`}
      role="button"
      tabIndex={0}
      aria-label="Перевернуть карточку"
      onClick={onFlip}
      onKeyDown={handleKeyDown}
    >
      <div className="flashcard-inner">
        <div className="flashcard-face flashcard-front">
          <span className="card-lesson">{word.lessonTitle}</span>
          <span
            className={`card-main ${
              japaneseFirst ? 'card-main--ja' : 'card-main--ru'
            }`}
          >
            {front}
          </span>
          <span className="card-hint">Нажмите или пробел, чтобы перевернуть</span>
        </div>

        <div className="flashcard-face flashcard-back">
          <span className="card-lesson">{word.lessonTitle}</span>
          <div className="card-rows">
            {japaneseFirst ? (
              <>
                <BackRow label="Кана" value={word.kana} />
                <BackRow label="Ромадзи" value={word.romaji} />
                <BackRow label="Перевод" value={word.translation} />
              </>
            ) : (
              <>
                <BackRow label="Японский" value={word.japanese} japanese />
                <BackRow label="Кана" value={word.kana} />
                <BackRow label="Ромадзи" value={word.romaji} />
              </>
            )}
          </div>
          <span className="card-hint">Нажмите или пробел, чтобы вернуться</span>
        </div>
      </div>
    </div>
  );
}
