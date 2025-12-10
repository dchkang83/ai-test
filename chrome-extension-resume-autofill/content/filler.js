/**
 * 이력서 데이터 입력 Content Script
 * 잡코리아, 사람인, 인크루트 등 타겟 사이트에 이력서를 자동 입력합니다.
 */

(function() {
  'use strict';

  // 현재 사이트 감지
  const SITE_PATTERNS = {
    jobkorea: /jobkorea\.co\.kr\/(User\/Resume|user\/resume)/i,
    saramin: /saramin\.co\.kr\/zf_user\/(member\/)?resume/i,
    incruit: /incruit\.com\/myincruit\/resume/i
  };

  function detectSite() {
    const url = window.location.href;
    console.log('[Resume Autofill Filler] Current URL:', url);

    for (const [site, pattern] of Object.entries(SITE_PATTERNS)) {
      if (pattern.test(url)) {
        console.log('[Resume Autofill Filler] Detected site:', site);
        return site;
      }
    }
    console.log('[Resume Autofill Filler] No matching site pattern');
    return null;
  }

  // 유틸리티 함수들
  const utils = {
    // 딜레이
    delay: (ms) => new Promise(resolve => setTimeout(resolve, ms)),

    // 요소 찾기 (여러 셀렉터 시도)
    findElement: (selectors) => {
      for (const selector of selectors) {
        const el = document.querySelector(selector);
        if (el) return el;
      }
      return null;
    },

    // 입력 필드에 값 설정
    setInputValue: async (input, value) => {
      if (!input || !value) return false;

      input.focus();
      input.value = value;

      // React/Vue 등의 프레임워크를 위해 이벤트 발생
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
      input.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true }));

      await utils.delay(100);
      return true;
    },

    // 버튼/드롭다운 클릭
    clickElement: async (element) => {
      if (!element) return false;

      element.click();
      await utils.delay(200);
      return true;
    },

    // 텍스트로 요소 찾기
    findByText: (text, tag = '*') => {
      const elements = document.querySelectorAll(tag);
      for (const el of elements) {
        if (el.textContent.trim() === text) {
          return el;
        }
      }
      return null;
    },

    // 하이라이트 효과
    highlight: (element) => {
      if (!element) return;
      element.classList.add('resume-autofill-highlight');
      setTimeout(() => element.classList.remove('resume-autofill-highlight'), 1000);
    }
  };

  // 잡코리아 자동 입력
  async function fillJobkorea(resumeData) {
    const results = { success: [], failed: [] };

    try {
      // 이름
      const nameInput = document.querySelector('input[placeholder*="이름"], input[name*="name"]');
      if (nameInput && resumeData.basic_info?.name) {
        await utils.setInputValue(nameInput, resumeData.basic_info.name);
        utils.highlight(nameInput);
        results.success.push('이름');
      }

      // 이메일
      const emailInput = document.querySelector('input[placeholder*="이메일"], input[type="email"]');
      if (emailInput && resumeData.basic_info?.email) {
        await utils.setInputValue(emailInput, resumeData.basic_info.email);
        utils.highlight(emailInput);
        results.success.push('이메일');
      }

      // 전화번호
      const phoneInput = document.querySelector('input[placeholder*="휴대폰"], input[placeholder*="010"]');
      if (phoneInput && resumeData.basic_info?.phone) {
        const phone = resumeData.basic_info.phone.replace(/[^0-9]/g, '');
        const formattedPhone = phone.replace(/(\d{3})(\d{4})(\d{4})/, '$1-$2-$3');
        await utils.setInputValue(phoneInput, formattedPhone);
        utils.highlight(phoneInput);
        results.success.push('휴대폰번호');
      }

      // 자기소개 (이력서 제목이나 소개글)
      const introInput = document.querySelector('input[placeholder*="강점"], textarea[placeholder*="소개"]');
      if (introInput && resumeData.introduction) {
        const shortIntro = resumeData.introduction.substring(0, 100);
        await utils.setInputValue(introInput, shortIntro);
        utils.highlight(introInput);
        results.success.push('소개글');
      }

      // 경력 입력 (복잡한 폼이므로 첫 번째 경력만)
      if (resumeData.experience && resumeData.experience.length > 0) {
        const firstExp = resumeData.experience[0];

        // 회사명
        const companyInputs = document.querySelectorAll('input[placeholder*="회사명"], input[name*="company"]');
        if (companyInputs.length > 0 && firstExp.company_name) {
          await utils.setInputValue(companyInputs[0], firstExp.company_name);
          utils.highlight(companyInputs[0]);
          results.success.push('회사명');
        }

        // 담당업무
        const jobDescTextareas = document.querySelectorAll('textarea[placeholder*="업무"], textarea[placeholder*="성과"]');
        if (jobDescTextareas.length > 0) {
          const desc = firstExp.achievements?.map(a => `${a.title}\n${a.description}`).join('\n\n')
                    || firstExp.description || '';
          if (desc) {
            await utils.setInputValue(jobDescTextareas[0], desc);
            utils.highlight(jobDescTextareas[0]);
            results.success.push('담당업무');
          }
        }
      }

      // 스킬 입력 (버튼 클릭 방식)
      if (resumeData.skills && resumeData.skills.length > 0) {
        const skillButtons = document.querySelectorAll('button[class*="skill"], button[class*="tag"]');
        let skillCount = 0;

        for (const btn of skillButtons) {
          const btnText = btn.textContent.trim();
          if (resumeData.skills.some(skill =>
            skill.toLowerCase() === btnText.toLowerCase() ||
            btnText.toLowerCase().includes(skill.toLowerCase())
          )) {
            btn.click();
            skillCount++;
            await utils.delay(100);
          }
        }

        if (skillCount > 0) {
          results.success.push(`스킬 ${skillCount}개`);
        }
      }

    } catch (error) {
      console.error('[Resume Autofill] Jobkorea fill error:', error);
      results.failed.push(error.message);
    }

    return results;
  }

  // 사람인 자동 입력
  async function fillSaramin(resumeData) {
    const results = { success: [], failed: [] };

    try {
      // 이름
      const nameInput = document.querySelector('#name, input[name="name"]');
      if (nameInput && resumeData.basic_info?.name) {
        await utils.setInputValue(nameInput, resumeData.basic_info.name);
        utils.highlight(nameInput);
        results.success.push('이름');
      }

      // 이메일
      const emailInput = document.querySelector('#email, input[name="email"]');
      if (emailInput && resumeData.basic_info?.email) {
        await utils.setInputValue(emailInput, resumeData.basic_info.email);
        utils.highlight(emailInput);
        results.success.push('이메일');
      }

      // 연락처
      const phoneInput = document.querySelector('input[name*="phone"], input[name*="mobile"]');
      if (phoneInput && resumeData.basic_info?.phone) {
        await utils.setInputValue(phoneInput, resumeData.basic_info.phone);
        utils.highlight(phoneInput);
        results.success.push('연락처');
      }

    } catch (error) {
      console.error('[Resume Autofill] Saramin fill error:', error);
      results.failed.push(error.message);
    }

    return results;
  }

  // 인크루트 자동 입력
  async function fillIncruit(resumeData) {
    const results = { success: [], failed: [] };

    try {
      // 기본 정보 입력 로직
      const nameInput = document.querySelector('input[name*="name"]');
      if (nameInput && resumeData.basic_info?.name) {
        await utils.setInputValue(nameInput, resumeData.basic_info.name);
        results.success.push('성명');
      }

    } catch (error) {
      console.error('[Resume Autofill] Incruit fill error:', error);
      results.failed.push(error.message);
    }

    return results;
  }

  // 메인 입력 함수
  async function fillResume(resumeData) {
    const site = detectSite();
    let results = { success: [], failed: [] };

    showProgress('이력서 입력 중...');

    switch (site) {
      case 'jobkorea':
        results = await fillJobkorea(resumeData);
        break;
      case 'saramin':
        results = await fillSaramin(resumeData);
        break;
      case 'incruit':
        results = await fillIncruit(resumeData);
        break;
      default:
        results.failed.push('지원하지 않는 사이트입니다.');
    }

    hideProgress();

    return results;
  }

  // 진행 상태 오버레이
  function showProgress(message) {
    if (document.querySelector('.resume-autofill-overlay')) return;

    const overlay = document.createElement('div');
    overlay.className = 'resume-autofill-overlay';
    overlay.innerHTML = `
      <div class="resume-autofill-progress">
        <div class="spinner"></div>
        <h3>Resume Autofill</h3>
        <p class="status-text">${message}</p>
      </div>
    `;
    document.body.appendChild(overlay);
  }

  function hideProgress() {
    const overlay = document.querySelector('.resume-autofill-overlay');
    if (overlay) overlay.remove();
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

  // 메시지 리스너
  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'fillResume') {
      fillResume(request.data).then(results => {
        sendResponse({
          success: results.failed.length === 0,
          results: results
        });
      });
      return true; // 비동기 응답
    }

    if (request.action === 'getSiteInfo') {
      sendResponse({
        site: detectSite(),
        url: window.location.href,
        isTargetSite: detectSite() !== null
      });
    }

    return true;
  });

  // 플로팅 버튼 추가
  function addFloatingButton() {
    if (document.querySelector('.resume-autofill-float-btn')) return;

    const btn = document.createElement('button');
    btn.className = 'resume-autofill-float-btn';
    btn.innerHTML = '📝';
    btn.title = '저장된 이력서 입력하기';

    btn.addEventListener('click', async () => {
      // 저장된 이력서 가져오기
      chrome.storage.local.get(['resumeData'], async (result) => {
        if (result.resumeData) {
          showToast('이력서 입력을 시작합니다...', 'info');

          const fillResults = await fillResume(result.resumeData);

          if (fillResults.success.length > 0) {
            showToast(`${fillResults.success.join(', ')} 입력 완료!`, 'success');
          }
          if (fillResults.failed.length > 0) {
            showToast(`일부 항목 입력 실패: ${fillResults.failed.join(', ')}`, 'error');
          }
        } else {
          showToast('저장된 이력서가 없습니다. 먼저 원티드 등에서 이력서를 추출해주세요.', 'error');
        }
      });
    });

    document.body.appendChild(btn);
  }

  // 초기화
  function init() {
    const site = detectSite();
    if (site) {
      console.log(`[Resume Autofill] Target site detected: ${site}`);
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
