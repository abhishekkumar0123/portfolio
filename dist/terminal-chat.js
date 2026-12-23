const form = document.querySelector('#terminal-form');
const input = document.querySelector('#terminal-input');
const log = document.querySelector('#terminal-log');
const status = document.querySelector('#terminal-status');
const submitButton = document.querySelector('#terminal-submit');
const modeLabel = document.querySelector('#terminal-mode-label');

if (!form || !input || !log || !status || !submitButton || !modeLabel) {
  throw new Error('Portfolio assistant markup is incomplete.');
}

const history = [];
const maxHistory = 10;

function appendMessage(role, content) {
  const message = document.createElement('div');
  message.className = `terminal-message ${role}`;

  const sender = document.createElement('span');
  sender.className = 'terminal-sender';
  sender.textContent = role === 'user' ? 'you >' : role === 'error' ? 'system !' : 'assistant >';

  const text = document.createElement('p');
  text.textContent = content;

  message.append(sender, text);
  log.append(message);
  log.scrollTop = log.scrollHeight;
}

function setStatus(message, isError = false) {
  status.textContent = message;
  status.classList.toggle('error', isError);
}

function getLocalReply(question) {
  const query = question.toLowerCase();

  if (query.includes('forma')) {
    return 'Forma Studio is an editorial design concept focused on web design, art direction, and front-end development.';
  }
  if (query.includes('atlas')) {
    return 'Atlas Dashboard is a product design concept focused on dashboards and prototyping.';
  }
  if (query.includes('orbit') || query.includes('mobile')) {
    return 'Orbit Mobile is a mobile experience concept focused on mobile UX, UI design, and design systems.';
  }
  if (/\b(skill|skills|design|development|prototyp|interface)\b/.test(query)) {
    return 'The portfolio highlights UI design, UX design, art direction, front-end development, responsive design, web design, prototyping, design systems, and interface design.';
  }
  if (/\b(corridor|door|gate)\b/.test(query)) {
    return 'The Corridor is an interactive portfolio passage. Click the gate to enter, then explore rooms and projects.';
  }
  if (/\b(arcade|game|district|play)\b/.test(query)) {
    return 'The Arcade is a 3D works district with project levels. Open it from the Arcade section to explore.';
  }
  if (/\b(contact|email|github|live link|website)\b/.test(query)) {
    return 'Public contact details and live project links have not been added to the portfolio yet.';
  }
  if (/\b(project|projects|work|works|portfolio)\b/.test(query)) {
    return 'The portfolio features three concepts: Forma Studio (editorial design), Atlas Dashboard (product design), and Orbit Mobile (mobile experience).';
  }
  if (/\b(about|who|profile|abhishek)\b/.test(query)) {
    return 'Abhishek Kumar is presented as a UI Developer and UX Designer who designs and builds interactive digital experiences.';
  }
  return 'I can answer portfolio questions about Forma Studio, Atlas Dashboard, Orbit Mobile, skills, the Corridor, or the Arcade.';
}

function useLocalReply(question) {
  modeLabel.textContent = 'LOCAL / FAQ';
  appendMessage('assistant', getLocalReply(question));
  setStatus('Local portfolio mode: API access is unavailable, but common portfolio questions still work.');
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  const content = input.value.trim();
  if (!content || submitButton.disabled) return;

  const outgoingMessages = [...history, { role: 'user', content }].slice(-maxHistory);
  appendMessage('user', content);
  input.value = '';
  input.disabled = true;
  submitButton.disabled = true;
  form.setAttribute('aria-busy', 'true');
  setStatus('Waiting for the portfolio AI...');

  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: outgoingMessages })
    });

    if ([404, 405, 501, 503].includes(response.status)) {
      useLocalReply(content);
      return;
    }

    let result;
    try {
      result = await response.json();
    } catch {
      throw new Error('The chat service returned an unreadable response.');
    }

    if (!response.ok) {
      throw new Error(typeof result.error === 'string' ? result.error : 'The chat request failed.');
    }
    if (typeof result.reply !== 'string' || !result.reply.trim()) {
      throw new Error('The chat service returned an empty reply.');
    }

    history.push({ role: 'user', content }, { role: 'assistant', content: result.reply });
    if (history.length > maxHistory) history.splice(0, history.length - maxHistory);
    appendMessage('assistant', result.reply);
    modeLabel.textContent = 'OPENAI / LIVE';
    setStatus('Response received.');
  } catch (error) {
    if (error instanceof TypeError) {
      useLocalReply(content);
    } else {
      const message = error instanceof Error ? error.message : 'The chat service could not be reached.';
      appendMessage('error', message);
      modeLabel.textContent = 'SERVICE / ERROR';
      setStatus('Request failed. Check the service and try again.', true);
    }
  } finally {
    input.disabled = false;
    submitButton.disabled = false;
    form.removeAttribute('aria-busy');
    input.focus();
  }
});
