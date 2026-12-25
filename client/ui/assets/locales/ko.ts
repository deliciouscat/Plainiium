import type { LocaleDictionary } from './_types';

export const ko = {
  extension: {
    name: 'YouTube Custom Rec',
    description: '내가 조정하는 서드파티 YouTube 추천 알고리즘',
  },
  frame: {
    homeFeed: {
      eyebrow: 'PLAINII FEED',
      title: '추천 피드 슬롯',
      description: 'Plainii 추천 결과가 이 영역에 배치됩니다.',
    },
    semanticIndexing: {
      scrollToCurrent: '현재 재생 항목으로 스크롤',
      regenerate: '타임라인 재생성',
      copy: '타임라인 복사',
      copied: '복사됨',
      copyFailed: '복사 실패',
      eyebrow: 'SEMANTIC INDEXING',
      title: '영상 타임라인',
      language: '출력 언어',
      generate: '타임라인 생성',
      loading: '분석 중…',
      retry: '다시 시도',
      noTranscript: '스크립트가 존재하지 않습니다.',
      missing: '이 영상의 자막을 읽을 수 없습니다.',
      failed: '분석에 실패했습니다. 잠시 후 다시 시도하세요.',
      auth: '타임라인을 생성하려면 로그인하세요.',
      loginFailed: '로그인 연결을 확인할 수 없습니다.',
      configuration: 'Convex 설정이 필요합니다.',
      empty: '색인할 발화가 없습니다.',
      description: '생성하면 영상 자막이 OpenRouter로 전송됩니다.',
    },
    watchRecommendations: {
      eyebrow: 'PLAINII RECOMMENDATIONS',
      title: '추천 영상 슬롯',
      description: 'Plainii 추천 영상이 이 영역에 배치됩니다.',
    },
    home: {
      recommendations: 'YouTube 추천 영상',
      shorts: 'YouTube Shorts',
    },
  },
  recommendationSource: {
    youtube: 'YouTube',
    plainii: 'Plainii',
    ariaLabel: (source: string) => `추천 영상 소스: ${source}`,
  },
  popup: {
    loading: '설정을 불러오는 중…',
    missingClerkConfiguration: 'Clerk 설정이 없습니다. .env.example을 .env로 복사하세요.',
    brand: 'YT / CUSTOM REC',
    title: '추천 알고리즘 설정',
    enabled: '맞춤 추천 사용',
    backendUrl: '백엔드 URL',
    steeringNotice: '관심 주제와 세부 steering 도구는 다음 단계에서 연결합니다.',
    auth: {
      signIn: '로그인',
      signedIn: '로그인됨',
      signOut: '로그아웃',
    },
  },
} as const satisfies LocaleDictionary;
