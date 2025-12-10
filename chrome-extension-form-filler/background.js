/**
 * Form Capture & Fill - Background Service Worker
 */

// 설치 시
chrome.runtime.onInstalled.addListener(() => {
  console.log('[FormCapture] Extension installed');

  // 컨텍스트 메뉴 생성
  chrome.contextMenus.create({
    id: 'capture-form',
    title: '📋 폼 영역 선택하여 저장',
    contexts: ['page']
  });

  chrome.contextMenus.create({
    id: 'fill-form',
    title: '📝 저장된 데이터로 채우기',
    contexts: ['page']
  });
});

// 컨텍스트 메뉴 클릭
chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === 'capture-form') {
    chrome.tabs.sendMessage(tab.id, { action: 'startCapture' });
  } else if (info.menuItemId === 'fill-form') {
    // 해당 페이지의 저장된 데이터 찾기
    chrome.tabs.sendMessage(tab.id, { action: 'getPageInfo' }, (pageInfo) => {
      if (pageInfo) {
        chrome.storage.local.get(['formCaptures'], (result) => {
          const captures = result.formCaptures || [];
          const matching = captures.filter(c => c.pageKey === pageInfo.pageKey);

          if (matching.length > 0) {
            // 가장 최근 데이터로 채우기
            chrome.tabs.sendMessage(tab.id, {
              action: 'fillForm',
              data: matching[0]
            });
          }
        });
      }
    });
  }
});

// 단축키 명령
chrome.commands.onCommand.addListener((command, tab) => {
  console.log('[FormCapture] Command:', command);

  if (command === 'capture-form') {
    chrome.tabs.sendMessage(tab.id, { action: 'startCapture' });
  } else if (command === 'fill-form') {
    chrome.tabs.sendMessage(tab.id, { action: 'getPageInfo' }, (pageInfo) => {
      if (pageInfo) {
        chrome.storage.local.get(['formCaptures'], (result) => {
          const captures = result.formCaptures || [];
          const matching = captures.filter(c => c.pageKey === pageInfo.pageKey);

          if (matching.length > 0) {
            chrome.tabs.sendMessage(tab.id, {
              action: 'fillForm',
              data: matching[0]
            });
          }
        });
      }
    });
  }
});

// 메시지 처리
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'getAllCaptures') {
    chrome.storage.local.get(['formCaptures'], (result) => {
      sendResponse({ data: result.formCaptures || [] });
    });
    return true;
  }

  if (request.action === 'deleteCapture') {
    chrome.storage.local.get(['formCaptures'], (result) => {
      const captures = result.formCaptures || [];
      const filtered = captures.filter(c => c.id !== request.id);
      chrome.storage.local.set({ formCaptures: filtered }, () => {
        sendResponse({ success: true });
      });
    });
    return true;
  }

  if (request.action === 'clearAllCaptures') {
    chrome.storage.local.set({ formCaptures: [] }, () => {
      sendResponse({ success: true });
    });
    return true;
  }
});
