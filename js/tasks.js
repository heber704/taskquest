// ============================================================
// TASKS.JS — O "Gerente de Tarefas" do TaskQuest
// ============================================================
//
// ANALOGIA: Pensa neste arquivo como um gerente de RH.
// Ele é responsável por:
//   - Contratar (criar) novas tarefas
//   - Demitir (deletar) tarefas
//   - Promover (editar) tarefas
//   - Registrar quando alguém (tarefa) termina o trabalho
//
// ESTRUTURA DE UMA TAREFA (objeto JavaScript):
// {
//   id:        "abc123",         ← ID único (como RG)
//   title:     "Estudar redes",  ← Nome da tarefa
//   priority:  "alta",           ← 'baixa', 'media', 'alta', 'urgente'
//   dueDate:   "2025-06-15",     ← Prazo (formato ISO)
//   completed: false,            ← true/false
//   createdAt: "2025-06-10T..."  ← Quando foi criada
// }
// ============================================================

// ─── FUNÇÃO: Gerar ID único ───────────────────────────────────
/**
 * Gera um ID único para cada tarefa.
 * Combina timestamp + número aleatório para garantir unicidade.
 * @returns {string} ID único (ex: "1749abc2d3f")
 *
 * COMO FUNCIONA:
 * Date.now() → milissegundos desde 1970 (número grande único)
 * Math.random().toString(36) → número aleatório em base 36 (letras+números)
 * .slice(2) → remove o "0." do início do decimal
 */
function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

// ─── FUNÇÃO: Criar tarefa ─────────────────────────────────────
/**
 * Cria uma nova tarefa e salva no Local Storage.
 * @param  {object} taskData - Dados da nova tarefa
 * @returns {object} A tarefa criada
 */
function createTask({ title, priority = 'media', dueDate = '' }) {
  // Validação: título é obrigatório
  if (!title || title.trim() === '') {
    throw new Error('O título da tarefa é obrigatório!');
  }

  // Monta o objeto da tarefa
  const newTask = {
    id:        generateId(),
    title:     title.trim(),     // trim() remove espaços nas bordas
    priority,
    dueDate,
    completed: false,
    createdAt: new Date().toISOString() // Data atual em formato ISO
  };

  // Pega as tarefas existentes, adiciona a nova, e salva tudo
  const tasks = getTasks();
  tasks.push(newTask);
  saveTasks(tasks);

  console.log('[Tasks] Tarefa criada:', newTask.title);
  return newTask;
}

// ─── FUNÇÃO: Editar tarefa ────────────────────────────────────
/**
 * Atualiza os dados de uma tarefa existente.
 * @param  {string} taskId  - ID da tarefa a editar
 * @param  {object} updates - Campos a atualizar
 * @returns {object|null} Tarefa atualizada ou null se não encontrou
 *
 * LÓGICA: Encontra a tarefa pelo ID e atualiza só os campos enviados.
 * O operador spread (...) copia todos os campos existentes e
 * os 'updates' sobrescrevem apenas o que mudou.
 */
function editTask(taskId, updates) {
  const tasks = getTasks();

  // findIndex encontra a POSIÇÃO da tarefa no array
  const taskIndex = tasks.findIndex(task => task.id === taskId);

  if (taskIndex === -1) {
    console.warn('[Tasks] Tarefa não encontrada:', taskId);
    return null;
  }

  // Spread operator: copia tudo e sobrescreve só o que mudou
  // Ex: { ...{id:1, title:'old', priority:'alta'}, title:'new' }
  //   → { id:1, title:'new', priority:'alta' }
  tasks[taskIndex] = { ...tasks[taskIndex], ...updates };

  saveTasks(tasks);
  console.log('[Tasks] Tarefa editada:', tasks[taskIndex].title);
  return tasks[taskIndex];
}

// ─── FUNÇÃO: Deletar tarefa ───────────────────────────────────
/**
 * Remove uma tarefa permanentemente.
 * @param  {string} taskId - ID da tarefa a deletar
 * @returns {boolean} true se deletou, false se não encontrou
 *
 * LÓGICA: filter() cria um NOVO array com todas as tarefas
 * EXCETO a que tem o ID que queremos deletar.
 * É como filtrar café: o que não passa pelo filtro fica fora.
 */
function deleteTask(taskId) {
  const tasks = getTasks();
  const originalLength = tasks.length;

  // Mantém apenas as tarefas com ID diferente do que queremos deletar
  const filteredTasks = tasks.filter(task => task.id !== taskId);

  if (filteredTasks.length === originalLength) {
    console.warn('[Tasks] Tarefa não encontrada para deletar:', taskId);
    return false;
  }

  saveTasks(filteredTasks);
  console.log('[Tasks] Tarefa deletada:', taskId);
  return true;
}

// ─── FUNÇÃO: Marcar como concluída ───────────────────────────
/**
 * Marca uma tarefa como concluída (ou desmarca, se já estava).
 * Ao concluir, adiciona XP e verifica recompensa semanal.
 * @param  {string} taskId - ID da tarefa
 * @returns {object|null} Resultado { task, xpResult, rewardUnlocked } ou null
 */
function toggleTaskComplete(taskId) {
  const tasks = getTasks();
  const taskIndex = tasks.findIndex(task => task.id === taskId);

  if (taskIndex === -1) return null;

  const task = tasks[taskIndex];

  // Inverte o estado: se era false → true, se era true → false
  task.completed = !task.completed;
  tasks[taskIndex] = task;
  saveTasks(tasks);

  let xpResult = null;
  let rewardUnlocked = false;

  if (task.completed) {
    // Tarefa foi CONCLUÍDA: adiciona XP e verifica recompensa
    xpResult = addXP(task.priority);
    addToHistory(task);
    rewardUnlocked = checkWeeklyReward();
    console.log(`[Tasks] ✅ "${task.title}" concluída! +${xpResult.xpGained} XP`);
  } else {
    // Tarefa foi DESMARCADA: remove do histórico e reverte XP
    // (versão simples — apenas remove do histórico)
    console.log(`[Tasks] ↩️ "${task.title}" desmarcada.`);
  }

  return { task, xpResult, rewardUnlocked };
}

// ─── FUNÇÃO: Filtrar tarefas ──────────────────────────────────
/**
 * Filtra as tarefas com base em critérios.
 * @param  {string} filter - 'todas', 'ativas', 'concluidas', 'urgente', etc.
 * @returns {array} Array de tarefas filtradas
 */
function filterTasks(filter = 'todas') {
  const tasks = getTasks();

  switch (filter) {
    case 'ativas':
      return tasks.filter(t => !t.completed);

    case 'concluidas':
      return tasks.filter(t => t.completed);

    case 'urgente':
    case 'alta':
    case 'media':
    case 'baixa':
      // Filtra por prioridade específica (e não concluídas)
      return tasks.filter(t => t.priority === filter && !t.completed);

    case 'atrasadas':
      return tasks.filter(t => isOverdue(t) && !t.completed);

    default: // 'todas'
      return tasks;
  }
}

// ─── FUNÇÃO: Verificar se tarefa está atrasada ─────────────────
/**
 * Verifica se uma tarefa passou do prazo.
 * @param  {object} task - Objeto da tarefa
 * @returns {boolean} true se está atrasada
 */
function isOverdue(task) {
  if (!task.dueDate || task.completed) return false;

  const dueDate = new Date(task.dueDate);
  dueDate.setHours(23, 59, 59); // Final do dia do prazo
  const now = new Date();

  return now > dueDate;
}

// ─── FUNÇÃO: Ordenar tarefas ──────────────────────────────────
/**
 * Ordena as tarefas por prioridade (urgente primeiro).
 * @param  {array} tasks - Array de tarefas a ordenar
 * @returns {array} Array ordenado
 */
function sortTasksByPriority(tasks) {
  const priorityOrder = { urgente: 0, alta: 1, media: 2, baixa: 3 };

  // sort() com função comparadora: retorna negativo, zero ou positivo
  // Prioridades menores no mapa = aparecem primeiro
  return [...tasks].sort((a, b) => {
    return (priorityOrder[a.priority] ?? 99) - (priorityOrder[b.priority] ?? 99);
  });
}

// ─── FUNÇÃO: Formatar data para exibição ──────────────────────
/**
 * Converte uma data ISO para formato brasileiro legível.
 * @param  {string} dateStr - Data no formato 'YYYY-MM-DD'
 * @returns {string} Data formatada (ex: '15 de jun. de 2025')
 */
function formatDate(dateStr) {
  if (!dateStr) return '';

  // Adiciona horário para evitar problema de fuso horário
  const date = new Date(dateStr + 'T12:00:00');
  return date.toLocaleDateString('pt-BR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
}
