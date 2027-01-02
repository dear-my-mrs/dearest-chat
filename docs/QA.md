# QA

## 실행

```
npm install
npx playwright install chromium webkit
npx playwright test
```

모의 API와 시험용 데이터만 쓴다. 실제 API 주소로 나가는 요청은 막혀 있어 비용이 생기지 않는다.

| 파일 | 내용 |
|---|---|
| `generation.spec.mjs` | 생성 실패, 재시도, 중간 끊김, 중복 요청 |
| `delete-and-prefs.spec.mjs` | 삭제 범위, 즐겨찾기, 설정 저장 |
| `reading.spec.mjs` | 생성 중과 생성 뒤에 읽던 자리와 이미지가 그대로인지 |
| `chat-ui.spec.mjs` | 스크롤, 화면 폭 8종, 하단 액션, 형광펜 |
| `memory.spec.mjs` | 20~500턴 전 회상, 전체 전달, 자동 정리, 대사 형식 |
| `flows.spec.mjs` | 모든 창과 탭, 뒤로 가기, 테마 8종, 키보드 위치, 동기화 병합, 백업 |
| `devices.spec.mjs` | 폰과 컴퓨터를 오갈 때 대화가 뜨는지, 서로 지우지 않는지 |
| `organize.spec.mjs` | 정리 답변이 잘리거나 형식이 틀려도 받은 내용을 살리는지 |
| `cache.spec.mjs` | 카본 요청 앞부분 유지, 전체 전달 상한, 자동 정리 반복 방지 |
| `original-parity.spec.mjs` | 전체 전달 기본값, 옮겨 온 RP 도우미 도구 |
| `people-tab.spec.mjs`, `people.spec.mjs` | 인물 탭, 보류 제안, 골라서 보내기, 관계도 |
| `backup.spec.mjs` | 원본 백업 왕복, 고친 곳만 바뀌는지 |
| `ambient.spec.mjs` | 날씨·시간대·음악 창과 효과 |
| `transcript.spec.mjs` | 로그 저장 범위, 형식, 파일 내용 |
| `scenario.spec.mjs` | 29단계 통합 시나리오 |

## 배포 전 기준

1. 고친 문제는 고치기 전 코드에서 실패하는 테스트를 먼저 만든다.
2. 전체 테스트를 통과한다. 간헐적 실패는 다시 돌려 넘기지 말고 원인을 찾는다.
3. 바뀐 화면은 PC와 모바일 폭에서 직접 본다.
4. 아래 구분을 지켜 보고한다.

| 확인 방법 | 이렇게 적는다 |
|---|---|
| Playwright Chrome, Edge | PC 브라우저 확인 |
| Playwright WebKit, Pixel 설정 | 에뮬레이션 확인. iPhone이나 Android 기기 확인으로 적지 않는다 |
| 실제 기기 | 기기 이름과 OS, Safari인지 홈 화면 앱인지 함께 적는다 |
| 모의 API | 요청에 들어갔는지까지만 확인. 모델이 활용했는지는 별도 |

## 실기기에서만 확인할 수 있는 것

- iPhone 키보드를 연 채 입력, 전송, 닫기, 화면 회전 (Safari와 홈 화면 앱 각각)
- 생성 중 화면 잠금과 앱 전환 뒤 복귀
- 한글 입력기 조합
