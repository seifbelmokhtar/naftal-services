import { createNaftalApp } from '../server';

// Configure serverless timeout directly in code (avoids vercel.json unmatched-function-pattern errors)
export const config = {
  maxDuration: 30,
};

// Cache the Express app instance across warm serverless invocations
process.env.NAFTAL_NO_LISTEN = '1';

const { app } = createNaftalApp();

export default app;
