// ============================================================
// GAMIFICATION.JS — O "Sistema de Jogo" do TaskQuest
// ============================================================
//
// ANALOGIA: Pensa num RPG (tipo Pokémon ou Free Fire).
// Cada vez que você vence um inimigo (conclui uma tarefa),
// ganha XP. Quando acumula XP suficiente, sobe de nível.
// Cada nível tem um nome e uma quantidade de XP necessária.
//
// TABELA DE XP POR PRIORIDADE:
// ┌──────────────┬─────────────┐
// │ Prioridade   │ XP ganho    │
// ├──────────────┼─────────────┤
// │ Baixa        │ 10 XP       │
// │ Média        │ 25 XP       │
// │ Alta         │ 50 XP       │
// │ Urgente      │ 100 XP      │
// └──────────────┴─────────────┘
// ============================================================

// ─── CONFIGURAÇÃO DE XP ──────────────────────────────────────
// Mapa de prioridade → quantidade de XP
// Usamos um objeto para facilitar o acesso: XP_BY_PRIORITY['alta'] → 50
const XP_BY_PRIORITY = {
  baixa:   10,
  media:   25,
  alta:    50,
  urgente: 100
};

// ─── TABELA DE NÍVEIS ────────────────────────────────────────
// Cada nível tem: xpRequired (XP mínimo para atingir), title (título do nível)
// É como a tabela de evolução do Pokémon!
const LEVELS = [
  { level: 1,  xpRequired: 0,    title: 'Iniciante',       icon: '🌱' },
  { level: 2,  xpRequired: 100,  title: 'Aprendiz',        icon: '📚' },
  { level: 3,  xpRequired: 250,  title: 'Focado',          icon: '🎯' },
  { level: 4,  xpRequired: 500,  title: 'Disciplinado',    icon: '⚡' },
  { level: 5,  xpRequired: 900,  title: 'Produtivo',       icon: '🔥' },
  { level: 6,  xpRequired: 1400, title: 'Estrategista',    icon: '🧠' },
  { level: 7,  xpRequired: 2000, title: 'Mestre do Tempo', icon: '⏰' },
  { level: 8,  xpRequired: 3000, title: 'Lendário',        icon: '👑' },
  { level: 9,  xpRequired: 5000, title: 'Transcendente',   icon: '🌟' },
  { level: 10, xpRequired: 9999, title: 'DEUS DA ROTINA',  icon: '💫' }
];

// ─── FUNÇÃO: Calcular XP ganho ────────────────────────────────
/**
 * Retorna quantos XP uma tarefa vale, baseado na prioridade.
 * @param  {string} priority - 'baixa', 'media', 'alta' ou 'urgente'
 * @returns {number} Quantidade de XP
 *
 * EXEMPLO:
 *   getXPForTask('alta') → 50
 *   getXPForTask('urgente') → 100
 */
function getXPForTask(priority) {
  // O operador || garante um valor padrão (10) caso a prioridade seja inválida
  return XP_BY_PRIORITY[priority] || 10;
}

// ─── FUNÇÃO: Calcular nível atual ─────────────────────────────
/**
 * Dado um total de XP, retorna o nível atual do usuário.
 * @param  {number} totalXP - XP total acumulado
 * @returns {object} O objeto de nível correspondente
 *
 * LÓGICA: Percorre a tabela de níveis de trás pra frente.
 * O primeiro nível cujo xpRequired seja menor que o XP total é o nível atual.
 *
 * EXEMPLO com 300 XP:
 * Nível 3 precisa de 250 XP → 300 >= 250 ✅ → é nível 3!
 * Nível 4 precisa de 500 XP → 300 >= 500 ❌ → não chegou ainda
 */
function calculateLevel(totalXP) {
  // [...LEVELS].reverse() cria uma cópia invertida sem modificar o original
  for (let i = LEVELS.length - 1; i >= 0; i--) {
    if (totalXP >= LEVELS[i].xpRequired) {
      return LEVELS[i];
    }
  }
  return LEVELS[0]; // Fallback para nível 1
}

// ─── FUNÇÃO: Calcular progresso para o próximo nível ─────────
/**
 * Calcula quanto % do caminho para o próximo nível o usuário está.
 * @param  {number} totalXP - XP total acumulado
 * @returns {object} { percentage, currentXP, neededXP, nextLevel }
 *
 * ANALOGIA: É como a barrinha de EXP do Pokémon.
 * Se o nível atual precisa de 250 XP e o próximo precisa de 500,
 * e você tem 350 XP:
 *   → Progresso no nível atual: 350 - 250 = 100
 *   → Total necessário no nível: 500 - 250 = 250
 *   → Porcentagem: (100 / 250) × 100 = 40%
 */
function getLevelProgress(totalXP) {
  const currentLevelData = calculateLevel(totalXP);
  const currentIndex = LEVELS.findIndex(l => l.level === currentLevelData.level);
  const nextLevelData = LEVELS[currentIndex + 1];

  // Se já é o nível máximo
  if (!nextLevelData) {
    return { percentage: 100, currentXP: totalXP, neededXP: 0, nextLevel: null };
  }

  const xpInCurrentLevel = totalXP - currentLevelData.xpRequired;
  const xpNeededForNext = nextLevelData.xpRequired - currentLevelData.xpRequired;
  const percentage = Math.min(100, Math.floor((xpInCurrentLevel / xpNeededForNext) * 100));

  return {
    percentage,
    currentXP: xpInCurrentLevel,
    neededXP: xpNeededForNext,
    nextLevel: nextLevelData
  };
}

// ─── FUNÇÃO: Adicionar XP ao perfil ──────────────────────────
/**
 * Adiciona XP ao perfil do usuário e verifica se subiu de nível.
 * @param  {string} priority - Prioridade da tarefa concluída
 * @returns {object} { xpGained, leveledUp, newLevel, profile }
 */
function addXP(priority) {
  const profile = getProfile();
  const xpGained = getXPForTask(priority);
  const oldLevel = calculateLevel(profile.xp);

  // Adiciona o XP ganho ao total
  profile.xp += xpGained;
  profile.totalCompleted += 1;

  const newLevel = calculateLevel(profile.xp);
  const leveledUp = newLevel.level > oldLevel.level;

  // Atualiza o nível no perfil
  profile.level = newLevel.level;

  // Salva o perfil atualizado no Local Storage
  saveProfile(profile);

  return {
    xpGained,
    leveledUp,
    oldLevel,
    newLevel,
    profile
  };
}

// ─── FUNÇÃO: Verificar recompensa semanal ─────────────────────
/**
 * Verifica se o usuário completou TODAS as tarefas da semana.
 * Se sim, desbloqueia a recompensa semanal.
 * @returns {boolean} true se desbloqueou a recompensa
 */
function checkWeeklyReward() {
  const tasks = getTasks();
  const reward = getWeeklyReward();

  // Se não há recompensa cadastrada ou já foi desbloqueada, sai
  if (!reward.text || reward.unlocked) return false;

  // Filtra tarefas da semana atual
  const weekTasks = tasks.filter(task => isTaskFromCurrentWeek(task));

  // Se não há tarefas na semana, não desbloqueia
  if (weekTasks.length === 0) return false;

  // Verifica se TODAS as tarefas da semana foram concluídas
  const allCompleted = weekTasks.every(task => task.completed);

  if (allCompleted) {
    // Desbloqueia a recompensa!
    reward.unlocked = true;
    saveWeeklyReward(reward);
    return true;
  }

  return false;
}

// ─── FUNÇÃO: Calcular progresso semanal ───────────────────────
/**
 * Calcula quantas tarefas da semana foram concluídas.
 * @returns {object} { total, completed, percentage }
 */
function getWeeklyProgress() {
  const tasks = getTasks();
  const weekTasks = tasks.filter(task => isTaskFromCurrentWeek(task));
  const completedTasks = weekTasks.filter(task => task.completed);

  const total = weekTasks.length;
  const completed = completedTasks.length;
  const percentage = total === 0 ? 0 : Math.floor((completed / total) * 100);

  return { total, completed, percentage };
}

// ─── FUNÇÃO: Verificar se tarefa é da semana atual ────────────
/**
 * Verifica se uma tarefa foi criada ou tem prazo na semana atual.
 * @param  {object} task - Objeto da tarefa
 * @returns {boolean}
 */
function isTaskFromCurrentWeek(task) {
  const now = new Date();
  // Início da semana (domingo)
  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - now.getDay());
  startOfWeek.setHours(0, 0, 0, 0);

  // Fim da semana (sábado)
  const endOfWeek = new Date(startOfWeek);
  endOfWeek.setDate(startOfWeek.getDate() + 6);
  endOfWeek.setHours(23, 59, 59, 999);

  // Verifica pelo prazo da tarefa ou data de criação
  const taskDate = task.dueDate
    ? new Date(task.dueDate)
    : new Date(task.createdAt);

  return taskDate >= startOfWeek && taskDate <= endOfWeek;
}

// ─── FUNÇÃO: Mensagens motivacionais ──────────────────────────
/**
 * Retorna uma mensagem motivacional aleatória.
 * @returns {string} Mensagem motivacional
 */
function getMotivationalMessage() {
  const messages = [
    '🔥 Você está arrasando! Continue assim!',
    '⚡ Cada tarefa concluída é um passo em direção ao seu objetivo!',
    '🎯 Foco total! Você consegue!',
    '🌟 Sua dedicação é inspiradora!',
    '💪 Tarefa concluída! Você é imparável!',
    '🚀 Rumo ao topo! Uma tarefa de cada vez.',
    '✨ Pequenas conquistas constroem grandes realizações!',
    '🏆 Você está construindo hábitos incríveis!',
    '🧠 Disciplina hoje = liberdade amanhã!',
    '💫 Mais uma tarefa pro histórico! Orgulhe-se!'
  ];

  // Math.random() gera número entre 0 e 1
  // Multiplicamos pelo tamanho do array e arredondamos para baixo
  const randomIndex = Math.floor(Math.random() * messages.length);
  return messages[randomIndex];
}
