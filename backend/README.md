# Backend template

Plainiium은 Clerk와 Convex를 포함한 제품 플랫폼을 제공한다. 추천 시스템 개발자는 `contracts/recommendation.ts`의 계약을 구현한 HTTP 서비스만 만들면 된다.

## Configuration

```sh
cp .env.example .env
```

`.env`만 수정한다.

- `WXT_PUBLIC_CLERK_PUBLISHABLE_KEY`: Clerk Chrome Extension publishable key
- `WXT_PUBLIC_CLERK_FRONTEND_API`, `CLERK_JWT_ISSUER_DOMAIN`: Clerk의 Convex integration issuer domain
- `WXT_PUBLIC_CONVEX_URL`, `CONVEX_DEPLOYMENT`: Convex deployment 정보
- `RECOMMENDATION_PROVIDER_URL`, `RECOMMENDATION_PROVIDER_API_KEY`: 추천 제공자 endpoint와 Convex 전용 shared secret

처음 한 번은 Clerk Dashboard에서 Convex integration을 활성화하고, `pnpm exec convex dev --once`로 Convex deployment를 생성해야 한다. 이는 계정·배포 리소스를 만드는 절차이며 소스 코드를 수정하지 않는다.

```sh
pnpm backend:setup
pnpm dev
```

`backend:setup`은 `.env`의 서버 전용 값을 Convex deployment에 동기화한 뒤 함수를 배포한다.

## Runtime boundary

```text
Extension ── Clerk session JWT ──> Convex ── provider key ──> Recommendation service
```

- extension은 Clerk publishable key와 Convex URL만 받는다.
- Convex는 Clerk `convex` JWT를 검증하고 사용자 ID를 추천 서비스에 전달한다.
- 추천 서비스의 key는 Convex 환경 변수로만 보관한다.
- `Cloud Run`과 `Runpod`은 추천 제공자의 구현 선택이며, extension에서 직접 접근하지 않는다.

## Contract

타입 정의는 [contracts/recommendation.ts](./contracts/recommendation.ts)에 있다. 추천 서비스는 다음과 같이 동작한다.

1. `POST /recommendations` 요청의 `Authorization: Bearer <provider key>`를 검증한다.
2. `user.clerkUserId`와 `context`를 입력으로 추천을 계산한다.
3. 추천 배열을 반환한다. 각 항목에는 `videoId`, `title`, `channelTitle`, `thumbnailUrl`가 필요하다.

이 분리를 통해 추천 구현체는 Knowledge Tracing, Cloud Run agent, Runpod GPU 중 무엇을 사용하든 Plainiium의 로그인·클라이언트 코드에 영향을 주지 않는다.
