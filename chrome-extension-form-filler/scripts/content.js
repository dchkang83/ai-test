/**
 * Form Capture & Fill - Content Script
 * 페이지에서 폼 데이터를 캡처하고 복원하는 기능
 */

(function() {
  'use strict';

  // 상태 관리
  let isSelectionMode = false;
  let selectionStart = null;
  let selectionBox = null;
  let overlay = null;
  let guide = null;

  // ============================================
  // 유틸리티 함수
  // ============================================

  function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  function getPageKey() {
    // URL에서 쿼리 파라미터 제거하고 경로만 사용
    const url = new URL(window.location.href);
    return url.origin + url.pathname;
  }

  function showToast(message, type = 'info') {
    const existing = document.querySelector('.fcf-toast');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.className = `fcf-toast ${type}`;
    toast.innerHTML = `<span>${message}</span>`;
    document.body.appendChild(toast);

    setTimeout(() => toast.remove(), 3000);
  }

  // ============================================
  // 영역 선택 모드
  // ============================================

  function enterSelectionMode() {
    if (isSelectionMode) return;
    isSelectionMode = true;

    // 오버레이 생성
    overlay = document.createElement('div');
    overlay.className = 'fcf-overlay';
    document.body.appendChild(overlay);

    // 안내 메시지
    guide = document.createElement('div');
    guide.className = 'fcf-guide';
    guide.innerHTML = `
      <span class="icon">📋</span>
      <span class="text">
        <span class="main-text">영역 선택 모드</span>
        <span class="sub-text">드래그하여 폼 영역을 선택하세요 (ESC: 취소)</span>
      </span>
    `;
    document.body.appendChild(guide);

    // 이벤트 리스너
    overlay.addEventListener('mousedown', onSelectionStart);
    document.addEventListener('keydown', onKeyDown);
  }

  function exitSelectionMode() {
    isSelectionMode = false;
    selectionStart = null;

    if (overlay) {
      overlay.remove();
      overlay = null;
    }
    if (guide) {
      guide.remove();
      guide = null;
    }
    if (selectionBox) {
      selectionBox.remove();
      selectionBox = null;
    }

    document.removeEventListener('keydown', onKeyDown);
  }

  function onKeyDown(e) {
    if (e.key === 'Escape') {
      exitSelectionMode();
      showToast('영역 선택이 취소되었습니다.', 'info');
    }
  }

  function onSelectionStart(e) {
    selectionStart = { x: e.clientX, y: e.clientY };

    // 선택 박스 생성
    selectionBox = document.createElement('div');
    selectionBox.className = 'fcf-selection-box';
    selectionBox.style.left = e.clientX + 'px';
    selectionBox.style.top = e.clientY + 'px';
    document.body.appendChild(selectionBox);

    document.addEventListener('mousemove', onSelectionMove);
    document.addEventListener('mouseup', onSelectionEnd);
  }

  function onSelectionMove(e) {
    if (!selectionBox || !selectionStart) return;

    const x = Math.min(e.clientX, selectionStart.x);
    const y = Math.min(e.clientY, selectionStart.y);
    const width = Math.abs(e.clientX - selectionStart.x);
    const height = Math.abs(e.clientY - selectionStart.y);

    selectionBox.style.left = x + 'px';
    selectionBox.style.top = y + 'px';
    selectionBox.style.width = width + 'px';
    selectionBox.style.height = height + 'px';
  }

  function onSelectionEnd(e) {
    document.removeEventListener('mousemove', onSelectionMove);
    document.removeEventListener('mouseup', onSelectionEnd);

    if (!selectionBox || !selectionStart) return;

    const rect = {
      left: parseInt(selectionBox.style.left),
      top: parseInt(selectionBox.style.top),
      width: parseInt(selectionBox.style.width),
      height: parseInt(selectionBox.style.height)
    };

    exitSelectionMode();

    // 최소 크기 체크
    if (rect.width < 20 || rect.height < 20) {
      showToast('더 넓은 영역을 선택해주세요.', 'error');
      return;
    }

    // 해당 영역의 폼 필드 찾기
    const formData = captureFormDataInRect(rect);

    if (formData.fields.length === 0) {
      showToast('선택한 영역에 입력 필드가 없습니다.', 'error');
      return;
    }

    // 저장 다이얼로그 표시
    showSaveDialog(formData);
  }

  // ============================================
  // 폼 데이터 캡처
  // ============================================

  function captureFormDataInRect(rect) {
    const fields = [];
    // React/커스텀 컴포넌트를 위한 확장된 셀렉터
    const selectors = [
      'input',
      'textarea',
      'select',
      '[contenteditable="true"]',
      // React 날짜/시간 선택기
      '[class*="date"]',
      '[class*="Date"]',
      '[class*="picker"]',
      '[class*="Picker"]',
      '[class*="calendar"]',
      '[class*="Calendar"]',
      // React Select / 커스텀 드롭다운
      '[class*="select"]',
      '[class*="Select"]',
      '[class*="dropdown"]',
      '[class*="Dropdown"]',
      '[role="combobox"]',
      '[role="listbox"]',
      '[role="textbox"]',
      // MUI, Ant Design 등
      '[class*="MuiInput"]',
      '[class*="MuiSelect"]',
      '[class*="MuiTextField"]',
      '[class*="ant-input"]',
      '[class*="ant-select"]',
      '[class*="ant-picker"]',
      // 버튼형 선택기 (토글, 라디오 버튼 그룹 등)
      '[role="button"][aria-pressed]',
      '[role="radio"]',
      '[role="checkbox"]',
      '[role="switch"]',
      // 일반 데이터 속성
      '[data-value]',
      '[data-selected]'
    ].join(', ');

    const elements = document.querySelectorAll(selectors);
    const processedElements = new Set();

    elements.forEach((el, index) => {
      // 이미 처리한 요소 건너뛰기 (중복 방지)
      if (processedElements.has(el)) return;

      const elRect = el.getBoundingClientRect();

      // 보이지 않는 요소 건너뛰기
      if (elRect.width === 0 || elRect.height === 0) return;

      // 영역 내에 있는지 확인
      if (isElementInRect(elRect, rect)) {
        const fieldData = extractFieldData(el, index);
        if (fieldData && fieldData.value !== '' && fieldData.value !== null && fieldData.value !== undefined) {
          fields.push(fieldData);
          processedElements.add(el);
          el.classList.add('fcf-highlight');
          setTimeout(() => el.classList.remove('fcf-highlight'), 2000);
        }
      }
    });

    return {
      id: generateId(),
      pageKey: getPageKey(),
      pageTitle: document.title,
      url: window.location.href,
      capturedAt: new Date().toISOString(),
      fields: fields
    };
  }

  function isElementInRect(elRect, selRect) {
    // 요소의 중심점이 선택 영역 내에 있는지 확인
    const centerX = elRect.left + elRect.width / 2;
    const centerY = elRect.top + elRect.height / 2;

    return (
      centerX >= selRect.left &&
      centerX <= selRect.left + selRect.width &&
      centerY >= selRect.top &&
      centerY <= selRect.top + selRect.height
    );
  }

  function extractFieldData(el, index) {
    // 숨겨진 필드 무시
    if (el.type === 'hidden' || el.style.display === 'none') {
      return null;
    }

    const computedStyle = window.getComputedStyle(el);
    if (computedStyle.display === 'none' || computedStyle.visibility === 'hidden') {
      return null;
    }

    const field = {
      index: index,
      tagName: el.tagName.toLowerCase(),
      type: el.type || el.getAttribute('role') || 'text',
      name: el.name || '',
      id: el.id || '',
      className: el.className || '',
      placeholder: el.placeholder || el.getAttribute('aria-placeholder') || '',
      value: '',
      selector: generateSelector(el),
      // React/커스텀 컴포넌트를 위한 추가 데이터
      dataAttributes: {},
      ariaAttributes: {},
      innerText: ''
    };

    // data-* 속성 저장
    Array.from(el.attributes).forEach(attr => {
      if (attr.name.startsWith('data-')) {
        field.dataAttributes[attr.name] = attr.value;
      }
      if (attr.name.startsWith('aria-')) {
        field.ariaAttributes[attr.name] = attr.value;
      }
    });

    // 값 추출 (우선순위에 따라)
    if (el.tagName === 'SELECT') {
      field.value = el.value;
      field.selectedText = el.options[el.selectedIndex]?.text || '';
    } else if (el.type === 'checkbox' || el.type === 'radio' || el.getAttribute('role') === 'checkbox' || el.getAttribute('role') === 'radio') {
      field.value = el.checked ?? el.getAttribute('aria-checked') === 'true';
      field.checkedValue = el.value || el.getAttribute('data-value');
    } else if (el.getAttribute('role') === 'switch') {
      field.value = el.getAttribute('aria-checked') === 'true';
    } else if (el.contentEditable === 'true' || el.getAttribute('role') === 'textbox') {
      field.value = el.innerHTML || el.textContent;
      field.innerText = el.textContent;
    } else if (el.getAttribute('role') === 'combobox' || el.getAttribute('role') === 'listbox') {
      // React Select 등 커스텀 드롭다운
      field.value = el.getAttribute('data-value') ||
                    el.getAttribute('aria-valuenow') ||
                    el.querySelector('[class*="singleValue"]')?.textContent ||
                    el.querySelector('[class*="selected"]')?.textContent ||
                    el.textContent?.trim();
      field.innerText = el.textContent?.trim();
    } else if (el.getAttribute('role') === 'button' && el.getAttribute('aria-pressed') !== null) {
      // 토글 버튼
      field.value = el.getAttribute('aria-pressed') === 'true';
    } else if (el.value !== undefined && el.value !== '') {
      field.value = el.value;
    } else {
      // 커스텀 컴포넌트 - 다양한 방법으로 값 추출 시도
      field.value = el.getAttribute('data-value') ||
                    el.getAttribute('data-selected') ||
                    el.getAttribute('aria-valuenow') ||
                    el.getAttribute('aria-valuetext') ||
                    findReactInputValue(el) ||
                    el.textContent?.trim();
      field.innerText = el.textContent?.trim();
    }

    // 라벨 찾기
    field.label = findLabelForElement(el);

    return field;
  }

  // React 컴포넌트에서 내부 input 값 찾기
  function findReactInputValue(el) {
    // 내부에 숨겨진 input이 있을 수 있음
    const hiddenInput = el.querySelector('input[type="hidden"]') || el.querySelector('input');
    if (hiddenInput && hiddenInput.value) {
      return hiddenInput.value;
    }

    // React fiber에서 값 찾기 시도 (실험적)
    const reactKey = Object.keys(el).find(key => key.startsWith('__reactFiber') || key.startsWith('__reactProps'));
    if (reactKey && el[reactKey]?.memoizedProps?.value !== undefined) {
      return el[reactKey].memoizedProps.value;
    }

    return null;
  }

  function generateSelector(el) {
    // 가장 신뢰성 있는 셀렉터 생성
    if (el.id) {
      return `#${el.id}`;
    }

    if (el.name) {
      const selector = `${el.tagName.toLowerCase()}[name="${el.name}"]`;
      if (document.querySelectorAll(selector).length === 1) {
        return selector;
      }
    }

    // 부모로부터의 경로 생성
    const path = [];
    let current = el;

    while (current && current !== document.body) {
      let selector = current.tagName.toLowerCase();

      if (current.id) {
        selector = `#${current.id}`;
        path.unshift(selector);
        break;
      }

      if (current.className && typeof current.className === 'string') {
        const classes = current.className.trim().split(/\s+/).slice(0, 2).join('.');
        if (classes) {
          selector += `.${classes}`;
        }
      }

      const siblings = current.parentElement?.children || [];
      const sameTagSiblings = Array.from(siblings).filter(s => s.tagName === current.tagName);

      if (sameTagSiblings.length > 1) {
        const index = sameTagSiblings.indexOf(current) + 1;
        selector += `:nth-of-type(${index})`;
      }

      path.unshift(selector);
      current = current.parentElement;
    }

    return path.join(' > ');
  }

  function findLabelForElement(el) {
    // 1. for 속성으로 연결된 라벨
    if (el.id) {
      const label = document.querySelector(`label[for="${el.id}"]`);
      if (label) return label.textContent.trim();
    }

    // 2. 부모 라벨
    const parentLabel = el.closest('label');
    if (parentLabel) {
      return parentLabel.textContent.replace(el.value || '', '').trim();
    }

    // 3. 이전 형제 요소
    const prev = el.previousElementSibling;
    if (prev && (prev.tagName === 'LABEL' || prev.tagName === 'SPAN')) {
      return prev.textContent.trim();
    }

    // 4. placeholder 또는 name
    return el.placeholder || el.name || '';
  }

  // ============================================
  // 저장 다이얼로그
  // ============================================

  function showSaveDialog(formData) {
    const dialog = document.createElement('div');
    dialog.className = 'fcf-dialog';
    dialog.innerHTML = `
      <h3>📋 폼 데이터 저장</h3>
      <div class="fcf-dialog-content">
        <div class="fcf-dialog-field">
          <label>저장 이름</label>
          <input type="text" id="fcf-save-name" placeholder="예: 회원가입 폼" value="${document.title.substring(0, 30)}">
        </div>
        <div class="fcf-dialog-info">
          <strong>${formData.fields.length}개</strong>의 필드가 캡처되었습니다.<br>
          ${formData.fields.slice(0, 3).map(f => f.label || f.name || f.placeholder || '필드').join(', ')}${formData.fields.length > 3 ? '...' : ''}
        </div>
      </div>
      <div class="fcf-dialog-actions">
        <button class="fcf-dialog-btn fcf-dialog-btn-secondary" id="fcf-cancel">취소</button>
        <button class="fcf-dialog-btn fcf-dialog-btn-primary" id="fcf-save">저장</button>
      </div>
    `;

    // 배경 오버레이
    const backdrop = document.createElement('div');
    backdrop.className = 'fcf-overlay';
    backdrop.style.background = 'rgba(0,0,0,0.5)';
    backdrop.style.cursor = 'default';

    document.body.appendChild(backdrop);
    document.body.appendChild(dialog);

    // 이벤트
    const nameInput = dialog.querySelector('#fcf-save-name');
    nameInput.focus();
    nameInput.select();

    dialog.querySelector('#fcf-cancel').onclick = () => {
      backdrop.remove();
      dialog.remove();
    };

    dialog.querySelector('#fcf-save').onclick = () => {
      formData.name = nameInput.value || '이름 없음';
      saveFormData(formData);
      backdrop.remove();
      dialog.remove();
      showToast(`"${formData.name}" 저장 완료! (${formData.fields.length}개 필드)`, 'success');
    };

    nameInput.onkeydown = (e) => {
      if (e.key === 'Enter') {
        dialog.querySelector('#fcf-save').click();
      } else if (e.key === 'Escape') {
        dialog.querySelector('#fcf-cancel').click();
      }
    };
  }

  // ============================================
  // 데이터 저장/로드
  // ============================================

  function saveFormData(formData) {
    chrome.storage.local.get(['formCaptures'], (result) => {
      const captures = result.formCaptures || [];
      captures.unshift(formData);

      // 최대 50개 유지
      if (captures.length > 50) {
        captures.pop();
      }

      chrome.storage.local.set({ formCaptures: captures });
    });
  }

  function getFormDataForPage(callback) {
    const pageKey = getPageKey();

    chrome.storage.local.get(['formCaptures'], (result) => {
      const captures = result.formCaptures || [];
      const matching = captures.filter(c => c.pageKey === pageKey);
      callback(matching);
    });
  }

  // ============================================
  // 폼 데이터 복원
  // ============================================

  function fillFormData(formData) {
    let filledCount = 0;
    let failedCount = 0;

    formData.fields.forEach(field => {
      try {
        const el = findElementByField(field);

        if (el) {
          setFieldValue(el, field);
          el.classList.add('fcf-fill-highlight');
          setTimeout(() => el.classList.remove('fcf-fill-highlight'), 1000);
          filledCount++;
        } else {
          failedCount++;
        }
      } catch (e) {
        console.error('[FormCapture] Fill error:', e);
        failedCount++;
      }
    });

    if (filledCount > 0) {
      showToast(`${filledCount}개 필드 채우기 완료!${failedCount > 0 ? ` (${failedCount}개 실패)` : ''}`, 'success');
    } else {
      showToast('일치하는 필드를 찾을 수 없습니다.', 'error');
    }
  }

  function findElementByField(field) {
    // 1. 셀렉터로 찾기
    try {
      const el = document.querySelector(field.selector);
      if (el) return el;
    } catch (e) {}

    // 2. ID로 찾기
    if (field.id) {
      const el = document.getElementById(field.id);
      if (el) return el;
    }

    // 3. name으로 찾기
    if (field.name) {
      const el = document.querySelector(`[name="${field.name}"]`);
      if (el) return el;
    }

    // 4. placeholder로 찾기
    if (field.placeholder) {
      const el = document.querySelector(`[placeholder="${field.placeholder}"]`);
      if (el) return el;
    }

    return null;
  }

  function setFieldValue(el, field) {
    const tagName = el.tagName.toUpperCase();
    const role = el.getAttribute('role');
    const type = field.type;
    const className = (el.className || '').toLowerCase();

    // React 컴포넌트를 위한 native value setter 사용
    const nativeInputValueSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
    const nativeTextAreaValueSetter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')?.set;
    const nativeSelectValueSetter = Object.getOwnPropertyDescriptor(window.HTMLSelectElement.prototype, 'value')?.set;

    // 날짜 필드 감지
    const isDateField = type === 'date' ||
                        type === 'datetime-local' ||
                        type === 'time' ||
                        type === 'month' ||
                        type === 'week' ||
                        className.includes('date') ||
                        className.includes('picker') ||
                        className.includes('calendar') ||
                        el.closest('[class*="date"]') ||
                        el.closest('[class*="picker"]') ||
                        el.closest('[class*="calendar"]');

    // 날짜 필드 전용 처리
    if (isDateField && tagName === 'INPUT') {
      handleDateInput(el, field);
      return;
    }

    if (tagName === 'SELECT') {
      if (nativeSelectValueSetter) {
        nativeSelectValueSetter.call(el, field.value);
      } else {
        el.value = field.value;
      }
      triggerReactEvents(el);
    } else if (type === 'checkbox' || type === 'radio' || role === 'checkbox' || role === 'radio') {
      if (role === 'checkbox' || role === 'radio') {
        // ARIA 기반 체크박스/라디오
        el.setAttribute('aria-checked', field.value ? 'true' : 'false');
        el.click(); // 클릭으로 상태 변경 시도
      } else {
        el.checked = field.value;
        triggerReactEvents(el);
      }
    } else if (role === 'switch') {
      // 토글 스위치
      const currentState = el.getAttribute('aria-checked') === 'true';
      if (currentState !== field.value) {
        el.click();
      }
    } else if (el.contentEditable === 'true' || role === 'textbox') {
      el.innerHTML = field.value;
      el.textContent = field.innerText || field.value;
      triggerReactEvents(el);
    } else if (role === 'combobox' || role === 'listbox') {
      // React Select 등 커스텀 드롭다운 - 클릭 후 옵션 선택 시도
      handleCustomSelect(el, field);
    } else if (role === 'button' && el.getAttribute('aria-pressed') !== null) {
      // 토글 버튼
      const currentState = el.getAttribute('aria-pressed') === 'true';
      if (currentState !== field.value) {
        el.click();
      }
    } else if (tagName === 'INPUT' || tagName === 'TEXTAREA') {
      // 일반 input/textarea - React 호환 방식
      const setter = tagName === 'INPUT' ? nativeInputValueSetter : nativeTextAreaValueSetter;
      if (setter) {
        setter.call(el, field.value);
      } else {
        el.value = field.value;
      }
      triggerReactEvents(el);
    } else {
      // 기타 커스텀 요소
      if (el.value !== undefined) {
        el.value = field.value;
      }
      // data 속성 복원
      if (field.dataAttributes) {
        Object.entries(field.dataAttributes).forEach(([key, value]) => {
          el.setAttribute(key, value);
        });
      }
      triggerReactEvents(el);
    }
  }

  // React 이벤트 트리거
  function triggerReactEvents(el) {
    // 1. 포커스
    el.focus();

    // 2. Input 이벤트 (React가 주로 사용)
    const inputEvent = new Event('input', { bubbles: true, cancelable: true });
    el.dispatchEvent(inputEvent);

    // 3. Change 이벤트
    const changeEvent = new Event('change', { bubbles: true, cancelable: true });
    el.dispatchEvent(changeEvent);

    // 4. Blur 이벤트 (일부 컴포넌트에서 필요)
    setTimeout(() => {
      el.dispatchEvent(new Event('blur', { bubbles: true }));
    }, 10);

    // 5. React 17+ 호환 이벤트
    try {
      const nativeInputEvent = new InputEvent('input', {
        bubbles: true,
        cancelable: true,
        inputType: 'insertText',
        data: el.value
      });
      el.dispatchEvent(nativeInputEvent);
    } catch (e) {
      // InputEvent 지원하지 않는 경우 무시
    }
  }

  // 날짜 입력 필드 처리
  function handleDateInput(el, field) {
    const nativeInputValueSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;

    // 1. 먼저 포커스
    el.focus();
    el.click();

    // 2. 값 설정
    if (nativeInputValueSetter) {
      nativeInputValueSetter.call(el, field.value);
    } else {
      el.value = field.value;
    }

    // 3. 다양한 이벤트 발생 (React Date Picker 호환)
    triggerReactEvents(el);

    // 4. 키보드 이벤트 시뮬레이션 (일부 라이브러리에서 필요)
    setTimeout(() => {
      // 문자 하나씩 입력하는 방식 시도
      if (el.value !== field.value) {
        simulateTyping(el, field.value);
      }
    }, 50);
  }

  // 키보드 입력 시뮬레이션
  function simulateTyping(el, value) {
    // 기존 값 지우기
    el.value = '';
    el.focus();

    // 문자 하나씩 입력
    const chars = value.split('');
    let delay = 0;

    chars.forEach((char, index) => {
      setTimeout(() => {
        // KeyDown
        el.dispatchEvent(new KeyboardEvent('keydown', {
          key: char,
          code: `Key${char.toUpperCase()}`,
          bubbles: true,
          cancelable: true
        }));

        // 값 추가
        el.value += char;

        // Input 이벤트
        el.dispatchEvent(new InputEvent('input', {
          bubbles: true,
          cancelable: true,
          inputType: 'insertText',
          data: char
        }));

        // KeyUp
        el.dispatchEvent(new KeyboardEvent('keyup', {
          key: char,
          code: `Key${char.toUpperCase()}`,
          bubbles: true,
          cancelable: true
        }));

        // 마지막 문자면 blur
        if (index === chars.length - 1) {
          setTimeout(() => {
            el.dispatchEvent(new Event('change', { bubbles: true }));
            el.dispatchEvent(new Event('blur', { bubbles: true }));
          }, 10);
        }
      }, delay);
      delay += 10;
    });
  }

  // 커스텀 Select 컴포넌트 처리
  function handleCustomSelect(el, field) {
    // 값이 텍스트인 경우 해당 옵션 찾아서 클릭
    const targetValue = field.value || field.innerText;

    // 1. 먼저 드롭다운 열기
    el.click();

    // 2. 약간의 딜레이 후 옵션 찾아서 클릭
    setTimeout(() => {
      // 옵션 목록 찾기 (다양한 패턴)
      const optionSelectors = [
        `[data-value="${targetValue}"]`,
        `[aria-selected="false"]:contains("${targetValue}")`,
        '[role="option"]',
        '[class*="option"]',
        '[class*="Option"]',
        '[class*="menu"] [class*="item"]',
        '[class*="Menu"] [class*="Item"]',
        'li'
      ];

      let foundOption = null;

      // data-value로 찾기
      foundOption = document.querySelector(`[data-value="${targetValue}"]`);

      // 텍스트로 찾기
      if (!foundOption) {
        const allOptions = document.querySelectorAll('[role="option"], [class*="option"], [class*="Option"], li');
        for (const opt of allOptions) {
          if (opt.textContent?.trim() === targetValue || opt.textContent?.includes(targetValue)) {
            foundOption = opt;
            break;
          }
        }
      }

      if (foundOption) {
        foundOption.click();
      } else {
        // 드롭다운 닫기
        document.body.click();
      }
    }, 100);
  }

  // ============================================
  // 메시지 리스너
  // ============================================

  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    console.log('[FormCapture] Message received:', request.action);

    switch (request.action) {
      case 'startCapture':
        enterSelectionMode();
        sendResponse({ success: true });
        break;

      case 'fillForm':
        if (request.data) {
          fillFormData(request.data);
          sendResponse({ success: true });
        } else {
          sendResponse({ success: false, error: 'No data provided' });
        }
        break;

      case 'getPageInfo':
        sendResponse({
          pageKey: getPageKey(),
          url: window.location.href,
          title: document.title
        });
        break;

      case 'getSavedForPage':
        getFormDataForPage((data) => {
          sendResponse({ data: data });
        });
        return true; // 비동기 응답

      default:
        sendResponse({ success: false, error: 'Unknown action' });
    }

    return true;
  });

  // ============================================
  // 초기화
  // ============================================

  console.log('[FormCapture] Content script loaded');
})();
