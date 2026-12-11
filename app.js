(() => {
  'use strict';

  const state = {
    messages: [],
    filtered: [],
    query: '',
    kind: '전체',
    date: '전체',
    pageSize: 50,
    page: 1,
    profileLoaded: false
  };

  const $ = (selector) => document.querySelector(selector);
  const messageList = $('#message-list');
  const summary = $('#result-summary');
  const dateFilter = $('#date-filter');
  const pageSizeSelect = $('#page-size');
  const searchInput = $('#message-search');
  const pagination = $('#pagination');
  const prevButton = $('#prev-page');
  const nextButton = $('#next-page');
  const pageInput = $('#current-page');
  const pageTotal = $('#page-total');
  const pageCaption = $('#page-caption');
  const kindButtons = [...document.querySelectorAll('.kind-button')];

  const kindMap = { '텍스트': 'text', '사진': 'image', '동영상': 'video' };

  function assetUrl(relativePath) {
    if (typeof relativePath !== 'string' || !relativePath.trim()) return null;
    const normalized = relativePath.replaceAll('\\', '/').replace(/^\/+/, '');
    const pieces = normalized.split('/');
    if (pieces.some((piece) => piece === '..' || piece === '.')) return null;
    return `./data/${normalized}`;
  }

  function validParts(message) {
    if (!Array.isArray(message.parts)) return [];
    return message.parts.filter((part) => {
      if (!part || !['text', 'image', 'video'].includes(part.type)) return false;
      return part.type !== 'text' || String(part.text ?? '').trim().length > 0;
    });
  }

  function dayLabel(day) {
    const date = new Date(`${day}T00:00:00`);
    if (Number.isNaN(date.getTime())) return day;
    return new Intl.DateTimeFormat('ko-KR', {
      year: 'numeric', month: 'long', day: 'numeric', weekday: 'long'
    }).format(date);
  }

  function setProfileImage() {
    const image = $('#profile-image');
    const fallback = $('#profile-fallback');
    image.addEventListener('load', () => {
      image.hidden = false;
      fallback.hidden = true;
    }, { once: true });
    image.addEventListener('error', () => {
      image.hidden = true;
      fallback.hidden = false;
    }, { once: true });
    if (image.complete && image.naturalWidth > 0) {
      image.hidden = false;
      fallback.hidden = true;
    }
  }

  function fillDates() {
    const dates = [...new Set(state.messages.map((message) => String(message.date).slice(0, 10)))].sort();
    dateFilter.replaceChildren();
    const allOption = document.createElement('option');
    allOption.value = '전체';
    allOption.textContent = '전체';
    dateFilter.append(allOption);
    for (const day of dates) {
      const option = document.createElement('option');
      option.value = day;
      option.textContent = dayLabel(day);
      dateFilter.append(option);
    }
  }

  function applyFilters(resetPage = true) {
    const query = state.query.toLocaleLowerCase('ko-KR');
    state.filtered = state.messages.filter((message) => {
      const day = String(message.date).slice(0, 10);
      if (state.date !== '전체' && day !== state.date) return false;
      const parts = validParts(message);
      if (query) {
        const hasMatch = parts.some((part) => part.type === 'text' && String(part.text ?? '').toLocaleLowerCase('ko-KR').includes(query));
        if (!hasMatch) return false;
      }
      if (state.kind !== '전체') {
        const wanted = kindMap[state.kind];
        if (!parts.some((part) => part.type === wanted)) return false;
      }
      return true;
    }).sort((a, b) => {
      const timeDifference = Number(a.timestamp) - Number(b.timestamp);
      return timeDifference || String(a.id).localeCompare(String(b.id));
    });

    if (resetPage) state.page = 1;
    const pageCount = Math.max(1, Math.ceil(state.filtered.length / state.pageSize));
    state.page = Math.min(Math.max(1, state.page), pageCount);
    render();
  }

  function makeEmpty(label) {
    const element = document.createElement('div');
    element.className = 'dm-empty';
    element.textContent = label;
    return element;
  }

  function makeTime(className, time) {
    const element = document.createElement('span');
    element.className = className;
    element.textContent = time;
    return element;
  }

  function renderText(text, time = '') {
    const row = document.createElement('div');
    row.className = 'dm-row';
    const bubble = document.createElement('div');
    bubble.className = 'dm-bubble';
    bubble.textContent = String(text ?? '');
    row.append(bubble);
    if (time) row.append(makeTime('dm-time', time));
    return row;
  }

  function renderImage(part) {
    const path = assetUrl(part.path);
    if (!path) return makeEmpty('사진을 찾을 수 없어요.');
    const image = document.createElement('img');
    image.className = 'dm-media-image';
    image.src = path;
    image.alt = '채팅에 첨부된 사진';
    image.loading = 'lazy';
    image.decoding = 'async';
    image.addEventListener('error', () => {
      image.replaceWith(makeEmpty('사진을 찾을 수 없어요.'));
    }, { once: true });
    return image;
  }

  function renderVideo(part) {
    const videoPath = assetUrl(part.path);
    const thumbPath = assetUrl(part.thumbnailPath);
    const block = document.createElement('div');
    block.className = 'video-block';

    if (thumbPath) {
      const thumb = document.createElement('img');
      thumb.className = 'video-thumb';
      thumb.src = thumbPath;
      thumb.alt = '동영상 썸네일';
      thumb.loading = 'lazy';
      thumb.decoding = 'async';
      thumb.addEventListener('error', () => thumb.replaceWith(makeEmpty('썸네일을 찾을 수 없어요.')), { once: true });
      block.append(thumb);
    } else {
      const placeholder = document.createElement('div');
      placeholder.className = 'video-placeholder';
      placeholder.textContent = '▶';
      block.append(placeholder);
    }

    if (!videoPath) {
      block.append(makeEmpty('동영상 원본 없음'));
      return block;
    }

    const button = document.createElement('button');
    button.className = 'video-play';
    button.type = 'button';
    button.textContent = '▶ 동영상 재생';
    button.addEventListener('click', () => {
      const video = document.createElement('video');
      video.className = 'dm-video';
      video.controls = true;
      video.playsInline = true;
      video.preload = 'metadata';
      video.src = videoPath;
      block.replaceChildren(video);
      const playPromise = video.play();
      if (playPromise && typeof playPromise.catch === 'function') playPromise.catch(() => {});
    }, { once: true });
    block.append(button);
    return block;
  }

  function renderMessage(message) {
    const item = document.createElement('article');
    item.className = 'message-item';

    const avatar = document.createElement('div');
    avatar.className = 'message-avatar';
    avatar.textContent = '💌';
    item.append(avatar);

    const content = document.createElement('div');
    content.className = 'message-content';
    const partsContainer = document.createElement('div');
    partsContainer.className = 'message-parts';
    const parts = validParts(message);
    const time = String(message.date).slice(11, 16);

    if (!parts.length) {
      partsContainer.append(makeEmpty('빈 메시지'));
    } else {
      parts.forEach((part, index) => {
        const isLast = index === parts.length - 1;
        if (part.type === 'text') {
          partsContainer.append(renderText(part.text, isLast ? time : ''));
        } else if (part.type === 'image') {
          partsContainer.append(renderImage(part));
        } else if (part.type === 'video') {
          partsContainer.append(renderVideo(part));
        }
      });
    }

    content.append(partsContainer);
    if (!parts.length || parts[parts.length - 1].type !== 'text') {
      content.append(makeTime('dm-media-time', time));
    }
    item.append(content);
    return item;
  }

  function render() {
    const total = state.filtered.length;
    const pageCount = Math.max(1, Math.ceil(total / state.pageSize));
    const start = (state.page - 1) * state.pageSize;
    const visibleMessages = state.filtered.slice(start, start + state.pageSize);

    summary.textContent = `검색 결과 ${total.toLocaleString('ko-KR')}개`;
    messageList.replaceChildren();

    if (!visibleMessages.length) {
      const empty = document.createElement('div');
      empty.className = 'empty-state';
      empty.textContent = '메시지가 없어요.';
      messageList.append(empty);
    } else {
      let lastDay = null;
      const fragment = document.createDocumentFragment();
      for (const message of visibleMessages) {
        const day = String(message.date).slice(0, 10);
        if (day !== lastDay) {
          const divider = document.createElement('div');
          divider.className = 'dm-date';
          divider.textContent = dayLabel(day);
          fragment.append(divider);
          lastDay = day;
        }
        fragment.append(renderMessage(message));
      }
      messageList.append(fragment);
    }

    if (pageCount > 1) {
      pagination.hidden = false;
      pageInput.max = String(pageCount);
      pageInput.value = String(state.page);
      pageTotal.textContent = `/ ${pageCount.toLocaleString('ko-KR')} 페이지`;
      prevButton.disabled = state.page <= 1;
      nextButton.disabled = state.page >= pageCount;
      const first = start + 1;
      const last = Math.min(start + state.pageSize, total);
      pageCaption.textContent = `${state.page.toLocaleString('ko-KR')} / ${pageCount.toLocaleString('ko-KR')} 페이지 · ${total.toLocaleString('ko-KR')}개 중 ${first.toLocaleString('ko-KR')}–${last.toLocaleString('ko-KR')}번째 메시지`;
    } else {
      pagination.hidden = true;
      pageCaption.textContent = `전체 ${total.toLocaleString('ko-KR')}개 메시지 · 1 / 1 페이지`;
    }
  }

  function showLoadError(message) {
    summary.textContent = '보관함을 불러오지 못했어요.';
    const error = document.createElement('div');
    error.className = 'error-state';
    error.textContent = message;
    messageList.replaceChildren(error);
  }

  async function loadArchive() {
    try {
      const response = await fetch('./data/messages.json');
      if (!response.ok) throw new Error(`messages.json을 불러오지 못했어요. (HTTP ${response.status})`);
      const archive = await response.json();
      if (archive.schemaVersion !== 1 || !Array.isArray(archive.messages)) {
        throw new Error('데이터 형식이 올바르지 않아요. messages.json을 확인해 주세요.');
      }
      state.messages = archive.messages.filter((message) =>
        message && typeof message.date === 'string' && Array.isArray(message.parts) &&
        Number.isFinite(Number(message.timestamp)) && typeof message.id === 'string'
      );
      fillDates();
      applyFilters();
    } catch (error) {
      showLoadError(`${error.message}\n\nGitHub Pages에 올렸다면 index.html과 data 폴더가 같은 저장소 최상위에 있는지 확인해 주세요. 로컬에서 테스트할 때는 file:// 주소 대신 로컬 웹 서버를 사용해야 해요.`);
    }
  }

  searchInput.addEventListener('input', () => {
    state.query = searchInput.value.trim();
    applyFilters();
  });

  kindButtons.forEach((button) => {
    button.addEventListener('click', () => {
      state.kind = button.dataset.kind;
      kindButtons.forEach((candidate) => {
        const active = candidate === button;
        candidate.classList.toggle('is-active', active);
        candidate.setAttribute('aria-pressed', String(active));
      });
      applyFilters();
    });
  });

  dateFilter.addEventListener('change', () => {
    state.date = dateFilter.value;
    applyFilters();
  });

  pageSizeSelect.addEventListener('change', () => {
    state.pageSize = Number(pageSizeSelect.value) || 50;
    applyFilters();
  });

  prevButton.addEventListener('click', () => {
    if (state.page > 1) {
      state.page -= 1;
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });

  nextButton.addEventListener('click', () => {
    const pageCount = Math.max(1, Math.ceil(state.filtered.length / state.pageSize));
    if (state.page < pageCount) {
      state.page += 1;
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });

  pageInput.addEventListener('change', () => {
    const pageCount = Math.max(1, Math.ceil(state.filtered.length / state.pageSize));
    const requested = Number.parseInt(pageInput.value, 10);
    state.page = Number.isFinite(requested) ? Math.min(Math.max(requested, 1), pageCount) : 1;
    render();
  });

  setProfileImage();
  loadArchive();
})();
