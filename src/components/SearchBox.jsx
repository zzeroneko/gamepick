import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { searchGames } from '../lib/games';
import Icon from './Icons';

// 머리글의 게임 찾기. 글자를 치면 맞는 게임이 아래에 뜨고, 고르면 그 게임 페이지로 간다.
export default function SearchBox() {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const results = searchGames(query);
  const showList = open && query.trim() !== '';

  useEffect(() => {
    setQuery('');
    setOpen(false);
  }, [pathname, search]);

  const go = (game) => navigate(`/games/${game.id}`);

  // 위아래 방향키로 목록을 오가고 Esc로 닫는다
  const onKeyDown = (e) => {
    if (e.key === 'Escape') {
      setOpen(false);
      return;
    }
    if ((e.key !== 'ArrowDown' && e.key !== 'ArrowUp') || results.length === 0) return;
    e.preventDefault();
    setOpen(true);
    const last = results.length - 1;
    setActive((i) => (e.key === 'ArrowDown' ? (i >= last ? 0 : i + 1) : i <= 0 ? last : i - 1));
  };

  // Enter: 고른 게임이 있으면 그 게임으로, 없으면 게임 목록에서 검색한다
  const onSubmit = (e) => {
    e.preventDefault();
    const text = query.trim();
    if (showList && results[active]) go(results[active]);
    else if (text) navigate(`/games?q=${encodeURIComponent(text)}`);
  };

  return (
    <form
      className="search"
      role="search"
      aria-label="게임 찾기"
      onSubmit={onSubmit}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <Icon name="search" size={20} />
      <input
        type="search"
        role="combobox"
        aria-label="게임 찾기"
        aria-expanded={showList}
        aria-controls="search-list"
        aria-autocomplete="list"
        aria-activedescendant={showList && results[active] ? `search-opt-${results[active].id}` : undefined}
        placeholder="게임 찾기"
        autoComplete="off"
        enterKeyHint="search"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
          setActive(-1);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
      />
      <ul id="search-list" role="listbox" aria-label="찾은 게임" className="search-list" hidden={!showList}>
        {results.map((g, i) => (
          <li
            key={g.id}
            id={`search-opt-${g.id}`}
            role="option"
            aria-selected={i === active}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => go(g)}
          >
            <span>{g.title}</span>
            <small>{g.genre}</small>
          </li>
        ))}
        {results.length === 0 && (
          <li role="option" aria-disabled="true" aria-selected="false" className="search-empty">
            찾는 게임이 없습니다.
          </li>
        )}
      </ul>
      <span className="sr-only" role="status">
        {showList && results.length > 0 ? `게임 ${results.length}개` : ''}
      </span>
    </form>
  );
}
