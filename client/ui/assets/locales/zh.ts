import type { LocaleDictionary } from './_types';

export const zh = {
  extension: {
    name: 'YouTube Custom Rec',
    description: '由你调节的第三方 YouTube 推荐算法',
  },
  frame: {
    homeFeed: {
      eyebrow: 'PLAINII 信息流',
      title: '推荐信息流区域',
      description: 'Plainii 推荐内容将在此显示。',
    },
    watchRecommendations: {
      eyebrow: 'PLAINII 推荐',
      title: '推荐视频区域',
      description: 'Plainii 推荐视频将在此显示。',
    },
    home: {
      recommendations: 'YouTube 推荐视频',
      shorts: 'YouTube Shorts',
    },
  },
  recommendationSource: {
    youtube: 'YouTube',
    plainii: 'Plainii',
    ariaLabel: (source: string) => `推荐视频来源：${source}`,
  },
  popup: {
    loading: '正在加载设置…',
    missingClerkConfiguration: '缺少 Clerk 配置。请将 .env.example 复制为 .env。',
    brand: 'YT / CUSTOM REC',
    title: '推荐算法设置',
    enabled: '启用自定义推荐',
    backendUrl: '后端 URL',
    steeringNotice: '兴趣主题和详细调节工具将在下一阶段提供。',
    auth: {
      signIn: '登录',
      signedIn: '已登录',
      signOut: '退出登录',
    },
  },
} as const satisfies LocaleDictionary;
