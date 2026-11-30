import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router';
import Layout from './components/Layout';
import Deals from './pages/Deals';
import Docs from './pages/Docs';
import GameDetail from './pages/GameDetail';
import Games from './pages/Games';
import Home from './pages/Home';
import News from './pages/News';
import NotFound from './pages/NotFound';
import Releases from './pages/Releases';
import './styles/global.css';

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
          <Route path="docs" element={<Docs />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);
