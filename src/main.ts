import './style.css';
import { AppController } from './app/controller';

const root = document.querySelector<HTMLElement>('#app');

if (!root) {
  throw new Error('Корневой контейнер приложения не найден.');
}

void AppController.bootstrap(root);
