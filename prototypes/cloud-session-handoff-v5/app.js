await customElements.whenDefined('vsc-chat-input');
await customElements.whenDefined('vsc-dialog');
await customElements.whenDefined('vsc-menu');

const $ = selector => document.querySelector(selector);
const workbench = $('#workbench');
const activeView = $('#active-session');
const newView = $('#new-session-view');
const menuLayer = $('#menu-layer');
const sessionComposer = $('#session-composer');
const newComposer = $('#new-composer');
const transcript = $('#transcript .interactive-session');
const demoUrl = 'https://github.com/copilot/agents';
let cloudTitle = 'Respond with hello';
let currentCloud = true;
let menuTrigger;
let modalTrigger;
let submenu;
let submenuParent;
const submenuContents = new WeakMap();
let isStarting = false;
let isNewSession = false;
let pinned = false;
let unread = false;
const cloudTurns = [{
  text: $('#transcript vsc-chat-request .value').textContent.trim(),
  response: [...document.querySelectorAll('#transcript vsc-chat-markdown p')].map(p => p.textContent).join('\n\n'),
  summary: $('#transcript vsc-chat-response').getAttribute('summary')
}];
const exampleCloudTurns = new Map();
let currentCloudTurns = cloudTurns;
const mobileArtifacts = new WeakSet();

function announce(message) { $('#announcements').textContent = message; }
function focusMenu(menu) { menu.querySelector('[role="menuitem"], [role="menuitemcheckbox"]')?.focus(); }
function closeMenus(restore = false) {
  menuLayer.replaceChildren();
  submenu = null;
  submenuParent = null;
  menuTrigger?.setAttribute('aria-expanded', 'false');
  if (restore) menuTrigger?.focus();
}

function menuItem(label, action, options = {}) {
  const item = document.createElement('vsc-menu-item');
  item.setAttribute('label', label);
  if (options.submenu) {
    item.setAttribute('submenu', '');
    submenuContents.set(item, options.submenu);
  }
  if (options.checked) item.setAttribute('checked', '');
  if (options.keys) item.setAttribute('keys', options.keys);
  if (options.submenu) {
    item.addEventListener('pointerenter', () => openSubmenu(item));
    item.addEventListener('click', () => openSubmenu(item, true));
  } else {
    item.addEventListener('pointerenter', () => {
      if (submenu?.contains(item)) return;
      submenu?.remove();
      submenu = null;
    });
  }
  if (action) item.addEventListener('click', action);
  return item;
}

function createMenu(label, items, left, top) {
  const menu = document.createElement('vsc-menu');
  menu.setAttribute('label', label);
  menu.append(...items);
  menuLayer.append(menu);
  const rect = menu.getBoundingClientRect();
  menu.style.left = `${Math.max(4, Math.min(left, innerWidth - rect.width - 8))}px`;
  menu.style.top = `${Math.max(4, Math.min(top, innerHeight - rect.height - 8))}px`;
  return menu;
}

function openSubmenu(item, focus = false) {
  submenu?.remove();
  submenuParent = item;
  const rect = item.getBoundingClientRect();
  submenu = createMenu(item.getAttribute('label'), submenuContents.get(item)(), rect.right - 4, rect.top - 4);
  const bounds = submenu.getBoundingClientRect();
  if (bounds.left < rect.right - 8) submenu.style.left = `${Math.max(4, rect.left - bounds.width + 4)}px`;
  if (focus) focusMenu(submenu);
}

function prototypeOnly(action) {
  closeMenus(true);
  $('#notifications').show({ message: `${action} is not available in this prototype.`, timeout: 4000 });
}

function copyToClipboard(url, message) {
  if (!navigator.clipboard) {
    $('#notifications').show({ severity: 'error', message: 'Clipboard access is unavailable in this prototype viewer.' });
    return;
  }
  navigator.clipboard.writeText(url).then(
    () => $('#notifications').show({ message }),
    () => $('#notifications').show({ severity: 'error', message: 'Could not copy the link to the clipboard.' })
  );
}

function copyLink() {
  closeMenus(true);
  copyToClipboard(demoUrl, 'Copied the GitHub Copilot demo link.');
}

const shareTrigger = () => $('#share-button').querySelector('[role="button"]') || $('#share-button');
const shareTitle = () => isNewSession ? 'this session' : $('#session-title').textContent;
const shareOptions = [
  { label: 'Copy vscode.dev Link', run: () => copyToClipboard('https://vscode.dev', 'Copied the vscode.dev link.') },
  { label: 'Copy GitHub Permalink', run: () => copyToClipboard(demoUrl, 'Copied the GitHub permalink.') },
  { label: 'Copy GitHub Permalink as Markdown', run: () => copyToClipboard(`[${shareTitle()}](${demoUrl})`, 'Copied the GitHub permalink as Markdown.') },
  { label: 'Copy GitHub HEAD Link', run: () => copyToClipboard(demoUrl, 'Copied the GitHub HEAD link.') },
  { label: 'Create QR Code for GitHub Mobile', separator: 'QR codes', run: () => openMobile('github', shareTrigger()) },
  { label: 'Create QR Code for vscode.dev', run: () => openMobile('vscode', shareTrigger()) }
];
let shareMatches = [];
let shareIndex = 0;

function renderShare(filter = '') {
  const term = filter.trim().toLowerCase();
  shareMatches = shareOptions.filter(option => option.label.toLowerCase().includes(term));
  shareIndex = Math.min(shareIndex, Math.max(0, shareMatches.length - 1));
  const quickInput = document.createElement('vsc-quick-input');
  quickInput.setAttribute('placeholder', `Choose how to share ${shareTitle()}`);
  quickInput.setAttribute('value', filter);
  quickInput.setAttribute('count', `${shareMatches.length} Results`);
  shareMatches.forEach((option, index) => {
    const item = document.createElement('vsc-quick-pick-item');
    item.id = `share-option-${index}`;
    item.setAttribute('label', option.label);
    if (term) item.setAttribute('highlight', term);
    if (option.separator && !term) item.setAttribute('separator', option.separator);
    if (index === shareIndex) item.setAttribute('focused', '');
    quickInput.append(item);
  });
  $('#quick-input-layer').replaceChildren(quickInput);
  const input = quickInput.querySelector('input');
  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-expanded', 'true');
  input.setAttribute('aria-controls', 'share-options');
  quickInput.querySelector('[role="listbox"]').id = 'share-options';
  quickInput.querySelector('[role="listbox"]').tabIndex = -1;
  if (shareMatches.length) input.setAttribute('aria-activedescendant', `share-option-${shareIndex}`);
  input.focus();
  input.setSelectionRange(filter.length, filter.length);
}

function openShare() {
  closeMenus();
  closeArtifacts();
  shareIndex = 0;
  renderShare();
  shareTrigger().setAttribute('aria-expanded', 'true');
}

function closeShare(restore = false) {
  if (!$('#quick-input-layer').childElementCount) return;
  $('#quick-input-layer').replaceChildren();
  shareTrigger().setAttribute('aria-expanded', 'false');
  if (restore) shareTrigger().focus();
}

function runShare(index) {
  const option = shareMatches[index];
  if (!option) return;
  closeShare(true);
  option.run();
}

function closeArtifacts(restore = false) {
  $('#artifacts-popover').hidden = true;
  $('#artifacts-toggle').setAttribute('aria-expanded', 'false');
  if (restore) $('#artifacts-toggle').focus();
}

function updateArtifacts() {
  const visible = currentCloud && !isNewSession && mobileArtifacts.has(currentCloudTurns);
  $('#artifacts-area').hidden = !visible;
  if (!visible) closeArtifacts();
}

function openArtifacts(focus = true) {
  closeMenus();
  $('#artifacts-popover').hidden = false;
  $('#artifacts-toggle').setAttribute('aria-expanded', 'true');
  if (focus) $('#open-mobile-artifact').focus();
}

function showMobileArtifact() {
  const fromSidebar = menuTrigger?.id === 'sidebar-more';
  closeMenus();
  if (fromSidebar) $('#select-cloud').click();
  mobileArtifacts.add(currentCloudTurns);
  updateArtifacts();
  openArtifacts();
  announce('Mobile QR code is available in Artifacts.');
}

function continuingOn() {
  return menuItem('Continue on...', null, { submenu: () => [
    menuItem('Web', () => { window.open(demoUrl, '_blank', 'noopener,noreferrer'); closeMenus(true); }),
    menuItem('Mobile', showMobileArtifact)
  ] });
}

function openMenu(trigger, event) {
  closeArtifacts();
  const triggerButton = trigger.querySelector('[role="button"]') || trigger;
  if (menuLayer.childElementCount && menuTrigger === triggerButton && event?.type !== 'contextmenu') {
    closeMenus(true);
    return;
  }
  closeMenus();
  menuTrigger = triggerButton;
  menuTrigger.setAttribute('aria-expanded', 'true');
  const rect = trigger.getBoundingClientRect();
  const separator = () => document.createElement('vsc-menu-separator');
  const sidebar = trigger.id === 'sidebar-more';
  const isCloudMenu = sidebar || currentCloud;
  const pin = () => menuItem(isCloudMenu && pinned ? 'Unpin' : 'Pin', () => {
    if (!isCloudMenu) return prototypeOnly('Pin');
    pinned = !pinned;
    announce(pinned ? 'Session pinned' : 'Session unpinned');
    closeMenus(true);
  });
  const markUnread = () =>
    menuItem(isCloudMenu && unread ? 'Mark as Read' : 'Mark as Unread', () => {
      if (!isCloudMenu) return prototypeOnly('Mark as Unread');
      unread = !unread;
      $('#cloud-row .session-dot').classList.toggle('unread-dot', unread);
      announce(unread ? 'Session marked as unread' : 'Session marked as read');
      closeMenus(true);
    }, { keys: '⇧U' });
  const unavailable = (label, keys) => menuItem(label, () => prototypeOnly(label), { keys });
  const items = sidebar ? [
    menuItem('Open in', null, { submenu: () => [
      unavailable('Split View'), unavailable('New Window'), unavailable('Editor Window')
    ] }),
    unavailable('Open Customizations'),
    separator(),
    markUnread(),
    unavailable('Mark as Done', '⌘Backspace'),
    separator(),
    pin(),
    unavailable('New Group...'),
    separator()
  ] : [
    unavailable('Close', '⌘W'),
    separator(),
    markUnread(),
    unavailable('Mark as Done', '⌘Backspace'),
    separator(),
    pin(),
    separator()
  ];
  if (isCloudMenu) items.push(continuingOn());
  items.push(menuItem('Copy Link', copyLink), separator());
  if (sidebar) {
    items.push(
      menuItem('Settings', null, { submenu: () => [unavailable('Settings')] }),
      unavailable('Rename...', 'F2'),
      unavailable('Delete...')
    );
  } else {
    items.push(
      unavailable('Rename...', 'F2'),
      menuItem('View Mode', null, { submenu: () => [
        menuItem('Compact', () => prototypeOnly('View Mode'), { checked: true }),
        unavailable('Verbose'),
        unavailable('Conversation')
      ] }),
      separator(),
      unavailable('Open in New Window')
    );
  }
  const menu = createMenu('Session actions', items,
    event?.type === 'contextmenu' ? event.clientX : trigger.id === 'sidebar-more' ? rect.left : rect.right - 220,
    event?.type === 'contextmenu' ? event.clientY : rect.bottom + 4);
  focusMenu(menu);
}

const qrCodes = {
  vscode: { title: 'vscode.dev QR code', description: 'Scan with your phone or tablet to open this session in vscode.dev.', src: 'mobile-qr.svg', alt: 'QR code linking to vscode.dev' },
  github: { title: 'GitHub Mobile QR code', description: 'Scan with your phone or tablet to continue this session in the GitHub Mobile app.', src: 'github-mobile-qr.svg', alt: 'QR code linking to the GitHub Mobile app' }
};

function openMobile(kind = 'vscode', trigger = $('#artifacts-toggle')) {
  modalTrigger = trigger;
  closeArtifacts();
  closeMenus();
  closeShare();
  if ($('.mobile-dialog')) return;
  const qr = qrCodes[kind] || qrCodes.vscode;
  const dialog = $('#mobile-template').content.firstElementChild.cloneNode(true);
  dialog.setAttribute('message', kind === 'vscode' && trigger?.id === 'artifacts-toggle' ? 'Mobile QR code' : qr.title);
  dialog.querySelector('#mobile-description').textContent = qr.description;
  const image = dialog.querySelector('.qr-surface img');
  image.src = qr.src;
  image.alt = qr.alt;
  workbench.append(dialog);
  const box = dialog.querySelector('[role="dialog"]');
  box.setAttribute('aria-label', dialog.getAttribute('message'));
  box.setAttribute('aria-describedby', 'mobile-description');
  $('.window-header').inert = true;
  $('.window-body').inert = true;
  dialog.querySelector('[aria-label="Close Dialog"]').focus();
  dialog.addEventListener('click', event => {
    if (event.target.closest('[aria-label="Close Dialog"]') || event.target === dialog) closeMobile();
  });
}

function closeMobile() {
  $('.mobile-dialog')?.remove();
  $('.window-header').inert = false;
  $('.window-body').inert = false;
  modalTrigger?.focus();
}

function showNewSession() {
  closeMenus();
  closeArtifacts();
  isNewSession = true;
  updateArtifacts();
  activeView.hidden = true;
  newView.hidden = false;
  $('#command-label').textContent = 'No workspace';
  $('#cloud-row').classList.remove('selected');
  document.querySelectorAll('[data-chat-title]').forEach(button => button.classList.remove('selected'));
  $('#start-cloud').textContent = 'Start cloud session';
  newComposer.setAttribute('environment', 'cloud');
  newComposer.querySelector('[role="textbox"]')?.focus();
}

function showSession(title, cloud) {
  closeArtifacts();
  isNewSession = false;
  currentCloud = cloud;
  newView.hidden = true;
  activeView.hidden = false;
  $('#session-title').textContent = title;
  $('#command-label').textContent = `${cloud ? 'No workspace' : 'vscode'} [${title}]`;
  $('#ready-header').hidden = !cloud;
  $('#cloud-row').classList.toggle('selected', cloud && title === cloudTitle);
  document.querySelectorAll('[data-chat-title]').forEach(button => {
    button.classList.toggle('selected', cloud && button.dataset.chatTitle === title);
  });
  sessionComposer.setAttribute('environment', cloud ? 'cloud' : 'local');
  sessionComposer.setAttribute('placeholder', cloud ? 'Chat with Copilot Cloud' : 'Chat with Copilot');
  updateArtifacts();
}

function appendTurn(text, response, record = currentCloud, summary = 'Completed 1 step', scroll = true) {
  const mobileCommand = text === '/mobile';
  if (mobileCommand) {
    response = currentCloud
      ? 'Scan with your phone or tablet to open this session in vscode.dev. The QR code is also available in Artifacts.'
      : 'Mobile handoff is available for cloud sessions only.';
    summary = '';
  }
  if (record) currentCloudTurns.push({ text, response, summary });
  if (mobileCommand && currentCloud && record) mobileArtifacts.add(currentCloudTurns);
  const request = document.createElement('vsc-chat-request');
  request.textContent = text;
  const reply = document.createElement('vsc-chat-response');
  reply.setAttribute('summary', summary);
  const markdown = document.createElement('vsc-chat-markdown');
  for (const text of response.split('\n\n')) {
    const paragraph = document.createElement('p');
    paragraph.textContent = text;
    markdown.append(paragraph);
  }
  if (mobileCommand && currentCloud) {
    const qr = document.createElement('img');
    qr.className = 'inline-mobile-qr';
    qr.src = 'mobile-qr.svg';
    qr.width = 240;
    qr.height = 240;
    qr.alt = 'QR code linking to vscode.dev';
    markdown.append(qr);
  }
  reply.append(markdown);
  transcript.append(request, reply);
  updateArtifacts();
  if (scroll) requestAnimationFrame(() => { $('.transcript-scroll').scrollTop = $('.transcript-scroll').scrollHeight; });
}

function composerText(composer) {
  return (composer.querySelector('[role="textbox"]')?.textContent || '').trim();
}

function startSession() {
  if (isStarting) return;
  const prompt = composerText(newComposer);
  if (!prompt) {
    announce('Describe a task before starting a session.');
    $('#start-hint').textContent = 'Describe a task before starting a session.';
    newComposer.querySelector('[role="textbox"]')?.focus();
    return;
  }
  isStarting = true;
  const cloud = newComposer.getAttribute('environment') !== 'local';
  currentCloud = cloud;
  cloudTitle = cloud ? prompt : cloudTitle;
  if (cloud) {
    $('#sidebar-title').textContent = cloudTitle;
    mobileArtifacts.delete(cloudTurns);
    cloudTurns.length = 0;
    currentCloudTurns = cloudTurns;
  }
  transcript.replaceChildren();
  appendTurn(prompt, /hello/i.test(prompt) ? 'Hello!' : 'This is a prototype session. Your task is ready to continue on another device.');
  showSession(prompt, cloud);
  announce(cloud ? 'Cloud session is ready. Also available on web and mobile.' : 'Local session started.');
  sessionComposer.querySelector('[role="textbox"]')?.focus();
  isStarting = false;
}

$('#new-session').addEventListener('click', showNewSession);
$('#start-cloud').addEventListener('click', startSession);
$('#select-cloud').addEventListener('click', () => {
  currentCloudTurns = cloudTurns;
  showSession(cloudTitle, true);
  transcript.replaceChildren();
  for (const turn of cloudTurns) appendTurn(turn.text, turn.response, false, turn.summary);
});
document.querySelectorAll('[data-chat-title]').forEach(button => button.addEventListener('click', () => {
  const title = button.dataset.chatTitle;
  if (!exampleCloudTurns.has(title)) {
    exampleCloudTurns.set(title, [{ text: title, response: 'This GitHub chat is ready to continue on web or mobile.', summary: 'Completed 1 step' }]);
  }
  currentCloudTurns = exampleCloudTurns.get(title);
  showSession(title, true);
  transcript.replaceChildren();
  for (const turn of currentCloudTurns) appendTurn(turn.text, turn.response, false, turn.summary);
}));
$('#sidebar-more').addEventListener('click', event => openMenu($('#sidebar-more'), event));
document.querySelectorAll('[data-mobile]').forEach(button => button.addEventListener('click', () => {
  menuTrigger = null;
  showMobileArtifact();
}));
$('#share-button').addEventListener('click', () => {
  if ($('#quick-input-layer').childElementCount) closeShare(true);
  else openShare();
});
$('#share-button').addEventListener('keydown', event => {
  if (event.key !== 'Enter' && event.key !== ' ') return;
  event.preventDefault();
  event.stopPropagation();
  openShare();
});
$('#quick-input-layer').addEventListener('input', event => {
  shareIndex = 0;
  renderShare(event.target.value);
});
$('#quick-input-layer').addEventListener('click', event => {
  const item = event.target.closest('vsc-quick-pick-item');
  if (item) runShare(Number(item.dataset.index));
});
$('#quick-input-layer').addEventListener('keydown', event => {
  if (event.key === 'Escape') { event.preventDefault(); closeShare(true); }
  else if (event.key === 'Enter') { event.preventDefault(); runShare(shareIndex); }
  else if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && shareMatches.length) {
    event.preventDefault();
    shareIndex = (shareIndex + (event.key === 'ArrowDown' ? 1 : -1) + shareMatches.length) % shareMatches.length;
    renderShare($('#quick-input-layer input').value);
  } else if (event.key === 'Tab') event.preventDefault();
  event.stopPropagation();
});
$('#quick-input-layer').addEventListener('pointermove', event => {
  const item = event.target.closest('vsc-quick-pick-item');
  const index = Number(item?.dataset.index);
  if (!item || index === shareIndex) return;
  shareIndex = index;
  renderShare($('#quick-input-layer input').value);
});
$('#artifacts-toggle').addEventListener('click', () => {
  if ($('#artifacts-popover').hidden) openArtifacts();
  else closeArtifacts();
});
$('#open-mobile-artifact').addEventListener('click', () => openMobile());
$('#copy-mobile-artifact').addEventListener('click', () => {
  closeArtifacts(true);
  copyToClipboard(new URL('mobile-qr.svg', location.href).href, 'Copied the QR code link.');
});
$('#remove-mobile-artifact').addEventListener('click', () => {
  mobileArtifacts.delete(currentCloudTurns);
  updateArtifacts();
  sessionComposer.querySelector('[role="textbox"]').focus();
  announce('Mobile QR code removed from Artifacts. Send /mobile to create it again.');
});
$('#artifacts-area').addEventListener('focusout', event => {
  if (!$('#artifacts-area').contains(event.relatedTarget)) closeArtifacts();
});
$('#session-more').addEventListener('click', event => openMenu($('#session-more'), event));
$('#cloud-row').addEventListener('contextmenu', event => {
  event.preventDefault();
  openMenu($('#sidebar-more'), event);
});
document.querySelectorAll('[data-local]').forEach(button => button.addEventListener('click', () => {
  showSession(button.dataset.local, false);
  transcript.replaceChildren();
  appendTurn(button.dataset.local, 'This local session stays on this device. Select a cloud session to continue on web or mobile.');
}));
$('#toggle-sidebar').addEventListener('click', () => {
  const sidebar = $('.sessions-sidebar');
  if (innerWidth <= 500) sidebar.classList.toggle('mobile-open');
  else sidebar.hidden = !sidebar.hidden;
});
$('#toggle-files').addEventListener('click', () => { $('.files-panel').hidden = !$('.files-panel').hidden; });
newComposer.addEventListener('change', () => {
  const cloud = newComposer.getAttribute('environment') !== 'local';
  $('#start-cloud').textContent = cloud ? 'Start cloud session' : 'Start local session';
  $('#start-hint').textContent = cloud ? 'Run in the cloud. Continue from any device.' : 'Run locally on this device.';
});

document.addEventListener('pointerdown', event => {
  if (!event.target.closest('#quick-input-layer, #share-button')) closeShare();
  if (!event.target.closest('.artifacts-area')) closeArtifacts();
  if (!event.target.closest('vsc-menu, #session-more, #sidebar-more')) closeMenus();
});
document.addEventListener('click', event => {
  const submit = event.target.closest('vsc-chat-submit');
  if (!submit || submit.hasAttribute('disabled')) return;
  if (isNewSession) startSession();
  else {
    const text = composerText(sessionComposer);
    if (!text) return;
    appendTurn(text, /hello/i.test(text) ? 'Hello!' : 'This is an interactive prototype. Use /mobile or Continue on... in either session menu to try the handoff.');
    const editor = sessionComposer.querySelector('[role="textbox"]');
    editor.textContent = '';
    editor.dispatchEvent(new Event('input', { bubbles: true }));
  }
});
document.addEventListener('keydown', event => {
  const dialog = $('.mobile-dialog');
  if (dialog) {
    if (event.key === 'Escape') { event.preventDefault(); closeMobile(); }
    if ((event.key === 'Enter' || event.key === ' ') && event.target.closest('[aria-label="Close Dialog"]')) {
      event.preventDefault();
      closeMobile();
    }
    if (event.key === 'Tab') {
      const focusable = [...dialog.querySelectorAll('a[href], [role="button"]')];
      const first = focusable[0];
      const last = focusable.at(-1);
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
    return;
  }
  if (!$('#artifacts-popover').hidden && event.target.closest('.artifacts-area')) {
    if ((event.key === 'Enter' || event.key === ' ') && event.target.closest('vsc-action')) {
      event.preventDefault();
      event.target.closest('vsc-action').click();
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      closeArtifacts(true);
      return;
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const buttons = [...$('#artifacts-popover').querySelectorAll('button, [role="button"]')];
      const index = buttons.indexOf(document.activeElement);
      buttons[(index + (event.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length].focus();
      return;
    }
  }
  if (event.target === $('#artifacts-toggle') && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
    event.preventDefault();
    openArtifacts();
    return;
  }
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'n') {
    event.preventDefault();
    showNewSession();
    return;
  }
  if (event.key === 'Enter' && !event.shiftKey && event.target.closest('[role="textbox"]')) {
    event.preventDefault();
    if (isNewSession) startSession();
    else sessionComposer.querySelector('vsc-chat-submit:not([disabled])')?.click();
    return;
  }
  const menu = event.target.closest('vsc-menu');
  if (!menu) return;
  const items = [...menu.querySelectorAll('[role="menuitem"], [role="menuitemcheckbox"]')];
  const index = items.indexOf(document.activeElement);
  if (event.key === 'Escape') { event.preventDefault(); closeMenus(true); }
  else if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
    event.preventDefault();
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : (index + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
    items[next]?.focus();
  } else if (event.key === 'ArrowRight' && event.target.closest('[submenu]')) {
    event.preventDefault();
    openSubmenu(event.target.closest('vsc-menu-item'), true);
  } else if (event.key === 'ArrowLeft' && menu === submenu) {
    event.preventDefault();
    submenu.remove();
    submenu = null;
    submenuParent?.querySelector('[role="menuitem"]')?.focus();
    submenuParent = null;
  } else if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    event.target.closest('vsc-menu-item')?.click();
  }
});
window.addEventListener('resize', () => { closeMenus(); closeArtifacts(); });
shareTrigger().setAttribute('aria-haspopup', 'listbox');
shareTrigger().setAttribute('aria-expanded', 'false');
appendTurn('/mobile', '', true, '', false);
