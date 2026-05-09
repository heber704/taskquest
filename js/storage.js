// ============================================================
// STORAGE.JS — O "Caderno de Anotações" do TaskQuest
// ============================================================
//
// ANALOGIA: O Local Storage é como uma gaveta dentro do
// navegador. Você pode guardar papéis (dados) lá dentro e
// eles ficam salvos mesmo depois de fechar o app.
//
// PORÉM: A gaveta só aceita "textos". Então quando guardamos
// objetos JavaScript (listas, objetos), precisamos convertê-los
// para texto com JSON.stringify(). Para ler, fazemos o caminho
// inverso com JSON.parse().
//
// Exemplos:
//   JSON.stringify([{id:1, nome:"Estudar"}])
//   → '[{"id":1,"nome":"Estudar"}]'  ← texto para guardar
//
//   JSON.parse('[{"id":1,"nome":"Estudar"}]')
//   → [{id:1, nome:"Estudar"}]  ← objeto JavaScript de volta
// ============================================================

// ─── CHAVES do Local Storage ─────────────────────────────────
// São os "nomes das gavetas". Usando constantes evitamos erros
// de digitação ao longo do código.
const KEYS = {
  TASKS: 'taskquest_tasks',         // Lista de tarefas
  PROFILE: 'taskquest_profile',     // Dados do perfil (XP, nível)
  REWARDS: 'taskquest_rewards',     // Recompensas semanais
  SETTINGS: 'taskquest_settings',   // Configurações (tema, etc.)
  HISTORY: 'taskquest_history'      // Histórico de tarefas concluídas
};

// ─── FUNÇÕES GENÉRICAS ────────────────────────────────────────

/**
 * Salva qualquer dado no Local Storage.
 * @param {string} key   - Nome da gaveta (use as constantes KEYS)
 * @param {*}      value - O dado a salvar (objeto, array, string...)
 */
function storageSet(key, value) {
  try {
    // Converte o dado para texto antes de guardar
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error('[Storage] Erro ao salvar:', error);
  }
}

/**
 * Lê um dado do Local Storage.
 * @param  {string} key          - Nome da gaveta
 * @param  {*}      defaultValue - Valor padrão se não encontrar nada
 * @returns {*} O dado salvo, ou o defaultValue
 */
function storageGet(key, defaultValue = null) {
  try {
    const item = localStorage.getItem(key);
    // Se não encontrou nada, retorna o valor padrão
    if (item === null) return defaultValue;
    // Converte o texto de volta para objeto JavaScript
    return JSON.parse(item);
  } catch (error) {
    console.error('[Storage] Erro ao ler:', error);
    return defaultValue;
  }
}

/**
 * Remove um dado do Local Storage.
 * @param {string} key - Nome da gaveta a apagar
 */
function storageRemove(key) {
  localStorage.removeItem(key);
}

// ─── TAREFAS ─────────────────────────────────────────────────

/** Retorna todas as tarefas salvas (array). */
function getTasks() {
  return storageGet(KEYS.TASKS, []);
}

/** Salva a lista completa de tarefas. */
function saveTasks(tasks) {
  storageSet(KEYS.TASKS, tasks);
}

// ─── PERFIL DO USUÁRIO ────────────────────────────────────────

/** Retorna o perfil (XP, nível, etc). */
function getProfile() {
  return storageGet(KEYS.PROFILE, {
    xp: 0,
    level: 1,
    totalCompleted: 0,
    createdAt: new Date().toISOString()
  });
}

/** Salva o perfil atualizado. */
function saveProfile(profile) {
  storageSet(KEYS.PROFILE, profile);
}

// ─── RECOMPENSAS ──────────────────────────────────────────────

/** Retorna a recompensa da semana atual. */
function getWeeklyReward() {
  return storageGet(KEYS.REWARDS, {
    text: '',
    weekId: getCurrentWeekId(),
    unlocked: false
  });
}

/** Salva a recompensa semanal. */
function saveWeeklyReward(reward) {
  storageSet(KEYS.REWARDS, reward);
}

// ─── CONFIGURAÇÕES ────────────────────────────────────────────

/** Retorna as configurações (tema, etc). */
function getSettings() {
  return storageGet(KEYS.SETTINGS, {
    theme: 'dark'  // padrão: tema escuro
  });
}

/** Salva as configurações. */
function saveSettings(settings) {
  storageSet(KEYS.SETTINGS, settings);
}

// ─── HISTÓRICO ────────────────────────────────────────────────

/** Retorna o histórico de tarefas concluídas. */
function getHistory() {
  return storageGet(KEYS.HISTORY, []);
}

/** Adiciona uma tarefa ao histórico. */
function addToHistory(task) {
  const history = getHistory();
  // Adiciona a tarefa no início do array (mais recente primeiro)
  history.unshift({
    ...task,                                    // copia todos os dados da tarefa
    completedAt: new Date().toISOString()       // registra quando foi concluída
  });
  // Mantém no máximo 50 itens no histórico (evita encher o storage)
  if (history.length > 50) history.pop();
  storageSet(KEYS.HISTORY, history);
}

// ─── UTILITÁRIOS ─────────────────────────────────────────────

/**
 * Gera um ID único para a semana atual.
 * Formato: "2025-W20" (ano + número da semana)
 * Usado para verificar se a recompensa é da semana atual.
 */
function getCurrentWeekId() {
  const now = new Date();
  // Calcula o número da semana do ano
  const startOfYear = new Date(now.getFullYear(), 0, 1);
  const weekNumber = Math.ceil(
    ((now - startOfYear) / 86400000 + startOfYear.getDay() + 1) / 7
  );
  return `${now.getFullYear()}-W${weekNumber}`;
}

/**
 * Apaga TODOS os dados (usado para reset total).
 * Cuidado: isso é irreversível!
 */
function clearAllData() {
  Object.values(KEYS).forEach(key => localStorage.removeItem(key));
  console.log('[Storage] Todos os dados apagados.');
}
