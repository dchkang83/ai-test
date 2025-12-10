/**
 * Popup Script
 * 팝업 UI의 상호작용을 처리합니다.
 */

// 사이트 정보
const SITES = {
  wanted: { name: '원티드', type: 'source', color: '#3366ff' },
  rocketpunch: { name: '로켓펀치', type: 'source', color: '#1abc9c' },
  jobkorea: { name: '잡코리아', type: 'target', color: '#0066cc' },
  saramin: { name: '사람인', type: 'target', color: '#00a651' },
  incruit: { name: '인크루트', type: 'target', color: '#ff6600' }
};

// DOM 요소
const elements = {
  siteName: document.getElementById('site-name'),
  savedResumeInfo: document.getElementById('saved-resume-info'),
  btnExtract: document.getElementById('btn-extract'),
  btnFill: document.getElementById('btn-fill'),
  btnClear: document.getElementById('btn-clear'),
  previewSection: document.getElementById('preview-section'),
  previewContent: document.getElementById('preview-content'),
  logContent: document.getElementById('log-content')
};

// 로그 추가
function addLog(message, type = 'info') {
  const logItem = document.createElement('p');
  logItem.className = `log-item ${type}`;
  logItem.textContent = `[${new Date().toLocaleTimeString()}] ${message}`;
  elements.logContent.insertBefore(logItem, elements.logContent.firstChild);

  // 로그 최대 개수 제한
  while (elements.logContent.children.length > 50) {
    elements.logContent.removeChild(elements.logContent.lastChild);
  }
}

// 현재 탭 정보 가져오기
async function getCurrentTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

// 현재 사이트 감지
function detectSiteFromUrl(url) {
  if (!url) return null;

  // 원티드 - 이력서 페이지
  if (url.includes('wanted.co.kr/cv')) return 'wanted';

  // 로켓펀치 - 프로필 페이지
  if (url.includes('rocketpunch.com/@')) return 'rocketpunch';

  // 잡코리아 - 이력서 작성/관리 페이지
  if (url.includes('jobkorea.co.kr/User/Resume') ||
      url.includes('jobkorea.co.kr/user/resume')) return 'jobkorea';

  // 사람인 - 이력서 페이지
  if (url.includes('saramin.co.kr/zf_user/member/resume') ||
      url.includes('saramin.co.kr/zf_user/resume')) return 'saramin';

  // 인크루트 - 이력서 페이지
  if (url.includes('incruit.com/myincruit/resume')) return 'incruit';

  return null;
}

// UI 업데이트
async function updateUI() {
  try {
    const tab = await getCurrentTab();
    const site = detectSiteFromUrl(tab?.url);

    // 현재 사이트 표시
    if (site && SITES[site]) {
      elements.siteName.textContent = SITES[site].name;
      elements.siteName.style.color = SITES[site].color;

      // 버튼 활성화
      if (SITES[site].type === 'source') {
        elements.btnExtract.disabled = false;
        elements.btnFill.disabled = true;
      } else {
        elements.btnExtract.disabled = true;
        elements.btnFill.disabled = false;
      }
    } else {
      elements.siteName.textContent = '지원하지 않는 사이트';
      elements.siteName.style.color = '#999';
      elements.btnExtract.disabled = true;
      elements.btnFill.disabled = true;
    }

    // 저장된 이력서 정보 표시
    const result = await chrome.storage.local.get(['resumeData']);
    if (result.resumeData) {
      const resume = result.resumeData;
      elements.savedResumeInfo.innerHTML = `
        <div class="resume-summary">
          <p class="resume-name">${resume.basic_info?.name || '이름 없음'}</p>
          <p class="resume-meta">
            📧 ${resume.basic_info?.email || '-'}<br>
            📱 ${resume.basic_info?.phone || '-'}<br>
            🏢 경력 ${resume.experience?.length || 0}개<br>
            🔧 스킬 ${resume.skills?.length || 0}개<br>
            📅 추출: ${new Date(resume.extractedAt).toLocaleString()}
          </p>
        </div>
      `;
      elements.btnClear.disabled = false;
      elements.btnFill.disabled = SITES[site]?.type !== 'target';

      // 미리보기
      updatePreview(resume);
    } else {
      elements.savedResumeInfo.innerHTML = '<p class="no-data">저장된 이력서가 없습니다.</p>';
      elements.btnClear.disabled = true;
      elements.btnFill.disabled = true;
      elements.previewSection.classList.add('hidden');
    }
  } catch (error) {
    addLog(`UI 업데이트 오류: ${error.message}`, 'error');
  }
}

// 미리보기 업데이트
function updatePreview(resume) {
  if (!resume) {
    elements.previewSection.classList.add('hidden');
    return;
  }

  elements.previewSection.classList.remove('hidden');

  let html = '';

  // 기본 정보
  if (resume.basic_info) {
    html += `
      <div class="preview-item">
        <span class="preview-label">기본 정보:</span>
        <span class="preview-value">
          ${resume.basic_info.name || '-'} / ${resume.basic_info.email || '-'}
        </span>
      </div>
    `;
  }

  // 소개
  if (resume.introduction) {
    html += `
      <div class="preview-item">
        <span class="preview-label">소개:</span>
        <span class="preview-value">${resume.introduction.substring(0, 100)}...</span>
      </div>
    `;
  }

  // 경력
  if (resume.experience && resume.experience.length > 0) {
    const expList = resume.experience
      .slice(0, 3)
      .map(e => e.company_name)
      .join(', ');
    html += `
      <div class="preview-item">
        <span class="preview-label">경력 (${resume.experience.length}개):</span>
        <span class="preview-value">${expList}${resume.experience.length > 3 ? '...' : ''}</span>
      </div>
    `;
  }

  // 스킬
  if (resume.skills && resume.skills.length > 0) {
    const skillList = resume.skills.slice(0, 5).join(', ');
    html += `
      <div class="preview-item">
        <span class="preview-label">스킬 (${resume.skills.length}개):</span>
        <span class="preview-value">${skillList}${resume.skills.length > 5 ? '...' : ''}</span>
      </div>
    `;
  }

  elements.previewContent.innerHTML = html;
}

// 이력서 추출
async function extractResume() {
  try {
    addLog('이력서 추출 시작...', 'info');
    elements.btnExtract.disabled = true;
    elements.btnExtract.textContent = '⏳ 추출 중...';

    const tab = await getCurrentTab();

    // Content Script에 메시지 전송
    const response = await chrome.tabs.sendMessage(tab.id, { action: 'extractResume' });

    if (response && response.success && response.data) {
      // 저장
      await chrome.storage.local.set({ resumeData: response.data });
      addLog(`✅ ${response.data.basic_info?.name || '이름 없음'}님의 이력서 추출 완료!`, 'success');
      await updateUI();
    } else {
      addLog('❌ 이력서 추출 실패. 이력서 페이지인지 확인해주세요.', 'error');
    }
  } catch (error) {
    addLog(`❌ 오류: ${error.message}`, 'error');
  } finally {
    elements.btnExtract.disabled = false;
    elements.btnExtract.textContent = '📥 이력서 추출하기';
  }
}

// 이력서 입력
async function fillResume() {
  try {
    addLog('이력서 입력 시작...', 'info');
    elements.btnFill.disabled = true;
    elements.btnFill.textContent = '⏳ 입력 중...';

    const result = await chrome.storage.local.get(['resumeData']);
    if (!result.resumeData) {
      addLog('❌ 저장된 이력서가 없습니다.', 'error');
      return;
    }

    const tab = await getCurrentTab();

    // Content Script에 메시지 전송
    const response = await chrome.tabs.sendMessage(tab.id, {
      action: 'fillResume',
      data: result.resumeData
    });

    if (response && response.success) {
      addLog(`✅ 이력서 입력 완료! (${response.results.success.join(', ')})`, 'success');
    } else {
      addLog(`⚠️ 일부 항목 입력 실패: ${response?.results?.failed?.join(', ') || '알 수 없는 오류'}`, 'error');
    }
  } catch (error) {
    addLog(`❌ 오류: ${error.message}`, 'error');
  } finally {
    elements.btnFill.disabled = false;
    elements.btnFill.textContent = '📝 이력서 입력하기';
  }
}

// 저장 데이터 삭제
async function clearData() {
  try {
    if (confirm('저장된 이력서 데이터를 삭제하시겠습니까?')) {
      await chrome.storage.local.remove(['resumeData']);
      addLog('🗑️ 저장된 이력서가 삭제되었습니다.', 'info');
      await updateUI();
    }
  } catch (error) {
    addLog(`❌ 삭제 오류: ${error.message}`, 'error');
  }
}

// 이벤트 리스너
elements.btnExtract.addEventListener('click', extractResume);
elements.btnFill.addEventListener('click', fillResume);
elements.btnClear.addEventListener('click', clearData);

// 초기화
document.addEventListener('DOMContentLoaded', () => {
  addLog('팝업이 열렸습니다.', 'info');
  updateUI();
});

// 스토리지 변경 감지
chrome.storage.onChanged.addListener((changes, namespace) => {
  if (namespace === 'local' && changes.resumeData) {
    updateUI();
  }
});
