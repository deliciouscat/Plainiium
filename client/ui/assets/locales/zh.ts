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
    semanticIndexing: {
      scrollToCurrent: '滚动到当前播放条目',
      regenerate: '重新生成时间轴',
      copy: '复制时间轴',
      copied: '已复制',
      copyFailed: '复制失败',
      eyebrow: 'SEMANTIC INDEXING',
      title: '视频时间轴',
      language: '输出语言',
      generate: '生成时间轴',
      loading: '正在分析…',
      retry: '重试',
      noTranscript: '此视频没有文字记录。',
      missing: '无法读取此视频的字幕。',
      failed: '分析失败，请稍后重试。',
      auth: '登录后即可生成时间轴。',
      loginFailed: '无法连接到登录服务。',
      configuration: '请先配置 Convex。',
      empty: '没有可索引的语音。',
      description: '生成时间轴时会将字幕发送到 OpenRouter。',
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
