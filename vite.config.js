import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// 개발 서버에서도 /api/* 를 Vercel 함수처럼 돌린다
function localApi() {
  return {
    name: 'local-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        // /api/steam?type=... 같은 함수 호출만 받는다 (/api/_lib/*.js 나 ?raw 소스 요청은 그대로 넘김)
        const match = req.url?.match(/^\/api\/([a-z][\w-]*)(?:\?|$)/);
        if (!match) return next();
        try {
          const mod = await server.ssrLoadModule(`/api/${match[1]}.js`);
          const response = await mod.GET(new Request(`http://localhost${req.url}`));
          res.statusCode = response.status;
          response.headers.forEach((value, key) => res.setHeader(key, value));
          res.end(Buffer.from(await response.arrayBuffer()));
        } catch (err) {
          res.statusCode = 500;
          res.end(JSON.stringify({ error: err.message }));
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), localApi()],
});
