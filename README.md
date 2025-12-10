# Resume AI - 이력서 자동 입력 시스템

원티드, 로켓펀치 등의 이력서를 잡코리아, 사람인, 인크루트 등에 자동으로 입력하는 도구입니다.

## 지원 사이트

### 소스 (데이터 추출)
- 원티드 (wanted.co.kr)
- 로켓펀치 (rocketpunch.com)

### 타겟 (데이터 입력)
- 잡코리아 (jobkorea.co.kr)
- 사람인 (saramin.co.kr)
- 인크루트 (incruit.com)

---

## 방법 1: Chrome 확장 프로그램 사용

브라우저에서 직접 이력서를 추출하고 입력할 수 있는 확장 프로그램입니다.

### 설치 방법

#### 1. 아이콘 생성 (최초 1회)

```bash
# Node.js가 설치되어 있다면
cd chrome-extension-resume-autofill
node scripts/generate-icons.js

# 또는 ImageMagick 사용
brew install imagemagick
convert -background none -resize 16x16 public/icons/icon.svg icons/icon16.png
convert -background none -resize 48x48 public/icons/icon.svg icons/icon48.png
convert -background none -resize 128x128 public/icons/icon.svg icons/icon128.png
```

#### 2. Chrome에 확장 프로그램 설치

1. Chrome 브라우저에서 `chrome://extensions` 접속
2. 우측 상단 **개발자 모드** 활성화
3. **압축해제된 확장 프로그램을 로드합니다** 클릭
4. `chrome-extension-resume-autofill` 폴더 선택
5. 확장 프로그램 설치 완료!

### 사용 방법

#### 이력서 추출 (원티드/로켓펀치)

1. 원티드에서 내 이력서 페이지 열기 (`https://www.wanted.co.kr/cv/...`)
2. 우측 하단 📄 플로팅 버튼 클릭
3. 또는 확장 프로그램 팝업에서 **이력서 추출하기** 클릭
4. "이력서가 저장되었습니다" 메시지 확인

#### 이력서 입력 (잡코리아/사람인/인크루트)

1. 잡코리아 이력서 작성 페이지 열기
2. 우측 하단 📝 플로팅 버튼 클릭
3. 또는 확장 프로그램 팝업에서 **이력서 입력하기** 클릭
4. 자동으로 필드가 채워짐!

---

## 방법 2: Claude Code Skill 사용

Claude Code에서 Playwright MCP를 활용하여 이력서를 추출하고 입력합니다.

### 사전 준비

#### 1. Playwright MCP 서버 설치

Claude Code에 Playwright MCP 서버가 연결되어 있어야 합니다.

```bash
# MCP 서버 목록 확인
claude mcp list
```

Playwright가 없다면 추가:

```bash
claude mcp add playwright -- npx @anthropic-ai/mcp-playwright
```

#### 2. 환경 변수 설정 (선택사항 - 자동 로그인용)

`.env` 파일을 생성하고 로그인 정보를 입력하면 자동 로그인이 가능합니다.

```bash
cp .env.example .env
```

`.env` 파일 내용:

```bash
# 원티드
WANTED_EMAIL=your-email@example.com
WANTED_PASSWORD=your-password

# 사람인
SARAMIN_ID=your-id
SARAMIN_PASSWORD=your-password

# 잡코리아 (카카오 로그인)
JOBKOREA_KAKAO_EMAIL=your-kakao-email@example.com
JOBKOREA_KAKAO_PASSWORD=your-kakao-password
```

### 사용 방법

Claude Code에서 다음과 같이 요청하면 됩니다:

#### 이력서 추출 및 입력

```
원티드 이력서 URL https://www.wanted.co.kr/cv/xxx 에서 데이터를 추출해서 잡코리아에 입력해줘
```

#### 이력서 데이터만 추출

```
이 이력서 URL에서 데이터만 추출해줘: https://www.wanted.co.kr/cv/xxx
```

### 작업 흐름

1. **페이지 접속**: Playwright로 이력서 페이지 접속
2. **로그인 처리**: 로그인이 필요하면 `.env` 정보로 자동 로그인 (또는 수동 안내)
3. **데이터 추출**: 페이지 스냅샷 분석 후 이력서 정보 추출
4. **데이터 확인**: 추출된 데이터를 사용자에게 표시
5. **타겟 입력**: 잡코리아/사람인 등에 자동 입력
6. **결과 확인**: 입력 완료 후 스크린샷으로 확인

---

## 프로젝트 구조

```
ai-test/
├── README.md                 # 이 파일
├── CLAUDE.md                 # Claude Code 설정
├── .env                      # 로그인 정보 (git 제외)
├── .env.example              # 환경변수 예시
├── .gitignore
│
├── chrome-extension-resume-autofill/  # Chrome 확장 프로그램 (이력서 자동입력)
│   ├── manifest.json
│   ├── background.js
│   ├── popup.html
│   ├── popup.js
│   ├── content/
│   │   ├── extractor.js     # 이력서 추출
│   │   └── filler.js        # 이력서 입력
│   ├── styles/
│   └── icons/
│
└── .claude/
    └── skills/
        └── resume-autofill/  # Claude Code Skill
            ├── SKILL.md
            └── SITE_MAPPINGS.md
```

---

## 주의사항

1. **로그인 필요**: 각 사이트에 로그인된 상태에서 사용해야 합니다.
2. **수동 확인 필수**: 자동 입력 후 반드시 내용을 확인해주세요.
3. **개인정보 보호**: `.env` 파일은 절대 git에 커밋하지 마세요.
4. **사이트 변경**: 각 사이트의 HTML 구조가 변경되면 동작하지 않을 수 있습니다.

---

## 라이선스

MIT License
