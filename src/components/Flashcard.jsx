import { useEffect, useRef, useState } from 'react';

const SWIPE_THRESHOLD = 64;
const LEAVE_DURATION = 240;
const SWIPE_OUT_DISTANCE = 640;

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

function SwipeBadges() {
  return (
    <>
      <span className="swipe-badge swipe-badge--good">✓ Знаю</span>
      <span className="swipe-badge swipe-badge--bad">✕ Повторить</span>
    </>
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
  const animating = useRef(false);
  const leaveTimer = useRef(null);
  const resetFrame = useRef(null);

  const [dragX, setDragX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [leaving, setLeaving] = useState(null);
  const [resetting, setResetting] = useState(false);

  useEffect(
    () => () => {
      if (leaveTimer.current) clearTimeout(leaveTimer.current);
      if (resetFrame.current) cancelAnimationFrame(resetFrame.current);
    },
    []
  );

  const handleKeyDown = (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      onFlip();
    }
  };

  const commitSwipe = (directionName) => {
    if (!onSwipe) return;

    animating.current = true;
    setLeaving(directionName);
    setDragX(
      directionName === 'good' ? SWIPE_OUT_DISTANCE : -SWIPE_OUT_DISTANCE
    );

    leaveTimer.current = setTimeout(() => {
      leaveTimer.current = null;
      onSwipe(directionName === 'good' ? 'known' : 'unknown');
      setResetting(true);
      setLeaving(null);
      setDragX(0);

      resetFrame.current = requestAnimationFrame(() => {
        resetFrame.current = requestAnimationFrame(() => {
          resetFrame.current = null;
          setResetting(false);
          animating.current = false;
        });
      });
    }, LEAVE_DURATION);
  };

  const handleTouchStart = (event) => {
    if (!onSwipe || event.touches.length !== 1 || animating.current) return;

    const touch = event.touches[0];
    touchStart.current = { x: touch.clientX, y: touch.clientY };
    swiped.current = false;
    setIsDragging(true);
    setLeaving(null);
    setDragX(0);
  };

  const handleTouchMove = (event) => {
    if (
      !touchStart.current ||
      animating.current ||
      event.touches.length !== 1
    ) {
      return;
    }

    const touch = event.touches[0];
    const dx = touch.clientX - touchStart.current.x;
    const dy = touch.clientY - touchStart.current.y;

    if (Math.abs(dx) > Math.abs(dy)) {
      setDragX(dx);
    }
  };

  const handleTouchEnd = (event) => {
    const touch = event.changedTouches[0];

    if (!touchStart.current || !touch || animating.current) {
      touchStart.current = null;
      setIsDragging(false);
      setDragX(0);
      return;
    }

    const dx = touch.clientX - touchStart.current.x;
    const dy = touch.clientY - touchStart.current.y;

    touchStart.current = null;
    setIsDragging(false);

    if (Math.abs(dx) >= SWIPE_THRESHOLD && Math.abs(dx) > Math.abs(dy)) {
      swiped.current = true;
      commitSwipe(dx > 0 ? 'good' : 'bad');
    } else {
      setDragX(0);
    }
  };

  const handleTouchCancel = () => {
    touchStart.current = null;
    setIsDragging(false);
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
    leaving || (dragX > 0 ? 'good' : dragX < 0 ? 'bad' : '');
  const classNames = [
    'flashcard',
    flipped ? 'is-flipped' : '',
    isDragging ? 'is-dragging' : '',
    leaving ? 'is-leaving' : '',
    resetting ? 'is-resetting' : '',
    swipeState === 'good' ? 'is-swipe-good' : '',
    swipeState === 'bad' ? 'is-swipe-bad' : '',
  ]
    .filter(Boolean)
    .join(' ');

  let dragStyle;

  if (leaving) {
    const sign = leaving === 'good' ? 1 : -1;
    dragStyle = {
      transform: `translateX(${sign * 120}vw) rotate(${sign * 16}deg)`,
      '--swipe-progress': 1,
    };
  } else if (dragX !== 0) {
    dragStyle = {
      transform: `translateX(${dragX * 0.35}px) rotate(${dragX * 0.012}deg)`,
      '--swipe-progress': Math.min(Math.abs(dragX) / SWIPE_THRESHOLD, 1),
    };
  }

  return (
    <div
      className={classNames}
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
          <SwipeBadges />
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
          <SwipeBadges />
        </div>
      </div>
    </div>
  );
}
