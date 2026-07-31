# 차곡(Chagok) — VS Code Codex 개발 인계서

## 0. 가장 먼저 알아야 할 것

현재 제공되는 자료는 완성된 원본 소스코드가 아니라 확정된 UI 캡처와 브랜드 가이드다.
따라서 기존 소스를 임의로 상상해 수정하지 말고, 아래 5개 이미지를 시각적 원본(source of truth)으로 삼아 React 화면을 픽셀 수준으로 복원한다.

우선순위는 다음과 같다.

1. `references/01_home.png`
2. `references/02_add_song.png`
3. `references/03_archive.png`
4. `references/04_random_pick.png`
5. `references/00_brand_guide.png`

화면 캡처와 문서 내용이 충돌하면 화면 캡처를 우선한다. 기능 구현을 이유로 레이아웃, 색상, 문구, 카드 비율을 바꾸지 않는다.

---

## 1. Codex에 처음 붙여넣을 마스터 요청문

아래 문장을 VS Code의 Codex 채팅에 그대로 붙여넣는다.

```text
이 폴더에 있는 references/ 이미지 5장을 먼저 모두 확인해줘.

이 프로젝트는 토스 앱인토스에 출시할 비게임 WebView 미니앱 ‘차곡’이다. 노래방에서 다시 부르고 싶은 노래를 개인 보관함에 저장하고, 검색·정렬하거나 무작위로 한 곡을 꺼내는 앱이다.

절대 조건:
1. references/01_home.png, 02_add_song.png, 03_archive.png, 04_random_pick.png의 UI를 시각적 원본으로 사용한다.
2. 디자인을 재해석하거나 더 예쁘게 바꾸지 않는다. 색상, 여백, 타이포 위계, 카드 비율, 둥근 모서리, 버튼 위치, 문구를 캡처와 같게 유지한다.
3. 앱의 검은 배경과 형광 라임 포인트 컬러를 유지한다. 라이트 테마로 바꾸지 않는다.
4. 기능 구현 때문에 UI를 바꾸지 않는다. 필요한 로딩·빈 상태·오류 상태도 기존 디자인 언어 안에서 최소한으로 추가한다.
5. 먼저 UI 복원과 모바일 반응형 검증을 완료한 뒤 기능을 연결한다.
6. 공식 Apps in Toss SDK의 현재 안정 버전과 공식 WebView 프로젝트 구조를 사용한다. 임의로 .ait 파일을 만들거나 ZIP 확장자를 바꾸지 말고, 반드시 공식 ait build 명령으로 생성한다.
7. appName은 chagoksong, displayName은 차곡이다.
8. 콘솔 아이콘 URL은 https://static.toss.im/appsintoss/61379/2a38983e-68bd-4912-9bf3-2a05c8073c08.png 이다.
9. 기존 워크트리가 있으면 먼저 파일 구조와 package.json을 조사하고, 사용자 변경사항은 보존한다.
10. 모호한 점 때문에 진행이 막히지 않는 한 질문부터 하지 말고, 합리적인 기본값으로 구현한 뒤 가정을 보고한다.

기술 방향:
- React + TypeScript 기반
- 앱인토스 비게임 WebView
- 앱 화면은 모바일 우선
- 초기 저장은 localStorage 어댑터로 구현하되, 추후 getAnonymousKey + 서버 DB로 바꿀 수 있도록 Repository 인터페이스로 분리
- 음악 검색은 UI에서 공급자를 직접 호출하지 말고 MusicSearchProvider 인터페이스를 사용
- MVP 검색 공급자는 Apple iTunes Search를 서버 프록시 뒤에서 사용
- 멜론 MCP는 상업적 사용·앨범커버 재표시·캐싱 조건이 확인되기 전에는 운영 공급자로 연결하지 않음
- 가사 전문 또는 미리보기 음원 재생은 이번 범위에서 제외

구현 순서:
A. 프로젝트와 공식 앱인토스 설정을 점검한다.
B. 네 화면을 mock 데이터로 먼저 복원한다.
C. 홈 → 검색 → 저장 → 보관함 검색/정렬/삭제 → 랜덤 한 곡 흐름을 연결한다.
D. 모바일 뷰포트에서 캡처와 비교해 시각 검수한다.
E. lint, typecheck, test, production build를 실행한다.
F. 마지막에만 공식 ait build를 실행해 chagoksong.ait를 만든다.

완료 조건:
- 홈, 곡 추가, 내 차곡, 랜덤 결과 네 화면이 모두 존재
- 360px, 390px, 430px 폭에서 가로 스크롤 없음
- 새로고침 후 저장곡 유지
- 동일 공급자 곡 ID의 중복 저장 방지
- 검색어가 없을 때 검색 요청하지 않음
- 앨범 이미지 실패 시 브랜드 음표 placeholder 표시
- 랜덤 결과에서 ‘다시 꺼내기’와 ‘이 곡 기억해둘게’가 동작
- appName/displayName/icon 설정이 콘솔 정보와 정확히 일치
- 생성된 .ait가 공식 ait build 산출물임

먼저 현재 폴더를 조사한 뒤 짧은 작업 계획을 보여주고 바로 구현해줘.
```

---

## 2. 서비스 정의

- 한글 이름: 차곡
- 영문 이름: Chagok
- appName: `chagoksong`
- 한글 부제: 내 노래를 차곡차곡
- 영문 부제: Your Personal Song Archive
- 핵심 가치: 좋아하는 노래, 잘 부르는 노래, 다음에 다시 부르고 싶은 노래를 한곳에 모으고 필요할 때 바로 꺼낸다.
- 핵심 사용자 흐름: 진입 → 노래 검색 → 차곡에 저장 → 내 차곡 탐색 → 한 곡 무작위 선택

---

## 3. 브랜드와 디자인 토큰

```css
:root {
  --color-bg: #000000;
  --color-surface: #111111;
  --color-surface-elevated: #171717;
  --color-border: #303030;
  --color-text: #f7f7f7;
  --color-text-secondary: #a8adb7;
  --color-lime: #ccff00;
  --color-lime-dark: #9fc800;
  --radius-control: 14px;
  --radius-card: 18px;
  --radius-cover: 16px;
}
```

폰트는 토스 WebView에서 사용할 수 있는 공식 TDS 글꼴 또는 시스템 한글 산세리프를 우선 사용한다.
임의의 장식 폰트는 추가하지 않는다. 제목은 매우 굵고, 본문은 높은 가독성을 유지한다.

브랜드 특징:

- 배경은 순수 검정에 가깝다.
- 인터랙션 포인트는 `#CCFF00` 형광 라임이다.
- 카드와 입력창은 검정보다 한 단계 밝은 표면색과 얇은 회색 테두리를 사용한다.
- 앨범 커버가 중심이며, 정보가 없을 때 라임 음표 placeholder를 사용한다.
- 과한 그림자, 그라데이션, 유리 효과, 토스 블루를 새로 넣지 않는다.

---

## 4. 화면별 고정 명세

### 4.1 홈 — `01_home.png`

- 최상단 왼쪽: 차곡 아이콘, `차곡`, `내 노래를 차곡차곡.`
- 최상단 오른쪽: 검색 아이콘 버튼, 라임색 `+` 버튼
- 영문 eyebrow: `MY SONG ARCHIVE`
- 대형 헤드라인: `기억하고 싶은 노래를 한 장씩 차곡.`
- 소개 문구 두 줄
- 통계 카드 2개: `내 차곡 / 12곡`, `최근 차곡 / 기태`
- 랜덤 선택 카드: `오늘 뭐 부르지?`, 주사위 그래픽, `한 곡 꺼내기`
- `내 차곡` 섹션, 설명, 내부 검색창, 정렬 셀렉트
- 아래는 3열 앨범 그리드
- 모바일 화면에서 카드 폭은 동일하고 이미지 비율은 1:1

### 4.2 새로운 곡 차곡하기 — `02_add_song.png`

- 상단 원형 뒤로가기와 `새로운 곡 차곡하기`
- 검색 입력창과 라임색 `검색` 버튼
- 검색 예시 및 `+ 차곡` 안내 문구
- 결과는 세로 리스트 카드
- 각 카드: 60px 안팎의 앨범 커버, 제목, 가수·앨범, 오른쪽 상태 버튼
- 미저장 상태: 라임 테두리 `+ 차곡`
- 저장 상태: 회색 계열 `담김`
- 화면 전체에서 검색 결과 카드 폭과 높이를 동일하게 유지

### 4.3 내 차곡 — `03_archive.png`

- 제목 `내 차곡`
- 설명 `12곡이 차곡차곡 쌓였어요.`
- 검색 입력창과 `최근 담은 순` 셀렉트
- 3열 앨범 그리드
- 각 항목은 정사각 앨범 커버, 굵은 곡명, 작은 가수명
- 긴 제목은 한 줄 말줄임
- 별도 카드 배경 없이 검은 배경 위에 앨범 커버가 정렬됨

### 4.4 오늘의 차곡 — `04_random_pick.png`

- 바닥 화면 위에 중앙 정렬된 bottom sheet 또는 modal
- 상단 라벨 `오늘의 차곡`
- 대형 정사각 앨범 커버
- 굵은 곡명, 가수명, 가능할 경우 작은 앨범명
- 보조 버튼 `다시 꺼내기`
- 라임색 주요 버튼 `이 곡 기억해둘게`
- sheet 상단에는 짧은 drag handle
- 배경은 어둡게 dim 처리하며 원래 홈 화면의 구조가 희미하게 보여야 함

---

## 5. 데이터 모델과 인터페이스

```ts
export type Song = {
  provider: 'apple_itunes' | 'melon';
  providerSongId: string;
  title: string;
  artist: string;
  album?: string;
  artworkUrl?: string;
};

export type SavedSong = Song & {
  savedAt: string;
  singCount: number;
  lastPickedAt?: string;
};

export type SongSort =
  | 'recent'
  | 'oldest'
  | 'title'
  | 'artist'
  | 'mostPicked';

export interface MusicSearchProvider {
  search(query: string): Promise<Song[]>;
}

export interface SongRepository {
  list(): Promise<SavedSong[]>;
  save(song: Song): Promise<SavedSong>;
  remove(provider: Song['provider'], providerSongId: string): Promise<void>;
  markPicked(provider: Song['provider'], providerSongId: string): Promise<void>;
}
```

중복 판단 키:

```text
provider + ":" + providerSongId
```

localStorage 키:

```text
chagok:saved-songs:v1
```

---

## 6. 권장 라우트

```text
/              홈
/songs/new     새로운 곡 차곡하기
/archive       내 차곡
```

랜덤 결과는 홈 위 modal/bottom sheet로 처리해도 되고 `/pick` 라우트로 처리해도 된다.
뒤로가기는 브라우저 및 앱인토스 WebView 내비게이션과 충돌하지 않도록 웹 라우터의 history를 사용한다.

---

## 7. 음악 검색 및 서버 결정

### MVP

```text
차곡 WebView → 차곡 서버 프록시 → Apple iTunes Search → 정규화된 Song[]
```

앱에서 Apple API를 직접 호출하지 않는다. 서버는 공급자 응답을 위의 `Song` 형태로 변환한다.

권장 검색 엔드포인트:

```http
GET /api/music/search?q=박효신
```

응답 예시:

```json
{
  "items": [
    {
      "provider": "apple_itunes",
      "providerSongId": "123456789",
      "title": "야생화",
      "artist": "박효신",
      "album": "야생화 - Single",
      "artworkUrl": "https://..."
    }
  ]
}
```

### 운영 저장 구조

초기 UI 검증은 localStorage로 완료한다. 이후 비게임 미니앱용 `getAnonymousKey()`를 받아 서버에서 사용자를 구분한다.
클라이언트가 사용자 키를 임의 생성해 운영 식별자로 사용하지 않는다.

### 멜론

멜론은 한국 곡 검색 품질 면에서 유리하지만, 다음 사항을 서면으로 확인하기 전에는 운영 Provider로 넣지 않는다.

- 외부 상용 미니앱에서 반복 호출 가능 여부
- 앨범커버의 외부 앱 재표시 가능 여부
- 곡 메타데이터 저장 및 캐싱 가능 범위
- 호출량, 비용, 제한 정책

---

## 8. 앱인토스 고정 정보

```text
appName: chagoksong
displayName: 차곡
type: 비게임 WebView
primaryColor: #CCFF00
icon: https://static.toss.im/appsintoss/61379/2a38983e-68bd-4912-9bf3-2a05c8073c08.png
```

중요:

- 현재 공식 Apps in Toss WebView SDK와 설정 스키마를 문서에서 확인하고 사용한다.
- 오래된 예시의 config 필드를 그대로 추측하지 않는다.
- `.ait`는 수동 패키징하지 않는다.
- 최종 산출물은 공식 CLI의 `ait build`로 만든다.
- `appName`, `displayName`, `icon`은 콘솔 등록 정보와 문자 단위로 일치시킨다.

---

## 9. 기능 범위

이번 출시 범위:

- 곡명 또는 가수명 검색
- 검색 결과 앨범커버·곡명·가수·앨범 표시
- 차곡 저장 및 저장 상태 표시
- 저장곡 목록
- 저장곡 내부 검색
- 최근 담은 순 등 정렬
- 저장곡 삭제
- 랜덤 한 곡 선택
- 랜덤 다시 뽑기
- 새로고침 후 저장 유지

후순위:

- 방문 날짜별 노래방 기록
- 월별·계절별 통계
- 친구 공유
- 커뮤니티
- 노래 맞히기
- 가사
- 음원 재생

후순위 기능을 선제적으로 UI에 추가하지 않는다.

---

## 10. 시각 검수 체크리스트

- [ ] 검정 배경이 회색이나 네이비로 바뀌지 않았는가
- [ ] 라임색이 `#CCFF00`으로 유지되는가
- [ ] 헤드라인 줄바꿈이 캡처와 유사한가
- [ ] 홈과 보관함의 앨범 그리드가 3열인가
- [ ] 앨범 커버가 모두 1:1인가
- [ ] 검색 결과는 그리드가 아니라 세로 리스트인가
- [ ] 랜덤 결과가 중앙 sheet 형태인가
- [ ] 버튼 높이, 테두리, radius가 캡처와 유사한가
- [ ] 긴 곡명이 레이아웃을 밀지 않고 말줄임되는가
- [ ] 360px 폭에서 가로 스크롤이 없는가
- [ ] iOS/Android safe area를 고려했는가
- [ ] 이미지 실패 시 라임 음표 placeholder가 나오는가
- [ ] 임의의 네비게이션 바나 하단 탭을 추가하지 않았는가

---

## 11. Codex에 두 번째로 줄 검수 요청문

UI가 구현된 다음 아래 문장을 사용한다.

```text
이제 기능 추가를 멈추고 시각 검수만 해줘.
references/01_home.png부터 04_random_pick.png까지 각 화면을 현재 앱과 비교하고,
레이아웃, 간격, 색상, 글자 크기와 굵기, 카드 비율, 버튼 크기, 줄바꿈이 다른 부분을 표로 정리해.
그 다음 차이가 큰 순서대로 수정해.
새 UI 요소나 새 기능은 추가하지 마.
360x800, 390x844, 430x932 뷰포트에서 각각 스크린샷을 만들고 가로 스크롤과 잘림도 확인해.
```

---

## 12. Codex에 마지막으로 줄 빌드 요청문

```text
UI와 기능 검수가 끝났으니 이제 앱인토스 출시 빌드를 진행해줘.
공식 앱인토스 문서에서 현재 WebView SDK와 ait CLI 사용법을 다시 확인하고,
appName=chagoksong, displayName=차곡, icon URL이 콘솔 정보와 정확히 일치하는지 검증해.
lint, typecheck, test, production build를 모두 통과시킨 뒤에만 공식 ait build를 실행해.
.ait를 수동 생성하거나 기존 zip의 확장자를 바꾸면 안 돼.
성공하면 생성된 chagoksong.ait의 절대 경로, 실행한 명령, SDK/CLI 버전, 검증 결과를 보고해.
실패하면 오류 로그를 숨기지 말고 원인과 수정 내용을 보고한 뒤 다시 빌드해.
```

---

## 13. 공식 참고 문서

- WebView SDK 연동: https://developers-apps-in-toss.toss.im/ai-vibe-coding/tutorials/webview
- SDK 3.x 마이그레이션: https://developers-apps-in-toss.toss.im/development/sdk-3.x
- 비게임 사용자 식별키: https://developers-apps-in-toss.toss.im/user-hash-key/develop.html
- UI/UX 가이드: https://developers-apps-in-toss.toss.im/design/consumer-ux-guide

