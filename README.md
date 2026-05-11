# 오늘의 명언 생성기

React + Vite 프론트엔드와 Express 서버, 그리고 Vercel 서버리스 API를 함께 사용하는 다국어 명언 웹앱입니다.

현재 버전은 두 가지 흐름을 함께 제공합니다.

- 로컬 명언 검색: 코드 안에 미리 준비된 명언 10개 검색
- 실제 명언 검색: OpenAI API + 웹 검색을 이용해 실제 명언과 실제 저자 찾기

또한 아래 기능을 포함합니다.

- 주제 입력
- 랜덤 명언 보기
- 언어 선택 드롭다운
- localStorage 저장 / 삭제
- 모바일 반응형 카드 UI

## 프로젝트 개요

이 프로젝트는 처음부터 지금 형태가 아니었습니다. 아래 순서로 발전했습니다.

1. React + Vite 기본 템플릿에서 시작
2. API 없이 로컬 명언 10개로 동작하는 버전 구현
3. Express 서버를 추가하고 OpenAI API 연결
4. 출력 언어 선택 기능 추가
5. 단순 생성형 명언이 아니라 실제 명언과 실제 저자를 찾는 방식으로 전환

즉, 지금의 웹앱은 "로컬 명언 학습용 버전"과 "실제 명언 검색 버전"이 함께 공존하는 구조입니다.

## 기술 스택

- Frontend: `React`, `Vite`
- Backend: `Express`, `Vercel Serverless Functions`, `cors`, `dotenv`
- AI / Search: `OpenAI Node SDK`
- Storage: `localStorage`

## 현재 기능

### 1) 로컬 명언 기능
- `명언 찾기`
- `랜덤 명언 보기`
- 앱 내부 배열의 10개 명언 사용

### 2) 실제 명언 검색 기능
- `실제 명언 찾기` 버튼 클릭
- 서버가 OpenAI API를 사용
- OpenAI가 웹 검색 도구를 통해 실제 명언과 실제 저자 조사
- 선택한 언어에 맞춰 명언 문장을 반환

### 3) 저장 기능
- 현재 화면의 명언 저장
- 저장 시 `text`, `author`, `topic`, `language` 보관
- 저장 목록에서 개별 삭제 가능

## 실행 환경 설정

프로젝트 루트에 `.env` 파일을 만들고 아래 값을 넣습니다.

```env
OPENAI_API_KEY=your_openai_api_key
```

로컬 Express 서버와 Vercel 서버리스 함수 모두 `OPENAI_API_KEY`를 사용합니다.

## 실행 방법

### 1) 프론트엔드만 실행

```bash
npm run dev
```

### 2) Express 서버만 실행

```bash
npm run server
```

### 3) 프론트엔드 + 서버 동시 실행

```bash
npm run dev:all
```

개발 중 프론트엔드는 Vite 프록시를 통해 `/api/quote` 요청을 `http://localhost:3001`로 전달합니다.

## 배포 환경

이 프로젝트는 두 환경을 모두 지원합니다.

### 로컬 개발 환경
- `server/index.js`가 Express 서버로 실행됩니다.
- Vite 개발 서버가 `/api/quote`를 로컬 Express 서버로 프록시합니다.

### Vercel 배포 환경
- `api/quote.js`가 서버리스 함수로 실행됩니다.
- 프론트의 `fetch('/api/quote')`는 Vercel 함수로 직접 연결됩니다.
- 이때 로컬 전용 `server/index.js`는 배포 환경에서 직접 실행되지 않습니다.

즉, 현재 구조는 다음과 같습니다.

- 로컬 개발: `Vite -> Express(/api/quote)`
- Vercel 배포: `Vercel Frontend -> api/quote.js`

## 사용 방법

1. 주제를 입력합니다. 예: `성공`, `위로`, `공부`, `꿈`
2. 언어를 선택합니다. 기본값은 `한국어`
3. 원하는 방식으로 버튼을 누릅니다.
   - `명언 찾기`: 로컬 명언 검색
   - `실제 명언 찾기`: OpenAI + 웹 검색 기반 실제 명언 검색
   - `랜덤 명언 보기`: 로컬 명언 랜덤 표시
4. 마음에 드는 명언은 `저장` 버튼으로 저장합니다.
5. 저장된 목록에서 `삭제` 버튼으로 개별 삭제합니다.

## 언어 선택 기능

지원 언어:

- `한국어`
- `English`
- `日本語`
- `中文`
- `Español`

중요한 규칙:

- 입력 주제 언어와 상관없이, 결과 명언은 반드시 선택한 출력 언어를 우선합니다.
- 예: 주제 `위로`, 언어 `日本語` -> 결과 명언은 일본어로 출력

## API 동작 방식

### 요청

`POST /api/quote`

```json
{
  "topic": "위로",
  "language": "日本語"
}
```

### 성공 응답 예시

```json
{
  "found": true,
  "quote": "希望は絶望の向こう側にある。",
  "author": "ヴィム・ヴェンダース",
  "topic": "위로",
  "language": "日本語"
}
```

### 실패 응답 예시

```json
{
  "message": "실제 명언과 실제 저자를 찾지 못했습니다."
}
```

## Vercel 배포 이슈와 수정 내용

배포 후 화면에 아래와 비슷한 에러가 날 수 있었습니다.

```text
Unexpected token 'T', "The page c"... is not valid JSON
```

원인:

- 프론트는 `/api/quote`가 항상 JSON을 반환한다고 가정하고 `response.json()`을 바로 호출했습니다.
- 하지만 Vercel에서는 로컬 Express 서버가 그대로 실행되지 않기 때문에, `/api/quote`가 HTML 오류 페이지를 반환하는 상황이 생길 수 있었습니다.
- 그 결과 브라우저가 HTML을 JSON으로 파싱하려다 에러가 발생했습니다.

수정 내용:

- `server/quoteService.js`를 추가해 실제 명언 검색 로직을 공용 모듈로 분리
- `api/quote.js`를 추가해 Vercel에서 직접 실행되는 서버리스 API 구현
- `server/index.js`는 로컬 개발용 Express 라우터로 정리
- `src/App.jsx`에서 JSON이 아닌 응답도 안전하게 처리하도록 개선

배포 시 꼭 확인할 점:

- Vercel 프로젝트 환경 변수에 `OPENAI_API_KEY` 등록
- 최신 커밋으로 다시 배포

## 주요 파일 구조

- `src/App.jsx`
  - 주제 입력
  - 언어 선택
  - 로컬 명언 검색
  - 실제 명언 검색 요청
  - 저장 / 삭제 처리

- `src/styles.css`
  - 전체 디자인
  - 카드 UI
  - 버튼 스타일
  - 반응형 스타일

- `server/index.js`
  - 로컬 개발용 Express 서버
  - `/api/quote` 라우터 연결

- `server/quoteService.js`
  - 실제 명언 검색 공용 로직
  - OpenAI 웹 검색 호출
  - 프롬프트 생성
  - 응답 파싱 및 오류 표준화

- `api/quote.js`
  - Vercel 서버리스 함수
  - 배포 환경에서 `/api/quote` 처리
  - `server/quoteService.js` 재사용

- `vite.config.js`
  - `/api` 프록시 설정

## 개발 과정과 주요 프롬프트

이 프로젝트는 사용자 요구사항이 단계적으로 확장되면서 만들어졌습니다. 아래는 실제 개발 방향을 결정한 핵심 요구사항 요약입니다.

### 단계 1: 로컬 명언 버전

핵심 요구:

> React + Vite 기본 프로젝트를 이용해서 “오늘의 명언 생성기” 웹앱을 먼저 API 없이 구현  
> 코드 안에 미리 준비된 명언 10개를 넣고 사용자가 주제를 입력하면 그 주제에 맞는 명언을 화면에 보여준다

이 단계에서 만들어진 핵심:

- `src/App.jsx`에 명언 배열 작성
- 주제 검색
- 랜덤 명언
- localStorage 저장 / 삭제

### 단계 2: OpenAI API 연결

핵심 요구:

> React에서 직접 OpenAI 호출하지 말 것  
> 반드시 `server/index.js`를 만들어 Express 서버 방식으로 구현  
> frontend는 `fetch("/api/quote")` 방식으로 서버 호출

이 단계에서 만들어진 핵심:

- `server/index.js` 생성
- Express + dotenv + OpenAI 연결
- 프론트/서버 분리 구조

### 단계 3: 언어 선택 기능 추가

핵심 요구:

> 사용자가 언어를 선택하면, GPT가 반드시 해당 언어로 명언을 생성  
> 주제 언어를 따라가지 말고 “선택한 출력 언어”를 최우선으로 사용

이 단계에서 만들어진 핵심:

- 언어 dropdown
- 결과 카드 언어 태그
- 저장 데이터에 `language` 포함

### 단계 4: 실제 명언 검색 + 실제 저자 표시

핵심 요구:

> “실제 명언 검색 + 실제 저자 표시”로 바꿔줘  
> API 키를 사용한 핵심이 빠졌으니 다시 핵심을 구현해줘

이 단계에서 만들어진 핵심:

- 단순 생성형 명언 제거
- OpenAI 웹 검색 기반 실제 명언 조사
- 실제 저자 검증
- `AI Generated` 제거

### 단계 5: Vercel 배포 대응

핵심 요구:

> vercel에 배포를 했는데 에러가 나는 이유가 뭔지 알려주고 수정해줘요

이 단계에서 만들어진 핵심:

- Vercel 서버리스 API 함수 추가
- 실제 명언 검색 로직 공용 모듈화
- HTML 오류 페이지를 JSON으로 오해하지 않도록 프론트 응답 처리 강화

## 현재 서버 핵심 프롬프트

현재 `server/index.js`의 핵심 프롬프트는 "새 명언 생성"이 아니라 "실제 명언 조사"에 맞춰져 있습니다.

요약하면 아래 규칙을 사용합니다.

```text
웹 검색을 사용해서 사용자가 입력한 주제와 관련된 실제 명언 1개를 찾아주세요.

- 입력된 주제의 언어를 따라가지 말고, 명언 quote는 반드시 선택 언어로만 반환
- 실제로 알려진 명언만 사용
- 문장을 새로 만들거나 조합하지 말 것
- author는 실제 저자만 사용
- 저자 귀속이 불분명하면 found=false 반환
- 설명 없이 JSON만 반환
```

그리고 서버 `instructions`에는 아래 방향이 들어갑니다.

```text
당신은 실제 명언을 조사하는 어시스턴트입니다.
반드시 웹 검색을 사용해 실제 명언과 실제 저자를 확인한 뒤 JSON만 반환하세요.
문장을 새로 만들지 말고, author를 추측하지 마세요.
```

## 현재 구현상의 주의점

- React에서 직접 OpenAI API를 호출하지 않습니다.
- 로컬 Express 서버와 Vercel 함수에서만 `OPENAI_API_KEY`를 읽습니다.
- 실제 명언 검색 결과는 웹 검색 품질에 영향을 받습니다.
- 따라서 대부분의 경우 실제 저자가 잘 반환되지만, 드물게 검색 결과가 부족하면 실패 응답이 나올 수 있습니다.
- 배포 환경에서는 `api/quote.js`가 실제 API 엔드포인트입니다.

## 검증 기록

아래 항목을 실제로 확인했습니다.

- `npm run lint` 통과
- `npm run build` 통과
- 영어 실제 명언 + 실제 저자 반환 확인
- 일본어 실제 명언 + 실제 저자 반환 확인
- 스페인어 실제 명언 + 실제 저자 반환 확인

예시 응답:

- English: `Marilyn vos Savant`
- 日本語: `ヴィム・ヴェンダース`
- Español: `Pedro Calderón de la Barca`

## 향후 개선 아이디어

- 명언 출처 URL을 UI에 함께 표시
- 검색 결과 신뢰도 기준 강화
- 검증된 명언 데이터셋/외부 명언 API 연동
- 저장 목록 필터링 기능 추가
