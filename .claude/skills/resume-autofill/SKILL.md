---
name: resume-autofill
description: 이력서 URL에서 데이터를 추출하고 다른 구직 사이트에 자동 입력. 원티드, 잡코리아, 사람인 등 이력서 마이그레이션 시 사용.
---

# 이력서 자동 입력 (Resume Autofill)

이력서 사이트 URL에서 데이터를 추출하여 다른 구직 사이트의 이력서 양식에 자동으로 입력하는 skill입니다.

## 지원 사이트

### 소스 (데이터 추출)
- 원티드 (wanted.co.kr)
- 로켓펀치 (rocketpunch.com)

### 타겟 (데이터 입력)
- 잡코리아 (jobkorea.co.kr)
- 사람인 (saramin.co.kr)
- 인크루트 (incruit.com)

## 사용 방법

### Step 1: 이력서 데이터 추출

사용자가 소스 이력서 URL을 제공하면:

1. Playwright MCP를 사용하여 해당 페이지에 접속
2. 페이지 스냅샷을 분석하여 이력서 정보 추출
3. 추출된 데이터를 구조화된 형식으로 저장

### Step 2: 타겟 사이트에 입력

사용자가 타겟 사이트 이력서 편집 페이지 URL을 제공하면:

1. Playwright MCP를 사용하여 해당 페이지에 접속
2. 추출된 이력서 데이터를 각 필드에 매핑
3. 폼 필드에 자동 입력

## 추출할 데이터 필드

```json
{
  "basic_info": {
    "name": "이름",
    "email": "이메일",
    "phone": "전화번호",
    "birth_date": "생년월일",
    "address": "주소"
  },
  "education": [
    {
      "school_name": "학교명",
      "major": "전공",
      "degree": "학위 (학사/석사/박사)",
      "start_date": "입학년월",
      "end_date": "졸업년월",
      "status": "상태 (졸업/재학/휴학/중퇴)"
    }
  ],
  "experience": [
    {
      "company_name": "회사명",
      "position": "직책/직급",
      "department": "부서",
      "start_date": "입사년월",
      "end_date": "퇴사년월",
      "is_current": "재직중 여부",
      "description": "담당 업무"
    }
  ],
  "skills": ["기술스택 목록"],
  "certificates": [
    {
      "name": "자격증명",
      "issuer": "발급기관",
      "date": "취득일"
    }
  ],
  "languages": [
    {
      "language": "언어",
      "level": "수준",
      "test_name": "시험명",
      "score": "점수"
    }
  ],
  "introduction": "자기소개",
  "portfolio_url": "포트폴리오 URL"
}
```

## 작업 흐름 예시

### 예시 1: 원티드 -> 잡코리아

```
사용자: 원티드 이력서 URL https://www.wanted.co.kr/cv/xxx 에서 데이터를 추출해서 잡코리아에 입력해줘

Claude 수행 작업:
1. 원티드 이력서 페이지 접속 (로그인 필요시 사용자에게 안내)
2. browser_snapshot으로 페이지 분석
3. 이력서 데이터 추출 및 구조화
4. 사용자에게 추출된 데이터 확인 요청
5. 잡코리아 이력서 편집 페이지 URL 요청
6. 잡코리아 페이지 접속
7. browser_fill_form으로 데이터 입력
8. 입력 완료 후 스크린샷으로 확인
```

### 예시 2: 데이터만 추출

```
사용자: 이 이력서 URL에서 데이터만 추출해줘

Claude 수행 작업:
1. 해당 페이지 접속
2. 데이터 추출
3. JSON 형식으로 사용자에게 표시
```

## 자동 로그인 설정

프로젝트 루트의 `.env` 파일에 로그인 정보를 설정하면 자동 로그인이 가능합니다.

### .env 파일 설정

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

### 자동 로그인 흐름

로그인 페이지가 감지되면 다음 순서로 자동 로그인을 수행합니다:

#### 원티드 (Wanted) 로그인
```
1. 로그인 페이지 감지 (id.wanted.co.kr/login)
2. "이메일로 계속하기" 버튼 클릭
3. 이메일 입력 → 다음
4. 비밀번호 입력 → 로그인
5. 원래 요청한 페이지로 리다이렉트 확인
```

#### 사람인 (Saramin) 로그인
```
1. 로그인 페이지 감지 (saramin.co.kr/zf_user/auth)
2. 아이디 입력
3. 비밀번호 입력
4. 로그인 버튼 클릭
```

#### 잡코리아 (JobKorea) 로그인 - 카카오톡 소셜 로그인
```
1. 로그인 페이지 감지 (jobkorea.co.kr/login)
2. "카카오 로그인" 버튼 클릭
3. 카카오 로그인 페이지로 이동
4. 카카오 계정 이메일/전화번호 입력
5. 카카오 계정 비밀번호 입력
6. 로그인 버튼 클릭
7. (필요시) 카카오 동의 화면에서 "동의하고 계속하기" 클릭
8. 잡코리아로 리다이렉트 확인
```

### .env 파일 읽기

자동 로그인 시 프로젝트 루트의 `.env` 파일을 읽어서 로그인 정보를 가져옵니다:

```bash
# Bash로 .env 읽기
source /Users/deokjoonkang/dev/projects/gundam/money-project/resume-ai/.env
echo $WANTED_EMAIL
```

## 주의사항

1. **로그인 필요**: 대부분의 이력서 페이지는 로그인이 필요합니다. `.env` 파일에 로그인 정보를 설정하면 자동 로그인됩니다.

2. **개인정보 보호**: 추출된 데이터는 세션 내에서만 사용되며 저장되지 않습니다.

3. **사이트 구조 변경**: 각 사이트의 HTML 구조가 변경되면 추출/입력이 실패할 수 있습니다.

4. **수동 확인 필요**: 자동 입력 후 반드시 사용자가 내용을 검토해야 합니다.

## 관련 파일

- [SITE_MAPPINGS.md](./SITE_MAPPINGS.md) - 사이트별 필드 매핑 정보
