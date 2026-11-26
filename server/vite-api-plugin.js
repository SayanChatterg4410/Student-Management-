import app from './app.js';
import { startAlertScheduler } from './notifications.js';

export function apiPlugin() {
  return {
    name: 'aura-api-plugin',
    configureServer(server) {
      server.middlewares.use(app);
      startAlertScheduler();
    }
  };
}
