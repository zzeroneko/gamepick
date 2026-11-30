import { useEffect, useRef } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';

const MENU = [
  { to: '/', label: '홈', end: true },
  { to: '/games', label: '게임' },
  { to: '/deals', label: '할인' },
  { to: '/releases', label: '신작·인기' },
  { to: '/news', label: '소식' },
];

export default function Layout() {
  const { pathname } = useLocation();
  const mainRef = useRef(null);
  const firstRender = useRef(true);

  // 페이지를 옮기면 맨 위로 올리고, 키보드 초점을 본문 처음으로 옮긴다
  useEffect(() => {
    window.scrollTo(0, 0);
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    mainRef.current?.focus({ preventScroll: true });
  }, [pathname]);

  return (
    <>
      <a className="skip-link" href="#main">
        본문으로 건너뛰기
      </a>
      <header className="site-header">
        <div className="container header-inner">
          <Link to="/" className="logo" aria-label="GamePick 홈">
            <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true">
              <rect width="32" height="32" rx="8" fill="currentColor" />
              <path
                d="M16 7a7 7 0 0 0-7 7c0 5 7 11 7 11s7-6 7-11a7 7 0 0 0-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z"
                fill="var(--bg)"
              />
            </svg>
            <span>
              Game<b>Pick</b>
            </span>
          </Link>
          <nav aria-label="주 메뉴">
            <ul className="menu">
              {MENU.map((item) => (
                <li key={item.to}>
                  <NavLink to={item.to} end={item.end}>
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>

      <main id="main" className="container" tabIndex={-1} ref={mainRef}>
        <Outlet />
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <p>
            가격·신작·공지는 <a href="https://store.steampowered.com/">Steam</a>, 할인 목록은{' '}
            <a href="https://www.cheapshark.com/">CheapShark</a>, 게임 뉴스는{' '}
            <a href="https://www.gamemeca.com/">게임메카</a>에서 가져옵니다. 게임 이미지와 기사의
            저작권은 각 게임사와 언론사에 있습니다.
          </p>
          <p>
            <Link to="/docs">프로젝트 문서</Link> · © 2026 GamePick
          </p>
        </div>
      </footer>
    </>
  );
}
