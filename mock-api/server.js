// @ts-check
// Local mock API server: `npm run start:api` -> http://localhost:3001/api
const { createApp } = require('./app');

const port = Number(process.env.PORT ?? 3001);

createApp({ logger: true }).listen(port, () => {
  console.log(`Mock API listening on http://localhost:${port}/api`);
});
