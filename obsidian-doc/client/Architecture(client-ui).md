- 예상되는 작업의 격리를 단위로 디렉토리를 구성한다.
- 화면의 골격은 각 page에서 관리하고, 반복되는 UI 요소는 중앙화한다.
- 디자이너가 최소한의 개발 지식으로 한 요소를 편집해도 다른 요소나 page에 영향을 주지 않아야 한다.

```text
ui/
	assets/
		locales/
	elements/
		toggle/
		carousel/
		dropUp/
	pages/
		main-page/
		video-page/
```

# `assets/`

모듈의 책임: UI 전역에서 공유하는 디자인 자산을 한 곳에서 관리하기.

- color template
- locale
- typography, icon 등 향후 공통 자산
- 색상 코드와 사용자 노출 문구는 component나 page에 직접 작성하지 않는다.
- 디자인 규칙은 [[design]], 색상 값은 [[Assets(colorTemplate)]]을 따른다.

## `assets/locales/`

- 실제 언어 설정 파일은 언어 코드를 파일명으로 사용한다: `ko.ts`, `en.ts`, `ja.ts`, `zh.ts`.
- registry, resolver, type처럼 언어 설정 파일이 아닌 것은 `_` prefix를 붙인다: `_index.ts`, `_types.ts`.

# `elements/`

모듈의 책임: 여러 page에서 사용하는 UI 요소의 마크업, 스타일, interaction, 접근성을 중앙화하기.

- 요소마다 독립된 디렉토리를 갖는다.
- 한 요소의 수정이 다른 요소의 마크업이나 스타일에 영향을 주지 않아야 한다.
- 제품 상태는 `store/`가 소유하고 요소는 외부에서 받은 값을 표시한다.
- 요소는 특정 page의 골격이나 YouTube DOM 위치를 알지 못한다.
- 각 요소의 내부 구조는 해당 요소의 Architecture 문서에서 정의한다.

# `pages/`

모듈의 책임: 화면별 골격과 중앙 요소의 배치를 독립적으로 관리하기.

- main page와 video page는 각자의 구조, slot, spacing, responsive layout을 관리한다.
- `elements/`에서 필요한 요소를 가져와 조합한다.
- `extractor/`가 전달한 YouTube 원본 요소를 어느 slot에 배치할지 결정한다.
- page 사이에는 골격 코드와 스타일을 공유하지 않는다. 중복보다 작업 격리를 우선한다.
- 각 page의 내부 구조는 해당 page의 Architecture 문서에서 정의한다.

# 의존성

```text
pages/ -> elements/ -> assets/
```

- 역방향 import를 금지한다.
- `elements/`는 `pages/`를 참조하지 않는다.
- `main-page/`와 `video-page/`는 서로 참조하지 않는다.
- `store/`와 `extractor/`는 상태와 원본 요소만 전달하고 UI 내부 구조를 알지 못한다.

