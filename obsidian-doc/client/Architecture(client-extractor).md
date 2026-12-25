# 목표

수시로 바뀌는 YouTube DOM 구조를 client의 나머지 모듈에서 격리한다.
`extractor/`는 YouTube 화면에서 필요한 native element를 찾아 안정된 `YouTubeExtraction` 계약으로 변환하는 Adapter다.

# 책임

- URL pathname을 기준으로 현재 YouTube page kind 판별
- page별 native YouTube element 탐색
- 메인 피드의 일반 추천 영상과 Shorts section 분류
- 실제 DOM node identity와 성공한 selector를 추출 결과로 전달
- YouTube SPA navigation과 lazy-render에 맞춰 재추출 시점 통지

다음 책임은 갖지 않는다.

- native element 이동·숨김·placeholder 배치: `ui/`
- 클릭과 시간순 사용자 행동 관찰: `behavior/`
- UI 및 설정 상태 저장: `store/`
- backend 송수신: `background/api/`
- selector에서 얻은 값의 제품 domain 의미 정의: `domain/`

# 구조

```text
client/
	extractor/
		types.ts
		youtube-dom-extractor.ts
		youtube-navigation-observer.ts
```

# 출력 계약

`YouTubeDomExtractor.extract()`는 항상 다음 형태의 snapshot을 반환한다.

```text
YouTubeExtraction
	page: home | watch | unsupported
	url: 추출 시점의 전체 URL
	parts:
		homeFeed?
		watchRecommendations?
		watchComments?
```

각 `ExtractedYouTubePart`는 다음 정보를 가진다.

- `key`: part의 안정된 식별자
- `element`: clone이 아닌 실제 YouTube `HTMLElement`
- `matchedSelector`: selector registry 중 실제로 성공한 selector
- `groups`: part 내부를 추가로 분류한 실제 element 배열

DOM이 아직 lazy-render 중이면 발견되지 않은 part만 생략한 partial result를 반환한다. 정상적인 DOM 부재를 exception으로 처리하지 않는다.

# Page별 추출 범위

## 메인 화면 `/`

`homeFeed`만 추출한다.

- masthead, 검색창, 계정 영역은 포함하지 않는다.
- 좌측 guide/side panel은 포함하지 않는다.
- feed의 direct child 중 `ytd-rich-item-renderer`를 `recommendations`로 분류한다.
- Shorts shelf를 포함한 `ytd-rich-section-renderer`를 `shorts`로 분류한다.
- 그 외 section은 임의로 추천 영상으로 분류하지 않는다.

## 영상 화면 `/watch`

- `watchRecommendations`: 우측 native 추천 영역
- `watchComments`: native 댓글 영역

video player와 제목·채널·설명 영역은 extractor의 이동 대상이 아니다. 댓글은 UI가 현재 재배치하지 않더라도 behavior collector 등 다른 consumer가 사용할 수 있으므로 추출 계약에 유지한다.

### Semantic Indexing 확장 설계

[[Architecture(video-page)]]를 위해 watch snapshot에 다음 정보를 추가할 예정이다.

- `videoId`는 URL의 `v` 값에서 읽는다. 값이 없으면 분석 요청을 보류한다.
- `secondaryHost`는 오른쪽 열에 패널을 배치할 기준점이다. 추천 목록의 로딩 여부와 독립적으로 찾는다.
- `playerElement`는 현재 주 플레이어를 가리키는 선택적 참조다. 이동 가능한 part 목록과 분리하고 [[Architecture(client-player)]]에 전달한다.
- 클라이언트에서 자막을 얻는 구현을 채택하면 자막 트랙의 출처와 언어를 [[Architecture(transcript)]]의 입력 계약에 맞춰 전달한다.

기존 `parts`는 그대로 유지한다. 영상 전환 직후 이전 플레이어가 남아 있을 수 있으므로 URL 변경만으로 재생 준비를 확정하지 않는다.

## 그 외 화면

검색, Shorts 전용 화면, 채널 화면 등은 현재 `unsupported`이며 빈 `parts`를 반환한다.

# Selector registry

YouTube selector는 `YOUTUBE_PART_SELECTORS` 한 곳에서 관리한다.

- 배열 앞쪽에는 범위가 좁고 page context가 명확한 selector를 둔다.
- 뒤쪽에는 YouTube 구조 변경에 대응하기 위한 fallback selector를 둔다.
- 첫 번째로 일치한 element만 반환한다.
- selector가 성공하면 `matchedSelector`에 기록하여 장애 진단에 사용한다.
- selector 변경이 필요할 때 UI나 behavior module에 YouTube selector를 추가하지 않는다.

# SPA 재추출 흐름

YouTube는 full page reload 없이 화면을 전환하고 일부 영역을 늦게 렌더링한다. `YouTubeNavigationObserver`는 다음 신호를 하나의 debounced callback으로 정규화한다.

- `yt-navigate-finish`
- `yt-page-data-updated`
- browser `popstate`
- `ytd-app` 또는 `document.body` subtree의 child mutation
- 설정 변경 시 호출되는 명시적 `refresh()`

기본 debounce는 150ms다. 연속 mutation마다 extractor와 UI를 반복 실행하지 않고 마지막 신호 이후 한 번만 reconcile한다.

```text
YouTube navigation / DOM mutation
		↓
YouTubeNavigationObserver
		↓
YouTubeDomExtractor.extract()
		↓
store.setExtraction()
		├──> ui reconcile
		└──> behavior reconcile
```

# DOM 소유권 규칙

- extractor는 DOM을 이동·복제·삭제·숨김 처리하지 않는다.
- 반환한 `element`는 원본 node identity를 유지한다.
- DOM 재배치와 복원 책임은 element를 소비하는 UI module에 있다.
- extractor의 snapshot은 영구 보관물이 아니며 다음 navigation/mutation에서 교체될 수 있다.
- consumer는 element가 여전히 `isConnected`인지 확인하고 reconcile해야 한다.

# Part 추가 절차

새 native part가 필요하면 다음 순서로 확장한다.

1. `types.ts`의 `YouTubePartKey`와 출력 계약에 key를 추가한다.
2. `YOUTUBE_PART_SELECTORS`에 좁은 selector부터 fallback 순서로 등록한다.
3. `extractForPage()`에서 해당 page에만 part를 포함한다.
4. 내부 분류가 필요하면 원본 node identity를 유지하는 partition 함수를 추가한다.
5. masthead, guide, player 등 경계 밖 element가 포함되지 않는지 테스트한다.
6. primary selector와 fallback selector가 모두 실패할 때 partial result가 유지되는지 확인한다.

# 테스트 기준

- page별 허용된 part만 반환한다.
- 메인 화면의 masthead와 guide를 추출하지 않는다.
- 영상 화면의 player를 추출하지 않는다.
- recommendations와 Shorts를 clone 없이 분류한다.
- 지원하지 않는 page는 빈 결과를 반환한다.
- SPA event와 mutation burst는 debounce되어 한 번의 callback으로 합쳐진다.
- `stop()` 이후 event listener, MutationObserver, timer가 남지 않는다.

# 개발 로그

- extractor와 UI를 분리하고 selector registry를 Adapter 경계로 중앙화했다.
- 메인 피드의 추천 영상과 Shorts를 실제 node identity 기준으로 분류했다.
- YouTube SPA navigation event와 lazy-render mutation을 단일 observer로 통합했다.
