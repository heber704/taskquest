// ============================================================
// APP.JS — O "Diretor Geral" do TaskQuest
// ============================================================
//
// ANALOGIA: Pensa neste arquivo como o diretor de um filme.
// O roteiro (HTML) define o cenário, o figurino (CSS) faz a
// aparência, mas é o DIRETOR que diz a cada ator (função)
// quando e como agir.
//
// Este arquivo:
//   1. Espera o HTML carregar (DOMContentLoaded)
//   2. Conecta os botões e formulários com as funções
//   3. Renderiza (desenha) a interface com os dados
//   4. Reage às ações do usuário (eventos)
//
// CONCEITO IMPORTANTE — DOM (Document Object Model):
// O navegador transforma o HTML em uma "árvore" de objetos
// JavaScript que podemos manipular. Por exemplo:
//   document.getElementById('btn-add')  ← pega o botão por ID
//   element.textContent = 'Olá'        ← muda o texto
//   element.classList.add('active')    ← adiciona uma classe CSS
// ============================================================

// ─── AGUARDA O HTML CARREGAR COMPLETAMENTE ────────────────────
// DOMContentLoaded é disparado quando o HTML foi lido e
// transformado em DOM. Só então é seguro manipular os elementos.
document.addEventListener('DOMContentLoaded', () => {
  console.log('[App] TaskQuest carregado! 🚀');

  // ─── INICIALIZAÇÃO ────────────────────────────────────────
  initTheme();        // Aplica o tema salvo (dark/light)
  renderAll();        // Desenha toda a interface
  registerSW();       // Registra o Service Worker (PWA)

  // ─── CONECTAR EVENTOS ─────────────────────────────────────
  setupTaskForm();
  setupFilterButtons();
  setupThemeToggle();
  setupRewardForm();
  setupHistoryModal();
});

// ============================================================
// TEMA (DARK / LIGHT MODE)
// ============================================================

/** Aplica o tema salvo nas configurações. */
function initTheme() {
  const settings = getSettings();
  applyTheme(settings.theme);
}

/**
 * Aplica um tema ao documento.
 * @param {string} theme - 'dark' ou 'light'
 *
 * COMO FUNCIONA: Adicionamos um atributo 'data-theme' no <html>.
 * No CSS, usamos [data-theme="dark"] { } para estilizar cada tema.
 */
function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  const toggleBtn = document.getElementById('theme-toggle');
  if (toggleBtn) {
    toggleBtn.textContent = theme === 'dark' ? '☀️' : '🌙';
    toggleBtn.setAttribute('aria-label', theme === 'dark' ? 'Ativar tema claro' : 'Ativar tema escuro');
  }
}

/** Configura o botão de alternar tema. */
function setupThemeToggle() {
  const btn = document.getElementById('theme-toggle');
  if (!btn) return;

  btn.addEventListener('click', () => {
    const settings = getSettings();
    // Alterna entre dark e light
    settings.theme = settings.theme === 'dark' ? 'light' : 'dark';
    saveSettings(settings);
    applyTheme(settings.theme);
  });
}

// ============================================================
// RENDERIZAÇÃO PRINCIPAL
// ============================================================

/** Renderiza tudo: perfil, tarefas, progresso, recompensa. */
function renderAll() {
  renderProfile();
  renderTasks();
  renderWeeklyProgress();
  renderWeeklyReward();
}

// ─── Renderizar Perfil (XP e Nível) ──────────────────────────
function renderProfile() {
  const profile = getProfile();
  const levelData = calculateLevel(profile.xp);
  const progress = getLevelProgress(profile.xp);

  // Atualiza os elementos de texto
  setTextContent('profile-level-title', `${levelData.icon} ${levelData.title}`);
  setTextContent('profile-xp', `${profile.xp} XP`);
  setTextContent('profile-level-num', `Nível ${levelData.level}`);
  setTextContent('profile-completed', `${profile.totalCompleted} tarefas concluídas`);

  // Atualiza a barra de progresso de XP
  const xpBar = document.getElementById('xp-progress-bar');
  const xpLabel = document.getElementById('xp-progress-label');

  if (xpBar) {
    // style.width muda a largura da barra (como um medidor)
    xpBar.style.width = `${progress.percentage}%`;
    xpBar.setAttribute('aria-valuenow', progress.percentage);
  }

  if (xpLabel) {
    if (progress.nextLevel) {
      xpLabel.textContent = `${progress.currentXP} / ${progress.neededXP} XP para Nível ${progress.nextLevel.level}`;
    } else {
      xpLabel.textContent = 'Nível máximo atingido! 🌟';
    }
  }
}

// ─── Renderizar Lista de Tarefas ──────────────────────────────
function renderTasks(activeFilter = 'todas') {
  const container = document.getElementById('tasks-list');
  if (!container) return;

  // Salva o filtro atual para reuso
  container.dataset.filter = activeFilter;

  let tasks = filterTasks(activeFilter);
  tasks = sortTasksByPriority(tasks);

  // Se não há tarefas, mostra mensagem de vazio
  if (tasks.length === 0) {
    container.innerHTML = renderEmptyState(activeFilter);
    return;
  }

  // map() transforma cada tarefa em HTML, join('') une todos em string
  container.innerHTML = tasks.map(task => renderTaskCard(task)).join('');

  // Conecta eventos nos cards recém-criados
  attachTaskCardEvents();
}

/**
 * Gera o HTML de um card de tarefa.
 * @param  {object} task - Objeto da tarefa
 * @returns {string} HTML do card
 *
 * TEMPLATE LITERALS (crase ``): permitem escrever HTML com
 * variáveis JavaScript embutidas usando ${variável}.
 */
function renderTaskCard(task) {
  const overdue = isOverdue(task);
  const xpValue = getXPForTask(task.priority);

  // Classes CSS baseadas no estado da tarefa
  const cardClasses = [
    'task-card',
    `priority-${task.priority}`,
    task.completed ? 'completed' : '',
    overdue ? 'overdue' : ''
  ].filter(Boolean).join(' '); // filter(Boolean) remove strings vazias

  const dueDateDisplay = task.dueDate
    ? `<span class="task-due ${overdue ? 'overdue-text' : ''}">
         ${overdue ? '⚠️' : '📅'} ${formatDate(task.dueDate)}
       </span>`
    : '';

  return `
    <div class="${cardClasses}" data-task-id="${task.id}">
      <div class="task-card-left">
        <button
          class="task-check-btn ${task.completed ? 'checked' : ''}"
          data-action="toggle"
          data-task-id="${task.id}"
          aria-label="${task.completed ? 'Desmarcar tarefa' : 'Marcar como concluída'}"
        >
          ${task.completed ? '✓' : ''}
        </button>
      </div>

      <div class="task-card-body">
        <p class="task-title ${task.completed ? 'strikethrough' : ''}">${escapeHtml(task.title)}</p>
        <div class="task-meta">
          <span class="task-priority-badge priority-badge-${task.priority}">
            ${getPriorityLabel(task.priority)}
          </span>
          ${dueDateDisplay}
          <span class="task-xp">+${xpValue} XP</span>
        </div>
      </div>

      <div class="task-card-actions">
        <button class="icon-btn edit-btn" data-action="edit" data-task-id="${task.id}" aria-label="Editar tarefa">✏️</button>
        <button class="icon-btn delete-btn" data-action="delete" data-task-id="${task.id}" aria-label="Deletar tarefa">🗑️</button>
      </div>
    </div>
  `;
}

/** Estado vazio quando não há tarefas. */
function renderEmptyState(filter) {
  const messages = {
    todas:      { icon: '📋', text: 'Nenhuma tarefa ainda.', sub: 'Adicione sua primeira tarefa acima!' },
    ativas:     { icon: '✅', text: 'Tudo limpo!', sub: 'Nenhuma tarefa pendente.' },
    concluidas: { icon: '🏆', text: 'Nenhuma tarefa concluída ainda.', sub: 'Conclua tarefas para ver o histórico aqui.' },
    atrasadas:  { icon: '🎉', text: 'Sem atrasos!', sub: 'Você está em dia com tudo.' }
  };

  const msg = messages[filter] || messages.todas;

  return `
    <div class="empty-state">
      <span class="empty-icon">${msg.icon}</span>
      <p class="empty-title">${msg.text}</p>
      <p class="empty-sub">${msg.sub}</p>
    </div>
  `;
}

// ─── Renderizar Progresso Semanal ─────────────────────────────
function renderWeeklyProgress() {
  const progress = getWeeklyProgress();

  setTextContent('weekly-count', `${progress.completed}/${progress.total} tarefas`);

  const bar = document.getElementById('weekly-progress-bar');
  if (bar) {
    bar.style.width = `${progress.percentage}%`;
  }

  setTextContent('weekly-percentage', `${progress.percentage}%`);
}

// ─── Renderizar Recompensa Semanal ────────────────────────────
function renderWeeklyReward() {
  const reward = getWeeklyReward();
  const rewardSection = document.getElementById('reward-section');
  const rewardDisplay = document.getElementById('reward-display');
  const rewardInput = document.getElementById('reward-input');

  if (!rewardSection) return;

  if (reward.text) {
    // Há uma recompensa cadastrada
    rewardSection.classList.add('has-reward');

    if (rewardDisplay) {
      rewardDisplay.innerHTML = reward.unlocked
        ? `<div class="reward-unlocked">
             <span class="reward-icon">🎉</span>
             <p class="reward-text">Você desbloqueou: <strong>${escapeHtml(reward.text)}</strong></p>
             <p class="reward-sub">Parabéns! Você merece esse mimo! 🏆</p>
           </div>`
        : `<div class="reward-locked">
             <span class="reward-icon">🎁</span>
             <p class="reward-text">Mimo da semana: <strong>${escapeHtml(reward.text)}</strong></p>
             <p class="reward-sub">Complete todas as tarefas para desbloquear!</p>
           </div>`;
    }

    if (rewardInput) rewardInput.style.display = 'none';
  } else {
    // Sem recompensa cadastrada
    rewardSection.classList.remove('has-reward');
    if (rewardInput) rewardInput.style.display = 'flex';
    if (rewardDisplay) rewardDisplay.innerHTML = '';
  }
}

// ============================================================
// FORMULÁRIO DE TAREFAS
// ============================================================

function setupTaskForm() {
  const form = document.getElementById('task-form');
  if (!form) return;

  form.addEventListener('submit', (event) => {
    // preventDefault impede o comportamento padrão do form (recarregar a página)
    event.preventDefault();

    const titleInput = document.getElementById('task-title');
    const priorityInput = document.getElementById('task-priority');
    const dueDateInput = document.getElementById('task-due-date');

    const title = titleInput?.value.trim();
    const priority = priorityInput?.value || 'media';
    const dueDate = dueDateInput?.value || '';

    if (!title) {
      showToast('⚠️ Digite um título para a tarefa!', 'warning');
      return;
    }

    try {
      // Verifica se está editando ou criando
      const editingId = form.dataset.editingId;

      if (editingId) {
        // MODO EDIÇÃO
        editTask(editingId, { title, priority, dueDate });
        delete form.dataset.editingId;
        document.getElementById('form-submit-btn').textContent = '+ Adicionar Tarefa';
        showToast('✏️ Tarefa editada com sucesso!', 'success');
      } else {
        // MODO CRIAÇÃO
        createTask({ title, priority, dueDate });
        showToast('✅ Tarefa adicionada!', 'success');
      }

      // Limpa o formulário
      form.reset();

      // Re-renderiza tudo
      renderAll();

    } catch (error) {
      showToast(`❌ ${error.message}`, 'error');
    }
  });
}

// ─── Conectar eventos nos cards ───────────────────────────────
function attachTaskCardEvents() {
  // Delegação de eventos: ao invés de adicionar evento em cada botão,
  // adicionamos no container e verificamos qual botão foi clicado.
  // É mais eficiente quando há muitos elementos dinâmicos!
  document.querySelectorAll('[data-action]').forEach(btn => {
    btn.addEventListener('click', handleTaskAction);
  });
}

/**
 * Trata as ações dos cards (toggle, edit, delete).
 * @param {Event} event - Evento de clique
 */
function handleTaskAction(event) {
  const btn = event.currentTarget;
  const action = btn.dataset.action;
  const taskId = btn.dataset.taskId;

  switch (action) {
    case 'toggle':
      handleToggle(taskId);
      break;
    case 'edit':
      handleEdit(taskId);
      break;
    case 'delete':
      handleDelete(taskId);
      break;
  }
}

function handleToggle(taskId) {
  const result = toggleTaskComplete(taskId);
  if (!result) return;

  if (result.task.completed && result.xpResult) {
    // Mostra feedback de XP
    showXPFeedback(result.xpResult);

    // Verifica se subiu de nível
    if (result.xpResult.leveledUp) {
      setTimeout(() => {
        showToast(`🎉 LEVEL UP! Você é agora ${result.xpResult.newLevel.icon} ${result.xpResult.newLevel.title}!`, 'levelup', 4000);
      }, 1000);
    }

    // Verifica recompensa semanal
    if (result.rewardUnlocked) {
      setTimeout(() => {
        showToast('🎁 Recompensa semanal desbloqueada! Você merece!', 'reward', 5000);
      }, 2000);
    }

    // Mensagem motivacional aleatória
    setTimeout(() => {
      showToast(getMotivationalMessage(), 'motivational', 3000);
    }, 500);
  }

  renderAll();
}

function handleEdit(taskId) {
  const tasks = getTasks();
  const task = tasks.find(t => t.id === taskId);
  if (!task) return;

  // Preenche o formulário com os dados da tarefa
  const titleInput = document.getElementById('task-title');
  const priorityInput = document.getElementById('task-priority');
  const dueDateInput = document.getElementById('task-due-date');
  const submitBtn = document.getElementById('form-submit-btn');
  const form = document.getElementById('task-form');

  if (titleInput) titleInput.value = task.title;
  if (priorityInput) priorityInput.value = task.priority;
  if (dueDateInput) dueDateInput.value = task.dueDate || '';
  if (submitBtn) submitBtn.textContent = '💾 Salvar Edição';

  // Marca o formulário como "modo edição"
  if (form) form.dataset.editingId = taskId;

  // Rola a página até o formulário
  document.getElementById('task-form')?.scrollIntoView({ behavior: 'smooth' });
  titleInput?.focus();
}

function handleDelete(taskId) {
  // Confirmação antes de deletar (evita deletar por acidente)
  if (!confirm('Tem certeza que deseja deletar esta tarefa?')) return;

  const deleted = deleteTask(taskId);
  if (deleted) {
    showToast('🗑️ Tarefa deletada.', 'info');
    renderAll();
  }
}

// ─── Filtros ──────────────────────────────────────────────────
function setupFilterButtons() {
  const filterContainer = document.getElementById('filter-buttons');
  if (!filterContainer) return;

  filterContainer.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-filter]');
    if (!btn) return;

    const filter = btn.dataset.filter;

    // Atualiza visual dos botões (remove active de todos, adiciona no clicado)
    filterContainer.querySelectorAll('[data-filter]').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');

    renderTasks(filter);
  });
}

// ─── Recompensa Semanal ───────────────────────────────────────
function setupRewardForm() {
  const saveBtn = document.getElementById('save-reward-btn');
  const clearBtn = document.getElementById('clear-reward-btn');

  if (saveBtn) {
    saveBtn.addEventListener('click', () => {
      const input = document.getElementById('reward-text-input');
      const text = input?.value.trim();

      if (!text) {
        showToast('⚠️ Digite sua recompensa!', 'warning');
        return;
      }

      saveWeeklyReward({
        text,
        weekId: getCurrentWeekId(),
        unlocked: false
      });

      showToast('🎁 Recompensa cadastrada! Boa sorte!', 'success');
      renderWeeklyReward();
    });
  }

  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      if (!confirm('Remover a recompensa atual?')) return;
      saveWeeklyReward({ text: '', weekId: getCurrentWeekId(), unlocked: false });
      renderWeeklyReward();
    });
  }
}

// ─── Histórico Modal ──────────────────────────────────────────
function setupHistoryModal() {
  const openBtn = document.getElementById('open-history-btn');
  const modal = document.getElementById('history-modal');
  const closeBtn = document.getElementById('close-history-btn');

  if (openBtn && modal) {
    openBtn.addEventListener('click', () => {
      renderHistory();
      modal.classList.add('open');
      modal.setAttribute('aria-hidden', 'false');
    });
  }

  if (closeBtn && modal) {
    closeBtn.addEventListener('click', () => {
      modal.classList.remove('open');
      modal.setAttribute('aria-hidden', 'true');
    });
  }

  // Fecha ao clicar fora do modal
  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        modal.classList.remove('open');
      }
    });
  }
}

function renderHistory() {
  const container = document.getElementById('history-list');
  if (!container) return;

  const history = getHistory();

  if (history.length === 0) {
    container.innerHTML = '<p class="empty-sub" style="text-align:center;padding:2rem">Nenhuma tarefa concluída ainda.</p>';
    return;
  }

  container.innerHTML = history.map(task => `
    <div class="history-item priority-${task.priority}">
      <span class="history-check">✓</span>
      <div class="history-body">
        <p class="history-title">${escapeHtml(task.title)}</p>
        <span class="history-date">Concluída em ${formatDate(task.completedAt?.slice(0, 10) || '')}</span>
      </div>
      <span class="history-xp">+${getXPForTask(task.priority)} XP</span>
    </div>
  `).join('');
}

// ============================================================
// UTILITÁRIOS DE UI
// ============================================================

/**
 * Exibe uma notificação toast temporária.
 * @param {string} message  - Texto a exibir
 * @param {string} type     - 'success', 'error', 'warning', 'info', 'levelup', 'reward', 'motivational'
 * @param {number} duration - Duração em ms (padrão: 3000)
 */
function showToast(message, type = 'info', duration = 3000) {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  toast.setAttribute('role', 'alert');

  container.appendChild(toast);

  // Força o reflow para ativar a animação CSS
  // (precisamos que o navegador "veja" o elemento antes de adicionar a classe)
  void toast.offsetWidth;
  toast.classList.add('toast-visible');

  // Remove o toast após a duração
  setTimeout(() => {
    toast.classList.remove('toast-visible');
    // Espera a animação de saída terminar antes de remover do DOM
    setTimeout(() => toast.remove(), 400);
  }, duration);
}

/**
 * Mostra feedback visual do XP ganho.
 * @param {object} xpResult - Resultado do addXP()
 */
function showXPFeedback(xpResult) {
  showToast(`⚡ +${xpResult.xpGained} XP ganhos!`, 'success', 2000);
}

/**
 * Define o textContent de um elemento pelo ID.
 * Utilitário para evitar repetição de getElementById.
 */
function setTextContent(id, text) {
  const el = document.getElementById(id);
  if (el) el.textContent = text;
}

/**
 * Retorna o label legível de uma prioridade.
 * @param  {string} priority
 * @returns {string}
 */
function getPriorityLabel(priority) {
  const labels = {
    baixa:   '🟢 Baixa',
    media:   '🟡 Média',
    alta:    '🟠 Alta',
    urgente: '🔴 Urgente'
  };
  return labels[priority] || priority;
}

/**
 * Escapa caracteres HTML para evitar XSS.
 * XSS (Cross-Site Scripting) é quando alguém injeta código malicioso
 * através de inputs de texto. Isso é uma medida de segurança básica!
 *
 * @param  {string} str - String a escapar
 * @returns {string} String segura
 */
function escapeHtml(str) {
  const div = document.createElement('div');
  div.appendChild(document.createTextNode(str));
  return div.innerHTML;
}

// ─── Registrar Service Worker ─────────────────────────────────
function registerSW() {
  // 'serviceWorker' in navigator verifica se o navegador suporta SW
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker
      .register('/service-worker.js')
      .then(reg => console.log('[SW] Registrado com sucesso:', reg.scope))
      .catch(err => console.log('[SW] Falha ao registrar:', err));
  }
}
