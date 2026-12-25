# 영상 페이지

[[Architecture(client-ui)]]에서 정의한 `pages/video-page/`의 목표 레이아웃이다. 데스크톱 YouTube의 일반 시청 화면에 적용한다.

## 배치

```cpp
HorizontalStack[
    VerticalStack[
        *"YouTube 영상 플레이어",
        *"YouTube 제목·채널·반응 버튼·설명 등",
        *"YouTube 댓글"
    ],
    VerticalStack[
        *"Semantic Indexing",
        *"Plainii 추천 영상"
    ]
]
```

왼쪽 열은 YouTube 원본 노드와 순서를 유지한다. 댓글은 원래 위치에서 바로 읽고 작성할 수 있다. 위 구조는 화면 배치를 나타내며 플레이어를 새 부모로 옮길 필요는 없다.

오른쪽 열은 확장 프로그램이 두 슬롯을 독립적으로 관리한다.

1. **Semantic Indexing** 패널에서 로그인 후 [[Architecture(video-analysis)]]의 저장 결과를 자동 조회한다. 생성 중이면 중간 결과를 이어서 표시하고, 완료된 [[Architecture(timeline)]]이 있으면 바로 표시한다. 일치하는 결과가 없을 때만 생성 버튼을 표시한다. 긴 목록은 패널 안에서 스크롤한다. 이후 Article과 Transcript도 이 패널 안에서 전환한다.
2. **추천 영상** 슬롯은 Plainii가 기본이다. 기존 YouTube ↔ Plainii 토글은 이 슬롯의 내용만 바꾼다. 원본 추천을 선택해도 위 패널과 선택한 언어, 스크롤 위치는 유지한다.

## 표시와 복원

- 현재 PageManager는 원본 추천 영역을 발견하면 VideoPage를 생성한다. 목표 구조에서는 [[Architecture(client-extractor)]]의 페이지 종류로 생성 여부를 정하고 오른쪽 열이 준비되면 패널을 배치한다.
- 원본 추천이 늦게 나타나면 아래 슬롯만 갱신한다. 분석 대기, 자막 없음, 실패, 재시도 안내는 위 슬롯 안에서만 표시한다.
- A 영상에서 B 영상으로 이동하면 A의 구독을 해제한다. 현재 영상 ID, 출력 언어, 요청 식별자가 모두 일치하는 응답만 표시한다.
- 같은 영상의 DOM만 교체되면 기존 분석을 유지하고 새 기준점에 한 번만 연결한다. 페이지 이탈이나 비활성화 시 원본 추천을 복원하고 확장 패널과 listener를 정리한다.

## 탐색

섹션과 세부 항목 모두 시각을 선택할 수 있다. 선택한 영상 ID와 시작 시각을 [[Architecture(client-player)]]에 전달한다. 재생 중에는 현재 항목을 강조하되 사용자가 다른 구간을 읽는 동안 목록을 강제로 스크롤하지 않는다.
