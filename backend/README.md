# Backend template

## Semantic Indexing

1. 기존 Clerk 및 Convex 설정을 완료하고 Convex 환경 변수 `OPENROUTER_API_KEY`를 설정한다. 로컬에서는 `.env`에 이 값을 넣고 `pnpm backend:setup`으로 동기화할 수 있다. 키에 `WXT_PUBLIC_` 접두사를 붙이지 않는다.
2. Python 실행 도구 `uv`를 설치한다. `pnpm prompts`가 `backend/prompts/timeline.jinja2`를 네 언어로 렌더링한다. backend:dev, backend:setup, backend:deploy 실행 시에도 자동 생성한다. 개발 서버가 실행 중이면 템플릿 수정 후 `pnpm prompts`를 다시 실행한다.
3. 배포 후 확장 프로그램을 다시 로드하고 로그인한다. 영상 페이지에서 출력 언어를 선택하고 생성 버튼을 누른다. 자막을 읽지 못하면 YouTube 스크립트를 열고 다시 시도한다.

인증된 Convex action이 자막 ID와 텍스트를 `backend/model.config.ts`의 `modelConfig.semanticIndexing`에 지정한 OpenRouter 모델로 보낸다. 설정 변경 후 Convex에 다시 배포한다. 모델을 바꿔도 기존 인덱스를 유지하며, 재생성 버튼을 눌러야 새 모델의 결과로 교체된다. 한 요청의 상한은 400개 구간 또는 12,000자다. 긴 영상은 여러 번 호출하므로 비용이 추가된다. 인증된 확장 프로그램은 timelines:latest로 저장된 결과를 조회하고, 생성 버튼을 누르면 timelines:start로 서버 작업을 예약한다. 공개 영상은 같은 언어·분석 버전일 때 다른 계정도 결과를 재사용한다. 그 외에는 계정별로 분리한다. 구버전 /timeline 요청은 이 캐시를 사용하지 않는다.
