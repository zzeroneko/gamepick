import { Children, useEffect, useRef, useState } from 'react';
import Icon from './Icons';

// 옆으로 넘기는 한 줄 목록. 손가락으로 밀거나 ‹ › 버튼으로 넘긴다.
export default function Shelf({ label, children }) {
  const listRef = useRef(null);
  const [edge, setEdge] = useState({ start: true, end: false });

  const update = () => {
    const el = listRef.current;
    setEdge({
      start: el.scrollLeft <= 4,
      end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4,
    });
  };

  useEffect(() => {
    update();
    const observer = new ResizeObserver(update);
    observer.observe(listRef.current);
    return () => observer.disconnect();
  }, []);

  // 보이는 너비의 80%만큼 넘겨서 끝에 걸친 카드가 다음 화면에 다시 보이게 한다
  const scrollByPage = (direction) => {
    const el = listRef.current;
    el.scrollBy({ left: direction * el.clientWidth * 0.8 });
  };

  return (
    <div className="shelf-wrap">
      <ul className="shelf" ref={listRef} onScroll={update}>
        {Children.map(children, (child) => (
          <li>{child}</li>
        ))}
      </ul>
      <button
        type="button"
        className="shelf-nav shelf-prev"
        onClick={() => scrollByPage(-1)}
        disabled={edge.start}
        aria-label={`${label} 이전`}
      >
        <Icon name="prev" />
      </button>
      <button
        type="button"
        className="shelf-nav shelf-next"
        onClick={() => scrollByPage(1)}
        disabled={edge.end}
        aria-label={`${label} 다음`}
      >
        <Icon name="next" />
      </button>
    </div>
  );
}
