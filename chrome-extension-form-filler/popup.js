/**
 * Form Capture & Fill - Popup Script
 */

// DOM 요소
const elements = {
  currentUrl: document.getElementById('current-url'),
  btnCapture: document.getElementById('btn-capture'),
  btnFill: document.getElementById('btn-fill'),
  btnClearAll: document.getElementById('btn-clear-all'),
  savedList: document.getElementById('saved-list')
};

// 현재 탭 정보 가져오기
async function getCurrentTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

// 페이지 키 생성 (URL에서 쿼리 파라미터 제거)
function getPageKey(url) {
  try {
    const urlObj = new URL(url);
    return urlObj.origin + urlObj.pathname;
  } catch {
    return url;
  }
}

// UI 업데이트
async function updateUI() {
  const tab = await getCurrentTab();

  // 현재 URL 표시
  if (tab?.url) {
    const displayUrl = tab.url.length > 50 ? tab.url.substring(0, 50) + '...' : tab.url;
    elements.currentUrl.textContent = displayUrl;
    elements.currentUrl.title = tab.url;
  }

  // 저장된 데이터 불러오기
  loadSavedList(tab?.url);
}

// 저장된 데이터 목록 불러오기
async function loadSavedList(currentUrl) {
  chrome.storage.local.get(['formCaptures'], (result) => {
    const captures = result.formCaptures || [];
    const currentPageKey = currentUrl ? getPageKey(currentUrl) : '';

    if (captures.length === 0) {
      elements.savedList.innerHTML = '<p class="empty-message">저장된 데이터가 없습니다.</p>';
      elements.btnFill.disabled = true;
      elements.btnClearAll.style.display = 'none';
      return;
    }

    elements.btnClearAll.style.display = 'block';

    // 현재 페이지와 일치하는 데이터가 있으면 채우기 버튼 활성화
    const hasMatchingData = captures.some(c => c.pageKey === currentPageKey);
    elements.btnFill.disabled = !hasMatchingData;

    // 목록 렌더링
    elements.savedList.innerHTML = captures.map(capture => {
      const isCurrentPage = capture.pageKey === currentPageKey;
      const date = new Date(capture.capturedAt).toLocaleString('ko-KR', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });

      return `
        <div class="saved-item" data-id="${capture.id}" style="${isCurrentPage ? 'border-left-color: #11998e;' : ''}">
          <div class="saved-item-info">
            <div class="saved-item-name">
              ${isCurrentPage ? '✅ ' : ''}${escapeHtml(capture.name || '이름 없음')}
            </div>
            <div class="saved-item-meta">
              ${capture.fields.length}개 필드 · ${date}
            </div>
          </div>
          <div class="saved-item-actions">
            <button class="btn-use" data-id="${capture.id}" title="이 데이터로 채우기">📝</button>
            <button class="btn-delete" data-id="${capture.id}" title="삭제">🗑️</button>
          </div>
        </div>
      `;
    }).join('');

    // 이벤트 바인딩
    elements.savedList.querySelectorAll('.btn-use').forEach(btn => {
      btn.onclick = () => useCapture(btn.dataset.id);
    });

    elements.savedList.querySelectorAll('.btn-delete').forEach(btn => {
      btn.onclick = () => deleteCapture(btn.dataset.id);
    });
  });
}

// HTML 이스케이프
function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// 영역 선택 시작
async function startCapture() {
  const tab = await getCurrentTab();

  if (!tab?.id) {
    alert('탭 정보를 가져올 수 없습니다.');
    return;
  }

  // chrome:// 등 특수 페이지 체크
  if (tab.url.startsWith('chrome://') || tab.url.startsWith('chrome-extension://')) {
    alert('이 페이지에서는 사용할 수 없습니다.');
    return;
  }

  chrome.tabs.sendMessage(tab.id, { action: 'startCapture' }, (response) => {
    if (chrome.runtime.lastError) {
      alert('페이지를 새로고침한 후 다시 시도해주세요.');
      return;
    }
    window.close();
  });
}

// 저장된 데이터로 채우기
async function fillForm() {
  const tab = await getCurrentTab();
  const currentPageKey = getPageKey(tab.url);

  chrome.storage.local.get(['formCaptures'], (result) => {
    const captures = result.formCaptures || [];
    const matching = captures.filter(c => c.pageKey === currentPageKey);

    if (matching.length > 0) {
      chrome.tabs.sendMessage(tab.id, {
        action: 'fillForm',
        data: matching[0]
      }, () => {
        window.close();
      });
    }
  });
}

// 특정 캡처 데이터 사용
async function useCapture(id) {
  const tab = await getCurrentTab();

  chrome.storage.local.get(['formCaptures'], (result) => {
    const captures = result.formCaptures || [];
    const capture = captures.find(c => c.id === id);

    if (capture) {
      chrome.tabs.sendMessage(tab.id, {
        action: 'fillForm',
        data: capture
      }, () => {
        window.close();
      });
    }
  });
}

// 캡처 삭제
function deleteCapture(id) {
  if (!confirm('이 데이터를 삭제하시겠습니까?')) return;

  chrome.runtime.sendMessage({ action: 'deleteCapture', id: id }, () => {
    updateUI();
  });
}

// 전체 삭제
function clearAllCaptures() {
  if (!confirm('모든 저장된 데이터를 삭제하시겠습니까?')) return;

  chrome.runtime.sendMessage({ action: 'clearAllCaptures' }, () => {
    updateUI();
  });
}

// 이벤트 리스너
elements.btnCapture.onclick = startCapture;
elements.btnFill.onclick = fillForm;
elements.btnClearAll.onclick = clearAllCaptures;

// 초기화
document.addEventListener('DOMContentLoaded', updateUI);

// 스토리지 변경 감지
chrome.storage.onChanged.addListener((changes, namespace) => {
  if (namespace === 'local' && changes.formCaptures) {
    updateUI();
  }
});
