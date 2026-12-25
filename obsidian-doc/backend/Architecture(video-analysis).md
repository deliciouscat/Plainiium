# Video Analysis

[[Architecture(root)]]의 영상 분석 설계다. 첫 목표는 사용자가 영상에서 특정 발언을 찾아 해당 시점으로 이동할 수 있게 하는 것이다.

## 처리 흐름

```text
[[Architecture(video-page)]] → 로그인 확인 → 공유 범위 결정 → timelines:latest
  후보 없음 → 생성 버튼
  후보 있음 → 자막 조회 없이 최신 완료 결과 우선
    generating → 부분 결과 표시 → 완료까지 조회
    completed → 즉시 표시
    failed → 재시도 버튼

생성 요청 → timelines:start → reserve (원자적 조회·예약)
  기존 작업 → 진행 중이거나 완료된 작업 재사용
  신규·실패 → timelineWorker:run → 검증 → publish → videoTimelines
```

[[Architecture(client)]]의 background가 인증된 사용자로 요청한다. 영상 진입·출력 언어 변경만으로 모델을 호출하지 않는다. 추천과 분석은 독립적으로 동작한다.

## 결과 재사용

Convex `videoTimelines`는 작업 상태와 [[Architecture(timeline)]] 결과를 한 문서에 저장한다.

| 인덱스 | 키 | 용도 |
|---|---|---|
| by_scope | 접근 범위 + videoId + language + analysisVersion | 최신 완료 결과 또는 작업 상태 조회 |
| by_video_updated | videoId + updatedAt | 기존 모델별 기록 중 같은 범위·언어의 최신 완료본 조회 |

- 확장 프로그램이 현재 플레이어에서 공개·재생 가능으로 확인한 일반 영상만 공유한다. 비공개, 일부 공개, 라이브, 판별 불가는 로그인 계정별로 분리한다. 공개 여부는 클라이언트 판정이며 서버가 YouTube 권한을 독립 검증하지 않는다.
- [[Architecture(transcript)]]의 순서대로 `[id, startMs, text]` 배열을 JSON으로 직렬화한 UTF-8 바이트의 SHA-256이 지문이다. 생성 시 서버가 직접 계산한다. 자동 조회에서는 지문을 요구하지 않는다. 공유 결과는 클라이언트가 제출한 자막에 기반하며 원본 일치 여부는 보장하지 않는다.
- `backend/model.config.ts`의 모델·temperature·max_tokens 변경은 캐시를 무효화하지 않는다. 명시적인 무효화가 필요할 때만 `convex/timelineContract.ts`의 analysisVersion을 변경한다. timeline-v1에서만 기존 모델별 기록을 호환 조회한다.
- 일반 생성은 자막 지문이 달라도 같은 범위의 완료본을 재사용한다. 재생성 버튼만 현재 설정으로 재분석한다. 다른 조회에는 기존 결과를 계속 보여주며 성공 시 교체하고, 실패·타임아웃 시 기존 결과와 자막 지문을 복구한다.
- sections, status, attempt, createdAt, updatedAt을 기록한다. 원문은 예약 작업의 인자로 전달하지만 결과 문서에 저장하지 않는다. 행동 데이터와 개인 선호는 넣지 않는다.

## 작업과 실패 처리

1. `timelines:start`는 전체 자막 순서와 크기(최대 7,500개, JSON 700,000바이트)를 검사한다. `reserve`가 동일 키 조회와 작업 예약을 한 mutation에서 수행한다.
2. 청크 분할 전 `backend/transcript-language.ts`가 자막 본문으로 원문 언어를 판정한다. `backend/model-router.ts`는 `backend/model.config.ts`의 solarRoutes(한국어→한국어, 영어→한국어·영어, 일본어→일본어)에만 Solar를 배정한다. 그 외와 판정 불가는 Gemma다. 한 작업의 모든 청크에 같은 모델을 사용하고 `timeline.route`에 판정과 선택을 기록한다.
3. 서버가 자막을 나누고 OpenRouter 응답을 순차 처리한다. 검증된 중간 결과를 약 750ms 간격으로 갱신하며, 클라이언트는 생성 중에만 약 900ms 간격으로 조회한다. 탭을 닫아도 예약된 작업은 계속된다.
4. 전체 검증이 끝나면 completed로 확정한다. 오류 또는 예약 후 610초가 지나도 미완료이면 failed로 바꾸고 부분 결과를 지운다. 재시도는 같은 문서의 attempt를 증가시킨다. 이전 시도와 이미 종료된 작업의 쓰기는 무시한다.

## 확장 방향

현재는 언어마다 직접 생성한다. 추후 언어 독립적인 Video Knowledge와 번역을 분리하면 Article, 자동 태깅, 추천, Knowledge Tracing에서도 검증된 명제와 근거를 재사용할 수 있다.
