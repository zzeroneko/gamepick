import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router';
import Layout from './components/Layout';
import ArticleDetail from './pages/ArticleDetail';
import Deals from './pages/Deals';
import GameDetail from './pages/GameDetail';
import Games from './pages/Games';
import Home from './pages/Home';
import News from './pages/News';
import NoticeDetail from './pages/NoticeDetail';
import NotFound from './pages/NotFound';
import Releases from './pages/Releases';
import './styles/global.css';

// 문서 페이지는 소스 코드를 담고 있어 무거우므로 열 때 따로 받는다
const Docs = lazy(() => import('./pages/Docs'));

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="games" element={<Games />} />
          <Route path="games/:id" element={<GameDetail />} />
          <Route path="deals" element={<Deals />} />
          <Route path="releases" element={<Releases />} />
          <Route path="news" element={<News />} />
          <Route path="news/:id" element={<ArticleDetail />} />
          <Route path="news/notice/:appid/:gid" element={<NoticeDetail />} />
          <Route
            path="docs"
            element={
              <Suspense fallback={null}>
                <Docs />
              </Suspense>
            }
          />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);
