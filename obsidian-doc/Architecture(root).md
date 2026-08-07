

# 클라이언트

크롬 익스텐션. 수시로 바뀌는 Youtube의 사이트 규격에 대응하여 유지보수 해야 함. 

[[Architecture(client)]]
- 요소 추출기
	- 영상 파트(custom UI의 지정된 파트에 남기기)
	- 원래 유튜브 알고리즘 추천영상 파트(드롭다운으로 접을 수 있게)
	- 댓글 파트(custom UI의 지정된 파트에 남기기)
- UI 배치 모듈 (각 요소추출기로 추출한 것, 백엔드에서 수신받은 것 합쳐서 자체 UI로)
	- 영상파트, 원래 추천영상 드롭다운, 댓글파트, ...
	- (핵심기능) 3rd party 추천 영상 전개
	- 알고리즘 steering 도구(mode 선택, 관심주제 입력, 기존 주제 관심도 조절)
- 데이터 Store
- 백엔드와의 데이터 송수신 관리 모듈
- 사용자 행동 수집 모듈
	- native YouTube/Plainii 추천 노출과 다음 영상 전환 연결
	- 영상 좋아요·싫어요와 댓글 반응의 상태 변화 기록
	- session 단위 정규화, batching, 중복 방지 전송

# 백엔드
[[Architecture(Backend)]]

- Convex는 제품 운영과 작업 조정의 중심이다.
- 로그인은 Clerk가 담당하고, Convex는 검증된 Clerk 사용자 ID를 제품 데이터의 소유자 키로 사용한다.
- Python worker는 AI agent와 GPU 계산을 각각 Cloud Run, Runpod Serverless로 분리한다.
- 추천은 단순 협업 필터링이 아니라, 사용자의 지식 상태와 맥락을 점진적으로 확장하는 Knowledge Tracing 기반 시스템이다.
- `Plainiium` 공개 저장소는 Clerk + Convex 템플릿과 추천 서비스 계약을 포함한다. 추천 엔진은 별도 provider로 개발·교체한다.

[[Architecture(recommendation)]]

# DB

동영상 정보, Knowledge, 사용자 정보와 작업 상태의 정본은 초기에는 Convex에 둔다. Cloud SQL은 대규모 분석 SQL 또는 외부 BI 등 명확한 요구가 생길 때 추가한다.
