/* =========================================================
   HealthBridge AI — script.js
   Vanilla JS: theme persistence, mobile sidebar, counters,
   toast notifications, and the Chat Assistant engine.
   ========================================================= */

(function () {
  'use strict';

  /* ---------------------------------------------------
     THEME (Light / Dark) — persisted in localStorage
  --------------------------------------------------- */
  const THEME_KEY = 'healthbridge-theme';

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    const toggle = document.getElementById('themeToggle');
    if (toggle) {
      toggle.setAttribute('aria-checked', theme === 'dark');
      // Icon swap itself is pure CSS (see .icon-sun / .icon-moon rotate+fade
      // transitions in style.css) — JS only needs to flip data-theme.
    }
  }

  function initTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    const preferred = saved || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    applyTheme(preferred);
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme') || 'light';
    const next = current === 'dark' ? 'light' : 'dark';
    localStorage.setItem(THEME_KEY, next);
    applyTheme(next);
    showToast(next === 'dark' ? 'Dark mode enabled' : 'Light mode enabled', 'fa-circle-check');
  }

  /* ---------------------------------------------------
     MOBILE SIDEBAR
  --------------------------------------------------- */
  function initSidebar() {
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebarOverlay');
    const toggle = document.getElementById('menuToggle');
    if (!sidebar || !toggle) return;

    function open() {
      sidebar.classList.add('open');
      overlay.classList.add('show');
    }
    function close() {
      sidebar.classList.remove('open');
      overlay.classList.remove('show');
    }
    toggle.addEventListener('click', () => {
      sidebar.classList.contains('open') ? close() : open();
    });
    overlay.addEventListener('click', close);
    sidebar.querySelectorAll('.nav-link').forEach(link => link.addEventListener('click', close));
  }

  /* ---------------------------------------------------
     TOAST NOTIFICATIONS
  --------------------------------------------------- */
  let toastTimer = null;
  let toastHideTimer = null;
  function showToast(message, icon) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.innerHTML = `<i class="fa-solid ${icon || 'fa-circle-info'}" aria-hidden="true"></i><span>${message}</span>`;
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
    toast.classList.remove('hide');
    toast.classList.add('show');
    clearTimeout(toastTimer);
    clearTimeout(toastHideTimer);
    toastTimer = setTimeout(() => {
      toast.classList.add('hide');
      toastHideTimer = setTimeout(() => toast.classList.remove('show', 'hide'), 260);
    }, 2600);
  }
  // Exposed so other modules can trigger the same toast
  window.showToast = showToast;

  /* ---------------------------------------------------
     COUNTER ANIMATION for stat cards
  --------------------------------------------------- */
  function animateCounters() {
    const counters = document.querySelectorAll('.count-up');
    counters.forEach(el => {
      // Guard so a counter never re-plays if this ever gets called twice
      if (el.dataset.counted === 'true') return;
      el.dataset.counted = 'true';

      const target = parseInt(el.dataset.target, 10) || 0;
      const duration = 900;
      const start = performance.now();
      function step(now) {
        const progress = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        el.textContent = Math.round(eased * target);
        if (progress < 1) requestAnimationFrame(step);
        else el.textContent = target;
      }
      requestAnimationFrame(step);
    });
  }

  /* ---------------------------------------------------
     STAGGERED CARD REVEAL
  --------------------------------------------------- */
  function staggerReveal() {
    document.querySelectorAll('.reveal').forEach((card, i) => {
      card.style.animationDelay = `${i * 60}ms`;
    });
  }

  /* ---------------------------------------------------
     RIPPLE CLICK EFFECT
     Applies to icon buttons, the "Notify Me" button, and
     Quick Access cards — all already position:relative with
     overflow:hidden in style.css, so no markup changes needed.
  --------------------------------------------------- */
  function initRipple() {
    const selector = '.icon-btn, .fp-notify-btn, .quick-item';
    document.querySelectorAll(selector).forEach(el => {
      el.addEventListener('click', (e) => {
        const rect = el.getBoundingClientRect();
        const size = Math.max(rect.width, rect.height) * 1.6;
        const dot = document.createElement('span');
        dot.className = 'ripple-dot';
        if (el.classList.contains('quick-item') || el.classList.contains('icon-btn')) {
          dot.classList.add('ripple-dark');
        }
        dot.style.width = dot.style.height = `${size}px`;
        dot.style.left = `${e.clientX - rect.left - size / 2}px`;
        dot.style.top = `${e.clientY - rect.top - size / 2}px`;
        el.appendChild(dot);
        dot.addEventListener('animationend', () => dot.remove());
      });
    });
  }

  /* ---------------------------------------------------
     NOTIFICATION BELL — gentle ring every 20 seconds
  --------------------------------------------------- */
  function initBellRing() {
    const bell = document.getElementById('notifBell');
    if (!bell) return;
    setInterval(() => {
      bell.classList.add('ring');
      setTimeout(() => bell.classList.remove('ring'), 700);
    }, 20000);
  }

  /* =====================================================
     CHAT ASSISTANT ENGINE
  ===================================================== */

  const KNOWLEDGE_BASE = [
    {
      keys: ['dengue'],
      reply: `<strong>Dengue Fever — Key Facts</strong>
        <ul>
          <li><i class="fa-solid fa-check"></i>Spread by Aedes mosquito bites, usually in the daytime</li>
          <li><i class="fa-solid fa-check"></i>Symptoms: high fever, severe headache, joint &amp; muscle pain, rash</li>
          <li><i class="fa-solid fa-check"></i>Drink plenty of fluids and rest — avoid aspirin/ibuprofen</li>
          <li><i class="fa-solid fa-check"></i>Seek care immediately for bleeding, severe belly pain, or persistent vomiting</li>
        </ul>`
    },
    {
      keys: ['fever', 'bukhar'],
      reply: `<strong>About your fever</strong>
        <p>Fever with body ache can come from a viral infection, dengue, or a common cold. It usually settles with rest and fluids.</p>
        <ul>
          <li><i class="fa-solid fa-check"></i>Drink plenty of water and take light, nutritious meals</li>
          <li><i class="fa-solid fa-check"></i>Paracetamol can help if needed</li>
          <li><i class="fa-solid fa-check"></i>Rest and monitor your temperature every few hours</li>
        </ul>
        <p style="margin-top:8px;">⚠️ If fever lasts more than 2–3 days or worsens, please visit your nearest health centre.</p>`
    },
    {
      keys: ['malaria'],
      reply: `<strong>Preventing Malaria</strong>
        <ul>
          <li><i class="fa-solid fa-check"></i>Sleep under an insecticide-treated mosquito net</li>
          <li><i class="fa-solid fa-check"></i>Remove stagnant water around your home — mosquito breeding sites</li>
          <li><i class="fa-solid fa-check"></i>Use repellents and wear full-sleeve clothing at dusk</li>
          <li><i class="fa-solid fa-check"></i>Get tested quickly if fever with chills appears</li>
        </ul>`
    },
    {
      keys: ['ors', 'diarrhea', 'diarrhoea'],
      reply: `<strong>ORS (Oral Rehydration Solution)</strong>
        <p>ORS replaces the fluids and salts lost during diarrhoea or vomiting, and is safe for both children and adults.</p>
        <ul>
          <li><i class="fa-solid fa-check"></i>Mix one ORS packet with 1 litre of clean, boiled water</li>
          <li><i class="fa-solid fa-check"></i>Sip small amounts frequently rather than drinking fast</li>
          <li><i class="fa-solid fa-check"></i>Continue normal feeding alongside ORS</li>
          <li><i class="fa-solid fa-check"></i>Seek medical help if symptoms persist beyond 2 days</li>
        </ul>`
    },
    {
      keys: ['vaccine', 'vaccination', 'tika'],
      reply: `<strong>Vaccination Guidance</strong>
        <p>Staying on schedule with vaccines is one of the most effective ways to prevent serious disease.</p>
        <ul>
          <li><i class="fa-solid fa-check"></i>Check the Vaccination tab for upcoming doses in your area</li>
          <li><i class="fa-solid fa-check"></i>Carry your vaccination card to every visit</li>
          <li><i class="fa-solid fa-check"></i>Mild soreness or low fever after a shot is normal</li>
        </ul>`
    },
    {
      keys: ['child', 'baby', 'infant', 'bachcho'],
      reply: `<strong>Fever in Children</strong>
        <p>A child's fever becomes concerning if it crosses 102°F (39°C), lasts more than 2 days, or comes with rash, breathlessness, or refusal to feed.</p>
        <ul>
          <li><i class="fa-solid fa-check"></i>Keep the child hydrated with water, ORS, or breast milk</li>
          <li><i class="fa-solid fa-check"></i>Use a light sponge bath with lukewarm water to ease discomfort</li>
          <li><i class="fa-solid fa-check"></i>Consult a doctor promptly for infants under 3 months with any fever</li>
        </ul>`
    },
    {
      keys: ['cholera'],
      reply: `<strong>Cholera Awareness</strong>
        <ul>
          <li><i class="fa-solid fa-check"></i>Drink only boiled or safely treated water</li>
          <li><i class="fa-solid fa-check"></i>Wash hands with soap before eating and after using the toilet</li>
          <li><i class="fa-solid fa-check"></i>Start ORS immediately if watery diarrhoea begins</li>
          <li><i class="fa-solid fa-check"></i>Visit the nearest health centre for severe dehydration</li>
        </ul>`
    },
    {
      keys: ['nearby', 'center', 'centre', 'hospital'],
      reply: `<strong>Nearby Health Centres</strong>
        <p>I found 8 verified health centres within 10 km of Bhubaneswar, Odisha. Open the <strong>Nearby Centers</strong> tab from Quick Access to view them on the map with directions and contact numbers.</p>`
    },
    {
      keys: ['emergency', 'help', 'ambulance'],
      reply: `<strong>Emergency Assistance</strong>
        <p>If this is a medical emergency, please call your local emergency number immediately or use the <strong>Emergency Help</strong> quick action to connect with nearby services right away.</p>`
    },
    {
      keys: ['thank', 'thanks', 'dhanyavad'],
      reply: `You're welcome! 🙏 Stay safe and don't hesitate to ask if you have more health questions.`
    }
  ];

  const DEFAULT_REPLY = `I don't have a specific answer for that yet, but here's what I can help with: symptoms &amp; fevers, disease prevention (dengue, malaria, cholera), ORS &amp; hydration, vaccination schedules, and nearby health centres. Could you tell me a bit more?`;

  function findReply(userText) {
    const lower = userText.toLowerCase();
    for (const entry of KNOWLEDGE_BASE) {
      if (entry.keys.some(k => lower.includes(k))) return entry.reply;
    }
    return DEFAULT_REPLY;
  }

  function timeNow() {
    return new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  }

  function scrollChatToBottom(container) {
    container.scrollTo({ top: container.scrollHeight, behavior: 'smooth' });
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  /* ---------------------------------------------------
     LIGHTWEIGHT MARKDOWN RENDERER
     Supports: **bold**, bullet lists, numbered lists,
     fenced code blocks, inline `code`, and pipe tables.
     Input may already contain the hand-authored HTML used
     in KNOWLEDGE_BASE (headings/uls), so this pass is
     applied to plain-markdown bot text only.
  --------------------------------------------------- */
  function renderMarkdown(raw) {
    // Pull out fenced code blocks first so their contents aren't touched
    const codeBlocks = [];
    let text = raw.replace(/```(\w*)\n([\s\S]*?)```/g, (m, lang, code) => {
      codeBlocks.push(`<pre><code>${escapeHtml(code.trim())}</code></pre>`);
      return `\u0000CODEBLOCK${codeBlocks.length - 1}\u0000`;
    });

    const lines = text.split('\n');
    let html = '';
    let inUl = false, inOl = false, inTable = false, tableRows = [];

    function closeLists() {
      if (inUl) { html += '</ul>'; inUl = false; }
      if (inOl) { html += '</ol>'; inOl = false; }
    }
    function flushTable() {
      if (!inTable) return;
      const [headerLine, , ...bodyLines] = tableRows;
      const headers = headerLine.split('|').map(s => s.trim()).filter(Boolean);
      html += '<table><thead><tr>' + headers.map(h => `<th>${inline(h)}</th>`).join('') + '</tr></thead><tbody>';
      bodyLines.forEach(r => {
        const cells = r.split('|').map(s => s.trim()).filter(Boolean);
        html += '<tr>' + cells.map(c => `<td>${inline(c)}</td>`).join('') + '</tr>';
      });
      html += '</tbody></table>';
      inTable = false; tableRows = [];
    }
    function inline(str) {
      return str
        .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
        .replace(/`(.+?)`/g, '<code>$1</code>');
    }

    lines.forEach(line => {
      const trimmed = line.trim();

      if (/^\|.*\|$/.test(trimmed)) {
        if (!inTable) { inTable = true; tableRows = []; }
        tableRows.push(trimmed.replace(/^\||\|$/g, ''));
        return;
      } else if (inTable) {
        flushTable();
      }

      if (/^[-•*]\s+/.test(trimmed)) {
        if (!inUl) { closeLists(); html += '<ul>'; inUl = true; }
        html += `<li><i class="fa-solid fa-check"></i>${inline(trimmed.replace(/^[-•*]\s+/, ''))}</li>`;
        return;
      }
      if (/^\d+[\.\)]\s+/.test(trimmed)) {
        if (!inOl) { closeLists(); html += '<ol>'; inOl = true; }
        html += `<li>${inline(trimmed.replace(/^\d+[\.\)]\s+/, ''))}</li>`;
        return;
      }
      closeLists();

      if (trimmed === '') return;
      if (/^\u0000CODEBLOCK\d+\u0000$/.test(trimmed)) {
        html += trimmed;
        return;
      }
      html += `<p>${inline(trimmed)}</p>`;
    });
    closeLists();
    flushTable();

    codeBlocks.forEach((block, i) => {
      html = html.replace(`\u0000CODEBLOCK${i}\u0000`, block);
    });

    return html;
  }

  function appendUserMessage(container, text) {
    const row = document.createElement('div');
    row.className = 'msg-row user';
    row.setAttribute('role', 'group');
    row.setAttribute('aria-label', `You said: ${text}`);
    row.innerHTML = `
      <div class="msg-avatar" aria-hidden="true"><i class="fa-solid fa-user"></i></div>
      <div class="msg-bubble">
        <span>${escapeHtml(text)}</span>
        <span class="msg-time">${timeNow()} <i class="fa-solid fa-check-double" style="font-size:9px;" aria-hidden="true"></i></span>
      </div>`;
    container.appendChild(row);
    scrollChatToBottom(container);
  }

  function buildActionsRow() {
    const wrap = document.createElement('div');
    wrap.className = 'msg-actions';
    wrap.innerHTML = `
      <button class="msg-action-btn action-copy" title="Copy" aria-label="Copy response"><i class="fa-regular fa-copy"></i></button>
      <button class="msg-action-btn action-regen" title="Regenerate" aria-label="Regenerate response"><i class="fa-solid fa-rotate-right"></i></button>
      <button class="msg-action-btn action-up" title="Good response" aria-label="Thumbs up"><i class="fa-regular fa-thumbs-up"></i></button>
      <button class="msg-action-btn action-down" title="Bad response" aria-label="Thumbs down"><i class="fa-regular fa-thumbs-down"></i></button>
    `;
    return wrap;
  }

  function wireActions(actionsEl, bubbleEl, container, sourceText) {
    const copyBtn = actionsEl.querySelector('.action-copy');
    const regenBtn = actionsEl.querySelector('.action-regen');
    const upBtn = actionsEl.querySelector('.action-up');
    const downBtn = actionsEl.querySelector('.action-down');

    copyBtn.addEventListener('click', () => {
      const text = bubbleEl.innerText.replace(/\n{2,}/g, '\n').trim();
      navigator.clipboard?.writeText(text).catch(() => {});
      copyBtn.classList.add('copied');
      copyBtn.innerHTML = '<i class="fa-solid fa-check"></i>';
      showToast('Response copied', 'fa-copy');
      setTimeout(() => {
        copyBtn.classList.remove('copied');
        copyBtn.innerHTML = '<i class="fa-regular fa-copy"></i>';
      }, 1600);
    });

    upBtn.addEventListener('click', () => {
      upBtn.classList.toggle('active-up');
      downBtn.classList.remove('active-down');
      if (upBtn.classList.contains('active-up')) showToast('Thanks for your feedback', 'fa-thumbs-up');
    });

    downBtn.addEventListener('click', () => {
      downBtn.classList.toggle('active-down');
      upBtn.classList.remove('active-up');
      if (downBtn.classList.contains('active-down')) showToast('Thanks — we\'ll use this to improve', 'fa-thumbs-down');
    });

    regenBtn.addEventListener('click', () => {
      const row = actionsEl.closest('.msg-row');
      if (!row) return;
      row.remove();
      streamBotReply(container, sourceText);
    });
  }

  /* ---------------------------------------------------
     STREAMED BOT REPLY
     ••• typing indicator → word-by-word reveal of the
     markdown-rendered reply → action row fades in once done.
  --------------------------------------------------- */
  function streamBotReply(container, userText) {
    const typingRow = document.createElement('div');
    typingRow.className = 'msg-row bot';
    typingRow.innerHTML = `
      <div class="msg-avatar"><i class="fa-solid fa-robot"></i></div>
      <div class="msg-bubble">
        <div class="typing-dots"><span></span><span></span><span></span></div>
      </div>`;
    container.appendChild(typingRow);
    scrollChatToBottom(container);

    const delay = 650 + Math.random() * 500;
    setTimeout(() => {
      typingRow.remove();

      const rawReply = findReply(userText);
      // KNOWLEDGE_BASE replies are already HTML (headings/lists) — render as-is.
      // Plain strings pass through the markdown renderer for **bold**/lists/etc.
      const looksLikeHtml = /<\w+/.test(rawReply);
      const finalHtml = looksLikeHtml ? rawReply : renderMarkdown(rawReply);

      const row = document.createElement('div');
      row.className = 'msg-row bot';
      row.setAttribute('role', 'group');
      row.setAttribute('aria-label', 'HealthBridge AI response');
      const bubble = document.createElement('div');
      bubble.className = 'msg-bubble';
      const contentSpan = document.createElement('span');
      contentSpan.className = 'stream-content';
      bubble.appendChild(contentSpan);
      row.innerHTML = `<div class="msg-avatar" aria-hidden="true"><i class="fa-solid fa-robot"></i></div>`;
      row.appendChild(bubble);
      container.appendChild(row);

      // Split the rendered HTML into text-node words vs. tags, so tags
      // stream in whole and only word tokens fade in individually.
      const temp = document.createElement('div');
      temp.innerHTML = finalHtml;

      const tokens = [];
      (function walk(node, target) {
        node.childNodes.forEach(child => {
          if (child.nodeType === Node.TEXT_NODE) {
            const words = child.textContent.split(/(\s+)/).filter(w => w.length);
            words.forEach(w => tokens.push({ type: 'text', value: w, parent: target }));
          } else {
            const clone = document.createElement(child.tagName);
            Array.from(child.attributes || []).forEach(a => clone.setAttribute(a.name, a.value));
            tokens.push({ type: 'open', el: clone, parent: target });
            walk(child, clone);
          }
        });
      })(temp, contentSpan);

      let i = 0;
      function revealNext() {
        if (i >= tokens.length) {
          const time = document.createElement('span');
          time.className = 'msg-time';
          time.textContent = timeNow();
          bubble.appendChild(time);

          const disclaimer = document.createElement('span');
          disclaimer.className = 'msg-disclaimer';
          disclaimer.textContent = 'Information is generated for awareness purposes only and should not replace professional medical advice.';
          bubble.appendChild(disclaimer);

          const actions = buildActionsRow();
          bubble.appendChild(actions);
          requestAnimationFrame(() => actions.classList.add('settled'));
          wireActions(actions, bubble, container, userText);
          scrollChatToBottom(container);
          return;
        }
        const tok = tokens[i++];
        if (tok.type === 'open') {
          tok.parent.appendChild(tok.el);
        } else {
          if (/^\s+$/.test(tok.value)) {
            tok.parent.appendChild(document.createTextNode(tok.value));
          } else {
            const span = document.createElement('span');
            span.className = 'stream-word';
            span.textContent = tok.value;
            tok.parent.appendChild(span);
          }
        }
        scrollChatToBottom(container);
        setTimeout(revealNext, /^\s+$/.test(tok.value || '') ? 0 : 22 + Math.random() * 28);
      }
      revealNext();
    }, delay);
  }

  function hideWelcome(container) {
    const welcome = container.querySelector('.chat-welcome');
    if (welcome) welcome.remove();
  }

  function showWelcome(container) {
    const welcome = document.createElement('div');
    welcome.className = 'chat-welcome';
    welcome.innerHTML = `
      <div class="bot-avatar"><i class="fa-solid fa-robot"></i></div>
      <h4>How can I help today?</h4>
      <p>Try asking:</p>
      <div class="chat-welcome-list">
        <button class="chat-welcome-item" data-question="What are the symptoms of Dengue?">What are the symptoms of Dengue?</button>
        <button class="chat-welcome-item" data-question="How can I prevent Malaria?">How can I prevent Malaria?</button>
        <button class="chat-welcome-item" data-question="Explain ORS.">Explain ORS.</button>
        <button class="chat-welcome-item" data-question="Where is my nearest vaccination centre?">Where is my nearest vaccination centre?</button>
      </div>`;
    container.appendChild(welcome);
    welcome.querySelectorAll('.chat-welcome-item').forEach(btn => {
      btn.addEventListener('click', () => {
        const input = document.getElementById('chatInput');
        if (input) { input.value = btn.dataset.question; }
        document.getElementById('sendBtn')?.click();
      });
    });
  }

  function initChat() {
    const container = document.getElementById('chatMessages');
    const input = document.getElementById('chatInput');
    const sendBtn = document.getElementById('sendBtn');
    const clearBtn = document.getElementById('clearChatBtn');
    const micBtn = document.querySelector('.mic-btn');
    if (!container || !input || !sendBtn) return;

    let isGenerating = false;
    const sendIconMarkup = sendBtn.innerHTML;

    function setGenerating(state) {
      isGenerating = state;
      sendBtn.disabled = state;
      input.disabled = state;
      sendBtn.innerHTML = state ? '<i class="fa-solid fa-circle-notch"></i>' : sendIconMarkup;
    }

    function handleSend() {
      if (isGenerating) return;
      const text = input.value.trim();
      if (!text) return;
      hideWelcome(container);
      appendUserMessage(container, text);
      input.value = '';
      setGenerating(true);

      streamBotReply(container, text);

      // Re-enable input once the newest bot bubble has finished streaming
      const observer = new MutationObserver(() => {
        const rows = container.querySelectorAll('.msg-row.bot .msg-actions.settled');
        if (rows.length) {
          observer.disconnect();
          setGenerating(false);
        }
      });
      observer.observe(container, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    }

    sendBtn.addEventListener('click', handleSend);
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter') handleSend();
    });

    document.querySelectorAll('.suggested-item').forEach(btn => {
      btn.addEventListener('click', () => {
        input.value = btn.dataset.question;
        handleSend();
      });
    });

    document.querySelectorAll('.qa-item[data-question]').forEach(btn => {
      btn.addEventListener('click', () => {
        input.value = btn.dataset.question;
        handleSend();
      });
    });

    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        container.innerHTML = '';
        showWelcome(container);
        showToast('Chat cleared', 'fa-trash');
      });
    }

    if (micBtn) {
      let micTimer = null;
      function stopListening() {
        clearTimeout(micTimer);
        micBtn.classList.remove('listening');
        micBtn.querySelector('.listening-chip')?.remove();
        micBtn.setAttribute('aria-label', 'Voice input');
      }
      micBtn.addEventListener('click', () => {
        if (micBtn.classList.contains('listening')) { stopListening(); return; }
        micBtn.classList.add('listening');
        micBtn.setAttribute('aria-label', 'Listening… click to stop');
        const chip = document.createElement('div');
        chip.className = 'listening-chip';
        chip.setAttribute('aria-hidden', 'true');
        chip.innerHTML = '<span class="dot"></span> Listening…';
        micBtn.appendChild(chip);
        micTimer = setTimeout(stopListening, 2400);
      });
      document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && micBtn.classList.contains('listening')) stopListening();
      });
    }
  }

  function initChatWelcome() {
    const container = document.getElementById('chatMessages');
    if (!container) return;
    // Replace the static "Namaste" starter bubble with the interactive
    // empty-state welcome (only runs when chat hasn't been used yet).
    container.innerHTML = '';
    showWelcome(container);
  }

  /* ---------------------------------------------------
     SKELETON LOADING → REAL CONTENT
     Every "section" on a page ships two markup blocks:
     a `.skeleton-block` shimmer placeholder and a matching
     `.real-content` block (initially `hidden`). After a
     short simulated fetch delay we swap them in, then run
     the reveal/counter animations on the now-visible content.
  --------------------------------------------------- */
  function revealContent() {
    document.querySelectorAll('.skeleton-block').forEach(el => { el.hidden = true; });
    document.querySelectorAll('.real-content').forEach(el => { el.hidden = false; });
    document.body.classList.remove('is-loading');
    staggerReveal();
    animateCounters();
  }

  /* ---------------------------------------------------
     EMPTY STATES
     Reusable show/hide wiring for the "no data" fallback
     panels (illustration + heading + text + action button).
  --------------------------------------------------- */
  function initAlertsEmptyState() {
    const list = document.getElementById('alertList');
    const emptyState = document.getElementById('alertsEmptyState');
    const refreshBtn = document.getElementById('alertsRefreshBtn');
    if (!refreshBtn) return;
    refreshBtn.addEventListener('click', () => {
      if (emptyState) emptyState.hidden = true;
      if (list) list.hidden = false;
      showToast('Alerts refreshed', 'fa-rotate-right');
    });
  }

  function initSuggestedEmptyState() {
    const list = document.getElementById('suggestedList');
    const emptyState = document.getElementById('suggestedEmptyState');
    const refreshBtn = document.getElementById('suggestedRefreshBtn');
    if (!list || !emptyState) return;

    function checkEmpty() {
      const remaining = list.querySelectorAll('.suggested-item:not(.asked)');
      if (remaining.length === 0) {
        list.hidden = true;
        emptyState.hidden = false;
      }
    }

    list.querySelectorAll('.suggested-item').forEach(btn => {
      btn.addEventListener('click', () => {
        btn.classList.add('asked');
        btn.disabled = true;
        btn.style.opacity = '0.4';
        btn.style.pointerEvents = 'none';
        checkEmpty();
      });
    });

    if (refreshBtn) {
      refreshBtn.addEventListener('click', () => {
        list.querySelectorAll('.suggested-item').forEach(btn => {
          btn.classList.remove('asked');
          btn.disabled = false;
          btn.style.opacity = '';
          btn.style.pointerEvents = '';
        });
        emptyState.hidden = true;
        list.hidden = false;
        showToast('Suggested questions refreshed', 'fa-rotate-right');
      });
    }
  }

  /* ---------------------------------------------------
     INIT
  --------------------------------------------------- */
  document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    initSidebar();
    initChat();
    initChatWelcome();
    initRipple();
    initBellRing();
    initAlertsEmptyState();
    initSuggestedEmptyState();

    // Simulated fetch delay before swapping skeletons for real content
    setTimeout(revealContent, 650 + Math.random() * 250);

    const themeToggle = document.getElementById('themeToggle');
    if (themeToggle) themeToggle.addEventListener('click', toggleTheme);

    // Quick access items without functional pages show a friendly toast
    document.querySelectorAll('[data-coming-soon]').forEach(el => {
      el.addEventListener('click', (e) => {
        e.preventDefault();
        showToast(`"${el.dataset.comingSoon}" is coming soon in the next release`, 'fa-hourglass-half');
      });
    });

    // Notification bell demo toast
    const bell = document.getElementById('notifBell');
    if (bell) {
      bell.addEventListener('click', () => showToast('3 new health alerts in your district', 'fa-bell'));
    }
  });
})();
