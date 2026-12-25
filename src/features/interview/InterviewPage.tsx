import { memo, useCallback, useDeferredValue, useMemo, useState } from 'react';
import { CATEGORIES, QUESTIONS, type Level, type Question } from '../../data/questions';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { Badge, Card, PageHeader, type BadgeTone } from '../../components/ui/Primitives';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';

const LEVEL_TONE: Record<Level, BadgeTone> = { Core: 'ok', Advanced: 'warn', Expert: 'danger' };

function Answer({ q }: { q: Question }) {
  return (
    <div className="answer">
      <p>{q.a}</p>
      {q.points && (
        <ul>
          {q.points.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      )}
      {q.code && (
        <pre>
          <code>{q.code}</code>
        </pre>
      )}
    </div>
  );
}

const QuestionItem = memo(function QuestionItem({
  q,
  revised,
  onToggle,
}: {
  q: Question;
  revised: boolean;
  onToggle: (id: string) => void;
}) {
  return (
    <details className={`qa ${revised ? 'revised' : ''}`}>
      <summary>
        <span className="qa-q">{q.q}</span>
        <span className="qa-meta">
          <Badge tone="info">{q.category}</Badge>
          <Badge tone={LEVEL_TONE[q.level]}>{q.level}</Badge>
        </span>
      </summary>
      <Answer q={q} />
      <label className="switch">
        <input type="checkbox" checked={revised} onChange={() => onToggle(q.id)} /> Revised — I can explain this confidently
      </label>
    </details>
  );
});

export default function InterviewPage() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string>('All');
  const [level, setLevel] = useState<Level | 'All'>('All');
  const [hideRevised, setHideRevised] = useState(false);
  const [revisedIds, setRevisedIds] = useLocalStorage<string[]>('revised-questions', []);
  const [mock, setMock] = useState<{ q: Question; reveal: boolean } | null>(null);
  const deferredSearch = useDeferredValue(search);

  const revised = useMemo(() => new Set(revisedIds), [revisedIds]);

  const toggle = useCallback(
    (id: string) => setRevisedIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id])),
    [setRevisedIds],
  );

  const filtered = useMemo(() => {
    const s = deferredSearch.trim().toLowerCase();
    return QUESTIONS.filter(
      (q) =>
        (category === 'All' || q.category === category) &&
        (level === 'All' || q.level === level) &&
        (!hideRevised || !revised.has(q.id)) &&
        (!s || q.q.toLowerCase().includes(s) || q.a.toLowerCase().includes(s)),
    );
  }, [deferredSearch, category, level, hideRevised, revised]);

  const progress = Math.round((revised.size / QUESTIONS.length) * 100);

  const randomQuestion = () => {
    const pool = filtered.length ? filtered : QUESTIONS;
    setMock({ q: pool[Math.floor(Math.random() * pool.length)], reveal: false });
  };

  return (
    <div className="page">
      <PageHeader
        title="🎯 Interview Q&A Bank"
        subtitle={`${QUESTIONS.length} questions tailored to a 6.4-year React/TypeScript resume. Answer out loud first, then open the model answer.`}
      />

      <Card>
        <div className="progress-row">
          <div className="progress" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label="Revision progress">
            <div className="progress-fill" style={{ width: `${progress}%` }} />
          </div>
          <span>
            {revised.size}/{QUESTIONS.length} revised ({progress}%)
          </span>
        </div>

        <div className="toolbar">
          <input type="search" placeholder="Search questions & answers…" aria-label="Search questions" value={search} onChange={(e) => setSearch(e.target.value)} />
          <select aria-label="Level" value={level} onChange={(e) => setLevel(e.target.value as Level | 'All')}>
            <option value="All">All levels</option>
            <option>Core</option>
            <option>Advanced</option>
            <option>Expert</option>
          </select>
          <label className="switch">
            <input type="checkbox" checked={hideRevised} onChange={(e) => setHideRevised(e.target.checked)} /> Hide revised
          </label>
          <Button onClick={randomQuestion}>🎲 Mock interview question</Button>
          {revised.size > 0 && (
            <Button variant="ghost" onClick={() => setRevisedIds([])}>
              Reset progress
            </Button>
          )}
        </div>

        <div className="chips" role="group" aria-label="Category">
          {['All', ...CATEGORIES].map((c) => (
            <button key={c} type="button" className={`chip ${category === c ? 'chip-active' : ''}`} aria-pressed={category === c} onClick={() => setCategory(c)}>
              {c} <small>({c === 'All' ? QUESTIONS.length : QUESTIONS.filter((q) => q.category === c).length})</small>
            </button>
          ))}
        </div>
      </Card>

      <p className="muted" aria-live="polite">
        Showing {filtered.length} question{filtered.length === 1 ? '' : 's'}
      </p>
      <div className="qa-list">
        {filtered.map((q) => (
          <QuestionItem key={q.id} q={q} revised={revised.has(q.id)} onToggle={toggle} />
        ))}
      </div>

      <Modal open={!!mock} onClose={() => setMock(null)} title="Mock interview">
        {mock && (
          <>
            <p className="mock-q">{mock.q.q}</p>
            <p className="muted small">Answer aloud for ~90 seconds, then reveal.</p>
            {mock.reveal ? <Answer q={mock.q} /> : null}
            <div className="row">
              {!mock.reveal && <Button onClick={() => setMock({ ...mock, reveal: true })}>Reveal answer</Button>}
              <Button variant="secondary" onClick={randomQuestion}>
                Next question
              </Button>
            </div>
          </>
        )}
      </Modal>
    </div>
  );
}
