/**
 * Background Service Worker
 * 확장 프로그램의 백그라운드 로직을 처리합니다.
 */

// 컨텍스트 메뉴 (우클릭 메뉴) 생성
function createContextMenus() {
  if (!chrome.contextMenus) return;

  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: 'extractResume',
      title: '이력서 추출하기',
      contexts: ['page'],
      documentUrlPatterns: [
        'https://www.wanted.co.kr/cv/*',
        'https://www.rocketpunch.com/@*'
      ]
    });

    chrome.contextMenus.create({
      id: 'fillResume',
      title: '이력서 입력하기',
      contexts: ['page'],
      documentUrlPatterns: [
        'https://www.jobkorea.co.kr/User/Resume/*',
        'https://www.saramin.co.kr/zf_user/member/resume*',
        'https://www.incruit.com/myincruit/resume*'
      ]
    });
  });
}

// 설치/업데이트 시
chrome.runtime.onInstalled.addListener((details) => {
  console.log('[Resume Autofill] Extension installed/updated:', details.reason);

  // 기본 설정 초기화
  chrome.storage.local.set({
    settings: {
      autoHighlight: true,
      showFloatingButton: true
    }
  });

  // 컨텍스트 메뉴 생성
  createContextMenus();
});

// 탭 업데이트 감지
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.url) {
    // 지원 사이트인지 확인
    const supportedPatterns = [
      /wanted\.co\.kr\/cv\//,
      /rocketpunch\.com\/@/,
      /jobkorea\.co\.kr\/User\/Resume/,
      /saramin\.co\.kr\/zf_user\/member\/resume/,
      /incruit\.com\/myincruit\/resume/
    ];

    const isSupported = supportedPatterns.some(pattern => pattern.test(tab.url));

    if (isSupported) {
      // 배지 표시
      chrome.action.setBadgeText({ text: '✓', tabId });
      chrome.action.setBadgeBackgroundColor({ color: '#667eea', tabId });
    } else {
      chrome.action.setBadgeText({ text: '', tabId });
    }
  }
});

// 메시지 처리
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'saveResume') {
    chrome.storage.local.set({ resumeData: request.data }, () => {
      sendResponse({ success: true });
    });
    return true;
  }

  if (request.action === 'getResume') {
    chrome.storage.local.get(['resumeData'], (result) => {
      sendResponse({ data: result.resumeData || null });
    });
    return true;
  }

  if (request.action === 'clearResume') {
    chrome.storage.local.remove(['resumeData'], () => {
      sendResponse({ success: true });
    });
    return true;
  }

  // 현재 탭에서 스크립트 실행
  if (request.action === 'executeInTab') {
    chrome.tabs.query({ active: true, currentWindow: true }, async (tabs) => {
      if (tabs[0]) {
        try {
          const results = await chrome.scripting.executeScript({
            target: { tabId: tabs[0].id },
            function: request.function,
            args: request.args || []
          });
          sendResponse({ success: true, results });
        } catch (error) {
          sendResponse({ success: false, error: error.message });
        }
      }
    });
    return true;
  }
});

// 컨텍스트 메뉴 클릭 핸들러
if (chrome.contextMenus) {
  chrome.contextMenus.onClicked.addListener((info, tab) => {
    if (info.menuItemId === 'extractResume') {
      chrome.tabs.sendMessage(tab.id, { action: 'extractResume' }, (response) => {
        if (response && response.success) {
          chrome.storage.local.set({ resumeData: response.data });
        }
      });
    }

    if (info.menuItemId === 'fillResume') {
      chrome.storage.local.get(['resumeData'], (result) => {
        if (result.resumeData) {
          chrome.tabs.sendMessage(tab.id, {
            action: 'fillResume',
            data: result.resumeData
          });
        }
      });
    }
  });
}
