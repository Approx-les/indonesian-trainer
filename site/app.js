const CONTENT_URL = "./data/intro-lesson-07.normalized-content.json";
const CONTENT_PARTS_MANIFEST_URL = "./data/intro-lesson-07.normalized-content.parts.json";
const STORAGE_PREFIX = "indo-trainer-progress";
const RECENT_ATTEMPTS_LIMIT = 60;

const LEVELS = [
  { name: "Pemula", minXp: 0, nextXp: 120, badge: "Старт" },
  { name: "Penjelajah", minXp: 120, nextXp: 320, badge: "Поиск" },
  { name: "Kompas", minXp: 320, nextXp: 620, badge: "Ритм" },
  { name: "Nusantara", minXp: 620, nextXp: 980, badge: "Связь" },
  { name: "Garuda", minXp: 980, nextXp: null, badge: "Поток" },
];

const state = {
  content: null,
  lesson: null,
  progress: null,
  currentFeedback: null,
  installPrompt: null,
};

const elements = {
  heroDescription: document.querySelector("#hero-description"),
  continueButton: document.querySelector("#continue-button"),
  installButton: document.querySelector("#install-button"),
  resetButton: document.querySelector("#reset-button"),
  setList: document.querySelector("#set-list"),
  achievementList: document.querySelector("#achievement-list"),
  statXp: document.querySelector("#stat-xp"),
  statAccuracy: document.querySelector("#stat-accuracy"),
  statStreak: document.querySelector("#stat-streak"),
  statRank: document.querySelector("#stat-rank"),
  levelBandFill: document.querySelector("#level-band-fill"),
  levelBandCaption: document.querySelector("#level-band-caption"),
  setLabel: document.querySelector("#set-label"),
  setTitle: document.querySelector("#set-title"),
  itemPosition: document.querySelector("#item-position"),
  setProgressText: document.querySelector("#set-progress-text"),
  setProgressFill: document.querySelector("#set-progress-fill"),
  itemChip: document.querySelector("#item-chip"),
  promptContainer: document.querySelector("#prompt-container"),
  translationHint: document.querySelector("#translation-hint"),
  answerForm: document.querySelector("#answer-form"),
  checkButton: document.querySelector("#check-button"),
  nextButton: document.querySelector("#next-button"),
  hintButton: document.querySelector("#hint-button"),
  showAnswerButton: document.querySelector("#show-answer-button"),
  feedback: document.querySelector("#feedback"),
  trainerBody: document.querySelector("#trainer-body"),
};

function makeStorageKey(contentPackId) {
  return `${STORAGE_PREFIX}:${contentPackId}`;
}

function slugify(value) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function normalizeText(value, steps = []) {
  let normalized = String(value ?? "");

  for (const step of steps) {
    if (step === "normalize_unicode") {
      normalized = normalized.normalize("NFC");
    }
    if (step === "trim") {
      normalized = normalized.trim();
    }
    if (step === "collapse_spaces") {
      normalized = normalized.replace(/\s+/g, " ");
    }
    if (step === "lowercase") {
      normalized = normalized.toLowerCase();
    }
    if (step === "strip_terminal_punctuation") {
      normalized = normalized.replace(/[.,!?;:]+$/g, "");
    }
  }

  return normalized;
}

function computeAccuracy(correct, submitted) {
  if (!submitted) {
    return 0;
  }
  return correct / submitted;
}

function getLevelInfo(xp) {
  let current = LEVELS[0];
  for (const level of LEVELS) {
    if (xp >= level.minXp) {
      current = level;
    }
  }

  if (current.nextXp === null) {
    return {
      current,
      percent: 100,
      caption: `${xp} XP`,
    };
  }

  const withinLevel = xp - current.minXp;
  const span = current.nextXp - current.minXp;
  const percent = Math.max(0, Math.min(100, (withinLevel / span) * 100));

  return {
    current,
    percent,
    caption: `${xp} / ${current.nextXp} XP`,
  };
}

function getAllItems() {
  return state.lesson.exerciseSets.flatMap((exerciseSet) => exerciseSet.items);
}

function getSetById(setId) {
  return state.lesson.exerciseSets.find((exerciseSet) => exerciseSet.id === setId);
}

function getItemRecord(itemId) {
  if (!state.progress.itemRecords[itemId]) {
    state.progress.itemRecords[itemId] = {
      attempts: 0,
      correctAttempts: 0,
      mastered: false,
      lastResult: null,
      lastSubmittedAnswer: {},
      lastSubmittedAt: null,
    };
  }
  return state.progress.itemRecords[itemId];
}

function getCurrentSet() {
  return getSetById(state.progress.ui.activeSetId);
}

function getCursor(setId) {
  return state.progress.ui.cursorBySet[setId] ?? 0;
}

function setCursor(setId, index) {
  const set = getSetById(setId);
  const maxCursor = set.items.length;
  state.progress.ui.cursorBySet[setId] = Math.max(0, Math.min(index, maxCursor));
}

function getCurrentItem() {
  const set = getCurrentSet();
  if (!set) {
    return null;
  }

  const cursor = getCursor(set.id);
  return set.items[cursor] ?? null;
}

function isItemMastered(itemId) {
  return Boolean(getItemRecord(itemId).mastered);
}

function countMasteredItems(set) {
  return set.items.filter((item) => isItemMastered(item.id)).length;
}

function isSetCompleted(set) {
  return countMasteredItems(set) === set.items.length;
}

function isLessonCompleted() {
  return state.lesson.exerciseSets.every((set) => isSetCompleted(set));
}

function getDefaultProgress(content) {
  const firstSetId = content.lessons[0].exerciseSets[0].id;
  const cursorBySet = Object.fromEntries(
    content.lessons[0].exerciseSets.map((set) => [set.id, 0])
  );

  return {
    schemaVersion: "app-progress-1.0.0",
    contentPackId: content.contentPackId,
    stats: {
      answersSubmitted: 0,
      answersCorrect: 0,
      accuracy: 0,
      currentStreak: 0,
      bestStreak: 0,
      xp: 0,
    },
    ui: {
      activeSetId: firstSetId,
      cursorBySet,
    },
    itemRecords: {},
    unlockedAchievements: [],
    recentAttempts: [],
  };
}

function loadProgress() {
  const key = makeStorageKey(state.content.contentPackId);
  const raw = localStorage.getItem(key);
  if (!raw) {
    state.progress = getDefaultProgress(state.content);
    return;
  }

  try {
    const parsed = JSON.parse(raw);
    state.progress = {
      ...getDefaultProgress(state.content),
      ...parsed,
      stats: {
        ...getDefaultProgress(state.content).stats,
        ...(parsed.stats ?? {}),
      },
      ui: {
        ...getDefaultProgress(state.content).ui,
        ...(parsed.ui ?? {}),
        cursorBySet: {
          ...getDefaultProgress(state.content).ui.cursorBySet,
          ...(parsed.ui?.cursorBySet ?? {}),
        },
      },
      itemRecords: parsed.itemRecords ?? {},
      unlockedAchievements: parsed.unlockedAchievements ?? [],
      recentAttempts: parsed.recentAttempts ?? [],
    };
  } catch (error) {
    console.error("Failed to parse saved progress", error);
    state.progress = getDefaultProgress(state.content);
  }
}

function saveProgress() {
  const key = makeStorageKey(state.content.contentPackId);
  localStorage.setItem(key, JSON.stringify(state.progress));
}

function ensureActiveSet() {
  const current = getCurrentSet();
  if (current) {
    return;
  }
  const fallback = state.lesson.exerciseSets[0];
  state.progress.ui.activeSetId = fallback.id;
  setCursor(fallback.id, 0);
}

function findFirstIncompleteSet() {
  return (
    state.lesson.exerciseSets.find((exerciseSet) => !isSetCompleted(exerciseSet)) ??
    state.lesson.exerciseSets[0]
  );
}

function findBestCursorForSet(set) {
  const savedCursor = getCursor(set.id);
  if (savedCursor < set.items.length && !isItemMastered(set.items[savedCursor].id)) {
    return savedCursor;
  }

  const firstIncompleteIndex = set.items.findIndex((item) => !isItemMastered(item.id));
  if (firstIncompleteIndex !== -1) {
    return firstIncompleteIndex;
  }

  return set.items.length;
}

function selectSet(setId, options = {}) {
  state.progress.ui.activeSetId = setId;
  if (options.keepCursor !== true) {
    const set = getSetById(setId);
    setCursor(setId, findBestCursorForSet(set));
  }
  state.currentFeedback = null;
  saveProgress();
  render();
}

function goToContinuePoint() {
  const set = findFirstIncompleteSet();
  state.progress.ui.activeSetId = set.id;
  setCursor(set.id, findBestCursorForSet(set));
  state.currentFeedback = null;
  saveProgress();
  render();
  document.querySelector(".trainer")?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function buildAchievementSnapshot() {
  const unlocked = new Set(state.progress.unlockedAchievements.map((item) => item.achievementId));
  return state.content.achievementCatalog.map((achievement) => ({
    ...achievement,
    unlocked: unlocked.has(achievement.id),
  }));
}

function getMetricValue(trigger) {
  if (trigger.metric === "correct_answers_total") {
    return state.progress.stats.answersCorrect;
  }

  if (trigger.metric === "correct_streak") {
    return state.progress.stats.currentStreak;
  }

  if (trigger.metric === "lesson_completed") {
    if (trigger.scope === "lesson" && trigger.scopeRefId === state.lesson.id) {
      return isLessonCompleted() ? 1 : 0;
    }
    return isLessonCompleted() ? 1 : 0;
  }

  if (trigger.metric === "exercise_set_completed") {
    const set = getSetById(trigger.scopeRefId);
    return set && isSetCompleted(set) ? 1 : 0;
  }

  if (trigger.metric === "accuracy_threshold") {
    if (trigger.scope === "exercise_set") {
      const set = getSetById(trigger.scopeRefId);
      if (!set) {
        return 0;
      }
      const attempts = set.items.reduce((total, item) => total + getItemRecord(item.id).attempts, 0);
      const correct = set.items.reduce(
        (total, item) => total + getItemRecord(item.id).correctAttempts,
        0
      );
      return computeAccuracy(correct, attempts);
    }
    return state.progress.stats.accuracy;
  }

  return 0;
}

function compareMetricValue(operator, current, target) {
  if (operator === ">=") {
    return current >= target;
  }
  if (operator === "==") {
    return current === target;
  }
  return false;
}

function unlockAchievementsIfNeeded() {
  const unlockedIds = new Set(state.progress.unlockedAchievements.map((item) => item.achievementId));

  for (const achievement of state.content.achievementCatalog) {
    if (unlockedIds.has(achievement.id)) {
      continue;
    }

    const metricValue = getMetricValue(achievement.trigger);
    if (compareMetricValue(achievement.trigger.operator, metricValue, achievement.trigger.target)) {
      state.progress.unlockedAchievements.push({
        achievementId: achievement.id,
        unlockedAt: new Date().toISOString(),
        progressCurrent: metricValue,
        progressTarget: achievement.trigger.target,
      });
    }
  }
}

function evaluateItem(item, submittedAnswers) {
  const slotResults = item.responseSlots.map((slot) => {
    const submitted = submittedAnswers[slot.slotId] ?? "";
    const normalizedSubmitted = normalizeText(submitted, slot.normalizationSteps);
    const acceptedVariants = slot.acceptedAnswers.flatMap((answer) => [
      answer.value,
      ...(answer.aliases ?? []),
    ]);
    const normalizedAccepted = acceptedVariants.map((value) =>
      normalizeText(value, slot.normalizationSteps)
    );

    return {
      slotId: slot.slotId,
      isCorrect: normalizedAccepted.includes(normalizedSubmitted),
      submitted,
      accepted: acceptedVariants,
    };
  });

  return {
    isCorrect: slotResults.every((slot) => slot.isCorrect),
    slotResults,
  };
}

function collectSubmittedAnswers() {
  const inputs = [...elements.promptContainer.querySelectorAll("[data-slot-id]")];
  return Object.fromEntries(inputs.map((input) => [input.dataset.slotId, input.value]));
}

function applyResultStyles(result) {
  const inputMap = new Map(
    [...elements.promptContainer.querySelectorAll("[data-slot-id]")].map((input) => [
      input.dataset.slotId,
      input,
    ])
  );

  for (const slotResult of result.slotResults) {
    const input = inputMap.get(slotResult.slotId);
    if (!input) {
      continue;
    }
    input.classList.remove("is-correct", "is-wrong");
    input.classList.add(slotResult.isCorrect ? "is-correct" : "is-wrong");
  }
}

function clearResultStyles() {
  for (const input of elements.promptContainer.querySelectorAll("[data-slot-id]")) {
    input.classList.remove("is-correct", "is-wrong");
  }
}

function revealAcceptedAnswers(item) {
  for (const slot of item.responseSlots) {
    const input = elements.promptContainer.querySelector(`[data-slot-id="${slot.slotId}"]`);
    if (input) {
      input.value = slot.acceptedAnswers[0].value;
    }
  }
}

function updateProgressAfterAttempt(item, submittedAnswers, result) {
  const itemRecord = getItemRecord(item.id);
  itemRecord.attempts += 1;
  itemRecord.lastSubmittedAnswer = clone(submittedAnswers);
  itemRecord.lastSubmittedAt = new Date().toISOString();
  itemRecord.lastResult = result.isCorrect ? "correct" : "incorrect";

  state.progress.stats.answersSubmitted += 1;

  if (result.isCorrect) {
    itemRecord.correctAttempts += 1;
    itemRecord.mastered = true;
    state.progress.stats.answersCorrect += 1;
    state.progress.stats.currentStreak += 1;
    state.progress.stats.bestStreak = Math.max(
      state.progress.stats.bestStreak,
      state.progress.stats.currentStreak
    );
    state.progress.stats.xp += item.xpReward;
  } else {
    state.progress.stats.currentStreak = 0;
  }

  state.progress.stats.accuracy = computeAccuracy(
    state.progress.stats.answersCorrect,
    state.progress.stats.answersSubmitted
  );

  const attemptId = `attempt-${Date.now()}-${slugify(item.id)}`;
  state.progress.recentAttempts.unshift({
    attemptId,
    itemId: item.id,
    submittedAt: new Date().toISOString(),
    submittedAnswer: clone(submittedAnswers),
    wasCorrect: result.isCorrect,
    xpEarned: result.isCorrect ? item.xpReward : 0,
  });
  state.progress.recentAttempts = state.progress.recentAttempts.slice(0, RECENT_ATTEMPTS_LIMIT);

  unlockAchievementsIfNeeded();
  saveProgress();
}

function renderFeedback(message, type) {
  elements.feedback.hidden = false;
  elements.feedback.className = `feedback is-${type}`;
  elements.feedback.innerHTML = message;
}

function hideFeedback() {
  elements.feedback.hidden = true;
  elements.feedback.className = "feedback";
  elements.feedback.innerHTML = "";
}

function renderStats() {
  const { xp, accuracy, currentStreak } = state.progress.stats;
  const level = getLevelInfo(xp);

  elements.statXp.textContent = String(xp);
  elements.statAccuracy.textContent = `${Math.round(accuracy * 100)}%`;
  elements.statStreak.textContent = String(currentStreak);
  elements.statRank.textContent = level.current.name;
  elements.levelBandFill.style.width = `${level.percent}%`;
  elements.levelBandCaption.textContent = `${level.current.badge} • ${level.caption}`;
}

function createSetCard(exerciseSet) {
  const completed = countMasteredItems(exerciseSet);
  const percent = Math.round((completed / exerciseSet.items.length) * 100);

  const button = document.createElement("button");
  button.type = "button";
  button.className = "set-card";
  if (exerciseSet.id === state.progress.ui.activeSetId) {
    button.classList.add("is-active");
  }

  button.innerHTML = `
    <p class="set-card__title">${escapeHtml(exerciseSet.title)}</p>
    <p class="set-card__description">${escapeHtml(exerciseSet.instructions)}</p>
    <div class="set-card__footer">
      <span class="pill pill--primary">${completed} / ${exerciseSet.items.length}</span>
      <span class="pill pill--secondary">${percent}%</span>
    </div>
  `;

  button.addEventListener("click", () => selectSet(exerciseSet.id));
  return button;
}

function renderSetList() {
  elements.setList.replaceChildren(
    ...state.lesson.exerciseSets.map((exerciseSet) => createSetCard(exerciseSet))
  );
}

function createAchievementCard(achievement) {
  const unlockedEntry = state.progress.unlockedAchievements.find(
    (entry) => entry.achievementId === achievement.id
  );

  const card = document.createElement("article");
  card.className = `achievement-card ${unlockedEntry ? "is-unlocked" : "is-locked"}`;
  card.innerHTML = `
    <p class="achievement-card__title">${escapeHtml(achievement.name)}</p>
    <p class="achievement-card__description">${escapeHtml(achievement.description)}</p>
    <p class="achievement-card__meta">${
      unlockedEntry
        ? `Открыто: ${new Date(unlockedEntry.unlockedAt).toLocaleString("ru-RU")}`
        : "Пока закрыто"
    }</p>
  `;
  return card;
}

function renderAchievements() {
  const cards = buildAchievementSnapshot().map((achievement) => createAchievementCard(achievement));
  elements.achievementList.replaceChildren(...cards);
}

function updateSetHeader(set) {
  const cursor = getCursor(set.id);
  const itemCount = set.items.length;
  const completed = countMasteredItems(set);
  const percent = Math.round((completed / itemCount) * 100);

  elements.setLabel.textContent = `Набор ${set.sourceNumber}`;
  elements.setTitle.textContent = set.title;
  elements.itemPosition.textContent = cursor >= itemCount ? `${itemCount} / ${itemCount}` : `${cursor + 1} / ${itemCount}`;
  elements.setProgressText.textContent = `${percent}% завершено`;
  elements.setProgressFill.style.width = `${percent}%`;
}

function renderPrompt(item) {
  clearResultStyles();
  elements.promptContainer.textContent = "";
  const promptLine = document.createElement("div");
  promptLine.className = "prompt-inline";

  for (const segment of item.display.segments) {
    if (segment.type === "text") {
      const textSpan = document.createElement("span");
      textSpan.className = "prompt-inline__text";
      textSpan.textContent = segment.text;
      promptLine.append(textSpan);
      continue;
    }

    const input = document.createElement("input");
    input.className = "prompt-inline__gap";
    input.type = "text";
    input.autocomplete = "off";
    input.spellcheck = false;
    input.dataset.slotId = segment.slotId;
    input.placeholder = segment.placeholder ?? "ответ";
    input.style.setProperty("--gap-width", `${Math.max(6, segment.width ?? 8)}ch`);
    input.setAttribute("aria-label", `Ответ для ${segment.slotId}`);
    input.addEventListener("input", () => {
      state.currentFeedback = null;
      hideFeedback();
      clearResultStyles();
      elements.nextButton.disabled = true;
    });
    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        handleSubmit();
      }
    });
    promptLine.append(input);
  }

  elements.promptContainer.append(promptLine);

  if (item.display.translationHint) {
    elements.translationHint.hidden = false;
    elements.translationHint.textContent = item.display.translationHint;
  } else {
    elements.translationHint.hidden = true;
    elements.translationHint.textContent = "";
  }

  const cursor = getCursor(getCurrentSet().id) + 1;
  elements.itemChip.textContent = `Элемент ${cursor}`;
}

function renderCompletionState(set) {
  elements.itemChip.textContent = "Набор завершён";
  elements.promptContainer.innerHTML = `
    <div class="loading-text">
      <strong>${escapeHtml(set.title)}</strong><br />
      Все элементы этого набора уже пройдены хотя бы один раз правильно.
    </div>
  `;
  elements.translationHint.hidden = true;
  hideFeedback();
  elements.checkButton.disabled = true;
  elements.nextButton.disabled = false;

  const hasNextSet = Boolean(state.lesson.exerciseSets.find((item) => item.id !== set.id && !isSetCompleted(item)));
  elements.nextButton.textContent = hasNextSet ? "Открыть следующий набор" : "Пройти набор ещё раз";
}

function renderCurrentItem() {
  const set = getCurrentSet();
  const item = getCurrentItem();

  updateSetHeader(set);

  if (!item) {
    renderCompletionState(set);
    return;
  }

  elements.nextButton.textContent = "Следующее предложение";
  elements.checkButton.disabled = false;
  elements.nextButton.disabled = true;
  renderPrompt(item);
  hideFeedback();

  if (state.currentFeedback) {
    renderFeedback(state.currentFeedback.message, state.currentFeedback.type);
  }
}

function renderHero() {
  const topics = state.lesson.grammarTopics.slice(0, 6).join(", ");
  const totalItems = getAllItems().length;
  elements.heroDescription.textContent = `${state.lesson.title}. Внутри ${state.lesson.exerciseSets.length} набора и ${totalItems} проверяемых карточек. Темы: ${topics}.`;
}

function render() {
  ensureActiveSet();
  renderHero();
  renderStats();
  renderSetList();
  renderAchievements();
  renderCurrentItem();
}

function getReadableAnswers(slotResults) {
  return slotResults
    .map((slotResult) => slotResult.accepted.join(" / "))
    .join(" • ");
}

function handleSubmit() {
  const item = getCurrentItem();
  if (!item) {
    return;
  }

  const submittedAnswers = collectSubmittedAnswers();
  const hasAnyValue = Object.values(submittedAnswers).some((value) => String(value).trim() !== "");
  if (!hasAnyValue) {
    renderFeedback("<strong>Нужен ответ.</strong> Заполните хотя бы один пропуск.", "error");
    return;
  }

  const result = evaluateItem(item, submittedAnswers);
  updateProgressAfterAttempt(item, submittedAnswers, result);
  applyResultStyles(result);

  if (result.isCorrect) {
    state.currentFeedback = {
      type: "success",
      message: `<strong>Верно.</strong> +${item.xpReward} XP. ${
        item.explanation ? escapeHtml(item.explanation) : "Можно идти дальше."
      }`,
    };
  } else {
    state.currentFeedback = {
      type: "error",
      message: `<strong>Пока не совпало.</strong> Правильный ответ: ${escapeHtml(
        getReadableAnswers(result.slotResults)
      )}.`,
    };
  }

  renderFeedback(state.currentFeedback.message, state.currentFeedback.type);
  elements.checkButton.disabled = true;
  elements.nextButton.disabled = false;
  renderStats();
  renderSetList();
  renderAchievements();
}

function goToNextStep() {
  const set = getCurrentSet();
  const item = getCurrentItem();

  state.currentFeedback = null;

  if (!item) {
    const nextIncompleteSet = state.lesson.exerciseSets.find(
      (candidate) => candidate.id !== set.id && !isSetCompleted(candidate)
    );

    if (nextIncompleteSet) {
      state.progress.ui.activeSetId = nextIncompleteSet.id;
      setCursor(nextIncompleteSet.id, findBestCursorForSet(nextIncompleteSet));
    } else {
      setCursor(set.id, 0);
    }

    saveProgress();
    render();
    return;
  }

  setCursor(set.id, getCursor(set.id) + 1);
  saveProgress();
  render();
}

function showHint() {
  const item = getCurrentItem();
  if (!item) {
    return;
  }

  const hintText =
    item.hints?.[0] ??
    item.display.translationHint ??
    "Подсказки для этого элемента пока не добавлены.";

  renderFeedback(`<strong>Подсказка.</strong> ${escapeHtml(hintText)}`, "success");
}

function showAnswer() {
  const item = getCurrentItem();
  if (!item) {
    return;
  }

  revealAcceptedAnswers(item);
  const answers = item.responseSlots.map((slot) => slot.acceptedAnswers[0].value).join(" • ");
  renderFeedback(`<strong>Ответ.</strong> ${escapeHtml(answers)}`, "success");
  elements.nextButton.disabled = false;
}

function resetProgress() {
  const confirmed = window.confirm(
    "Сбросить весь локальный прогресс по этому уроку? Это действие нельзя отменить."
  );
  if (!confirmed) {
    return;
  }

  state.progress = getDefaultProgress(state.content);
  state.currentFeedback = null;
  saveProgress();
  render();
}

function bindEvents() {
  elements.answerForm.addEventListener("submit", (event) => {
    event.preventDefault();
    handleSubmit();
  });

  elements.nextButton.addEventListener("click", goToNextStep);
  elements.hintButton.addEventListener("click", showHint);
  elements.showAnswerButton.addEventListener("click", showAnswer);
  elements.resetButton.addEventListener("click", resetProgress);
  elements.continueButton.addEventListener("click", goToContinuePoint);
  elements.installButton.addEventListener("click", async () => {
    if (!state.installPrompt) {
      return;
    }
    state.installPrompt.prompt();
    await state.installPrompt.userChoice;
    state.installPrompt = null;
    elements.installButton.hidden = true;
  });

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    state.installPrompt = event;
    elements.installButton.hidden = false;
  });

  window.addEventListener("appinstalled", () => {
    state.installPrompt = null;
    elements.installButton.hidden = true;
  });
}

async function loadChunkedContent() {
  const manifestResponse = await fetch(CONTENT_PARTS_MANIFEST_URL);
  if (!manifestResponse.ok) {
    throw new Error(`Chunk manifest HTTP ${manifestResponse.status}`);
  }

  const manifest = await manifestResponse.json();
  const chunkResponses = await Promise.all(
    manifest.files.map(async (fileName) => {
      const response = await fetch(`./data/${fileName}`);
      if (!response.ok) {
        throw new Error(`Chunk ${fileName} HTTP ${response.status}`);
      }
      return response.text();
    })
  );

  const binary = atob(chunkResponses.join(""));
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  const decoder = new TextDecoder("utf-8");
  return JSON.parse(decoder.decode(bytes));
}

async function loadContent() {
  try {
    const response = await fetch(CONTENT_URL);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    state.content = await response.json();
    state.lesson = state.content.lessons[0];
    return;
  } catch (directError) {
    try {
      state.content = await loadChunkedContent();
      state.lesson = state.content.lessons[0];
      return;
    } catch (chunkError) {
      console.error("Failed to load content", directError, chunkError);
      elements.promptContainer.innerHTML = `
        <p class="loading-text">
          Не удалось загрузить данные урока. Если вы открыли файл напрямую, запустите его через
          локальный сервер или откройте онлайн-версию.
        </p>
      `;
      throw chunkError;
    }
  }
}

async function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) {
    return;
  }

  try {
    await navigator.serviceWorker.register("./service-worker.js");
  } catch (error) {
    console.error("Service worker registration failed", error);
  }
}

async function init() {
  bindEvents();
  await loadContent();
  loadProgress();
  ensureActiveSet();
  render();
  await registerServiceWorker();
}

init();
