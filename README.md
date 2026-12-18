# WorldFront (WorldWar2)

세계 지도 기반 영토 확장 전략 게임 프로젝트입니다. OpenFront에서 장르적 영감을 얻되, 자체 코드·규칙·UI로 개발합니다.

## Alpha 0.3 현재 구현
- 반응형 PC/모바일 UI
- PixiJS 기반 지도 렌더링
- GeoJSON 실제 국가 경계 데이터 로드 (외부 데이터 호스트 연결 필요)
- 전 세계 / 북아메리카 / 유럽 / 아시아 뷰 선택
- 현대 / 1940년대 / 1980년대 시대 선택 UI
- 플레이어가 국가 이름과 국기 이모지를 지정
- 시작 지점 선택 및 인접 타일 영토 확장 프로토타입
- 돈·식량·철강·석유·전력 자원 시스템
- 5초 단위 경제 틱과 기본 세수/소비/인구 변화
- 농장·공장·유전·발전소·도시·항구 건설
- 건설 비용·유지비 및 소유 영토 검증
- 브라우저 localStorage 자동 저장/복원

> 중요: 이번 Alpha 0.2는 실제 국가 경계 레이어를 추가한 첫 수직 기능 구현입니다. 영토 점령 로직은 아직 기존 개발용 육각 타일 기반이므로 실제 국가 경계와 완전히 일치하지 않습니다. 대륙 뷰 필터와 세부 행정구역(주·성·도) 독립 구현도 후속 작업입니다. 지도 GeoJSON은 외부 GitHub 데이터 URL에서 실행 시 가져오므로 인터넷 연결이 필요합니다. 시대 선택은 UI 단계이며, 시대별 국경·유닛·경제 규칙은 아직 구현되지 않았습니다. 게임 상태는 새로고침 시 초기화되며 멀티플레이/계정/서버 저장은 없습니다.

## 실행
요구 사항: Node.js 20 이상 권장.

```bash
npm install
npm run dev
```

빌드 확인:
```bash
npm run build
npm run preview
```

## GitHub Pages
저장소 Settings → Pages → Build and deployment에서 **GitHub Actions**를 선택합니다. main 브랜치에 push하면 `.github/workflows/deploy.yml`이 빌드 후 Pages에 배포합니다.

## 기술 스택
- React + TypeScript + Vite
- PixiJS 8 (2D 렌더링)
- GitHub Actions + GitHub Pages
- GeoJSON 국가 경계 데이터 (datasets/geo-countries 공개 저장소)

## 개발 단계
- Alpha 0.1: 기본 지도 프로토타입 및 국가 창설/영토 확장
- Alpha 0.2: 실제 국가 경계 레이어와 지역별 지도 뷰 1차 구현
- Alpha 0.3: 실제 경계 기반 점령 판정, 행정구역 데이터 및 지역 선택

## 문서
- [1단계 상세 개발 계획](docs/PHASE1_PLAN.md)
- [2단계 상세 개발 계획](docs/PHASE2_PLAN.md)\n- [3단계 상세 개발 계획](docs/PHASE3_PLAN.md)
- [개발 구조 및 규칙](docs/DEVELOPMENT.md)

## 현재 한계\n- GeoJSON 국경은 시각화 레이어이며, 실제 선택/점령 단위는 아직 개발용 육각 타일입니다.\n- 지역 선택은 세계/북아메리카/유럽/아시아 4개 뷰만 지원하며, 아프리카·남아메리카·오세아니아 및 ADM1(주·성) 데이터는 미완성입니다.\n- 항구는 현재 건설 및 수입 효과만 있으며 해안 검증/해상 무역은 미구현입니다.\n- localStorage 저장은 같은 브라우저/기기에 한정됩니다.\n\n## 라이선스
게임 코드와 외부 지리 데이터의 라이선스·출처 조건을 각각 확인한 뒤 명시할 예정입니다.
