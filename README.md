# 팝업스토어 판매 및 재고관리 시스템

팝업스토어 현장에서 판매·증정·재고를 관리하고, 마감 시 엑셀로 내려받을 수 있는 MVP 웹 앱입니다.

## 기술 스택

- Vue 3 + Vite
- Tailwind CSS
- Firebase Authentication (이메일/비밀번호)
- Firebase Firestore
- Firebase Hosting
- xlsx (엑셀 다운로드)

## 패키지 설치

```bash
npm install
```

## Firebase 프로젝트 설정

### 1. Firebase 콘솔에서 프로젝트 생성

1. [Firebase Console](https://console.firebase.google.com/) 접속
2. **프로젝트 추가** 클릭
3. 프로젝트 이름 입력 후 생성

### 2. 웹 앱 등록

1. 프로젝트 개요 → **웹 앱 추가** (`</>`)
2. 앱 닉네임 입력 후 등록
3. 표시되는 `firebaseConfig` 값을 복사

### 3. Authentication 활성화

1. **Authentication** → **시작하기**
2. **이메일/비밀번호** 제공업체 활성화

### 4. Firestore 활성화

1. **Firestore Database** → **데이터베이스 만들기**
2. 프로덕션 모드 또는 테스트 모드로 생성 (개발 중에는 개발용 규칙 사용 권장)

### 5. 환경 변수 설정

```bash
cp .env.example .env
```

`.env` 파일에 Firebase 설정 값을 입력합니다.

```env
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
```

### 6. `.firebaserc` 수정

```json
{
  "projects": {
    "default": "your-firebase-project-id"
  }
}
```

`your-firebase-project-id`를 실제 프로젝트 ID로 변경합니다.

## 초기 관리자 계정 생성

### 1. Authentication에 사용자 추가

1. Firebase Console → **Authentication** → **사용자**
2. **사용자 추가** 클릭
3. 관리자 이메일/비밀번호 입력 (예: `admin@popup.com`)

### 2. Firestore에 users 문서 생성

**Firestore** → **users** 컬렉션 → 문서 추가

- **문서 ID**: Authentication에서 생성된 `uid` (사용자 UID)
- **필드**:

| 필드 | 타입 | 값 예시 |
|------|------|---------|
| uid | string | (동일 UID) |
| email | string | admin@popup.com |
| name | string | 관리자 |
| role | string | admin |
| createdAt | timestamp | 현재 시각 |
| updatedAt | timestamp | 현재 시각 |

### 3. 판매자 계정 추가

동일한 방식으로 `role`을 `seller`로 설정합니다.

```json
{
  "uid": "판매자_UID",
  "email": "seller@popup.com",
  "name": "판매자1",
  "role": "seller",
  "createdAt": "...",
  "updatedAt": "..."
}
```

## 초기 상품/증정품 데이터 등록

1. 관리자 계정으로 로그인
2. **대시보드** → **초기 데이터 등록** 버튼 클릭
3. 판매 상품 4종, 증정품 5종이 자동 등록됩니다 (이미 있으면 건너뜀)

## 이미지 폴더 구조

상품 이미지는 Firebase Storage를 사용하지 않고 `public/images`에 직접 넣습니다.

```
public/
└── images/
    ├── products/
    │   ├── tin-100g.png
    │   ├── tin-200g.png
    │   ├── tin-large.png
    │   └── cote-set.jpg
    └── gifts/
        ├── pouch.png
        ├── shower-glove.png
        ├── soap-tray.png
        ├── guasha.png
        └── bath-soap-tray-set.png
```

Firestore에는 `imagePath` 문자열만 저장합니다.

- `/images/products/tin-100g.png`
- `/images/gifts/pouch.png`

이미지가 없거나 경로가 잘못되면 회색 placeholder와 "이미지 없음"이 표시됩니다.

## 로컬 실행

```bash
npm run dev
```

브라우저에서 `http://localhost:5173` 접속

## 빌드

```bash
npm run build
```

## Firebase 배포

### Firebase CLI 설치 (최초 1회)

```bash
npm install -g firebase-tools
firebase login
```

### Firestore 보안 규칙 배포

**개발용** (로그인 사용자 전체 읽기/쓰기):

```bash
# Windows PowerShell
Copy-Item firestore.rules.dev firestore.rules
firebase deploy --only firestore:rules
```

**운영용** (역할 기반 접근 제어):

```bash
# Windows PowerShell
Copy-Item firestore.rules.prod firestore.rules
firebase deploy --only firestore:rules
```

### Hosting 배포

```bash
npm run build
firebase deploy --only hosting
```

### 전체 배포

```bash
npm run deploy
```

## Firestore 보안 규칙

### 개발용 (`firestore.rules.dev`)

- 로그인한 사용자만 읽기/쓰기 가능

### 운영용 (`firestore.rules.prod`)

- 로그인한 사용자만 접근 가능
- `users`: 본인 정보만 읽기
- `products`, `gifts`: 로그인 사용자 읽기 / 관리자만 수정
- `sales`: 로그인 사용자 생성 / 관리자만 취소(수정)
- `stockLogs`: 로그인 사용자 생성 / 수정·삭제 불가
- `closingReports`: 관리자만 읽기·생성

## 사용자 권한

| 기능 | 관리자 | 판매자 |
|------|--------|--------|
| 대시보드 (전체) | O | O (일부) |
| 판매 입력 | O | O |
| 판매 내역 | O | O |
| 판매 취소 | O | X |
| 상품 관리 | O | X |
| 재고 관리 | O | X |
| 마감/엑셀 | O | X |

## 라우팅

| 경로 | 화면 |
|------|------|
| `/login` | 로그인 |
| `/dashboard` | 대시보드 |
| `/sales` | 판매 입력 |
| `/sales-history` | 판매 내역 |
| `/products` | 상품 관리 (관리자) |
| `/inventory` | 재고 관리 (관리자) |
| `/closing` | 마감 및 엑셀 (관리자) |

## Firestore 컬렉션

- `users` — 사용자 및 권한
- `products` — 판매 상품
- `gifts` — 증정품
- `sales` — 판매 내역
- `stockLogs` — 재고 변동 이력
- `closingReports` — 일일 마감 데이터

## 문제 해결

### Firestore 인덱스 오류

날짜 필터 사용 시 복합 인덱스가 필요할 수 있습니다. 콘솔 오류 링크를 클릭해 인덱스를 생성하거나:

```bash
firebase deploy --only firestore:indexes
```

### 로그인 후 "사용자 정보가 등록되지 않았습니다"

Firestore `users` 컬렉션에 해당 UID 문서가 있는지 확인하세요.
