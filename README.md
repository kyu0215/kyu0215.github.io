# 영양왕족발

매장을 회전하거나 정문으로 들어가서 메뉴를 확인할 수 있는 3D 매장 소개 사이트입니다. WebGL 2를 쓸 수 없는 기기에서도 주차 안내와 메뉴, 전화 연결을 제공합니다.

## GitHub Pages

[영양왕족발 사이트](https://kyu0215.github.io/)는 `main` 브랜치의 `docs/`를 사용합니다. 이 폴더의 정적 파일을 그대로 게시하므로 배포용 빌드가 필요 없습니다.

| 수정할 내용 | 경로 |
| --- | --- |
| 가게 설명, 주차 안내, 전화 연결 | `docs/index.html` |
| 매장 식사 및 포장 메뉴와 가격 | `docs/menu-data.js` |
| 화면 배치와 반응형 스타일 | `docs/style.css` |
| 매장과 소품 모델링 | `docs/model/` |
| 카메라, 회전, 실내 이동, 안내창 | `docs/viewer/` |
| 모바일 화질 설정 | `docs/quality.js` |

## 로컬 작업

Node.js와 Chrome이 설치된 환경에서 `npm ci`로 도구를 설치합니다.

- `npm test`로 회전, 정문 출입, 주차 안내와 메뉴 동작을 검사합니다.
- `npm run test:mobile`로 모바일 렌더링 작업량을 확인합니다.
- `npm run test:fallback`으로 그래픽 기능 중단과 로딩 실패를 검사합니다.
- 새 문자를 추가하면 `npm run fonts`로 글꼴을 갱신합니다.
- 3D 외관을 바꾸면 `node preview.cjs poster`로 미리보기를 갱신합니다.
- `npm run offline`으로 인터넷 없이 열 수 있는 `Youngyang.html`을 만듭니다.

테스트 캡처와 오프라인 HTML은 로컬에서 생성되며 배포에 포함되지 않습니다. Three.js와 글꼴의 라이선스는 `docs/assets/`에 있습니다.
