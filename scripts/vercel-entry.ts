import { createNaftalApp } from '../server';

// Cache the Express app instance across warm serverless invocations
process.env.NAFTAL_NO_LISTEN = '1';

const { app } = createNaftalApp();

export default app;
