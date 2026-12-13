export default function ErrorList({ errors }) {
  if (!errors || errors.length === 0) return null;

  return (
    <section className="error-list" aria-live="polite">
      <h2 className="error-list-title">Проверьте файлы данных</h2>
      <ul>
        {errors.map((error, index) => (
          <li
            key={`${error.fileName}-${index}`}
            className={`error-item error-item--${error.level || 'error'}`}
          >
            <code>{error.fileName}</code>
            <span>{error.message}</span>
          </li>
        ))}
      </ul>
      <p className="error-list-hint">
        Файл пропущен или загружен частично. Исправьте JSON и перезагрузите
        страницу — остальные данные продолжат работать.
      </p>
    </section>
  );
}
