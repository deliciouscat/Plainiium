import type { LocaleDictionary } from './_types';

export const ja = {
  extension: {
    name: 'YouTube Custom Rec',
    description: '自分で調整できるサードパーティ製YouTubeおすすめアルゴリズム',
  },
  frame: {
    homeFeed: {
      eyebrow: 'PLAINIIフィード',
      title: 'おすすめフィード枠',
      description: 'Plainiiのおすすめがここに表示されます。',
    },
    watchRecommendations: {
      eyebrow: 'PLAINIIのおすすめ',
      title: 'おすすめ動画枠',
      description: 'Plainiiのおすすめ動画がここに表示されます。',
    },
    home: {
      recommendations: 'YouTubeのおすすめ',
      shorts: 'YouTube Shorts',
    },
  },
  recommendationSource: {
    youtube: 'YouTube',
    plainii: 'Plainii',
    ariaLabel: (source: string) => `おすすめ動画のソース：${source}`,
  },
  popup: {
    loading: '設定を読み込んでいます…',
    missingClerkConfiguration: 'Clerkの設定がありません。.env.exampleを.envにコピーしてください。',
    brand: 'YT / CUSTOM REC',
    title: 'おすすめアルゴリズム設定',
    enabled: 'カスタムおすすめを使用',
    backendUrl: 'バックエンドURL',
    steeringNotice: '興味のあるトピックと詳細な調整機能は次の段階で追加します。',
    auth: {
      signIn: 'ログイン',
      signedIn: 'ログイン中',
      signOut: 'ログアウト',
    },
  },
} as const satisfies LocaleDictionary;
