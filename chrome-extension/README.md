# Resume Autofill - Chrome Extension

원티드, 로켓펀치 이력서를 잡코리아, 사람인, 인크루트 등에 자동으로 입력하는 Chrome 확장 프로그램입니다.

## 기능

- 📥 **이력서 추출**: 원티드, 로켓펀치에서 이력서 데이터 자동 추출
- 📝 **이력서 입력**: 잡코리아, 사람인, 인크루트에 자동 입력
- 💾 **로컬 저장**: 추출된 이력서 데이터를 브라우저에 안전하게 저장
- 🔘 **플로팅 버튼**: 지원 사이트에서 원클릭 추출/입력

## 지원 사이트

### 소스 (데이터 추출)
- ✅ 원티드 (wanted.co.kr)
- ✅ 로켓펀치 (rocketpunch.com)

### 타겟 (데이터 입력)
- ✅ 잡코리아 (jobkorea.co.kr)
- ✅ 사람인 (saramin.co.kr)
- ✅ 인크루트 (incruit.com)

## 설치 방법

### 1. 아이콘 생성

PNG 아이콘이 필요합니다. 아래 방법 중 하나를 선택하세요:

**방법 A: 온라인 변환기 사용**
1. `public/icons/icon.svg` 파일을 https://svgtopng.com 에서 변환
2. 16x16, 48x48, 128x128 크기로 각각 저장
3. `icons/` 폴더에 `icon16.png`, `icon48.png`, `icon128.png`로 저장

**방법 B: ImageMagick 사용 (터미널)**
```bash
# ImageMagick 설치 (macOS)
brew install imagemagick

# SVG를 PNG로 변환
convert -background none -resize 16x16 public/icons/icon.svg icons/icon16.png
convert -background none -resize 48x48 public/icons/icon.svg icons/icon48.png
convert -background none -resize 128x128 public/icons/icon.svg icons/icon128.png
```

**방법 C: 임시 아이콘 사용**
```bash
# 간단한 색상 아이콘 생성
convert -size 16x16 xc:'#667eea' icons/icon16.png
convert -size 48x48 xc:'#667eea' icons/icon48.png
convert -size 128x128 xc:'#667eea' icons/icon128.png
```

### 2. Chrome에 설치

1. Chrome 브라우저에서 `chrome://extensions` 접속
2. 우측 상단 **개발자 모드** 활성화
3. **압축해제된 확장 프로그램을 로드합니다** 클릭
4. `chrome-extension` 폴더 선택
5. 확장 프로그램이 설치됨!

## 사용 방법

### 이력서 추출 (원티드/로켓펀치)

1. 원티드에서 내 이력서 페이지 열기 (`https://www.wanted.co.kr/cv/...`)
2. 우측 하단 📄 플로팅 버튼 클릭 또는 확장 프로그램 팝업에서 **이력서 추출하기** 클릭
3. "이력서가 저장되었습니다" 메시지 확인

### 이력서 입력 (잡코리아/사람인/인크루트)

1. 잡코리아 이력서 작성 페이지 열기 (`https://www.jobkorea.co.kr/User/Resume/Write`)
2. 우측 하단 📝 플로팅 버튼 클릭 또는 확장 프로그램 팝업에서 **이력서 입력하기** 클릭
3. 자동으로 필드가 채워짐!

## 폴더 구조

```
chrome-extension/
├── manifest.json        # 확장 프로그램 설정
├── background.js        # 백그라운드 서비스 워커
├── popup.html          # 팝업 UI
├── popup.js            # 팝업 로직
├── content/
│   ├── extractor.js    # 이력서 추출 (원티드, 로켓펀치)
│   └── filler.js       # 이력서 입력 (잡코리아, 사람인, 인크루트)
├── styles/
│   ├── popup.css       # 팝업 스타일
│   └── content.css     # 콘텐츠 스크립트 스타일
├── icons/              # 아이콘 파일
└── public/
    └── icons/
        └── icon.svg    # 원본 SVG 아이콘
```

## 개발

### 수정 후 적용

1. 코드 수정
2. `chrome://extensions`에서 확장 프로그램 새로고침 버튼 클릭
3. 테스트할 페이지 새로고침

### 디버깅

- **팝업**: 팝업 UI에서 우클릭 → 검사
- **백그라운드**: `chrome://extensions` → 서비스 워커 클릭
- **콘텐츠 스크립트**: 해당 페이지에서 개발자 도구 열기

## 주의사항

1. **로그인 필요**: 각 사이트에 로그인된 상태에서 사용해야 합니다.
2. **수동 확인**: 자동 입력 후 반드시 내용을 확인해주세요.
3. **사이트 변경**: 각 사이트의 HTML 구조가 변경되면 동작하지 않을 수 있습니다.

## 라이선스

MIT License
