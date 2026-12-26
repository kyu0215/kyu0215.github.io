# 영양왕족발

매장을 회전하거나 정문으로 들어가서 메뉴를 확인할 수 있는 3D 매장 소개 사이트입니다. WebGL 2를 쓸 수 없는 기기에서도 주차 안내와 영업시간, 메뉴, 전화 연결을 제공합니다.

## GitHub Pages

[영양왕족발 사이트](https://kyu0215.github.io/)는 `main` 브랜치의 `docs/`를 사용합니다. 이 폴더의 정적 파일을 그대로 게시하므로 배포용 빌드가 필요 없습니다.

| 수정할 내용 | 경로 |
| --- | --- |
| 가게 설명, 주차 안내, 주소와 지도 링크, 전화 연결 | `docs/index.html` |
| 매장 식사 및 포장 메뉴와 가격, 영업시간 | `docs/menu-data.js` (수정 후 `npm run menu`) |
| 3D 간판과 안내문, 검색 엔진에 쓰는 주소와 전화번호 | `docs/menu-data.js` (수정 후 `npm run menu`, 화면에 적은 주소와 전화 연결은 `docs/index.html`도 수정) |
| 검색 엔진에 알리는 상호 | `menu-html.cjs` (수정 후 `npm run menu`) |
| 공유 제목과 설명, 화면낭독기용 매장 안내 | `docs/index.html` |
| 화면 배치와 반응형 스타일 | `docs/style.css` |
| 매장과 소품 모델링 | `docs/model/` |
| 카메라, 회전, 실내 이동, 안내창 | `docs/viewer/` |
| 모바일 화질 설정 | `docs/quality.js` |
| 이벤트 날짜와 인사말 | `docs/events.js` |
| 이벤트 장식과 배경 | `docs/model/decorations.js`, `docs/style.css` |

## 이벤트 꾸미기

새해, 설날, 추석, 할로윈, 크리스마스에는 한국 날짜에 맞춰 매장과 배경이 자동으로 바뀌고, 기간이 지나면 평소 모습으로 돌아갑니다. 평소에는 이벤트 코드를 받지 않습니다.

- 며칠 전부터 꾸미려면 `docs/events.js`에서 해당 이벤트의 `before`를 늘립니다.
- 다른 날에 미리 보려면 주소 끝에 `?event=christmas`를 붙입니다. `newyear`, `seollal`, `chuseok`, `halloween`도 쓸 수 있고, `?event=none`은 평소 모습입니다.
- 설날과 추석은 2036년까지 적혀 있습니다. 그 뒤의 날짜는 `docs/events.js`에 추가합니다.

## 휴무 안내

쉬는 날에 사이트를 열면 휴무 팻말이 나옵니다. 쉬는 요일과 다음에 여는 시각은 `docs/menu-data.js`의 영업시간을 따릅니다. 다른 날에 미리 보려면 주소 끝에 `?closed=1`을 붙입니다.

## 로컬 작업

Node.js와 Chrome이 설치된 환경에서 `npm ci`로 도구를 설치합니다.

- `npm test`로 회전, 정문 출입, 주차 안내와 메뉴 동작을 검사합니다.
- `npm run test:mobile`로 모바일 렌더링 작업량을 확인합니다.
- `npm run test:fallback`으로 그래픽 기능 중단과 로딩 실패를 검사합니다.
- `npm run test:a11y`로 화면낭독기 안내와 키보드 이동, 주소 복사를 검사합니다.
- `npm run test:event`로 이벤트 날짜와 장식한 매장의 동작을 검사합니다.
- `npm run test:closed`로 휴무 팻말을 검사합니다.
- 메뉴나 가격, 영업시간을 바꾸면 `npm run menu`로 검색용 정보와 매장 안내, 화면낭독기용 표를 갱신합니다. 테스트의 기댓값은 자동으로 바뀝니다.
- 새 검사를 추가하려면 `(browser, url)`을 받는 파일을 만들고 `preview.cjs`의 `tasks`와 `package.json`, `.github/workflows/test.yml`에 이름을 더합니다.
- 새 문자를 추가하면 `npm run fonts`로 글꼴을 갱신합니다.
- 3D 코드에서 Three.js의 새 기능을 쓰면 `npm run three`로 필요한 기능만 담은 `docs/assets/three.min.js`를 갱신합니다.
- 3D 외관이나 영업시간을 바꾸면 `node preview.cjs poster`로 미리보기와 공유용 이미지를 갱신합니다.
- `npm run offline`으로 인터넷 없이 열 수 있는 `Youngyang.html`을 만듭니다.

GitHub에 푸시하거나 풀 리퀘스트를 열면 여섯 가지 테스트가 자동으로 실행됩니다. 배포를 막지는 않으므로 실패 알림을 받으면 바로 확인하세요.

테스트 캡처와 오프라인 HTML은 로컬에서 생성되며 배포에 포함되지 않습니다. Three.js와 글꼴의 라이선스는 `docs/assets/`에 있습니다.
