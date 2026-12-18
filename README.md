# WorldFront (WorldWar2)

세계 지도 기반 실시간 영토 확장 전략 게임 프로젝트입니다. OpenFront에서 장르적 영감을 얻되, 자체 코드·규칙·UI로 개발합니다.

## Alpha 0.1 현재 구현
- 반응형 PC/모바일 웹 UI
- PixiJS 기반 인터랙티브 지도 렌더링
- 전 세계 / 북아메리카 / 유럽 / 아시아 지도 선택
- 현대 / 1940년대 / 1980년대 시대 선택 UI
- 플레이어가 국가 이름과 국기 이모지를 지정
- 지도 위 육지 타일을 시작 지점으로 선택해 국가 창설
- 인접한 빈 타일을 클릭해 영토 확장
- 기본 영토·인구 지수 표시
- GitHub Pages 자동 빌드/배포 워크플로

> 현재 지도는 개발용 단순화된 벡터 실루엣이며 실제 국경 데이터가 아닙니다. 시대 선택은 UI 단계이며, 시대별 지도·유닛·경제 규칙은 후속 단계에서 구현합니다. 게임 상태는 로컬 메모리에만 있으며 새로고침 시 초기화됩니다. 멀티플레이/계정/서버 저장 기능은 아직 없습니다.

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

## 개발 단계
- Alpha 0.1: 기본 지도 프로토타입 및 국가 창설/영토 확장
- Alpha 0.2: 실제 지리 데이터, 대륙별 지도, 국가별 행정구역 지도 (계획 단계)

## 문서
- [1단계 상세 개발 계획](docs/PHASE1_PLAN.md)
- [2단계 상세 개발 계획](docs/PHASE2_PLAN.md)
- [개발 구조 및 규칙](docs/DEVELOPMENT.md)

## 라이선스
아직 라이선스를 지정하지 않았습니다. 공개 배포 전 코드와 지도 데이터의 라이선스를 명시할 예정입니다.
