const STORAGE_KEY = 'nawaf-platform-v1';

const state = loadState();

const sectionsMeta = {
  dashboard: {
    title: 'لوحة التحكم',
    subtitle: 'نظرة عامة على بيانات المنصة والأداء التعليمي'
  },
  students: {
    title: 'الطلاب',
    subtitle: 'إدارة بيانات الطلاب وإضافة الملاحظات والدرجات'
  },
  curricula: {
    title: 'المناهج',
    subtitle: 'إضافة المناهج والوحدات وتحديثها بسهولة'
  },
  exercises: {
    title: 'التمارين',
    subtitle: 'توليد تمارين من نفس المنهج والوحدة المختارة'
  },
  reports: {
    title: 'التقارير',
    subtitle: 'استخراج نظرة سريعة على أفضل الطلاب ومن يحتاج متابعة'
  },
  settings: {
    title: 'الإعدادات',
    subtitle: 'خيارات النسخ الاحتياطي وتجهيزات التطوير القادمة'
  }
};

const el = {
  navLinks: document.querySelectorAll('.nav-link'),
  sections: document.querySelectorAll('.section'),
  sectionTitle: document.getElementById('sectionTitle'),
  sectionSubtitle: document.getElementById('sectionSubtitle'),
  toast: document.getElementById('toast'),

  studentsCount: document.getElementById('studentsCount'),
  curriculaCount: document.getElementById('curriculaCount'),
  exercisesCount: document.getElementById('exercisesCount'),
  averageScore: document.getElementById('averageScore'),
  latestStudents: document.getElementById('latestStudents'),
  latestCurricula: document.getElementById('latestCurricula'),
  topStudents: document.getElementById('topStudents'),
  followUpStudents: document.getElementById('followUpStudents'),

  studentForm: document.getElementById('studentForm'),
  studentId: document.getElementById('studentId'),
  studentName: document.getElementById('studentName'),
  studentGrade: document.getElementById('studentGrade'),
  studentLevel: document.getElementById('studentLevel'),
  studentScore: document.getElementById('studentScore'),
  studentNotes: document.getElementById('studentNotes'),
  resetStudentForm: document.getElementById('resetStudentForm'),
  studentSearch: document.getElementById('studentSearch'),
  studentsList: document.getElementById('studentsList'),

  curriculumForm: document.getElementById('curriculumForm'),
  curriculumId: document.getElementById('curriculumId'),
  curriculumTitle: document.getElementById('curriculumTitle'),
  curriculumGrade: document.getElementById('curriculumGrade'),
  curriculumDescription: document.getElementById('curriculumDescription'),
  curriculumUnits: document.getElementById('curriculumUnits'),
  resetCurriculumForm: document.getElementById('resetCurriculumForm'),
  curriculumSearch: document.getElementById('curriculumSearch'),
  curriculaList: document.getElementById('curriculaList'),

  exerciseForm: document.getElementById('exerciseForm'),
  exerciseCurriculum: document.getElementById('exerciseCurriculum'),
  exerciseUnit: document.getElementById('exerciseUnit'),
  exerciseType: document.getElementById('exerciseType'),
  exerciseDifficulty: document.getElementById('exerciseDifficulty'),
  exerciseCount: document.getElementById('exerciseCount'),
  exerciseOutput: document.getElementById('exerciseOutput'),
  clearExerciseBtn: document.getElementById('clearExerciseBtn'),
  printExerciseBtn: document.getElementById('printExerciseBtn'),

  seedDataBtn: document.getElementById('seedDataBtn'),
  exportBtn: document.getElementById('exportBtn'),
  importInput: document.getElementById('importInput')
};

bindEvents();
renderAll();

function bindEvents() {
  el.navLinks.forEach(btn => btn.addEventListener('click', () => setActiveSection(btn.dataset.section)));

  el.studentForm.addEventListener('submit', handleStudentSubmit);
  el.resetStudentForm.addEventListener('click', resetStudentForm);
  el.studentSearch.addEventListener('input', renderStudents);

  el.curriculumForm.addEventListener('submit', handleCurriculumSubmit);
  el.resetCurriculumForm.addEventListener('click', resetCurriculumForm);
  el.curriculumSearch.addEventListener('input', renderCurricula);

  el.exerciseCurriculum.addEventListener('change', renderExerciseUnits);
  el.exerciseForm.addEventListener('submit', handleExerciseGenerate);
  el.clearExerciseBtn.addEventListener('click', clearExerciseOutput);
  el.printExerciseBtn.addEventListener('click', () => window.print());

  el.seedDataBtn.addEventListener('click', seedDemoData);
  el.exportBtn.addEventListener('click', exportData);
  el.importInput.addEventListener('change', importData);
}

function setActiveSection(sectionId) {
  el.navLinks.forEach(link => link.classList.toggle('active', link.dataset.section === sectionId));
  el.sections.forEach(section => section.classList.toggle('active', section.id === sectionId));
  el.sectionTitle.textContent = sectionsMeta[sectionId].title;
  el.sectionSubtitle.textContent = sectionsMeta[sectionId].subtitle;
}

function handleStudentSubmit(event) {
  event.preventDefault();

  const student = {
    id: el.studentId.value || generateId('stu'),
    name: el.studentName.value.trim(),
    grade: el.studentGrade.value,
    level: el.studentLevel.value,
    score: Number(el.studentScore.value),
    notes: el.studentNotes.value.trim(),
    createdAt: el.studentId.value ? getExistingDate(state.students, el.studentId.value) : new Date().toISOString()
  };

  if (!student.name || !student.grade || !student.level || Number.isNaN(student.score)) {
    showToast('أكمل بيانات الطالب بشكل صحيح');
    return;
  }

  upsertItem(state.students, student);
  saveState();
  resetStudentForm();
  renderAll();
  showToast('تم حفظ بيانات الطالب بنجاح');
}

function handleCurriculumSubmit(event) {
  event.preventDefault();

  const units = el.curriculumUnits.value
    .split('\n')
    .map(item => item.trim())
    .filter(Boolean);

  const curriculum = {
    id: el.curriculumId.value || generateId('cur'),
    title: el.curriculumTitle.value.trim(),
    grade: el.curriculumGrade.value,
    description: el.curriculumDescription.value.trim(),
    units,
    createdAt: el.curriculumId.value ? getExistingDate(state.curricula, el.curriculumId.value) : new Date().toISOString()
  };

  if (!curriculum.title || !curriculum.grade || !curriculum.description || !units.length) {
    showToast('أكمل بيانات المنهج والوحدات بشكل صحيح');
    return;
  }

  upsertItem(state.curricula, curriculum);
  saveState();
  resetCurriculumForm();
  renderAll();
  showToast('تم حفظ المنهج بنجاح');
}

function handleExerciseGenerate(event) {
  event.preventDefault();

  const curriculumId = el.exerciseCurriculum.value;
  const unit = el.exerciseUnit.value;
  const type = el.exerciseType.value;
  const difficulty = el.exerciseDifficulty.value;
  const count = Number(el.exerciseCount.value);

  const curriculum = state.curricula.find(item => item.id === curriculumId);
  if (!curriculum || !unit) {
    showToast('اختر المنهج والوحدة أولًا');
    return;
  }

  const questions = generateQuestions({ curriculum, unit, type, difficulty, count });
  const generated = {
    id: generateId('ex'),
    curriculumId,
    curriculumTitle: curriculum.title,
    unit,
    type,
    difficulty,
    count,
    questions,
    createdAt: new Date().toISOString()
  };

  state.generatedExercises.unshift(generated);
  state.generatedExercises = state.generatedExercises.slice(0, 50);
  saveState();
  renderExerciseOutput(generated);
  renderDashboard();
  showToast('تم توليد التمرين بنجاح');
}

function renderAll() {
  renderDashboard();
  renderStudents();
  renderCurricula();
  renderExerciseOptions();
  renderReports();
}

function renderDashboard() {
  el.studentsCount.textContent = state.students.length;
  el.curriculaCount.textContent = state.curricula.length;
  el.exercisesCount.textContent = state.generatedExercises.length;
  el.averageScore.textContent = `${calculateAverageScore()}%`;

  renderSimpleLatest(state.students, el.latestStudents, student => `
    <div class="item-card">
      <h4>${escapeHtml(student.name)}</h4>
      <div class="item-meta">
        <span>${escapeHtml(student.grade)}</span>
        <span>${escapeHtml(student.level)}</span>
        <span>${student.score}%</span>
      </div>
      <p class="muted small">${escapeHtml(student.notes || 'بدون ملاحظات')}</p>
    </div>
  `, 'لا يوجد طلاب حتى الآن');

  renderSimpleLatest(state.curricula, el.latestCurricula, curriculum => `
    <div class="item-card">
      <h4>${escapeHtml(curriculum.title)}</h4>
      <div class="item-meta">
        <span>${escapeHtml(curriculum.grade)}</span>
        <span>${curriculum.units.length} وحدات</span>
      </div>
      <p class="muted small">${escapeHtml(curriculum.description)}</p>
    </div>
  `, 'لا توجد مناهج حتى الآن');
}

function renderStudents() {
  const query = el.studentSearch.value.trim().toLowerCase();
  const filtered = state.students.filter(student =>
    [student.name, student.grade, student.level].some(value => value.toLowerCase().includes(query))
  );

  if (!filtered.length) {
    el.studentsList.innerHTML = `<div class="empty-state-inline">لا يوجد طلاب مطابقون للبحث</div>`;
    return;
  }

  el.studentsList.innerHTML = filtered
    .sort((a, b) => b.score - a.score)
    .map(student => `
      <article class="item-card">
        <div class="item-head">
          <div>
            <h4>${escapeHtml(student.name)}</h4>
            <div class="item-meta">
              <span>${escapeHtml(student.grade)}</span>
              <span>${escapeHtml(student.level)}</span>
              <span>${student.score}%</span>
            </div>
          </div>
          <span class="badge">${formatDate(student.createdAt)}</span>
        </div>
        <p class="muted">${escapeHtml(student.notes || 'بدون ملاحظات')}</p>
        <div class="item-actions">
          <button class="btn-edit" onclick="editStudent('${student.id}')">تعديل</button>
          <button class="btn-delete" onclick="deleteStudent('${student.id}')">حذف</button>
        </div>
      </article>
    `)
    .join('');
}

function renderCurricula() {
  const query = el.curriculumSearch.value.trim().toLowerCase();
  const filtered = state.curricula.filter(curriculum =>
    [curriculum.title, curriculum.grade, curriculum.description, curriculum.units.join(' ')].some(value => value.toLowerCase().includes(query))
  );

  if (!filtered.length) {
    el.curriculaList.innerHTML = `<div class="empty-state-inline">لا توجد مناهج مطابقة للبحث</div>`;
    return;
  }

  el.curriculaList.innerHTML = filtered
    .map(curriculum => `
      <article class="item-card">
        <div class="item-head">
          <div>
            <h4>${escapeHtml(curriculum.title)}</h4>
            <div class="item-meta">
              <span>${escapeHtml(curriculum.grade)}</span>
              <span>${curriculum.units.length} وحدات</span>
            </div>
          </div>
          <span class="badge">${formatDate(curriculum.createdAt)}</span>
        </div>
        <p class="muted">${escapeHtml(curriculum.description)}</p>
        <p class="small"><strong>الوحدات:</strong> ${escapeHtml(curriculum.units.join(' • '))}</p>
        <div class="item-actions">
          <button class="btn-edit" onclick="editCurriculum('${curriculum.id}')">تعديل</button>
          <button class="btn-delete" onclick="deleteCurriculum('${curriculum.id}')">حذف</button>
        </div>
      </article>
    `)
    .join('');
}

function renderExerciseOptions() {
  if (!state.curricula.length) {
    el.exerciseCurriculum.innerHTML = '<option value="">أضف منهجًا أولًا</option>';
    el.exerciseUnit.innerHTML = '<option value="">أضف وحدة من المنهج أولًا</option>';
    return;
  }

  const currentValue = el.exerciseCurriculum.value;
  el.exerciseCurriculum.innerHTML = '<option value="">اختر المنهج</option>' + state.curricula
    .map(curriculum => `<option value="${curriculum.id}">${escapeHtml(curriculum.title)} - ${escapeHtml(curriculum.grade)}</option>`)
    .join('');

  if (state.curricula.some(item => item.id === currentValue)) {
    el.exerciseCurriculum.value = currentValue;
  }
  renderExerciseUnits();
}

function renderExerciseUnits() {
  const curriculum = state.curricula.find(item => item.id === el.exerciseCurriculum.value);
  if (!curriculum) {
    el.exerciseUnit.innerHTML = '<option value="">اختر المنهج أولًا</option>';
    return;
  }

  el.exerciseUnit.innerHTML = curriculum.units
    .map(unit => `<option value="${escapeHtml(unit)}">${escapeHtml(unit)}</option>`)
    .join('');
}

function renderExerciseOutput(exercise) {
  el.exerciseOutput.classList.remove('empty-state-inline');
  el.exerciseOutput.innerHTML = `
    <div class="exercise-sheet">
      <header>
        <h3>ورقة تدريبية: ${escapeHtml(exercise.curriculumTitle)}</h3>
        <div class="item-meta">
          <span>الوحدة: ${escapeHtml(exercise.unit)}</span>
          <span>النوع: ${exerciseTypeText(exercise.type)}</span>
          <span>المستوى: ${escapeHtml(exercise.difficulty)}</span>
          <span>عدد الأسئلة: ${exercise.count}</span>
        </div>
      </header>
      ${exercise.questions.map((question, index) => `
        <article class="question-card">
          <h4>السؤال ${index + 1}</h4>
          <p>${escapeHtml(question.prompt)}</p>
          ${renderQuestionBody(question)}
        </article>
      `).join('')}
    </div>
  `;
}

function renderReports() {
  const top = [...state.students].sort((a, b) => b.score - a.score).slice(0, 5);
  const followUp = [...state.students].filter(student => student.score < 70 || student.level === 'يحتاج متابعة').slice(0, 5);

  renderReportList(top, el.topStudents, 'لا توجد بيانات كافية', 'متميز');
  renderReportList(followUp, el.followUpStudents, 'لا يوجد طلاب يحتاجون متابعة حاليًا', 'متابعة');
}

function renderReportList(list, container, emptyText, label) {
  if (!list.length) {
    container.innerHTML = `<div class="empty-state-inline">${emptyText}</div>`;
    return;
  }

  container.innerHTML = list.map(item => `
    <article class="item-card">
      <h4>${escapeHtml(item.name)}</h4>
      <div class="item-meta">
        <span>${escapeHtml(item.grade)}</span>
        <span>${item.score}%</span>
        <span>${label}</span>
      </div>
      <p class="muted small">${escapeHtml(item.notes || 'بدون ملاحظات')}</p>
    </article>
  `).join('');
}

function editStudent(id) {
  const student = state.students.find(item => item.id === id);
  if (!student) return;

  setActiveSection('students');
  el.studentId.value = student.id;
  el.studentName.value = student.name;
  el.studentGrade.value = student.grade;
  el.studentLevel.value = student.level;
  el.studentScore.value = student.score;
  el.studentNotes.value = student.notes;
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function deleteStudent(id) {
  if (!confirm('هل أنت متأكد من حذف هذا الطالب؟')) return;
  state.students = state.students.filter(item => item.id !== id);
  saveState();
  renderAll();
  showToast('تم حذف الطالب');
}

function editCurriculum(id) {
  const curriculum = state.curricula.find(item => item.id === id);
  if (!curriculum) return;

  setActiveSection('curricula');
  el.curriculumId.value = curriculum.id;
  el.curriculumTitle.value = curriculum.title;
  el.curriculumGrade.value = curriculum.grade;
  el.curriculumDescription.value = curriculum.description;
  el.curriculumUnits.value = curriculum.units.join('\n');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function deleteCurriculum(id) {
  if (!confirm('هل أنت متأكد من حذف هذا المنهج؟')) return;
  state.curricula = state.curricula.filter(item => item.id !== id);
  saveState();
  renderAll();
  showToast('تم حذف المنهج');
}

function resetStudentForm() {
  el.studentForm.reset();
  el.studentId.value = '';
}

function resetCurriculumForm() {
  el.curriculumForm.reset();
  el.curriculumId.value = '';
}

function clearExerciseOutput() {
  el.exerciseOutput.className = 'exercise-output empty-state-inline';
  el.exerciseOutput.innerHTML = 'قم باختيار المنهج والوحدة ثم اضغط توليد التمرين';
}

function seedDemoData() {
  state.students = [
    {
      id: generateId('stu'),
      name: 'أحمد محمد',
      grade: 'الأول المتوسط',
      level: 'ممتاز',
      score: 96,
      notes: 'متفوق في القراءة والمحادثة',
      createdAt: new Date().toISOString()
    },
    {
      id: generateId('stu'),
      name: 'عبدالله سالم',
      grade: 'الثالث المتوسط',
      level: 'جيد جدًا',
      score: 84,
      notes: 'يحتاج دعم بسيط في القواعد',
      createdAt: new Date().toISOString()
    },
    {
      id: generateId('stu'),
      name: 'فيصل خالد',
      grade: 'الأول الثانوي',
      level: 'يحتاج متابعة',
      score: 62,
      notes: 'ضعيف في المفردات ويحتاج واجبات إضافية',
      createdAt: new Date().toISOString()
    }
  ];

  state.curricula = [
    {
      id: generateId('cur'),
      title: 'English Grammar Basics',
      grade: 'الأول المتوسط',
      description: 'منهج تأسيسي يركز على أساسيات القواعد والمفردات والجمل البسيطة.',
      units: ['Present Simple', 'Pronouns', 'Daily Routine', 'Classroom Vocabulary'],
      createdAt: new Date().toISOString()
    },
    {
      id: generateId('cur'),
      title: 'Reading and Writing Skills',
      grade: 'الأول الثانوي',
      description: 'منهج يطور مهارات القراءة والفهم والكتابة المنظمة.',
      units: ['Reading for Details', 'Paragraph Writing', 'Connectors', 'Past Events'],
      createdAt: new Date().toISOString()
    }
  ];

  state.generatedExercises = [];
  saveState();
  renderAll();
  showToast('تمت إضافة بيانات تجريبية');
}

function exportData() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'nawaf-platform-backup.json';
  link.click();
  URL.revokeObjectURL(url);
  showToast('تم تصدير البيانات');
}

function importData(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const imported = JSON.parse(e.target.result);
      if (!imported.students || !imported.curricula || !imported.generatedExercises) {
        throw new Error('Invalid format');
      }
      state.students = imported.students;
      state.curricula = imported.curricula;
      state.generatedExercises = imported.generatedExercises;
      saveState();
      renderAll();
      showToast('تم استيراد البيانات بنجاح');
    } catch {
      showToast('ملف الاستيراد غير صالح');
    }
  };
  reader.readAsText(file);
  event.target.value = '';
}

function generateQuestions({ curriculum, unit, type, difficulty, count }) {
  const templates = {
    multiple: () => ({
      prompt: `اختر الإجابة الصحيحة المتعلقة بدرس "${unit}" في منهج ${curriculum.title}.`,
      options: buildOptions(unit, difficulty),
      answer: 'الخيار الأول'
    }),
    truefalse: () => ({
      prompt: `صح أم خطأ: العبارة التالية مرتبطة بمفهوم "${unit}" وتناسب مستوى ${difficulty}.`,
      options: ['صح', 'خطأ'],
      answer: 'صح'
    }),
    fill: () => ({
      prompt: `أكمل الفراغ بكلمة مناسبة من درس "${unit}" في منهج ${curriculum.title}.`,
      options: [],
      answer: buildKeyword(unit)
    })
  };

  const questionTypes = type === 'mix' ? ['multiple', 'truefalse', 'fill'] : [type];
  return Array.from({ length: count }, (_, index) => {
    const currentType = questionTypes[index % questionTypes.length];
    const question = templates[currentType]();
    return {
      type: currentType,
      prompt: question.prompt,
      options: question.options,
      answer: question.answer
    };
  });
}

function buildOptions(unit, difficulty) {
  return [
    `${unit} - ${difficulty}`,
    `قاعدة غير مناسبة لـ ${unit}`,
    `مثال مختلف عن ${unit}`,
    `مفردة عامة`
  ];
}

function buildKeyword(unit) {
  const firstWord = unit.split(' ')[0];
  return firstWord || 'Answer';
}

function renderQuestionBody(question) {
  if (question.type === 'fill') {
    return `<p class="muted small">الإجابة النموذجية: ${escapeHtml(question.answer)}</p>`;
  }
  return `
    <ul>
      ${question.options.map(option => `<li>${escapeHtml(option)}</li>`).join('')}
    </ul>
    <p class="muted small">الإجابة النموذجية: ${escapeHtml(question.answer)}</p>
  `;
}

function exerciseTypeText(type) {
  return {
    multiple: 'اختيار من متعدد',
    truefalse: 'صح / خطأ',
    fill: 'أكمل الفراغ',
    mix: 'مختلط'
  }[type] || type;
}

function calculateAverageScore() {
  if (!state.students.length) return 0;
  const sum = state.students.reduce((acc, student) => acc + Number(student.score || 0), 0);
  return Math.round(sum / state.students.length);
}

function renderSimpleLatest(items, container, renderer, emptyText) {
  if (!items.length) {
    container.innerHTML = emptyText;
    return;
  }
  container.innerHTML = items.slice(0, 3).map(renderer).join('');
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { students: [], curricula: [], generatedExercises: [] };
    const parsed = JSON.parse(raw);
    return {
      students: Array.isArray(parsed.students) ? parsed.students : [],
      curricula: Array.isArray(parsed.curricula) ? parsed.curricula : [],
      generatedExercises: Array.isArray(parsed.generatedExercises) ? parsed.generatedExercises : []
    };
  } catch {
    return { students: [], curricula: [], generatedExercises: [] };
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function upsertItem(collection, item) {
  const index = collection.findIndex(entry => entry.id === item.id);
  if (index >= 0) collection[index] = item;
  else collection.unshift(item);
}

function getExistingDate(collection, id) {
  return collection.find(item => item.id === id)?.createdAt || new Date().toISOString();
}

function generateId(prefix) {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}-${Date.now().toString(36)}`;
}

function formatDate(date) {
  return new Date(date).toLocaleDateString('ar-SA');
}

function showToast(message) {
  el.toast.textContent = message;
  el.toast.classList.add('show');
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => el.toast.classList.remove('show'), 2200);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

window.editStudent = editStudent;
window.deleteStudent = deleteStudent;
window.editCurriculum = editCurriculum;
window.deleteCurriculum = deleteCurriculum;
