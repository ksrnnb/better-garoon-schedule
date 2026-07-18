import { init as initDialogEnhancer } from './content/dialog/controller';

function bootstrap(): void {
  initDialogEnhancer();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
} else {
  bootstrap();
}
