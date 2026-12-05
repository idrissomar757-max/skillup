// Traduction de l'interface : le français est la langue source (aucun dictionnaire).
// Les dictionnaires anglais et arabe (≈ 190 Ko chacun) sont dans ./dictionaries/ et chargés à
// la demande par import dynamique : en français, aucun des deux n'est téléchargé.
// LanguageProvider attend le chargement avant d'afficher une autre langue.
const DICTIONARIES = {}

const DICTIONARY_LOADERS = {
  en: () => import('./dictionaries/en.js'),
  ar: () => import('./dictionaries/ar.js'),
}

// Enregistre un dictionnaire déjà chargé (utilisé aussi par les tests)
export function registerDictionary(language, dictionary) {
  DICTIONARIES[language] = dictionary
}

export function isDictionaryLoaded(language) {
  return language === 'fr' || Object.hasOwn(DICTIONARIES, language)
}

// Charge le dictionnaire d'une langue (une seule fois). Langue inconnue : rien à charger.
export async function loadDictionary(language) {
  if (isDictionaryLoaded(language) || !Object.hasOwn(DICTIONARY_LOADERS, language)) {
    return
  }
  const module = await DICTIONARY_LOADERS[language]()
  registerDictionary(language, module.default)
}

function normalizeText(value) {
  return value.trim().replace(/\s+/g, ' ')
}

export function translateText(value, language) {
  if (typeof value !== 'string' || language === 'fr') {
    return value
  }

  const leading = value.match(/^\s*/)?.[0] || ''
  const trailing = value.match(/\s*$/)?.[0] || ''
  const source = normalizeText(value)

  if (language === 'ar' && source === 's') {
    return `${leading}${trailing}`
  }

  const dictionary = Object.hasOwn(DICTIONARIES, language) ? DICTIONARIES[language] : undefined
  const translation =
    dictionary && Object.hasOwn(dictionary, source) ? dictionary[source] : undefined
  if (translation) {
    return `${leading}${translation}${trailing}`
  }

  const countMatch = source.match(/^(\d+)\s+(résultat|favori|tâche|minute|chapitre)s?$/i)
  if (countMatch && language === 'en') {
    const terms = {
      résultat: ['result', 'results'],
      favori: ['favorite', 'favorites'],
      tâche: ['task', 'tasks'],
      minute: ['minute', 'minutes'],
      chapitre: ['chapter', 'chapters'],
    }
    const term = terms[countMatch[2].toLowerCase()]
    return `${leading}${countMatch[1]} ${term[Number(countMatch[1]) === 1 ? 0 : 1]}${trailing}`
  }

  if (countMatch && language === 'ar') {
    const terms = {
      résultat: 'نتيجة',
      favori: 'عنصر مفضل',
      tâche: 'مهمة',
      minute: 'دقيقة',
      chapitre: 'فصل',
    }
    return `${leading}${countMatch[1]} ${terms[countMatch[2].toLowerCase()]}${trailing}`
  }

  const shortMinutesMatch = source.match(/^(\d+)\s*min$/i)
  if (shortMinutesMatch) {
    return language === 'en'
      ? `${leading}${shortMinutesMatch[1]} min${trailing}`
      : `${leading}${shortMinutesMatch[1]} د${trailing}`
  }

  const durationRangeHoursMatch = source.match(/^(\d+(?:[–-]\d+)?)\s*h$/i)
  if (durationRangeHoursMatch) {
    return language === 'en'
      ? `${leading}${durationRangeHoursMatch[1]} h${trailing}`
      : `${leading}${durationRangeHoursMatch[1]} س${trailing}`
  }

  const overdueMatch = source.match(/^En retard de (\d+) jours?$/i)
  if (overdueMatch) {
    return language === 'en'
      ? `${leading}${overdueMatch[1]} ${Number(overdueMatch[1]) === 1 ? 'day' : 'days'} overdue${trailing}`
      : `${leading}متأخرة ${overdueMatch[1]} ${Number(overdueMatch[1]) === 1 ? 'يوماً' : 'أيام'}${trailing}`
  }

  const dueInMatch = source.match(/^Dans (\d+) jours?$/i)
  if (dueInMatch) {
    return language === 'en'
      ? `${leading}Due in ${dueInMatch[1]} ${Number(dueInMatch[1]) === 1 ? 'day' : 'days'}${trailing}`
      : `${leading}بعد ${dueInMatch[1]} ${Number(dueInMatch[1]) === 1 ? 'يوم' : 'أيام'}${trailing}`
  }

  const progressMatch = source.match(/^(\d+)\s+sur\s+(\d+)\s+tâches?\s+terminées?\s+\((\d+\s*%)\)$/i)
  if (progressMatch) {
    return language === 'en'
      ? `${leading}${progressMatch[1]} of ${progressMatch[2]} tasks completed (${progressMatch[3]})${trailing}`
      : `${leading}${progressMatch[1]} من ${progressMatch[2]} مهام مكتملة (${progressMatch[3]})${trailing}`
  }

  const detailLabelMatch = source.match(/^Voir les détails de (.+)$/)
  if (detailLabelMatch) {
    return language === 'en'
      ? `${leading}View details for ${detailLabelMatch[1]}${trailing}`
      : `${leading}عرض تفاصيل ${detailLabelMatch[1]}${trailing}`
  }

  const coverLabelMatch = source.match(/^Couverture de (.+)$/)
  if (coverLabelMatch) {
    return language === 'en'
      ? `${leading}Cover of ${coverLabelMatch[1]}${trailing}`
      : `${leading}غلاف ${coverLabelMatch[1]}${trailing}`
  }

  const taskActionMatch = source.match(/^Marquer (?:"([^"]+)"|«\s*(.+?)\s*») comme (terminée|en cours)$/)
  if (taskActionMatch) {
    const taskTitle = taskActionMatch[1] || taskActionMatch[2]
    const taskStatus = taskActionMatch[3]
    return language === 'en'
      ? `${leading}Mark “${taskTitle}” as ${taskStatus === 'en cours' ? 'in progress' : 'complete'}${trailing}`
      : `${leading}تحديد «${taskTitle}» كـ${taskStatus === 'en cours' ? 'قيد التنفيذ' : 'مكتملة'}${trailing}`
  }

  const removeFilterMatch = source.match(/^Retirer le (mot-clé|filtre|tag) (?!d['’]échéance\s*:\s*)(.+)$/)
  if (removeFilterMatch) {
    const kind = removeFilterMatch[1]
    const rawArg = removeFilterMatch[2]
    const translatedArg = kind === 'filtre' ? translateText(rawArg, language) : rawArg
    const labels = language === 'en'
      ? { 'mot-clé': 'keyword', filtre: 'filter', tag: 'tag' }
      : { 'mot-clé': 'الكلمة المفتاحية', filtre: 'عامل التصفية', tag: 'الوسم' }
    return language === 'en'
      ? `${leading}Remove ${labels[kind]} ${translatedArg}${trailing}`
      : `${leading}إزالة ${labels[kind]} ${translatedArg}${trailing}`
  }

  const favoriteActionMatch = source.match(/^(Ajouter aux favoris|Retirer des favoris)\s*:\s*(.+)$/)
  if (favoriteActionMatch) {
    const actionLabel =
      dictionary && Object.hasOwn(dictionary, favoriteActionMatch[1])
        ? dictionary[favoriteActionMatch[1]]
        : favoriteActionMatch[1]
    return `${leading}${actionLabel}: ${favoriteActionMatch[2]}${trailing}`
  }

  const removeDeadlineMatch = source.match(/^Retirer le filtre d['’]échéance\s*:\s*(.+)$/)
  if (removeDeadlineMatch) {
    const horizon =
      dictionary && Object.hasOwn(dictionary, removeDeadlineMatch[1])
        ? dictionary[removeDeadlineMatch[1]]
        : removeDeadlineMatch[1]
    return language === 'en'
      ? `${leading}Remove due-date filter: ${horizon}${trailing}`
      : `${leading}إزالة تصفية الموعد: ${horizon}${trailing}`
  }

  const taskStatusMatch = source.match(/^En cours · (.+)$/)
  if (taskStatusMatch) {
    const relative = translateText(taskStatusMatch[1], language)
    return language === 'en'
      ? `${leading}In progress · ${relative}${trailing}`
      : `${leading}قيد التنفيذ · ${relative}${trailing}`
  }

  const deleteTaskMatch = source.match(/^Supprimer la tâche (.+)$/)
  if (deleteTaskMatch) {
    return language === 'en'
      ? `${leading}Delete task ${deleteTaskMatch[1]}${trailing}`
      : `${leading}حذف المهمة ${deleteTaskMatch[1]}${trailing}`
  }

  const progressLabelMatch = source.match(/^Progression\s*:\s*(\d+\s*%)\s*\((\d+) terminées? et (\d+) en cours sur (\d+)\)$/)
  if (progressLabelMatch) {
    return language === 'en'
      ? `${leading}Progress: ${progressLabelMatch[1]} (${progressLabelMatch[2]} completed and ${progressLabelMatch[3]} in progress out of ${progressLabelMatch[4]})${trailing}`
      : `${leading}التقدم: ${progressLabelMatch[1]} (${progressLabelMatch[2]} مكتملة و${progressLabelMatch[3]} قيد التنفيذ من أصل ${progressLabelMatch[4]})${trailing}`
  }

  const favoriteNoticeMatch = source.match(/^« (.+) » retiré des favoris\.$/)
  if (favoriteNoticeMatch) {
    return language === 'en'
      ? `${leading}“${favoriteNoticeMatch[1]}” removed from favorites.${trailing}`
      : `${leading}تمت إزالة «${favoriteNoticeMatch[1]}» من المفضلة.${trailing}`
  }

  const taskNoticeMatch = source.match(/^Tâche « (.+) » (ajoutée|supprimée)\.$/)
  if (taskNoticeMatch) {
    const action = taskNoticeMatch[2]
    return language === 'en'
      ? `${leading}Task “${taskNoticeMatch[1]}” ${action === 'ajoutée' ? 'added' : 'deleted'}.${trailing}`
      : `${leading}${action === 'ajoutée' ? 'تمت إضافة المهمة' : 'تم حذف المهمة'} «${taskNoticeMatch[1]}».${trailing}`
  }

  const taskStatusNoticeMatch = source.match(/^Tâche « (.+) » marquée comme (.+)\.$/)
  if (taskStatusNoticeMatch) {
    const rawStatus = taskStatusNoticeMatch[2]
    const capStatus = `${rawStatus[0]?.toUpperCase()}${rawStatus.slice(1)}`
    const status =
      (dictionary && Object.hasOwn(dictionary, rawStatus) && dictionary[rawStatus]) ||
      (dictionary && Object.hasOwn(dictionary, capStatus) && dictionary[capStatus]) ||
      rawStatus
    return language === 'en'
      ? `${leading}Task “${taskStatusNoticeMatch[1]}” marked as ${status}.${trailing}`
      : `${leading}تم تحديد المهمة «${taskStatusNoticeMatch[1]}» كـ${status}.${trailing}`
  }

  const emptyHorizonMatch = source.match(/^Aucune tâche en cours pour l['’]horizon « (.+) »\.$/)
  if (emptyHorizonMatch) {
    const horizon = translateText(emptyHorizonMatch[1], language)
    return language === 'en'
      ? `${leading}No tasks in progress for “${horizon}”.${trailing}`
      : `${leading}لا توجد مهام قيد التنفيذ ضمن «${horizon}».${trailing}`
  }

  const focusListeningMatch = source.match(/^En écoute · (.+)$/)
  if (focusListeningMatch) {
    return language === 'en'
      ? `${leading}Playing · ${focusListeningMatch[1]}${trailing}`
      : `${leading}قيد التشغيل · ${focusListeningMatch[1]}${trailing}`
  }

  const taskSummaryMatch = source.match(/^(\d+) tâches? en cours · triées? par échéance$/)
  if (taskSummaryMatch) {
    return language === 'en'
      ? `${leading}${taskSummaryMatch[1]} tasks in progress · sorted by due date${trailing}`
      : `${leading}${taskSummaryMatch[1]} مهام قيد التنفيذ · مرتبة حسب الموعد النهائي${trailing}`
  }

  const taskCountLabelMatch = source.match(/^Voir les tâches (en cours|terminées)\s*:\s*(\d+)$/)
  if (taskCountLabelMatch) {
    const stateLabel = taskCountLabelMatch[1] === 'en cours' ? 'in progress' : 'completed'
    return language === 'en'
      ? `${leading}View ${stateLabel} tasks: ${taskCountLabelMatch[2]}${trailing}`
      : `${leading}عرض المهام ${taskCountLabelMatch[1] === 'en cours' ? 'قيد التنفيذ' : 'المكتملة'}: ${taskCountLabelMatch[2]}${trailing}`
  }

  const deadlineCountMatch = source.match(/^Échéances (en retard|cette semaine|plus tard)\s*:\s*(\d+) tâches? en cours$/)
  if (deadlineCountMatch) {
    const period = {
      'en retard': language === 'en' ? 'overdue' : 'المتأخرة',
      'cette semaine': language === 'en' ? 'this week' : 'هذا الأسبوع',
      'plus tard': language === 'en' ? 'later' : 'لاحقاً',
    }[deadlineCountMatch[1]]
    return language === 'en'
      ? `${leading}${period} deadlines: ${deadlineCountMatch[2]} tasks in progress${trailing}`
      : `${leading}المواعيد ${period}: ${deadlineCountMatch[2]} مهام قيد التنفيذ${trailing}`
  }

  const breakdownMatch = source.match(/^Répartition\s*:\s*(\d+) terminées? et (\d+) en cours, soit (\d+\s*%)$/)
  if (breakdownMatch) {
    return language === 'en'
      ? `${leading}Breakdown: ${breakdownMatch[1]} completed and ${breakdownMatch[2]} in progress (${breakdownMatch[3]})${trailing}`
      : `${leading}التوزيع: ${breakdownMatch[1]} مكتملة و${breakdownMatch[2]} قيد التنفيذ (${breakdownMatch[3]})${trailing}`
  }

  const taskDaySummaryMatch = source.match(/^(.+)\s*:\s*(\d+) tâches? en cours, (\d+) terminées?$/)
  if (taskDaySummaryMatch) {
    const day = translateText(taskDaySummaryMatch[1], language)
    return language === 'en'
      ? `${leading}${day}: ${taskDaySummaryMatch[2]} tasks in progress, ${taskDaySummaryMatch[3]} completed${trailing}`
      : `${leading}${day}: ${taskDaySummaryMatch[2]} مهام قيد التنفيذ، ${taskDaySummaryMatch[3]} مكتملة${trailing}`
  }

  const focusDaySummaryMatch = source.match(/^(.+)\s*:\s*(\d+) minutes? Focus \((\d+) sessions?\)$/)
  if (focusDaySummaryMatch) {
    const day = translateText(focusDaySummaryMatch[1], language)
    return language === 'en'
      ? `${leading}${day}: ${focusDaySummaryMatch[2]} focus minutes (${focusDaySummaryMatch[3]} sessions)${trailing}`
      : `${leading}${day}: ${focusDaySummaryMatch[2]} دقيقة تركيز (${focusDaySummaryMatch[3]} جلسات)${trailing}`
  }

  const focusTimerMatch = source.match(/^Minuteur Focus\s*:\s*(.+), état (.+)$/)
  if (focusTimerMatch) {
    const timerState = translateText(focusTimerMatch[2], language)
    return language === 'en'
      ? `${leading}Focus timer: ${focusTimerMatch[1]}, status ${timerState}${trailing}`
      : `${leading}مؤقت التركيز: ${focusTimerMatch[1]}، الحالة ${timerState}${trailing}`
  }

  const masteryMatch = source.match(/^Maîtrise (.+)\s*:\s*(\d+) sur 100$/)
  if (masteryMatch) {
    const subject = translateText(masteryMatch[1], language)
    return language === 'en'
      ? `${leading}${subject} mastery: ${masteryMatch[2]} out of 100${trailing}`
      : `${leading}إتقان ${subject}: ${masteryMatch[2]} من 100${trailing}`
  }

  const pinMatch = source.match(/^(Désépingler|Épingler) (.+)$/)
  if (pinMatch) {
    const title = pinMatch[2]
    return language === 'en'
      ? `${leading}${pinMatch[1] === 'Épingler' ? 'Pin' : 'Unpin'} ${title}${trailing}`
      : `${leading}${pinMatch[1] === 'Épingler' ? 'تثبيت' : 'إلغاء التثبيت'} ${title}${trailing}`
  }

  const stepCountMatch = source.match(/^Étape (\d+)$/)
  if (stepCountMatch) {
    return language === 'en'
      ? `${leading}Step ${stepCountMatch[1]}${trailing}`
      : `${leading}الخطوة ${stepCountMatch[1]}${trailing}`
  }

  const stepPositionMatch = source.match(/^Étape (\d+) \/ (\d+) · (.+)$/)
  if (stepPositionMatch) {
    const nodeTitle = translateText(stepPositionMatch[3], language)
    return language === 'en'
      ? `${leading}Step ${stepPositionMatch[1]} / ${stepPositionMatch[2]} · ${nodeTitle}${trailing}`
      : `${leading}الخطوة ${stepPositionMatch[1]} / ${stepPositionMatch[2]} · ${nodeTitle}${trailing}`
  }

  const slideNavigationMatch = source.match(/^Aller à la diapositive (\d+)\s*:\s*(.+)$/)
  if (slideNavigationMatch) {
    return language === 'en'
      ? `${leading}Go to slide ${slideNavigationMatch[1]}: ${slideNavigationMatch[2]}${trailing}`
      : `${leading}الانتقال إلى الشريحة ${slideNavigationMatch[1]}: ${slideNavigationMatch[2]}${trailing}`
  }

  const sceneLabelMatch = source.match(/^Scène (\d+)$/)
  if (sceneLabelMatch) {
    return language === 'en'
      ? `${leading}Scene ${sceneLabelMatch[1]}${trailing}`
      : `${leading}المشهد ${sceneLabelMatch[1]}${trailing}`
  }

  const focusStartedMatch = source.match(/^Session (.+) démarrée\.$/)
  if (focusStartedMatch) {
    const sessionName = translateText(focusStartedMatch[1], language)
    return language === 'en'
      ? `${leading}${sessionName} session started.${trailing}`
      : `${leading}بدأت جلسة ${sessionName}.${trailing}`
  }

  const focusCompletedMatch = source.match(/^Session (.+) de (\d+) minutes? terminée et enregistrée\.$/)
  if (focusCompletedMatch) {
    const sessionName = translateText(focusCompletedMatch[1], language)
    return language === 'en'
      ? `${leading}${sessionName} session completed and saved (${focusCompletedMatch[2]} minutes).${trailing}`
      : `${leading}اكتملت جلسة ${sessionName} وحُفظت (${focusCompletedMatch[2]} دقيقة).${trailing}`
  }

  const focusModeMatch = source.match(/^Mode (.+) sélectionné \((\d+) minutes?\)\.$/)
  if (focusModeMatch) {
    const mode = translateText(focusModeMatch[1], language)
    return language === 'en'
      ? `${leading}${mode} mode selected (${focusModeMatch[2]} minutes).${trailing}`
      : `${leading}تم اختيار وضع ${mode} (${focusModeMatch[2]} دقيقة).${trailing}`
  }

  const focusValidatedMatch = source.match(/^Session (.+) de (\d+) minutes? validée et ajoutée à ton suivi\.$/)
  if (focusValidatedMatch) {
    const sessionName = translateText(focusValidatedMatch[1], language)
    return language === 'en'
      ? `${leading}${sessionName} session logged (${focusValidatedMatch[2]} minutes).${trailing}`
      : `${leading}تم تسجيل جلسة ${sessionName} (${focusValidatedMatch[2]} دقيقة).${trailing}`
  }

  const taskFocusMatch = source.match(/^Session Focus de (\d+) minutes lancée sur (.+)\.$/)
  if (taskFocusMatch) {
    return language === 'en'
      ? `${leading}Started a ${taskFocusMatch[1]}-minute focus session for ${taskFocusMatch[2]}.${trailing}`
      : `${leading}بدأت جلسة تركيز لمدة ${taskFocusMatch[1]} دقيقة للمهمة ${taskFocusMatch[2]}.${trailing}`
  }

  const conceptDiagramMatch = source.match(/^Schéma conceptuel de (.+)\s*:\s*4 pôles reliés au sujet central$/)
  if (conceptDiagramMatch) {
    const subject = translateText(conceptDiagramMatch[1], language)
    return language === 'en'
      ? `${leading}Concept diagram for ${subject}: four nodes connected to the central topic${trailing}`
      : `${leading}مخطط مفاهيم ${subject}: أربعة محاور مرتبطة بالموضوع المركزي${trailing}`
  }

  const diagramPoleMatch = source.match(/^Pôle (\d+)\s*[:·]\s*(.+?)(?:\s+—\s+(.+))?$/)
  if (diagramPoleMatch) {
    const title = translateText(diagramPoleMatch[2], language)
    const role = diagramPoleMatch[3] ? translateText(diagramPoleMatch[3], language) : ''
    return language === 'en'
      ? `${leading}Node ${diagramPoleMatch[1]} · ${title}${role ? ` — ${role}` : ''}${trailing}`
      : `${leading}المحور ${diagramPoleMatch[1]} · ${title}${role ? ` — ${role}` : ''}${trailing}`
  }

  const studioCreationMatch = source.match(/^Création\s*:\s*(.+)…$/)
  if (studioCreationMatch) {
    const format = translateText(studioCreationMatch[1], language)
    return language === 'en'
      ? `${leading}Creating: ${format}…${trailing}`
      : `${leading}جارٍ الإنشاء: ${format}…${trailing}`
  }

  const returnToSubjectMatch = source.match(/^Retour à « (.+) »$/)
  if (returnToSubjectMatch) {
    const title = translateText(returnToSubjectMatch[1], language)
    return language === 'en'
      ? `${leading}Back to “${title}”${trailing}`
      : `${leading}العودة إلى «${title}»${trailing}`
  }

  const courseIllustrationMatch = source.match(/^Illustration pédagogique pour (.+)$/)
  if (courseIllustrationMatch) {
    const subject = translateText(courseIllustrationMatch[1], language)
    return language === 'en'
      ? `${leading}Learning illustration for ${subject}${trailing}`
      : `${leading}رسم توضيحي تعليمي لـ${subject}${trailing}`
  }

  const noSubjectBooksMatch = source.match(/^Open Library n['’]a retourné aucun livre pour « (.+) »\. Tu peux explorer le catalogue ou interroger l['’]Assistant IA sur ce sujet\.$/)
  if (noSubjectBooksMatch) {
    const subject = translateText(noSubjectBooksMatch[1], language)
    return language === 'en'
      ? `${leading}Open Library returned no books for “${subject}”. Browse the catalog or ask the AI assistant about this topic.${trailing}`
      : `${leading}لم يُعثر على كتب عن «${subject}» في Open Library. يمكنك استكشاف الفهرس أو سؤال المساعد الذكي عن هذا الموضوع.${trailing}`
  }

  const courseProgressMatch = source.match(/^Progression des chapitres lus\s*:\s*(\d+) sur (\d+)$/)
  if (courseProgressMatch) {
    return language === 'en'
      ? `${leading}Chapter reading progress: ${courseProgressMatch[1]} of ${courseProgressMatch[2]}${trailing}`
      : `${leading}تقدم قراءة الفصول: ${courseProgressMatch[1]} من ${courseProgressMatch[2]}${trailing}`
  }

  const interactiveDiagramMatch = source.match(/^Diagramme interactif\s*:\s*(.+)$/)
  if (interactiveDiagramMatch) {
    const title = translateText(interactiveDiagramMatch[1], language)
    return language === 'en'
      ? `${leading}Interactive diagram: ${title}${trailing}`
      : `${leading}مخطط تفاعلي: ${title}${trailing}`
  }

  const openCourseCountMatch = source.match(/^Ouvrir le cours (.+)\s*:\s*(\d+) favoris? \((\d+\s*%)\)$/)
  if (openCourseCountMatch) {
    const subject = translateText(openCourseCountMatch[1], language)
    return language === 'en'
      ? `${leading}Open ${subject} course: ${openCourseCountMatch[2]} favorites (${openCourseCountMatch[3]})${trailing}`
      : `${leading}فتح دورة ${subject}: ${openCourseCountMatch[2]} من المفضلة (${openCourseCountMatch[3]})${trailing}`
  }

  const openCourseMatch = source.match(/^Ouvrir le cours (.+?)(?:\s*\((.+)\))?$/)
  if (openCourseMatch) {
    const subject = translateText(openCourseMatch[1], language)
    const qualifier = openCourseMatch[2] ? translateText(openCourseMatch[2], language) : ''
    return language === 'en'
      ? `${leading}Open ${subject} course${qualifier ? ` (${qualifier})` : ''}${trailing}`
      : `${leading}فتح دورة ${subject}${qualifier ? ` (${qualifier})` : ''}${trailing}`
  }

  const scoreLevelMatch = source.match(/^(.+)\s*:\s*score (\d+) sur 100 \((.+)\)$/)
  if (scoreLevelMatch) {
    const subject = translateText(scoreLevelMatch[1], language)
    const level = translateText(scoreLevelMatch[3], language)
    return language === 'en'
      ? `${leading}${subject}: score ${scoreLevelMatch[2]} out of 100 (${level})${trailing}`
      : `${leading}${subject}: الدرجة ${scoreLevelMatch[2]} من 100 (${level})${trailing}`
  }

  const revisionCheckMatch = source.match(/^Valider le point de révision\s*:\s*(.+)$/)
  if (revisionCheckMatch) {
    const item = translateText(revisionCheckMatch[1], language)
    return language === 'en'
      ? `${leading}Mark revision point complete: ${item}${trailing}`
      : `${leading}تحديد نقطة المراجعة كمكتملة: ${item}${trailing}`
  }

  const deleteProjectMatch = source.match(/^Supprimer le projet (.+)$/)
  if (deleteProjectMatch) {
    return language === 'en'
      ? `${leading}Delete project ${deleteProjectMatch[1]}${trailing}`
      : `${leading}حذف المشروع ${deleteProjectMatch[1]}${trailing}`
  }

  const deleteConversationMatch = source.match(/^Supprimer la conversation (.+)$/)
  if (deleteConversationMatch) {
    return language === 'en'
      ? `${leading}Delete conversation ${deleteConversationMatch[1]}${trailing}`
      : `${leading}حذف المحادثة ${deleteConversationMatch[1]}${trailing}`
  }

  const renameMatch = source.match(/^Renommer (.+)$/)
  if (renameMatch) {
    return language === 'en'
      ? `${leading}Rename ${renameMatch[1]}${trailing}`
      : `${leading}إعادة تسمية ${renameMatch[1]}${trailing}`
  }

  const exportNamedMatch = source.match(/^Exporter (.+) en fichier texte$/)
  if (exportNamedMatch) {
    return language === 'en'
      ? `${leading}Export ${exportNamedMatch[1]} as a text file${trailing}`
      : `${leading}تصدير ${exportNamedMatch[1]} كملف نصي${trailing}`
  }

  const simpleTaskCountMatch = source.match(/^sur (\d+) tâches?$/i)
  if (simpleTaskCountMatch) {
    return language === 'en'
      ? `${leading}out of ${simpleTaskCountMatch[1]} tasks${trailing}`
      : `${leading}من أصل ${simpleTaskCountMatch[1]} مهام${trailing}`
  }

  const metricMatch = source.match(/^(\d+) \/ (\d+) terminées?$/i)
  if (metricMatch) {
    return language === 'en'
      ? `${leading}${metricMatch[1]} / ${metricMatch[2]} completed${trailing}`
      : `${leading}${metricMatch[1]} / ${metricMatch[2]} مكتملة${trailing}`
  }

  const descriptorMatch = source.match(/^Descripteur\s*:\s*(.+)$/)
  if (descriptorMatch) {
    return language === 'en'
      ? `${leading}Descriptor: ${descriptorMatch[1]}${trailing}`
      : `${leading}الواصف: ${descriptorMatch[1]}${trailing}`
  }

  const chaptersConceptsMatch = source.match(/^(\d+)\s+chapitres?\s*·\s*(\d+)\s+notions?$/i)
  if (chaptersConceptsMatch) {
    const chCount = Number(chaptersConceptsMatch[1])
    const notionCount = Number(chaptersConceptsMatch[2])
    return language === 'en'
      ? `${leading}${chCount} ${chCount === 1 ? 'chapter' : 'chapters'} · ${notionCount} ${notionCount === 1 ? 'concept' : 'concepts'}${trailing}`
      : `${leading}${chCount} فصول · ${notionCount} مفاهيم${trailing}`
  }

  const courseProgressBestMatch = source.match(/^(\d+)\/(\d+)\s+chapitres?\s*·\s*Meilleur quiz\s+(\d+)\/(\d+)$/i)
  if (courseProgressBestMatch) {
    return language === 'en'
      ? `${leading}${courseProgressBestMatch[1]}/${courseProgressBestMatch[2]} chapters · Best quiz ${courseProgressBestMatch[3]}/${courseProgressBestMatch[4]}${trailing}`
      : `${leading}${courseProgressBestMatch[1]}/${courseProgressBestMatch[2]} فصول · أفضل نتيجة ${courseProgressBestMatch[3]}/${courseProgressBestMatch[4]}${trailing}`
  }

  const percentReadMatch = source.match(/^(\d+\s*%)\s+lu$/i)
  if (percentReadMatch) {
    return language === 'en'
      ? `${leading}${percentReadMatch[1]} read${trailing}`
      : `${leading}${percentReadMatch[1]} مقروء${trailing}`
  }

  const synthRefMatch = source.match(/^Synthèse de référence pour « (.+) »$/)
  if (synthRefMatch) {
    const subject = translateText(synthRefMatch[1], language)
    return language === 'en'
      ? `${leading}Reference summary for “${subject}”${trailing}`
      : `${leading}ملخص مرجعي لـ «${subject}»${trailing}`
  }

  const searchingBooksMatch = source.match(/^Recherche d['’]ouvrages sur « (.+) »…$/)
  if (searchingBooksMatch) {
    const subject = translateText(searchingBooksMatch[1], language)
    return language === 'en'
      ? `${leading}Searching books on “${subject}”…${trailing}`
      : `${leading}جارٍ البحث عن كتب حول «${subject}»…${trailing}`
  }

  const chaptersReferenceMatch = source.match(/^Chapitres de référence — (.+)$/)
  if (chaptersReferenceMatch) {
    const subject = translateText(chaptersReferenceMatch[1], language)
    return language === 'en'
      ? `${leading}Reference chapters — ${subject}${trailing}`
      : `${leading}الفصول المرجعية — ${subject}${trailing}`
  }

  const chaptersReadSummaryMatch = source.match(/^(\d+)\s*\/\s*(\d+)\s+lus\s+\((\d+\s*%)\)$/i)
  if (chaptersReadSummaryMatch) {
    return language === 'en'
      ? `${leading}${chaptersReadSummaryMatch[1]} / ${chaptersReadSummaryMatch[2]} read (${chaptersReadSummaryMatch[3]})${trailing}`
      : `${leading}${chaptersReadSummaryMatch[1]} / ${chaptersReadSummaryMatch[2]} مقروء (${chaptersReadSummaryMatch[3]})${trailing}`
  }

  const chapterBadgeMatch = source.match(/^Chapitre\s+(\d+)$/i)
  if (chapterBadgeMatch) {
    return language === 'en'
      ? `${leading}Chapter ${chapterBadgeMatch[1]}${trailing}`
      : `${leading}الفصل ${chapterBadgeMatch[1]}${trailing}`
  }

  const copyExampleMatch = source.match(/^Copier l['’]exemple (.+)$/)
  if (copyExampleMatch) {
    const exampleName = translateText(copyExampleMatch[1], language)
    return language === 'en'
      ? `${leading}Copy example ${exampleName}${trailing}`
      : `${leading}نسخ المثال ${exampleName}${trailing}`
  }

  const polesCountMatch = source.match(/^(\d+)\s+pôles?\s+interactifs?$/i)
  if (polesCountMatch) {
    const count = Number(polesCountMatch[1])
    return language === 'en'
      ? `${leading}${count} interactive ${count === 1 ? 'node' : 'nodes'}${trailing}`
      : `${leading}${count} محاور تفاعلية${trailing}`
  }

  const simulationCounterMatch = source.match(/^Simulation\s*·\s*(\d+\/\d+)$/)
  if (simulationCounterMatch) {
    return language === 'en'
      ? `${leading}Simulation · ${simulationCounterMatch[1]}${trailing}`
      : `${leading}محاكاة · ${simulationCounterMatch[1]}${trailing}`
  }

  const actionLabelMatch = source.match(/^Action\s*:\s*(.+)$/)
  if (actionLabelMatch) {
    const action = translateText(actionLabelMatch[1], language)
    return language === 'en'
      ? `${leading}Action: ${action}${trailing}`
      : `${leading}الإجراء: ${action}${trailing}`
  }

  const quizAnswersMatch = source.match(/^(\d+)\s*\/\s*(\d+)\s+réponses?$/i)
  if (quizAnswersMatch) {
    return language === 'en'
      ? `${leading}${quizAnswersMatch[1]} / ${quizAnswersMatch[2]} answered${trailing}`
      : `${leading}${quizAnswersMatch[1]} / ${quizAnswersMatch[2]} إجابات${trailing}`
  }

  const quizBestMatch = source.match(/^Meilleur\s*:\s*(\d+\/\d+)$/)
  if (quizBestMatch) {
    return language === 'en'
      ? `${leading}Best: ${quizBestMatch[1]}${trailing}`
      : `${leading}الأفضل: ${quizBestMatch[1]}${trailing}`
  }

  const quizProgressLabelMatch = source.match(/^Progression du mini-quiz\s*:\s*(\d+)\s+sur\s+(\d+)$/i)
  if (quizProgressLabelMatch) {
    return language === 'en'
      ? `${leading}Mini-quiz progress: ${quizProgressLabelMatch[1]} of ${quizProgressLabelMatch[2]}${trailing}`
      : `${leading}تقدم الاختبار القصير: ${quizProgressLabelMatch[1]} من ${quizProgressLabelMatch[2]}${trailing}`
  }

  const memoValidatedMatch = source.match(/^(\d+)\s*\/\s*(\d+)\s+validés?$/i)
  if (memoValidatedMatch) {
    return language === 'en'
      ? `${leading}${memoValidatedMatch[1]} / ${memoValidatedMatch[2]} checked${trailing}`
      : `${leading}${memoValidatedMatch[1]} / ${memoValidatedMatch[2]} مكتمل${trailing}`
  }

  const plateOverviewCapMatch = source.match(/^Synthèse visuelle, niveau et concepts clés de (.+)$/)
  if (plateOverviewCapMatch) {
    const subject = translateText(plateOverviewCapMatch[1], language)
    return language === 'en'
      ? `${leading}Visual overview, level, and key concepts for ${subject}${trailing}`
      : `${leading}ملخص بصري والمستوى والمفاهيم الأساسية لـ ${subject}${trailing}`
  }

  const plateOverviewAltMatch = source.match(/^Illustration de vue d['’]ensemble pour (.+)$/)
  if (plateOverviewAltMatch) {
    const subject = translateText(plateOverviewAltMatch[1], language)
    return language === 'en'
      ? `${leading}Overview illustration for ${subject}${trailing}`
      : `${leading}رسم توضيحي شامل لـ ${subject}${trailing}`
  }

  const plateFlowCapMatch = source.match(/^Flux d['’]exécution et couches de (.+)$/)
  if (plateFlowCapMatch) {
    const subject = translateText(plateFlowCapMatch[1], language)
    return language === 'en'
      ? `${leading}Execution flow and layers for ${subject}${trailing}`
      : `${leading}تدفق التنفيذ والطبقات لـ ${subject}${trailing}`
  }

  const plateFlowAltMatch = source.match(/^Schéma de flux et d['’]architecture pour (.+)$/)
  if (plateFlowAltMatch) {
    const subject = translateText(plateFlowAltMatch[1], language)
    return language === 'en'
      ? `${leading}Flow and architecture diagram for ${subject}${trailing}`
      : `${leading}مخطط التدفق والبنية لـ ${subject}${trailing}`
  }

  const plateRoadCapMatch = source.match(/^Les 4 piliers essentiels à maîtriser sur (.+)$/)
  if (plateRoadCapMatch) {
    const subject = translateText(plateRoadCapMatch[1], language)
    return language === 'en'
      ? `${leading}Four essential pillars to master for ${subject}${trailing}`
      : `${leading}أربعة ركائز أساسية لإتقان ${subject}${trailing}`
  }

  const plateRoadAltMatch = source.match(/^Planche feuille de route et concepts clés pour (.+)$/)
  if (plateRoadAltMatch) {
    const subject = translateText(plateRoadAltMatch[1], language)
    return language === 'en'
      ? `${leading}Roadmap and key concepts sheet for ${subject}${trailing}`
      : `${leading}لوحة خارطة الطريق والمفاهيم الأساسية لـ ${subject}${trailing}`
  }

  const dynamicSubMatch = source.match(/^(.+) · Fiche générée pour explorer « (.+) »$/)
  if (dynamicSubMatch) {
    const domain = translateText(dynamicSubMatch[1], language)
    const subject = translateText(dynamicSubMatch[2], language)
    return language === 'en'
      ? `${leading}${domain} · Generated sheet to explore “${subject}”${trailing}`
      : `${leading}${domain} · صفحة مُولَّدة لاستكشاف «${subject}»${trailing}`
  }

  const flowMethodMatch = source.match(/^Chaîne méthodologique pour maîtriser « (.+) »$/)
  if (flowMethodMatch) {
    const subject = translateText(flowMethodMatch[1], language)
    return language === 'en'
      ? `${leading}Methodological chain to master “${subject}”${trailing}`
      : `${leading}السلسلة المنهجية لإتقان «${subject}»${trailing}`
  }

  const dynamicGoldenRuleMatch = source.match(
    /^Ancre « (.+) » dans l['’]axe (.+) en combinant définition précise, cas concret et contrôle des cas limites\.$/,
  )
  if (dynamicGoldenRuleMatch) {
    const subject = translateText(dynamicGoldenRuleMatch[1], language)
    const axis = translateText(dynamicGoldenRuleMatch[2], language)
    return language === 'en'
      ? `${leading}Anchor “${subject}” in ${axis} by combining a clear definition, a concrete case, and edge-case checks.${trailing}`
      : `${leading}رسّخ «${subject}» ضمن محور ${axis} بالجمع بين التعريف الدقيق والمثال العملي وفحص الحالات الحدية.${trailing}`
  }

  const kcFoundationsMatch = source.match(/^Fondements de (.+)$/)
  if (kcFoundationsMatch) {
    const subject = translateText(kcFoundationsMatch[1], language)
    return language === 'en'
      ? `${leading}Foundations of ${subject}${trailing}`
      : `${leading}أسس ${subject}${trailing}`
  }

  const dynamicFlowRoleMatch = source.match(
    /^Définir le rôle exact de (.+) et son périmètre dans (.+)\.$/,
  )
  if (dynamicFlowRoleMatch) {
    const subject = translateText(dynamicFlowRoleMatch[1], language)
    const domain = translateText(dynamicFlowRoleMatch[2], language)
    return language === 'en'
      ? `${leading}Define the exact role of ${subject} and its scope in ${domain}.${trailing}`
      : `${leading}تحديد الدور الدقيق لـ ${subject} ونطاقه ضمن ${domain}.${trailing}`
  }

  const dynamicFlowAnalyzeMatch = source.match(/^Analyser (.+)\.$/)
  if (dynamicFlowAnalyzeMatch) {
    const angle = translateText(dynamicFlowAnalyzeMatch[1], language)
    return language === 'en'
      ? `${leading}Analyze ${angle}.${trailing}`
      : `${leading}تحليل ${angle}.${trailing}`
  }

  const dynamicFlowEdgeMatch = source.match(
    /^Contrôler les cas limites et ancrer (.+) par rappel actif\.$/,
  )
  if (dynamicFlowEdgeMatch) {
    const subject = translateText(dynamicFlowEdgeMatch[1], language)
    return language === 'en'
      ? `${leading}Check edge cases and reinforce ${subject} through active recall.${trailing}`
      : `${leading}التحقق من الحالات الحدية وترسيخ ${subject} بالاسترجاع النشط.${trailing}`
  }

  const dynamicKcDefMatch = source.match(
    /^Identifier les définitions, le vocabulaire exact et les problèmes résolus par (.+)\.$/,
  )
  if (dynamicKcDefMatch) {
    const subject = translateText(dynamicKcDefMatch[1], language)
    return language === 'en'
      ? `${leading}Identify definitions, exact terminology, and problems solved by ${subject}.${trailing}`
      : `${leading}تحديد التعريفات والمصطلحات الدقيقة والمشكلات التي يعالجها ${subject}.${trailing}`
  }

  const dynamicKcAxisMatch = source.match(
    /^Relier (.+) aux principes (?:d['’]|de\s+)(.+) \((.+)\)\.$/,
  )
  if (dynamicKcAxisMatch) {
    const subject = translateText(dynamicKcAxisMatch[1], language)
    const axisName = translateText(dynamicKcAxisMatch[2], language)
    const angle = translateText(dynamicKcAxisMatch[3], language)
    return language === 'en'
      ? `${leading}Connect ${subject} to ${axisName} principles (${angle}).${trailing}`
      : `${leading}ربط ${subject} بمبادئ ${axisName} (${angle}).${trailing}`
  }

  const dynamicQuizExplainMatch = source.match(
    /^Relier définitions claires, modélisation \((.+)\) et mise en pratique vérifiée garantit une maîtrise durable\.$/,
  )
  if (dynamicQuizExplainMatch) {
    const angle = translateText(dynamicQuizExplainMatch[1], language)
    return language === 'en'
      ? `${leading}Connecting clear definitions, modeling (${angle}), and verified hands-on practice ensures lasting mastery.${trailing}`
      : `${leading}الربط بين التعريفات الواضحة والنمذجة (${angle}) والتطبيق العملي المُختبَر يضمن إتقانًا راسخًا.${trailing}`
  }

  const dynamicMq1QuestionMatch = source.match(
    /^Quelle démarche permet d['’]assimiler solidement « (.+?) » dans l['’]axe (.+) \?$/,
  )
  if (dynamicMq1QuestionMatch) {
    const subject = translateText(dynamicMq1QuestionMatch[1], language)
    const axis = translateText(dynamicMq1QuestionMatch[2], language)
    return language === 'en'
      ? `${leading}Which approach builds solid mastery of “${subject}” in the ${axis} axis?${trailing}`
      : `${leading}ما المنهجية التي تتيح ترسيخ «${subject}» بعمق ضمن محور ${axis}؟${trailing}`
  }

  const dynamicMq1OptionMatch = source.match(
    /^Maîtriser le vocabulaire,\s*pratiquer\s*\((.+)\)\s*et valider sur un cas concret$/,
  )
  if (dynamicMq1OptionMatch) {
    const angle = translateText(dynamicMq1OptionMatch[1], language)
    return language === 'en'
      ? `${leading}Master the vocabulary, practice (${angle}), and validate on a concrete case${trailing}`
      : `${leading}إتقان المفردات وتطبيق (${angle}) والتحقق عبر حالة عملية${trailing}`
  }

  const memoExpressMatch = source.match(/^Mémo Express\s*·\s*(.+)$/)
  if (memoExpressMatch) {
    const subject = translateText(memoExpressMatch[1], language)
    return language === 'en'
      ? `${leading}Quick Memo · ${subject}${trailing}`
      : `${leading}مذكرة سريعة · ${subject}${trailing}`
  }

  const dynamicSummaryMatch = source.match(
    /^« (.+?) »(?:\s*\((.+?)\))?\s+s['’]inscrit dans l['’]axe (.+?) \((.+)\)\. Cette fiche synthétise les repères essentiels pour relier la théorie aux ouvrages de référence du catalogue Open Library et préparer tes révisions\.$/,
  )
  if (dynamicSummaryMatch) {
    const subject = translateText(dynamicSummaryMatch[1], language)
    const qualifier = dynamicSummaryMatch[2] ? translateText(dynamicSummaryMatch[2], language) : ''
    const axis = translateText(dynamicSummaryMatch[3], language)
    const angle = translateText(dynamicSummaryMatch[4], language)
    return language === 'en'
      ? `${leading}“${subject}”${qualifier ? ` (${qualifier})` : ''} belongs to the ${axis} axis (${angle}). This sheet summarizes key landmarks linking theory to Open Library reference books and preparing your review.${trailing}`
      : `${leading}يندرج «${subject}»${qualifier ? ` (${qualifier})` : ''} ضمن محور ${axis} (${angle}). تلخّص هذه البطاقة المعالم الأساسية لربط الجانب النظري بكتب المراجع في Open Library والتحضير لمراجعتك.${trailing}`
  }

  const dynamicCh1DefMatch = source.match(
    /^« (.+?) »(?:\s*\((.+?)\))?\s+regroupe les notions et pratiques rattachées à l['’]axe (.+?) \((.+)\)\.$/,
  )
  if (dynamicCh1DefMatch) {
    const subject = translateText(dynamicCh1DefMatch[1], language)
    const qualifier = dynamicCh1DefMatch[2] ? translateText(dynamicCh1DefMatch[2], language) : ''
    const axis = translateText(dynamicCh1DefMatch[3], language)
    const angle = translateText(dynamicCh1DefMatch[4], language)
    return language === 'en'
      ? `${leading}“${subject}”${qualifier ? ` (${qualifier})` : ''} brings together concepts and practices linked to the ${axis} axis (${angle}).${trailing}`
      : `${leading}يجمع «${subject}»${qualifier ? ` (${qualifier})` : ''} المفاهيم والممارسات المرتبطة بمحور ${axis} (${angle}).${trailing}`
  }

  const dynamicDn1DescMatch = source.match(
    /^Pose les définitions indispensables et le rôle de (.+) dans son domaine\.$/,
  )
  if (dynamicDn1DescMatch) {
    const subject = translateText(dynamicDn1DescMatch[1], language)
    return language === 'en'
      ? `${leading}Establishes essential definitions and the role of ${subject} in its domain.${trailing}`
      : `${leading}يضع التعريفات الأساسية ودور ${subject} في مجاله.${trailing}`
  }

  const dynamicDn1ExMatch = source.match(
    /^Résumer en 3 phrases à quoi sert concrètement (.+)\.$/,
  )
  if (dynamicDn1ExMatch) {
    const subject = translateText(dynamicDn1ExMatch[1], language)
    return language === 'en'
      ? `${leading}Summarize in 3 sentences what ${subject} is practically used for.${trailing}`
      : `${leading}لخّص في 3 جمل الفائدة العملية من ${subject}.${trailing}`
  }

  const dynamicDn2DescMatch = source.match(
    /^Décrit comment (.+?) organise les flux, données ou abstractions \((.+)\)\.$/,
  )
  if (dynamicDn2DescMatch) {
    const subject = translateText(dynamicDn2DescMatch[1], language)
    const angle = translateText(dynamicDn2DescMatch[2], language)
    return language === 'en'
      ? `${leading}Describes how ${subject} organizes flows, data, or abstractions (${angle}).${trailing}`
      : `${leading}يصف كيف ينظّم ${subject} التدفقات أو البيانات أو التجريدات (${angle}).${trailing}`
  }

  const dynamicDn3ExMatch = source.match(
    /^Tester un premier scénario simple puis un cas limite sur (.+)\.$/,
  )
  if (dynamicDn3ExMatch) {
    const subject = translateText(dynamicDn3ExMatch[1], language)
    return language === 'en'
      ? `${leading}Test an initial simple scenario, then an edge case on ${subject}.${trailing}`
      : `${leading}اختبر سيناريو بسيطًا أولًا ثم حالة حدية على ${subject}.${trailing}`
  }

  const dynamicCh1TitleMatch = source.match(/^Périmètre et définitions clés de « (.+) »$/)
  if (dynamicCh1TitleMatch) {
    const subject = translateText(dynamicCh1TitleMatch[1], language)
    return language === 'en'
      ? `${leading}Scope and key definitions of “${subject}”${trailing}`
      : `${leading}النطاق والتعريفات الأساسية لـ «${subject}»${trailing}`
  }

  const dynamicCh1ExpMatch = source.match(
    /^Avant d['’]aborder les détails avancés, il est essentiel de clarifier le vocabulaire exact de (.+?), les problèmes concrets qu['’]il résout et sa place dans l['’]écosystème (.+)\.$/,
  )
  if (dynamicCh1ExpMatch) {
    const subject = translateText(dynamicCh1ExpMatch[1], language)
    const domain = translateText(dynamicCh1ExpMatch[2], language)
    return language === 'en'
      ? `${leading}Before diving into advanced details, it is essential to clarify the exact vocabulary of ${subject}, the concrete problems it solves, and its place in the ${domain} ecosystem.${trailing}`
      : `${leading}قبل الخوض في التفاصيل المتقدمة، من الضروري توضيح المصطلحات الدقيقة لـ ${subject} والمشكلات العملية التي يعالجها ومكانته في منظومة ${domain}.${trailing}`
  }

  const dynamicCh1ExTitleMatch = source.match(/^Repère d['’]usage de (.+)$/)
  if (dynamicCh1ExTitleMatch) {
    const subject = translateText(dynamicCh1ExTitleMatch[1], language)
    return language === 'en'
      ? `${leading}Usage guide for ${subject}${trailing}`
      : `${leading}مرجع استخدام ${subject}${trailing}`
  }

  const dynamicCaseSubjectMatch = source.match(/^Sujet\s*:\s*(.+)$/)
  if (dynamicCaseSubjectMatch) {
    const subject = translateText(dynamicCaseSubjectMatch[1], language)
    return language === 'en'
      ? `${leading}Topic: ${subject}${trailing}`
      : `${leading}الموضوع: ${subject}${trailing}`
  }

  const dynamicCaseAxisMatch = source.match(/^Axe\s*:\s*(.+?)\s*\((.+)\)$/)
  if (dynamicCaseAxisMatch) {
    const axis = translateText(dynamicCaseAxisMatch[1], language)
    const domain = translateText(dynamicCaseAxisMatch[2], language)
    return language === 'en'
      ? `${leading}Axis: ${axis} (${domain})${trailing}`
      : `${leading}المحور: ${axis} (${domain})${trailing}`
  }

  const dynamicCaseObjectiveMatch = source.match(
    /^Objectif\s*:\s*relier la notion aux cas concrets de (.+)\.$/,
  )
  if (dynamicCaseObjectiveMatch) {
    const angle = translateText(dynamicCaseObjectiveMatch[1], language)
    return language === 'en'
      ? `${leading}Goal: connect the concept to concrete cases of ${angle}.${trailing}`
      : `${leading}الهدف: ربط المفهوم بحالات عملية من ${angle}.${trailing}`
  }

  const dynamicCh1Kp1Match = source.match(/^Situer (.+?) dans la famille (.+)\.$/)
  if (dynamicCh1Kp1Match) {
    const subject = translateText(dynamicCh1Kp1Match[1], language)
    const domain = translateText(dynamicCh1Kp1Match[2], language)
    return language === 'en'
      ? `${leading}Situate ${subject} within the ${domain} family.${trailing}`
      : `${leading}تحديد موقع ${subject} ضمن عائلة ${domain}.${trailing}`
  }

  const dynamicCh2DefMatch = source.match(
    /^La maîtrise de (.+?) repose sur la compréhension de ses mécanismes structurants\s*:\s*(.+)\.$/,
  )
  if (dynamicCh2DefMatch) {
    const subject = translateText(dynamicCh2DefMatch[1], language)
    const angle = translateText(dynamicCh2DefMatch[2], language)
    return language === 'en'
      ? `${leading}Mastering ${subject} relies on understanding its structural mechanisms: ${angle}.${trailing}`
      : `${leading}يعتمد إتقان ${subject} على فهم آلياته البنيوية: ${angle}.${trailing}`
  }

  const dynamicCh2ExpMatch = source.match(
    /^En décomposant (.+?) en étapes d['’]entrée, de transformation et de contrôle, on comprend comment les concepts de l['’]axe (.+?) assurent fiabilité, performance et clarté\.$/,
  )
  if (dynamicCh2ExpMatch) {
    const subject = translateText(dynamicCh2ExpMatch[1], language)
    const axis = translateText(dynamicCh2ExpMatch[2], language)
    return language === 'en'
      ? `${leading}By breaking ${subject} down into input, transformation, and verification steps, you see how concepts in the ${axis} axis ensure reliability, performance, and clarity.${trailing}`
      : `${leading}من خلال تفكيك ${subject} إلى خطوات إدخال وتحويل وتحقق، يتضح كيف تضمن مفاهيم محور ${axis} الموثوقية والأداء والوضوح.${trailing}`
  }

  const dynamicCh2ExTitleMatch = source.match(/^Exemple minimal structuré autour de (.+)$/)
  if (dynamicCh2ExTitleMatch) {
    const subject = translateText(dynamicCh2ExTitleMatch[1], language)
    return language === 'en'
      ? `${leading}Minimal structured example around ${subject}${trailing}`
      : `${leading}مثال أدنى منظم حول ${subject}${trailing}`
  }

  const dynamicCh2Kp1Match = source.match(/^Relier (.+?) aux invariants de l['’]axe (.+)\.$/)
  if (dynamicCh2Kp1Match) {
    const subject = translateText(dynamicCh2Kp1Match[1], language)
    const axis = translateText(dynamicCh2Kp1Match[2], language)
    return language === 'en'
      ? `${leading}Connect ${subject} to the invariants of the ${axis} axis.${trailing}`
      : `${leading}ربط ${subject} بثوابت محور ${axis}.${trailing}`
  }

  const dynamicCh3DefMatch = source.match(
    /^Mettre en pratique (.+?) sur un prototype court permet de valider les hypothèses et de révéler les cas limites\.$/,
  )
  if (dynamicCh3DefMatch) {
    const subject = translateText(dynamicCh3DefMatch[1], language)
    return language === 'en'
      ? `${leading}Practicing ${subject} on a short prototype validates assumptions and reveals edge cases.${trailing}`
      : `${leading}تطبيق ${subject} عمليًا على نموذج مصغّر يتيح التحقق من الفرضيات وكشف الحالات الحدية.${trailing}`
  }

  const dynamicCh3ExpMatch = source.match(
    /^(.+?\.)\s*Comparer ensuite une approche naïve avec une approche structurée met en évidence les gains de robustesse et de maintenabilité\.$/,
  )
  if (dynamicCh3ExpMatch) {
    const tip = translateText(dynamicCh3ExpMatch[1], language)
    return language === 'en'
      ? `${leading}${tip} Comparing a naive approach with a structured one then highlights robustness and maintainability gains.${trailing}`
      : `${leading}${tip} ثم إن مقارنة المقاربة البسيطة بالمقاربة المهيكلة تُبرز مكاسب المتانة وسهولة الصيانة.${trailing}`
  }

  const dynamicCh3ExTitleMatch = source.match(/^Protocole d['’]expérimentation pour (.+)$/)
  if (dynamicCh3ExTitleMatch) {
    const subject = translateText(dynamicCh3ExTitleMatch[1], language)
    return language === 'en'
      ? `${leading}Experimentation protocol for ${subject}${trailing}`
      : `${leading}بروتوكول التجريب لـ ${subject}${trailing}`
  }

  const dynamicCh4DefMatch = source.match(
    /^Consolider (.+?) exige de reformuler les concepts sans support puis de tester ses réflexes sur des questions ciblées\.$/,
  )
  if (dynamicCh4DefMatch) {
    const subject = translateText(dynamicCh4DefMatch[1], language)
    return language === 'en'
      ? `${leading}Consolidating ${subject} requires restating concepts without notes and testing your instincts on targeted questions.${trailing}`
      : `${leading}يتطلب ترسيخ ${subject} إعادة صياغة المفاهيم دون مساعدة ثم اختبار البديهة عبر أسئلة مركّزة.${trailing}`
  }

  const dynamicCh4ExpMatch = source.match(
    /^Croiser lecture d['’]ouvrages Open Library, rappel actif via le mini-quiz et vérification sur le schéma interactif ancre durablement les notions de (.+?) pour vos projets et examens\.$/,
  )
  if (dynamicCh4ExpMatch) {
    const subject = translateText(dynamicCh4ExpMatch[1], language)
    return language === 'en'
      ? `${leading}Combining Open Library reading, active recall via the mini-quiz, and interactive diagram checks deeply anchors ${subject} concepts for your projects and exams.${trailing}`
      : `${leading}الجمع بين قراءة كتب Open Library والاسترجاع النشط عبر الاختبار القصير والتحقق على المخطط التفاعلي يرسّخ مفاهيم ${subject} لمشاريعك وامتحاناتك.${trailing}`
  }

  const dynamicCh4Kp1Match = source.match(/^Vérifier les 3 pièges classiques liés à (.+)\.$/)
  if (dynamicCh4Kp1Match) {
    const subject = translateText(dynamicCh4Kp1Match[1], language)
    return language === 'en'
      ? `${leading}Check the 3 classic pitfalls related to ${subject}.${trailing}`
      : `${leading}التحقق من الأخطاء الشائعة الثلاثة المرتبطة بـ ${subject}.${trailing}`
  }

  const dynamicFlowSubMatch = source.match(/^Progression structurée dans l['’]axe (.+?) \((.+)\)$/)
  if (dynamicFlowSubMatch) {
    const axis = translateText(dynamicFlowSubMatch[1], language)
    const domain = translateText(dynamicFlowSubMatch[2], language)
    return language === 'en'
      ? `${leading}Structured progression in the ${axis} axis (${domain})${trailing}`
      : `${leading}تدرّج منظم في محور ${axis} (${domain})${trailing}`
  }

  const dynamicCmp1NaiveMatch = source.match(
    /^Mémoriser (.+?) de manière abstraite sans exemple concret$/,
  )
  if (dynamicCmp1NaiveMatch) {
    const subject = translateText(dynamicCmp1NaiveMatch[1], language)
    return language === 'en'
      ? `${leading}Memorize ${subject} abstractly without a concrete example${trailing}`
      : `${leading}حفظ ${subject} نظريًا دون مثال عملي${trailing}`
  }

  const dynamicSimTitleMatch = source.match(
    /^Simulation guidée\s*:\s*explorer « (.+) » en 4 étapes$/,
  )
  if (dynamicSimTitleMatch) {
    const subject = translateText(dynamicSimTitleMatch[1], language)
    return language === 'en'
      ? `${leading}Guided simulation: explore “${subject}” in 4 steps${trailing}`
      : `${leading}محاكاة موجّهة: استكشف «${subject}» في 4 خطوات${trailing}`
  }

  const dynamicSimPromptMatch = source.match(
    /^Clique sur chaque nœud du schéma pour suivre l['’]appropriation complète de (.+)\.$/,
  )
  if (dynamicSimPromptMatch) {
    const subject = translateText(dynamicSimPromptMatch[1], language)
    return language === 'en'
      ? `${leading}Click each diagram node to follow full mastery of ${subject}.${trailing}`
      : `${leading}انقر على كل عقدة في المخطط لتتبّع الاستيعاب الكامل لـ ${subject}.${trailing}`
  }

  const dynamicSim1InMatch = source.match(/^Sujet brut\s*:\s*« (.+) »$/)
  if (dynamicSim1InMatch) {
    const raw = translateText(dynamicSim1InMatch[1], language)
    return language === 'en'
      ? `${leading}Raw topic: “${raw}”${trailing}`
      : `${leading}الموضوع الخام: «${raw}»${trailing}`
  }

  const dynamicSim1OutMatch = source.match(/^Définitions claires \+ rattachement à l['’]axe (.+)$/)
  if (dynamicSim1OutMatch) {
    const axis = translateText(dynamicSim1OutMatch[1], language)
    return language === 'en'
      ? `${leading}Clear definitions + link to the ${axis} axis${trailing}`
      : `${leading}تعريفات واضحة + الربط بمحور ${axis}${trailing}`
  }

  const dynamicSim1ExpMatch = source.match(
    /^Clarifier le vocabulaire de (.+?) évite les contresens dès le départ\.$/,
  )
  if (dynamicSim1ExpMatch) {
    const subject = translateText(dynamicSim1ExpMatch[1], language)
    return language === 'en'
      ? `${leading}Clarifying ${subject} vocabulary prevents misunderstandings from the start.${trailing}`
      : `${leading}توضيح مصطلحات ${subject} يمنع الالتباس منذ البداية.${trailing}`
  }

  const dynamicSim2InMatch = source.match(/^Concepts clés de (.+)$/)
  if (dynamicSim2InMatch) {
    const subject = translateText(dynamicSim2InMatch[1], language)
    return language === 'en'
      ? `${leading}Key concepts of ${subject}${trailing}`
      : `${leading}المفاهيم الأساسية لـ ${subject}${trailing}`
  }

  const dynamicSim2OutMatch = source.match(/^Flux structuré \((.+)\)$/)
  if (dynamicSim2OutMatch) {
    const angle = translateText(dynamicSim2OutMatch[1], language)
    return language === 'en'
      ? `${leading}Structured flow (${angle})${trailing}`
      : `${leading}تدفق منظم (${angle})${trailing}`
  }

  const dynamicSim2ExpMatch = source.match(
    /^On relie (.+?) aux principes fondamentaux du domaine (.+)\.$/,
  )
  if (dynamicSim2ExpMatch) {
    const subject = translateText(dynamicSim2ExpMatch[1], language)
    const domain = translateText(dynamicSim2ExpMatch[2], language)
    return language === 'en'
      ? `${leading}We connect ${subject} to the core principles of ${domain}.${trailing}`
      : `${leading}نربط ${subject} بالمبادئ الأساسية لمجال ${domain}.${trailing}`
  }

  const dynamicSim4ExpMatch = source.match(
    /^Le contrôle final confirme que (.+?) est prêt pour vos révisions ou projets\.$/,
  )
  if (dynamicSim4ExpMatch) {
    const subject = translateText(dynamicSim4ExpMatch[1], language)
    return language === 'en'
      ? `${leading}The final check confirms that ${subject} is ready for your reviews or projects.${trailing}`
      : `${leading}يؤكد التحقق النهائي أن ${subject} جاهز لمراجعاتك أو مشاريعك.${trailing}`
  }

  const dynamicMemoCheck1Match = source.match(
    /^Puis-je définir « (.+) » avec mes propres mots en 2 phrases \?$/,
  )
  if (dynamicMemoCheck1Match) {
    const subject = translateText(dynamicMemoCheck1Match[1], language)
    return language === 'en'
      ? `${leading}Can I define “${subject}” in my own words in 2 sentences?${trailing}`
      : `${leading}هل يمكنني تعريف «${subject}» بأسلوبي الخاص في جملتين؟${trailing}`
  }

  const dynamicMemoCheck2Match = source.match(
    /^Ai-je relié ce sujet aux principes de l['’]axe (.+) \?$/,
  )
  if (dynamicMemoCheck2Match) {
    const axis = translateText(dynamicMemoCheck2Match[1], language)
    return language === 'en'
      ? `${leading}Have I connected this topic to the principles of the ${axis} axis?${trailing}`
      : `${leading}هل ربطت هذا الموضوع بمبادئ محور ${axis}؟${trailing}`
  }

  const dynamicStudy1TitleMatch = source.match(
    /^Cerner le périmètre et le vocabulaire de « (.+) »$/,
  )
  if (dynamicStudy1TitleMatch) {
    const subject = translateText(dynamicStudy1TitleMatch[1], language)
    return language === 'en'
      ? `${leading}Define the scope and vocabulary of “${subject}”${trailing}`
      : `${leading}تحديد نطاق ومفردات «${subject}»${trailing}`
  }

  const dynamicStudy1DetailMatch = source.match(
    /^Lister les notions de base et situer le sujet dans l['’]axe (.+)\.$/,
  )
  if (dynamicStudy1DetailMatch) {
    const axis = translateText(dynamicStudy1DetailMatch[1], language)
    return language === 'en'
      ? `${leading}List foundational concepts and situate the topic in the ${axis} axis.${trailing}`
      : `${leading}سرد المفاهيم الأساسية وتحديد موقع الموضوع ضمن محور ${axis}.${trailing}`
  }

  const dynamicPitfall1Match = source.match(
    /^Aborder « (.+) » de façon purement théorique sans réaliser de court exercice d['’]application\.$/,
  )
  if (dynamicPitfall1Match) {
    const subject = translateText(dynamicPitfall1Match[1], language)
    return language === 'en'
      ? `${leading}Approaching “${subject}” purely theoretically without doing a short hands-on exercise.${trailing}`
      : `${leading}تناول «${subject}» نظريًا فقط دون تنفيذ تمرين تطبيقي قصير.${trailing}`
  }

  const dynamicPitfall2Match = source.match(
    /^Négliger le contexte du descripteur Open Library \(« (.+) »\) lors de la recherche bibliographique\.$/,
  )
  if (dynamicPitfall2Match) {
    const raw = translateText(dynamicPitfall2Match[1], language)
    return language === 'en'
      ? `${leading}Ignoring the Open Library descriptor context (“${raw}”) during bibliographic search.${trailing}`
      : `${leading}إهمال سياق واصف Open Library («${raw}») أثناء البحث الببليوغرافي.${trailing}`
  }

  const dynamicPitfall3Match = source.match(
    /^Passer trop vite aux cas avancés avant d['’]avoir vérifié les bases de l['’]axe (.+)\.$/,
  )
  if (dynamicPitfall3Match) {
    const axis = translateText(dynamicPitfall3Match[1], language)
    return language === 'en'
      ? `${leading}Jumping too quickly to advanced cases before verifying the basics of the ${axis} axis.${trailing}`
      : `${leading}الانتقال سريعًا إلى الحالات المتقدمة قبل التحقق من أساسيات محور ${axis}.${trailing}`
  }

  return value
}
