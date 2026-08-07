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
		store/
			(... 각 요소들 ...)
		ui/
			(... 각 요소들 ...)
```

# `background/api/`
모듈의 책임: 백엔드와 송수신하여 추천영상을 표시하는데 필요한 정보들을 `store/`로 보내거나, 개인화를 위해 필요한 정보들을 백엔드로 보내기.
API Gateway

# `behavior/`
[[Architecture(client-behavior)]]

모듈의 책임: YouTube에서 발생한 사용자 행동을 관찰하여 정규화된 domain event로 만들고, session metadata 부여·batching·전송 요청까지 관리하기.
- `extractor/`가 제공하는 현재 페이지 snapshot과 collector가 관찰한 시간순 상호작용을 결합한다.
- collector의 lifecycle과 공통 event 발행 계약을 소유한다.
- raw event를 UI state인 `store/`에 적재하지 않고 `background/api/`로 전달한다.

# `domain/`
모듈의 책임: DOM, Chrome API, Convex와 무관하게 유지되는 추천·행동 이벤트의 의미와 데이터 계약을 정의하기.

# `extractor/`
[[Architecture(client-extractor)]]

모듈의 책임: YouTube DOM에서 `VideoPart`/`Comment`/`NativeRec` 부분만 wrapping해서 `store`로 보내기.
- Adapter pattern으로 구조를 직접 밖으로 노출하지 않게 막기.
- Observer pattern으로 YouTube SPA 네비게이션이 페이지 전환, DOM 재등장을 감지하고 extractor, layout을 다시 돌림


# `store/`
모듈의 책임: 필요한 data를 한 곳에서 찾아 쓸 수 있게 중앙화.
Mediator, SSoT
- append-only user behavior event queue는 `behavior/`가 관리하며 UI state와 섞지 않는다.

# `ui/`
[[Architecture(client-ui)]]

모듈의 책임: `store/`에서 필요한 것들을 받아 custom UI에 배치.
최종 화면의 형태를 관리할 자유는 오직 이 module만이 가질 수 있다.
Passive View
