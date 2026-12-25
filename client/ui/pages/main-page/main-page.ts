import { HomeFeed, type HomeFeedOptions } from '../../components/home-feed/home-feed';
import type { ExtractedYouTubePart } from '../../../extractor/types';

export class MainPage extends HomeFeed {
  constructor(part: ExtractedYouTubePart, options: HomeFeedOptions) {
    super(part, options);
    this.frameElement.dataset.plainiiPage = 'main';
  }
}
