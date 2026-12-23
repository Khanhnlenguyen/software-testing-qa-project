import { createApp } from './app.mjs';

const port = Number(process.env.PORT || 4181);
const host = process.env.HOST || '127.0.0.1';

const server = createApp();
server.listen(port, host, () => console.log(`Mộc Coffee House http://${host}:${port}`));

for (const signal of ['SIGINT', 'SIGTERM'])
  process.on(signal, () => {
    server.close(() => process.exit(0));
    server.closeAllConnections();
  });
