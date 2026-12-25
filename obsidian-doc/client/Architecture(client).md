- 예상되는 작업의 격리를 단위로 디렉토리를 구성한다.

```
./
	client/
		background/api/
			(... 각 요소들 ...)
		behavior/
			collectors/
			(... collector 외 공통 요소들 ...)
		domain/
			(... 공통 domain 계약 ...)
		extractor/
			(... 각 요소들 ...)
		player/
			(... 재생 제어 Adapter ...)
		store/
			(... 각 요소들 ...)
		timeline/
			(... 분석 조회·생성 흐름 ...)
		ui/
			(... 각 요소들 ...)
```

# `background/api/`
모듈의 책임: 백엔드와 송수신하여 추천영상을 표시하는데 필요한 정보들을 `store/`로 보내거나, 개인화를 위해 필요한 정보들을 백엔드로 보내기.
API Gateway
- [[Architecture(video-analysis)]]의 분석 요청, 작업 상태 조회, 언어별 결과 조회를 담당한다.

# `behavior/`
[[Architecture(client-behavior)]]

모듈의 책임: YouTube에서 발생한 사용자 행동을 관찰하여 정규화된 domain event로 만들고, session metadata 부여·batching·전송 요청까지 관리하기.
- `extractor/`가 제공하는 현재 페이지 snapshot과 collector가 관찰한 시간순 상호작용을 결합한다.
- collector의 lifecycle과 공통 event 발행 계약을 소유한다.
- raw event를 UI state인 `store/`에 적재하지 않고 `background/api/`로 전달한다.

# `domain/`
추천·행동 이벤트와 영상 분석 결과의 데이터 계약을 정의한다. Timeline의 section, item과 재생 시각은 DOM이나 Convex에 의존하지 않는다.

# `extractor/`
[[Architecture(client-extractor)]]

페이지와 영상 식별 정보, 원본 영역의 참조를 snapshot으로 전달한다.
- Adapter pattern으로 구조를 직접 밖으로 노출하지 않게 막기.
- Observer pattern으로 YouTube SPA 네비게이션이 페이지 전환, DOM 재등장을 감지하고 extractor, layout을 다시 돌림


# `player/`
[[Architecture(client-player)]]

현재 영상의 재생 시간 관찰과 타임스탬프 이동을 담당한다.

# `timeline/`
- 영상·언어별 저장 결과 조회, 명시적 생성 요청을 조율한다. background 포트가 끊기면 조회만 중단한다. 분할·생성·저장은 [[Architecture(video-analysis)]]의 책임이다.
- 패널이 현재 영상의 언어별 결과와 활성 항목을 관리한다. 영상 전환 시 이전 응답을 무시하고 메모리 결과를 비운다.

# `store/`
모듈의 책임: 필요한 data를 한 곳에서 찾아 쓸 수 있게 중앙화.
Mediator, SSoT
- append-only user behavior event queue는 `behavior/`가 관리하며 UI state와 섞지 않는다.

# `ui/`
[[Architecture(client-ui)]]

모듈의 책임: `store/`에서 필요한 것들을 받아 custom UI에 배치.
최종 화면의 형태를 관리할 자유는 오직 이 module만이 가질 수 있다.
Passive View
