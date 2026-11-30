import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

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

export default defineConfig(({ mode }) => {
  // .env.local 의 GEMINI_API_KEY 를 개발용 /api 함수에서 읽을 수 있게 한다 (브라우저로는 보내지 않음)
  const env = loadEnv(mode, process.cwd(), 'GEMINI_');
  Object.assign(process.env, env);
  return { plugins: [react(), localApi()] };
});
