import { useEffect, useRef } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { useTheme } from '../lib/useTheme';
import Icon from './Icons';
import SearchBox from './SearchBox';

const MENU = [
  { to: '/', label: '홈', icon: 'home', end: true },
  { to: '/games', label: '게임', icon: 'games' },
  { to: '/store', label: '상점', icon: 'store' },
  { to: '/news', label: '소식', icon: 'news' },
];

export default function Layout() {
  const { pathname } = useLocation();
  const mainRef = useRef(null);
  const firstRender = useRef(true);
  const [theme, toggleTheme] = useTheme();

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
            Game<b>Pick</b>
          </Link>
          {/* 좁은 화면에서는 화면 아래에 붙는 탭 막대가 된다 */}
          <nav aria-label="주 메뉴" className="main-nav">
            <ul>
              {MENU.map((item) => (
                <li key={item.to}>
                  <NavLink to={item.to} end={item.end}>
                    <Icon name={item.icon} />
                    <span>{item.label}</span>
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
          <SearchBox />
          <button
            type="button"
            className="icon-btn"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? '밝은 테마로 바꾸기' : '어두운 테마로 바꾸기'}
          >
            <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={20} />
          </button>
        </div>
      </header>

      <main id="main" className="container" tabIndex={-1} ref={mainRef}>
        <Outlet />
      </main>

      <footer className="site-footer">
        <div className="container">
          <p>
            가격·할인·신작·공지는 <a href="https://store.steampowered.com/?l=koreana">Steam</a>, 게임 뉴스는{' '}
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
