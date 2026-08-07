# Collectors

각 collector는 `../types.ts`의 `BehaviorCollector`를 구현하고 서로 독립적으로 관리합니다.
현재 collector 구현은 의도적으로 비워 두었습니다. 구현 후 `entrypoints/content.ts`의 `collectors` 배열에 주입합니다.

수집 항목과 개인정보 범위는 각 collector 구현자가 선택합니다. 활성화 전 해당 항목, 목적, 전송 대상, 보존 기간에 대한 사용자 동의가 연결되어야 합니다.
