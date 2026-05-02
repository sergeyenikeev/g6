import { logger } from '../logging/logger';
import type { SdkAdapter } from '../sdk/yandexSdk';
import type { StorageService } from '../storage/storage';
import { AdPolicy, type AdEvent } from './adPolicy';

export class AdsService {
  constructor(
    private readonly sdk: SdkAdapter,
    private readonly storage: StorageService,
    private readonly policy = new AdPolicy(),
    private readonly onPauseAudio: () => void,
    private readonly onResumeAudio: () => void,
  ) {}

  async maybeShow(event: AdEvent): Promise<boolean> {
    const save = this.storage.snapshot;
    if (!this.policy.canShow(event, save)) return false;
    logger.info('ads', 'showFullscreenAdv request', { event });
    return new Promise((resolve) => {
      this.sdk.gameplayStop();
      this.onPauseAudio();
      this.sdk.showFullscreenAd({
        onOpen: () => {
          logger.info('ads', 'ad onOpen');
        },
        onClose: (wasShown) => {
          logger.info('ads', 'ad onClose', { wasShown });
          this.storage.update((data) => {
            data.lastAdTime = Date.now();
          });
          this.onResumeAudio();
          resolve(wasShown);
        },
        onError: (error) => {
          logger.warn('ads', 'ad onError', error);
          this.onResumeAudio();
          resolve(false);
        },
      });
    });
  }
}
