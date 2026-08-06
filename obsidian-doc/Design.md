# Plainii Design

Plainii Chrome Extension의 공통 디자인 원칙을 기록한다. 별도 지시가 없는 한 신규 UI와 기존 UI 수정 모두 이 문서를 기본값으로 따른다.

색상 체계는 [[Assets(colorTemplate)]]을 따른다.

## Corner radius

- 모든 UI 요소의 `border-radius`는 **8px 이하**로 제한한다.
- 버튼, 카드, 패널, dropdown, drop-up, 입력창, placeholder가 모두 이 규칙의 적용 대상이다.
- 캡슐형 UI를 만들기 위해 `999px` 또는 `50%`를 관성적으로 사용하지 않는다.
- 개별 작업에서 radius가 따로 지정되면 해당 지시를 우선한다.

### 명시적 예외

- 추천 영상 소스를 전환하는 **`YouTube ↔ Plainii` 스위치**는 이 제한에서 제외한다.
- 예외는 스위치 컨테이너와 그 내부 선택 버튼에만 적용하며, 주변 추천 영상 슬롯이나 패널에는 확장하지 않는다.
- 이 소스 선택기는 segmented control이 아니라 하나의 긴 toggle switch로 표현한다.
- `YouTube` 상태는 어두운 track과 왼쪽 thumb, `Plainii` 상태는 빨간 track과 오른쪽 thumb를 사용한다.
- 현재 활성화된 소스 이름만 track 안에 충분한 크기로 표시하며 기본 ON 상태는 `Plainii`이다.
- track은 텍스트와 thumb가 안정적으로 들어가는 정도로만 짧게 만들고, thumb는 가로보다 세로가 긴 직사각형을 사용한다.

## 현재 기본값

| 대상 | Radius |
| --- | ---: |
| 일반 버튼 및 입력창 | 최대 8px |
| 카드 및 패널 | 최대 8px |
| Dropdown / Drop-up | 최대 8px |
| Placeholder | 최대 8px |
| `YouTube ↔ Plainii` 스위치 | 별도 설계값 허용 |


# Color template
[[Assets(colorTemplate)]]

- `Plainii` 활성 상태와 주요 브랜드 강조에는 signature main을 사용한다.
- 작은 brand eyebrow처럼 더 밝은 강조가 필요할 때만 signature bright를 사용한다.
- 배경·패널·텍스트·border는 grey scale을 사용한다.
- YouTube 화면 안에서는 YouTube CSS variable을 우선하고, fallback 값으로 Plainii token을 사용한다.
- 신규 색상이 필요하면 이 노트와 `client/ui/assets/colors.css`를 함께 갱신한다.