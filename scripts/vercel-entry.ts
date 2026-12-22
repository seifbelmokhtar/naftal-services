import { createNaftalApp } from '../server';

// Configure serverless timeout directly in code
export const config = {
  maxDuration: 30,
};

process.env.NAFTAL_NO_LISTEN = '1';

const { app } = createNaftalApp();

export default function handler(req: any, res: any) {
  // Restore exact original route & query string when Vercel Build Output routes via __vpath
  if (typeof req.url === 'string' && req.url.includes('__vpath=')) {
    const parsed = new URL(req.url, 'http://localhost');
    const vpath = parsed.searchParams.get('__vpath');
    if (vpath && vpath.startsWith('/')) {
      parsed.searchParams.delete('__vpath');
      const qs = parsed.searchParams.toString();
      req.url = qs ? `${vpath}?${qs}` : vpath;
      req.originalUrl = req.url;
    }
  }
  return app(req, res);
}
