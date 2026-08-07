# Plainiium

**Curation is Art.**

사용자가 직접 steering하는 서드파티 YouTube 추천 알고리즘을 위한 Chrome Extension.

`Plainiium`은 Chrome Extension과 인증·제품 운영용 Convex 템플릿을 함께 제공한다. 추천 시스템 자체는 별도 서비스로 구현하며, 정해진 계약을 만족하는 어떤 추천 제공자도 연결할 수 있다.

## Quick start

1. Clerk에서 Chrome Extension용 애플리케이션을 만들고, Clerk Dashboard에서 Convex integration을 활성화한다.
2. Convex에 로그인해 개발 deployment를 한 번 생성한다: `pnpm exec convex dev --once`
3. `.env.example`을 `.env`로 복사하고 값을 채운다. 코드에서 수정할 구성 파일은 `.env`뿐이다.
4. `pnpm backend:setup`으로 Convex 환경 변수와 함수를 배포한 뒤 `pnpm dev`를 실행한다.

`WXT_PUBLIC_`으로 시작하는 값만 extension bundle에 포함된다. `RECOMMENDATION_PROVIDER_API_KEY`와 Clerk secret key는 절대 public 변수나 클라이언트 코드에 넣지 않는다.

### Included platform

- `convex/`: Clerk JWT를 검증하고, 사용자 도메인 레코드와 추천 요청 gateway를 제공한다.
- `client/background/auth/`: background service worker에서 Clerk의 `convex` JWT를 갱신한다.
- `backend/contracts/`: 외부 추천 엔진이 구현할 요청·응답 계약이다.

Convex는 인증된 요청을 추천 제공자에게 전달하고 결과를 extension에 반환한다. 사용자 브라우저는 추천 엔진, Runpod, Cloud Run을 직접 호출하지 않는다.

### Recommendation provider contract

`RECOMMENDATION_PROVIDER_URL`은 `POST` JSON endpoint여야 한다.

```json
{
  "user": { "clerkUserId": "user_123" },
  "context": {
    "currentVideoId": "abc123",
    "mode": "explore",
    "interests": [{ "topic": "economics", "weight": 0.8 }]
  }
}
```

응답은 다음 필드를 가진 추천 영상 배열이다: `videoId`, `title`, `channelTitle`, `thumbnailUrl`, 선택 `reason`.


## 문서

- [3rd-party 유튜브 알고리즘 익스텐션](./obsidian-doc/3rd-party%20유튜브%20알고리즘%20익스텐션.md)
- [Backend template](./backend/README.md)
