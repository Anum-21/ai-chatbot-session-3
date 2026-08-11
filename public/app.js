(function () {
  const API_URL = '/chat';
  const EMAIL_API_URL = '/email/summary';
  const MAX_HISTORY_ITEMS = 20;

  const messagesEl = document.getElementById('messages');
  const formEl = document.getElementById('chatForm');
  const inputEl = document.getElementById('messageInput');
  const sendButton = document.getElementById('sendButton');
  const loadingEl = document.getElementById('loading');
  const errorBanner = document.getElementById('errorBanner');
  const successBanner = document.getElementById('successBanner');
  const summaryButton = document.getElementById('summaryButton');
  const summaryModal = document.getElementById('summaryModal');
  const summaryForm = document.getElementById('summaryForm');
  const summaryEmail = document.getElementById('summaryEmail');
  const summaryCancel = document.getElementById('summaryCancel');
  const summarySubmit = document.getElementById('summarySubmit');
  const summaryModalError = document.getElementById('summaryModalError');

  let isSending = false;
  let isSendingEmail = false;
  // Conversation memory for the current browser session
  const conversationHistory = [];

  function hideError() {
    errorBanner.hidden = true;
    errorBanner.textContent = '';
  }

  function hideSuccess() {
    successBanner.hidden = true;
    successBanner.textContent = '';
  }

  function showError(message) {
    hideSuccess();
    errorBanner.hidden = false;
    errorBanner.textContent = message;
  }

  function showSuccess(message) {
    hideError();
    successBanner.hidden = false;
    successBanner.textContent = message;
  }

  function updateSummaryButton() {
    summaryButton.disabled =
      isSending || isSendingEmail || conversationHistory.length === 0;
  }

  function setLoading(isLoading) {
    isSending = isLoading;
    loadingEl.hidden = !isLoading;
    sendButton.disabled = isLoading || isSendingEmail;
    inputEl.disabled = isLoading || isSendingEmail;
    updateSummaryButton();
  }

  function setEmailLoading(isLoading) {
    isSendingEmail = isLoading;
    summarySubmit.disabled = isLoading;
    summaryCancel.disabled = isLoading;
    summaryEmail.disabled = isLoading;
    summarySubmit.textContent = isLoading ? 'Sending...' : 'Send email';
    sendButton.disabled = isLoading || isSending;
    inputEl.disabled = isLoading || isSending;
    updateSummaryButton();
  }

  function escapeHtml(text) {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatMarkdown(text) {
    const escaped = escapeHtml(text);
    const lines = escaped.split('\n');
    const htmlParts = [];
    let inList = false;
    let listType = null;

    function closeList() {
      if (inList) {
        htmlParts.push(listType === 'ol' ? '</ol>' : '</ul>');
        inList = false;
        listType = null;
      }
    }

    function formatInline(line) {
      return line
        .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
        .replace(/__(.+?)__/g, '<strong>$1</strong>')
        .replace(/`([^`]+)`/g, '<code>$1</code>')
        .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
    }

    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i].trimEnd();
      const trimmed = line.trim();

      if (!trimmed) {
        closeList();
        htmlParts.push('<div class="md-spacer"></div>');
        continue;
      }

      if (/^---+$/.test(trimmed)) {
        closeList();
        htmlParts.push('<hr />');
        continue;
      }

      const bulletMatch = trimmed.match(/^[-*]\s+(.+)$/);
      if (bulletMatch) {
        if (!inList || listType !== 'ul') {
          closeList();
          htmlParts.push('<ul>');
          inList = true;
          listType = 'ul';
        }
        htmlParts.push('<li>' + formatInline(bulletMatch[1]) + '</li>');
        continue;
      }

      const numberedMatch = trimmed.match(/^\d+\.\s+(.+)$/);
      if (numberedMatch) {
        if (!inList || listType !== 'ol') {
          closeList();
          htmlParts.push('<ol>');
          inList = true;
          listType = 'ol';
        }
        htmlParts.push('<li>' + formatInline(numberedMatch[1]) + '</li>');
        continue;
      }

      closeList();

      if (trimmed.startsWith('### ')) {
        htmlParts.push('<h4>' + formatInline(trimmed.slice(4)) + '</h4>');
      } else if (trimmed.startsWith('## ')) {
        htmlParts.push('<h3>' + formatInline(trimmed.slice(3)) + '</h3>');
      } else if (trimmed.startsWith('# ')) {
        htmlParts.push('<h3>' + formatInline(trimmed.slice(2)) + '</h3>');
      } else {
        htmlParts.push('<p>' + formatInline(trimmed) + '</p>');
      }
    }

    closeList();
    return htmlParts.join('');
  }

  function appendMessage(text, sender) {
    const row = document.createElement('div');
    row.className = `message ${sender}`;

    const bubble = document.createElement('div');
    bubble.className = 'bubble';

    if (sender === 'ai') {
      bubble.classList.add('markdown');
      bubble.innerHTML = formatMarkdown(text);
    } else {
      bubble.textContent = text;
    }

    row.appendChild(bubble);
    messagesEl.appendChild(row);
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  function remember(role, content) {
    conversationHistory.push({ role, content });
    if (conversationHistory.length > MAX_HISTORY_ITEMS) {
      conversationHistory.splice(
        0,
        conversationHistory.length - MAX_HISTORY_ITEMS,
      );
    }
    updateSummaryButton();
  }

  function buildConversationSummary() {
    if (conversationHistory.length === 0) {
      return '';
    }

    const lines = conversationHistory.map(function (item) {
      const speaker = item.role === 'user' ? 'User' : 'Anum';
      return speaker + ': ' + item.content;
    });

    return (
      'Chatbot: Anum\n\nConversation summary:\n\n' + lines.join('\n\n')
    );
  }

  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  function openSummaryModal() {
    if (conversationHistory.length === 0 || isSending || isSendingEmail) {
      return;
    }

    hideError();
    hideSuccess();
    summaryModalError.hidden = true;
    summaryModalError.textContent = '';
    summaryEmail.value = '';
    summaryModal.hidden = false;
    summaryEmail.focus();
  }

  function closeSummaryModal() {
    if (isSendingEmail) {
      return;
    }

    summaryModal.hidden = true;
    summaryModalError.hidden = true;
    summaryModalError.textContent = '';
  }

  async function sendConversationSummary(email) {
    const summary = buildConversationSummary();
    if (!summary) {
      showError('There is no conversation to summarize yet.');
      return;
    }

    setEmailLoading(true);
    summaryModalError.hidden = true;
    summaryModalError.textContent = '';

    try {
      const response = await fetch(EMAIL_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          to: email,
          summary: summary,
          subject: 'Anum Chatbot Conversation Summary',
        }),
      });

      let data = null;
      try {
        data = await response.json();
      } catch {
        data = null;
      }

      if (!response.ok) {
        const apiMessage =
          (data && (data.message || data.error)) ||
          `Request failed with status ${response.status}`;
        throw new Error(
          Array.isArray(apiMessage) ? apiMessage.join(', ') : apiMessage,
        );
      }

      summaryModal.hidden = true;
      showSuccess(
        'Summary emailed successfully' +
          (data && data.id ? ' (id: ' + data.id + ')' : '') +
          '.',
      );
    } catch (error) {
      const messageText =
        error instanceof Error
          ? error.message
          : 'Could not send the summary email. Please try again.';
      summaryModalError.hidden = false;
      summaryModalError.textContent = messageText;
    } finally {
      setEmailLoading(false);
      if (!summaryModal.hidden) {
        summaryEmail.focus();
      }
    }
  }

  async function sendMessage(message) {
    hideError();
    hideSuccess();
    appendMessage(message, 'user');
    inputEl.value = '';
    inputEl.style.height = 'auto';
    setLoading(true);

    // Send prior turns only; current message is separate
    const historyForRequest = conversationHistory.slice();

    try {
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message,
          history: historyForRequest,
        }),
      });

      let data = null;
      try {
        data = await response.json();
      } catch {
        data = null;
      }

      if (!response.ok) {
        const apiMessage =
          (data && (data.message || data.error)) ||
          `Request failed with status ${response.status}`;
        throw new Error(
          Array.isArray(apiMessage) ? apiMessage.join(', ') : apiMessage,
        );
      }

      const reply =
        data && typeof data.message === 'string' ? data.message.trim() : '';

      if (!reply) {
        throw new Error('The server returned an empty response.');
      }

      remember('user', message);
      remember('assistant', reply);
      appendMessage(reply, 'ai');
    } catch (error) {
      const messageText =
        error instanceof Error
          ? error.message
          : 'Something went wrong while contacting the chatbot.';
      showError(messageText);
    } finally {
      setLoading(false);
      inputEl.focus();
    }
  }

  formEl.addEventListener('submit', function (event) {
    event.preventDefault();

    if (isSending || isSendingEmail) {
      return;
    }

    const message = inputEl.value.trim();
    if (message.length < 2) {
      showError('Please type at least 2 characters.');
      return;
    }

    sendMessage(message);
  });

  summaryButton.addEventListener('click', function () {
    openSummaryModal();
  });

  summaryCancel.addEventListener('click', function () {
    closeSummaryModal();
  });

  summaryModal.addEventListener('click', function (event) {
    if (event.target === summaryModal) {
      closeSummaryModal();
    }
  });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && !summaryModal.hidden) {
      closeSummaryModal();
    }
  });

  summaryForm.addEventListener('submit', function (event) {
    event.preventDefault();

    if (isSendingEmail) {
      return;
    }

    const email = summaryEmail.value.trim();
    if (!isValidEmail(email)) {
      summaryModalError.hidden = false;
      summaryModalError.textContent = 'Please enter a valid email address.';
      summaryEmail.focus();
      return;
    }

    sendConversationSummary(email);
  });

  inputEl.addEventListener('keydown', function (event) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      formEl.requestSubmit();
    }
  });

  inputEl.addEventListener('input', function () {
    inputEl.style.height = 'auto';
    inputEl.style.height = Math.min(inputEl.scrollHeight, 140) + 'px';
  });

  updateSummaryButton();
  inputEl.focus();
})();
