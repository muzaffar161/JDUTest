import { useRef, useState } from 'react';

const SWIPE_THRESHOLD = 64;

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

export default function Flashcard({
  word,
  direction,
  flipped,
  onFlip,
  onSwipe,
}) {
  const japaneseFirst = direction === 'ja-ru';
  const front = japaneseFirst ? word.japanese : word.translation;

  const touchStart = useRef(null);
  const swiped = useRef(false);
  const [dragX, setDragX] = useState(0);

  const handleKeyDown = (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      onFlip();
    }
  };

  const handleTouchStart = (event) => {
    if (!onSwipe || event.touches.length !== 1) return;

    const touch = event.touches[0];
    touchStart.current = { x: touch.clientX, y: touch.clientY };
    swiped.current = false;
    setDragX(0);
  };

  const handleTouchMove = (event) => {
    if (!touchStart.current || event.touches.length !== 1) return;

    const touch = event.touches[0];
    const dx = touch.clientX - touchStart.current.x;
    const dy = touch.clientY - touchStart.current.y;

    if (Math.abs(dx) > Math.abs(dy)) {
      setDragX(dx);
    }
  };

  const handleTouchEnd = (event) => {
    const touch = event.changedTouches[0];

    if (!touchStart.current || !touch) {
      touchStart.current = null;
      setDragX(0);
      return;
    }

    const dx = touch.clientX - touchStart.current.x;
    const dy = touch.clientY - touchStart.current.y;

    touchStart.current = null;
    setDragX(0);

    if (Math.abs(dx) >= SWIPE_THRESHOLD && Math.abs(dx) > Math.abs(dy)) {
      swiped.current = true;
      onSwipe(dx > 0 ? 'known' : 'unknown');
    }
  };

  const handleTouchCancel = () => {
    touchStart.current = null;
    setDragX(0);
  };

  const handleClick = () => {
    if (swiped.current) {
      swiped.current = false;
      return;
    }
    onFlip();
  };

  const swipeState =
    dragX > 0 ? ' is-swipe-good' : dragX < 0 ? ' is-swipe-bad' : '';
  const dragStyle =
    dragX !== 0
      ? {
          transform: `translateX(${dragX * 0.35}px) rotate(${
            dragX * 0.012
          }deg)`,
        }
      : undefined;

  return (
    <div
      className={`flashcard${flipped ? ' is-flipped' : ''}${
        dragX !== 0 ? ' is-dragging' : ''
      }${swipeState}`}
      style={dragStyle}
      role="button"
      tabIndex={0}
      aria-label="Перевернуть карточку"
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchCancel}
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
