import { formatDate } from '../lib/format';

export function Loading({ label = '불러오는 중', rows = 4, variant = 'cards' }) {
  return (
    <div className={`skeleton-grid skeleton-${variant}`} role="status" aria-live="polite">
      <span className="sr-only">{label}…</span>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="skeleton" aria-hidden="true" />
      ))}
    </div>
  );
}

export function ErrorBox({ onRetry, message = '데이터를 불러오지 못했습니다.' }) {
  return (
    <div className="error-box" role="alert">
      <p>{message} 잠시 뒤 다시 시도해 주세요.</p>
      {onRetry && (
        <button type="button" className="btn" onClick={onRetry}>
          다시 시도
        </button>
      )}
    </div>
  );
}

// API 대신 저장된 데이터를 보여 줄 때 붙는 안내
export function OfflineNote({ savedAt }) {
  return (
    <p className="offline-note" role="note">
      지금은 실시간 정보를 받을 수 없어 {savedAt ? formatDate(savedAt) : '이전'}에 저장한 정보를
      보여 줍니다.
    </p>
  );
}

export function Empty({ children }) {
  return <p className="empty">{children}</p>;
}
