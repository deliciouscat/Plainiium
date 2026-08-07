# 목표

추천의 근거가 되는 사용자 행동을 YouTube DOM 구현과 백엔드 저장 방식에서 분리하여 수집한다.
`behavior/`는 단일 DOM snapshot이 아니라 시간순 사건을 다루며, `extractor/`와 같은 계층의 독립 모듈로 둔다.

# 책임

- collector lifecycle 시작·종료
- 최신 `YouTubeExtraction` snapshot을 collector에 전달
- collector가 발행한 signal에 `eventId`, `sessionId`, `occurredAt` 부여
- 이벤트를 메모리에서 batching하고 실패한 batch 보존
- background에 인증된 저장 요청 전달

다음 책임은 갖지 않는다.

- YouTube 화면 요소의 재배치와 렌더링: `ui/`
- 현재 DOM 영역의 구조적 추출: `extractor/`
- UI state의 중앙 관리: `store/`
- Clerk 인증과 Convex 송수신: `background/api/`
- Convex에 종속되지 않는 이벤트 의미 정의: `domain/`

# 흐름

```text
YouTube DOM interaction ──> collector ──> BehaviorSignal
                                               │
YouTubeExtraction snapshot ────────────────────┘
                                               ↓
BehaviorSession ──> BehaviorEvent ──> BehaviorEventBuffer
                                               ↓
background/api/behavior-api ──> Convex behavior:ingestBatch
```

# 구조

```text
client/
	behavior/
		collectors/
			(... 독립 collector module ...)
		behavior-event-buffer.ts
		behavior-session.ts
		types.ts
		youtube-behavior-observer.ts
	domain/
		behavior-event.ts
	background/api/
		behavior-api.ts
```

# Collector 계약

각 collector는 `BehaviorCollector`를 구현한다.

- `id`: 진단 가능한 고유 이름
- `start(context)`: listener/observer를 연결하고 필요하면 teardown 함수를 반환
- `reconcile(extraction)`: SPA navigation 또는 DOM 재등장 시 최신 snapshot 반영
- `context.emit(signal)`: backend 형식이 아니라 `BehaviorSignal`만 발행
- collector 내부에서 session ID 생성, batching, API 호출을 하지 않는다.

collector를 추가할 때는 독립 파일을 만들고 `entrypoints/content.ts`의 `collectors` 배열에 instance를 주입한다. 공통 pipeline 파일은 수정하지 않는다.

# Event 계약

초기 event type은 다음과 같다.

- `recommendation_impression`: 추천 source, impression ID, 영상 ID와 노출 순서
- `video_transition`: 이전·다음 영상과 recommendation source 연결
- `video_reaction_changed`: 좋아요·싫어요·해제 상태 변화
- `comment_reaction_changed`: comment ID와 좋아요·싫어요·해제 상태 변화

클릭 횟수가 아니라 확인된 상태 변화를 기록한다. 댓글 본문, 검색어, 시청 시간처럼 추가로 수집할 데이터의 범위는 각 collector와 제품 구현자가 결정하며, 필요한 경우 domain event 계약을 확장한다.

# 전달과 복구

- content script의 buffer는 batch 크기 또는 시간 간격에 따라 전송한다.
- 전송이 실패하면 해당 batch를 queue에서 제거하지 않는다.
- queue 상한을 넘으면 가장 오래된 이벤트부터 제거하여 메모리 증가를 제한한다.
- Convex는 `clerkUserId:eventId` dedupe key를 기준으로 재전송 중복을 제거한다.
- content script 종료 시 남은 이벤트의 마지막 flush를 시도한다.

# 개인정보 원칙

• 수집 범위의 자유도 — core behavior pipeline은 개인정보 수집 항목을 미리 제한하지 않으며, 개발자가 collector별로 수집 항목·목적·전송 대상·보존 기간을 자유롭게 선택
• 사전 고지 및 명시적 동의 — collector 활성화 전에 수집 범위를 사용자에게 공지하고 동의받으며, 민감도 높은 데이터(댓글·검색어·시청 기록 등)는 동의 범위에 명시
• 동의 기반 수집 — 미동의 또는 철회된 범위의 collector는 작동하지 않으며, event 발행도 차단
• 사용자 권리 보장 — 조회·삭제·동의 철회가 가능하며, 이를 backend schema와 함께 구현

