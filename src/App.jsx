import { useMemo, useState } from 'react';
import { loadData } from './utils/loadData.js';
import ErrorList from './components/ErrorList.jsx';
import HomePage from './pages/HomePage.jsx';
import WordsPage from './pages/WordsPage.jsx';
import TestsPage from './pages/TestsPage.jsx';

const NAV_ITEMS = [
  { id: 'home', label: 'Главная' },
  { id: 'words', label: 'Слова' },
  { id: 'tests', label: 'Тесты' },
];

export default function App() {
  const { lessons, tests, errors } = useMemo(() => loadData(), []);
  const [page, setPage] = useState('home');

  return (
    <div className="app-shell">
      <header className="topbar">
        <button type="button" className="brand" onClick={() => setPage('home')}>
          <span className="brand-mark" aria-hidden="true">
            言
          </span>
          <span className="brand-text">
            <span className="brand-title">Котоба</span>
            <span className="brand-subtitle">японские слова</span>
          </span>
        </button>

        <nav className="nav" aria-label="Разделы">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`nav-link${page === item.id ? ' is-active' : ''}`}
              aria-current={page === item.id ? 'page' : undefined}
              onClick={() => setPage(item.id)}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </header>

      <main className="page">
        <ErrorList errors={errors} />

        {page === 'home' && (
          <HomePage lessons={lessons} tests={tests} onNavigate={setPage} />
        )}
        {page === 'words' && <WordsPage lessons={lessons} />}
        {page === 'tests' && <TestsPage tests={tests} />}
      </main>

      <footer className="footer">
        <span>Котоба · тренажёр японских слов</span>
        <span>Данные берутся из JSON в src/assets</span>
      </footer>
    </div>
  );
}
