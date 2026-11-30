import { Link } from 'react-router';
import { usePageTitle } from '../lib/usePageTitle';

export default function NotFound() {
  usePageTitle('페이지 없음');
  return (
    <div className="not-found">
      <h1>페이지를 찾을 수 없습니다</h1>
      <p>주소가 바뀌었거나 없는 페이지입니다.</p>
      <Link to="/" className="btn btn-primary">
        홈으로
      </Link>
    </div>
  );
}
