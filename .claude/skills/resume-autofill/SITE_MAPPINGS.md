# 사이트별 필드 매핑 가이드

이 문서는 각 구직 사이트의 이력서 필드 구조와 매핑 방법을 정리합니다.

## 소스 사이트 (데이터 추출)

### 원티드 (Wanted)

**이력서 페이지 URL 패턴**: `https://www.wanted.co.kr/cv/{resume_id}`

**페이지 구조 특징**:
- SPA (Single Page Application)
- 섹션별로 구분되어 있음
- 기본정보, 학력, 경력, 스킬 등이 카드 형태로 표시

**추출 방법**:
```
1. browser_navigate로 이력서 URL 접속
2. browser_snapshot으로 페이지 구조 파악
3. 각 섹션에서 텍스트 추출
```

**주요 선택자 힌트**:
- 이름: 프로필 영역 상단
- 경력: "경력" 섹션 내 회사명, 기간, 설명
- 학력: "학력" 섹션 내 학교명, 전공, 기간
- 스킬: 태그 형태로 나열

---

### 로켓펀치 (Rocketpunch)

**이력서 페이지 URL 패턴**: `https://www.rocketpunch.com/@{username}`

**페이지 구조 특징**:
- 프로필 페이지와 이력서가 통합
- 타임라인 형식의 경력/학력 표시

---

## 타겟 사이트 (데이터 입력)

### 잡코리아 (JobKorea)

**이력서 편집 페이지**: `https://www.jobkorea.co.kr/User/Resume/Write`

**필드 매핑**:

| 공통 필드 | 잡코리아 필드명 | 입력 방식 |
|----------|----------------|----------|
| name | 이름 | textbox |
| email | 이메일 | textbox |
| phone | 휴대폰 | textbox |
| birth_date | 생년월일 | date picker |
| address | 주소 | textbox + 검색 |

**경력 입력**:
```
회사명 → 회사명 입력란
직급/직책 → 직급 선택 (dropdown)
부서 → 부서명 입력란
입사일 → 년/월 선택
퇴사일 → 년/월 선택 (재직중 체크박스)
담당업무 → textarea
```

**학력 입력**:
```
학교명 → 학교명 입력 (자동완성)
전공 → 전공 입력란
학위 → 학력구분 선택 (dropdown)
입학/졸업 → 년/월 선택
```

**입력 팁**:
- 학교명 입력 시 자동완성 목록에서 선택 필요
- 경력사항은 "경력추가" 버튼을 먼저 클릭해야 함
- 저장 버튼 클릭 전 모든 필수 필드 확인

---

### 사람인 (Saramin)

**이력서 편집 페이지**: `https://www.saramin.co.kr/zf_user/member/resume-manage`

**필드 매핑**:

| 공통 필드 | 사람인 필드명 | 입력 방식 |
|----------|-------------|----------|
| name | 이름 | textbox |
| email | 이메일 | textbox |
| phone | 연락처 | textbox |
| birth_date | 생년월일 | year/month/day select |
| address | 거주지역 | dropdown (시/구 선택) |

**경력 입력**:
```
회사명 → 회사명
직급 → 직급/직책 선택
부서 → 부서/팀
입사일 → 입사년월
퇴사일 → 퇴사년월
담당업무 → 담당업무
```

**입력 팁**:
- 탭 형식으로 섹션이 나뉨
- 각 섹션별로 "추가" 버튼 클릭 필요
- 주소는 시/구/동 순서로 선택

---

### 인크루트 (Incruit)

**이력서 편집 페이지**: `https://www.incruit.com/myincruit/resume`

**필드 매핑**:

| 공통 필드 | 인크루트 필드명 | 입력 방식 |
|----------|---------------|----------|
| name | 성명 | textbox |
| email | 이메일 | textbox |
| phone | 휴대전화 | textbox |
| birth_date | 생년월일 | YYYY.MM.DD 형식 |

---

## Playwright 입력 예시

### 텍스트 필드 입력
```javascript
// browser_type 사용
{
  "element": "이름 입력 필드",
  "ref": "name-input-ref",
  "text": "홍길동"
}
```

### 드롭다운 선택
```javascript
// browser_select_option 사용
{
  "element": "학력구분 선택",
  "ref": "education-type-ref",
  "values": ["대학교(4년)"]
}
```

### 폼 일괄 입력
```javascript
// browser_fill_form 사용
{
  "fields": [
    {"name": "이름", "type": "textbox", "ref": "ref1", "value": "홍길동"},
    {"name": "이메일", "type": "textbox", "ref": "ref2", "value": "hong@email.com"},
    {"name": "재직중", "type": "checkbox", "ref": "ref3", "value": "true"}
  ]
}
```

### 날짜 선택
```javascript
// 년/월 드롭다운이 분리된 경우
// 1. 년도 선택
// 2. 월 선택
// browser_select_option을 순차적으로 사용
```

## 공통 작업 흐름

1. **페이지 접속**: `browser_navigate`
2. **구조 파악**: `browser_snapshot`
3. **필드 식별**: snapshot에서 ref 값 확인
4. **데이터 입력**: `browser_type`, `browser_fill_form`, `browser_select_option`
5. **결과 확인**: `browser_snapshot` 또는 `browser_take_screenshot`

## 에러 처리

| 상황 | 해결 방법 |
|-----|----------|
| 로그인 필요 | 사용자에게 로그인 요청, 다시 시도 |
| 필드를 찾을 수 없음 | browser_snapshot으로 현재 페이지 재확인 |
| 드롭다운 옵션 없음 | 가장 유사한 옵션 선택 또는 사용자에게 확인 |
| 팝업/모달 | browser_handle_dialog로 처리 |
