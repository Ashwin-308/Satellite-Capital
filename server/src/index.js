import { createApp } from './app.js';
import { config } from './config.js';

const { app } = await createApp(config);
app.listen(config.port, () => {
  console.log(`satcap-able API running on http://localhost:${config.port}`);
  if (!config.databaseUrl) console.log('Using the in-memory database. Data resets when the server restarts.');
});
