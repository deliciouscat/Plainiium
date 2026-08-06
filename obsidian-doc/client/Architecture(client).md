- 예상되는 작업의 격리를 단위로 디렉토리를 구성한다.

```
./
	client/
		background/api/
			(... 각 요소들 ...)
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

# `extractor/`
[[Architecture(client-extractor)]]

모듈의 책임: YouTube DOM에서 `VideoPart`/`Comment`/`NativeRec` 부분만 wrapping해서 `store`로 보내기.
- Adapter pattern으로 구조를 직접 밖으로 노출하지 않게 막기.
- Observer pattern으로 YouTube SPA 네비게이션이 페이지 전환, DOM 재등장을 감지하고 extractor, layout을 다시 돌림


# `store/`
모듈의 책임: 필요한 data를 한 곳에서 찾아 쓸 수 있게 중앙화.
Mediator, SSoT

# `ui/`
[[Architecture(client-ui)]]

모듈의 책임: `store/`에서 필요한 것들을 받아 custom UI에 배치.
최종 화면의 형태를 관리할 자유는 오직 이 module만이 가질 수 있다.
Passive View