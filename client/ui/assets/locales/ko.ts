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
