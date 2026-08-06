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
    watchComments: {
      eyebrow: 'COMMENTS',
      title: '댓글 슬롯',
      description: 'Plainii 댓글 UI가 이 영역에 배치됩니다.',
    },
    home: {
      recommendations: 'YouTube 추천 영상',
      shorts: 'YouTube Shorts',
    },
    comments: {
      open: 'YouTube 원래 댓글 보기',
      close: 'YouTube 원래 댓글 닫기',
    },
  },
  recommendationSource: {
    youtube: 'YouTube',
    plainii: 'Plainii',
    ariaLabel: (source: string) => `추천 영상 소스: ${source}`,
  },
  popup: {
    loading: '설정을 불러오는 중…',
    brand: 'YT / CUSTOM REC',
    title: '추천 알고리즘 설정',
    enabled: '맞춤 추천 사용',
    backendUrl: '백엔드 URL',
    steeringNotice: '관심 주제와 세부 steering 도구는 다음 단계에서 연결합니다.',
  },
} as const satisfies LocaleDictionary;
