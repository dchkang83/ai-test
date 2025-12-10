/**
 * 이력서 데이터 추출 Content Script
 * 원티드, 로켓펀치 등 소스 사이트에서 이력서 데이터를 추출합니다.
 */

(function() {
  'use strict';

  // 현재 사이트 감지
  const SITE_PATTERNS = {
    wanted: /wanted\.co\.kr\/cv/,
    rocketpunch: /rocketpunch\.com\/@/
  };

  function detectSite() {
    const url = window.location.href;
    console.log('[Resume Autofill] Current URL:', url);

    for (const [site, pattern] of Object.entries(SITE_PATTERNS)) {
      if (pattern.test(url)) {
        console.log('[Resume Autofill] Detected site:', site);
        return site;
      }
    }
    console.log('[Resume Autofill] No matching site pattern');
    return null;
  }

  // 원티드 이력서 추출
  function extractWantedResume() {
    const resume = {
      source: 'wanted',
      extractedAt: new Date().toISOString(),
      basic_info: {},
      introduction: '',
      experience: [],
      education: [],
      skills: [],
      certificates: [],
      languages: [],
      portfolio_url: ''
    };

    try {
      // 기본 정보
      const nameInput = document.querySelector('input[name="name"]');
      const mobileInput = document.querySelector('input[name="mobile"]');
      const emailInput = document.querySelector('input[name="email"]');

      if (nameInput) resume.basic_info.name = nameInput.value;
      if (mobileInput) resume.basic_info.phone = mobileInput.value;
      if (emailInput) resume.basic_info.email = emailInput.value;

      // 간단 소개
      const introTextarea = document.querySelector('textarea[placeholder*="채용 담당자"]');
      if (introTextarea) {
        resume.introduction = introTextarea.value;
      }

      // 경력 정보 추출
      const experienceItems = document.querySelectorAll('[class*="experience"], [class*="career"]');
      document.querySelectorAll('input[name="company"], [class*="company"]').forEach((el, index) => {
        // 회사명 combobox 찾기
        const companyInputs = document.querySelectorAll('input[aria-autocomplete="list"]');
        companyInputs.forEach(input => {
          if (input.value && !resume.experience.find(e => e.company_name === input.value)) {
            const expItem = {
              company_name: input.value,
              position: '',
              start_date: '',
              end_date: '',
              is_current: false,
              description: ''
            };

            // 부모 요소에서 관련 정보 찾기
            const container = input.closest('[class*="item"], [class*="entry"], li');
            if (container) {
              // 날짜 정보
              const dateButtons = container.querySelectorAll('button');
              dateButtons.forEach(btn => {
                const text = btn.textContent.trim();
                if (/^\d{4}\.\d{2}$/.test(text)) {
                  if (!expItem.start_date) {
                    expItem.start_date = text;
                  } else if (!expItem.end_date) {
                    expItem.end_date = text;
                  }
                }
                if (text === '재직 중') {
                  expItem.is_current = true;
                  expItem.end_date = '재직 중';
                }
              });

              // 담당 업무
              const descTextarea = container.querySelector('textarea');
              if (descTextarea) {
                expItem.description = descTextarea.value;
              }
            }

            resume.experience.push(expItem);
          }
        });
      });

      // 학력 정보
      const educationSection = document.querySelector('[class*="education"]');
      if (educationSection) {
        const eduInputs = educationSection.querySelectorAll('input');
        // 학력 파싱 로직
      }

      // 스킬 정보 (태그 형태)
      const skillTags = document.querySelectorAll('[class*="skill"] [class*="tag"], [class*="skill"] button');
      skillTags.forEach(tag => {
        const skill = tag.textContent.trim();
        if (skill && !resume.skills.includes(skill)) {
          resume.skills.push(skill);
        }
      });

    } catch (error) {
      console.error('Resume extraction error:', error);
    }

    return resume;
  }

  // 로켓펀치 이력서 추출
  function extractRocketpunchResume() {
    const resume = {
      source: 'rocketpunch',
      extractedAt: new Date().toISOString(),
      basic_info: {},
      introduction: '',
      experience: [],
      education: [],
      skills: [],
      certificates: [],
      languages: [],
      portfolio_url: ''
    };

    try {
      // 기본 정보
      const nameEl = document.querySelector('.name, h1.title');
      if (nameEl) resume.basic_info.name = nameEl.textContent.trim();

      // 자기소개
      const bioEl = document.querySelector('.bio, .description');
      if (bioEl) resume.introduction = bioEl.textContent.trim();

      // 경력
      const careerItems = document.querySelectorAll('.career-item, .experience-item');
      careerItems.forEach(item => {
        const company = item.querySelector('.company-name, .title');
        const period = item.querySelector('.period, .date');
        const desc = item.querySelector('.description, .content');

        if (company) {
          resume.experience.push({
            company_name: company.textContent.trim(),
            position: '',
            start_date: period ? period.textContent.split('~')[0].trim() : '',
            end_date: period ? period.textContent.split('~')[1]?.trim() || '' : '',
            is_current: period?.textContent.includes('현재'),
            description: desc ? desc.textContent.trim() : ''
          });
        }
      });

      // 스킬
      const skillEls = document.querySelectorAll('.skill-tag, .tag');
      skillEls.forEach(el => {
        const skill = el.textContent.trim();
        if (skill && !resume.skills.includes(skill)) {
          resume.skills.push(skill);
        }
      });

    } catch (error) {
      console.error('Resume extraction error:', error);
    }

    return resume;
  }

  // 페이지에서 직접 데이터 추출 (DOM 기반)
  function extractFromDOM() {
    const site = detectSite();

    if (site === 'wanted') {
      return extractWantedResume();
    } else if (site === 'rocketpunch') {
      return extractRocketpunchResume();
    }

    return null;
  }

  // 향상된 원티드 추출 (페이지 전체 텍스트 파싱)
  function extractWantedResumeAdvanced() {
    const resume = {
      source: 'wanted',
      extractedAt: new Date().toISOString(),
      basic_info: {},
      introduction: '',
      experience: [],
      education: [],
      skills: [],
      certificates: [],
      languages: [],
      portfolio_url: ''
    };

    try {
      // 이름
      const nameInput = document.querySelector('input[placeholder="이름"], input[name="name"]');
      if (nameInput) resume.basic_info.name = nameInput.value;

      // 연락처
      const phoneInput = document.querySelector('input[placeholder="연락처"], input[name="mobile"]');
      if (phoneInput) resume.basic_info.phone = phoneInput.value;

      // 이메일
      const emailInput = document.querySelector('input[placeholder="이메일"], input[name="email"]');
      if (emailInput) resume.basic_info.email = emailInput.value;

      // 간단 소개 (textarea)
      const introAreas = document.querySelectorAll('textarea');
      introAreas.forEach(area => {
        const placeholder = area.getAttribute('placeholder') || '';
        if (placeholder.includes('채용 담당자') || placeholder.includes('간단') || placeholder.includes('소개')) {
          resume.introduction = area.value;
        }
      });

      // 경력 섹션 찾기
      const allTextareas = document.querySelectorAll('textarea');
      const allInputs = document.querySelectorAll('input');

      // 회사명 input들 (combobox)
      const companyInputs = document.querySelectorAll('[role="combobox"]');
      const processedCompanies = new Set();

      companyInputs.forEach(input => {
        const companyName = input.textContent?.trim() || input.value?.trim();
        if (companyName && !processedCompanies.has(companyName) && companyName !== '회사명') {
          processedCompanies.add(companyName);

          // 가장 가까운 리스트 아이템 찾기
          const listItem = input.closest('li, [class*="item"]');

          const expItem = {
            company_name: companyName,
            position: '',
            employment_type: '정규직',
            start_date: '',
            end_date: '',
            is_current: false,
            achievements: []
          };

          if (listItem) {
            // 날짜 버튼들 찾기
            const buttons = listItem.querySelectorAll('button');
            buttons.forEach(btn => {
              const text = btn.textContent.trim();
              if (/^\d{4}\.\d{2}$/.test(text)) {
                if (!expItem.start_date) {
                  expItem.start_date = text;
                } else if (!expItem.end_date) {
                  expItem.end_date = text;
                }
              }
              if (text === '재직 중') {
                expItem.is_current = true;
                expItem.end_date = '재직 중';
              }
              if (['정규직', '계약직', '인턴', '프리랜서', '파트타임'].includes(text)) {
                expItem.employment_type = text;
              }
            });

            // 주요 성과들
            const nestedItems = listItem.querySelectorAll('li li, [class*="achievement"]');
            nestedItems.forEach(nested => {
              const titleInput = nested.querySelector('input[placeholder*="주요 성과"], input[name="title"]');
              const descTextarea = nested.querySelector('textarea');

              if (titleInput || descTextarea) {
                expItem.achievements.push({
                  title: titleInput?.value || '',
                  description: descTextarea?.value || ''
                });
              }
            });
          }

          resume.experience.push(expItem);
        }
      });

      // 학력 섹션 - 텍스트에서 추출
      const pageText = document.body.innerText;

      // 스킬 - 버튼이나 태그에서 추출
      const techKeywords = ['Java', 'JavaScript', 'Python', 'React', 'Vue', 'Node', 'Spring',
                           'TypeScript', 'Docker', 'MySQL', 'PostgreSQL', 'MongoDB', 'AWS',
                           'Git', 'HTML', 'CSS', 'PHP', 'Swift', 'Kotlin', 'Go', 'Rust'];

      const allButtons = document.querySelectorAll('button');
      allButtons.forEach(btn => {
        const text = btn.textContent.trim();
        if (techKeywords.some(keyword => text.toLowerCase().includes(keyword.toLowerCase()))) {
          if (!resume.skills.includes(text)) {
            resume.skills.push(text);
          }
        }
      });

    } catch (error) {
      console.error('Advanced extraction error:', error);
    }

    return resume;
  }

  // 메시지 리스너
  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'extractResume') {
      const site = detectSite();
      let resumeData = null;

      if (site === 'wanted') {
        resumeData = extractWantedResumeAdvanced();
      } else if (site === 'rocketpunch') {
        resumeData = extractRocketpunchResume();
      }

      sendResponse({
        success: resumeData !== null,
        site: site,
        data: resumeData
      });
    }

    if (request.action === 'getSiteInfo') {
      sendResponse({
        site: detectSite(),
        url: window.location.href,
        isSourceSite: detectSite() !== null
      });
    }

    return true;
  });

  // 플로팅 버튼 추가
  function addFloatingButton() {
    if (document.querySelector('.resume-autofill-float-btn')) return;

    const btn = document.createElement('button');
    btn.className = 'resume-autofill-float-btn';
    btn.innerHTML = '📄';
    btn.title = '이력서 추출하기';

    btn.addEventListener('click', async () => {
      const site = detectSite();
      let resumeData = null;

      showToast('이력서 추출 중...', 'info');

      if (site === 'wanted') {
        resumeData = extractWantedResumeAdvanced();
      } else if (site === 'rocketpunch') {
        resumeData = extractRocketpunchResume();
      }

      if (resumeData && resumeData.basic_info.name) {
        // 스토리지에 저장
        chrome.storage.local.set({ resumeData }, () => {
          showToast(`${resumeData.basic_info.name}님의 이력서가 저장되었습니다!`, 'success');
        });
      } else {
        showToast('이력서를 추출할 수 없습니다. 이력서 페이지인지 확인해주세요.', 'error');
      }
    });

    document.body.appendChild(btn);
  }

  // 토스트 알림
  function showToast(message, type = 'info') {
    const existing = document.querySelector('.resume-autofill-toast');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.className = `resume-autofill-toast ${type}`;
    toast.textContent = message;
    document.body.appendChild(toast);

    setTimeout(() => toast.remove(), 3000);
  }

  // 초기화
  function init() {
    const site = detectSite();
    if (site) {
      console.log(`[Resume Autofill] Detected site: ${site}`);
      addFloatingButton();
    }
  }

  // DOM이 준비되면 초기화
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
