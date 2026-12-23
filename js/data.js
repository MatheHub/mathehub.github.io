/* Dati statici: catalogo dei corsi del Bachelor in matematica (regolamento 2024),
   dettagli dei corsi del semestre attuale e link utili.
   Questo file è separato dal codice: per un nuovo semestre basta aggiornarlo. */
window.HUB = window.HUB || {};

HUB.CATEGORIES = [
  { id: 'basic',   min: 51 },
  { id: 'comp2',   min: 47 },
  { id: 'comp3',   min: 4 },
  { id: 'supp',    min: 11, minCourses: 2 },
  { id: 'compEl',  min: 11, minCourses: 2 },
  { id: 'corePure', min: 7 },
  { id: 'coreApp', min: 7 },
  { id: 'elective', min: 0 },
  { id: 'seminar', min: 2 },
  { id: 'paper',   min: 0 },
];
// Righe di riepilogo combinate (come nel foglio "Summary")
HUB.COMBINED = [
  { id: 'coreTotal', min: 21, of: ['corePure', 'coreApp'] },
  { id: 'coreElect', min: 30, of: ['corePure', 'coreApp', 'elective'] },
  { id: 'semPaper',  min: 4,  of: ['seminar', 'paper'] },
];
HUB.SIP_MIN = 6;
HUB.TOTAL_MIN = 180;

// [id, titolo, ECTS, categoria, semestre consigliato (1–6), nota]
HUB.PLAN = [
  ['ana1', 'Analysis I: eine Variable', 10, 'basic', 1, 'Basisprüfung block 1'],
  ['phys1', 'Physik I', 7, 'basic', 1, 'Basisprüfung block 1'],
  ['info', 'Informatik', 5, 'basic', 1, 'Basisprüfung block 1'],
  ['la1', 'Lineare Algebra I', 7, 'basic', 1, 'Basisprüfung block 2'],
  ['la2', 'Lineare Algebra II', 7, 'basic', 2, 'Basisprüfung block 2'],
  ['ana2', 'Analysis II: mehrere Variablen', 10, 'basic', 2, 'Basisprüfung block 2'],
  ['gs', 'Grundstrukturen', 5, 'basic', 2, 'Basisprüfung block 2'],
  ['phys2', 'Physik II', 7, 'supp', 2, ''],
  ['dna', 'Datenstrukturen & Algorithmen', 8, 'supp', 2, ''],
  ['complex', 'Funktionentheorie (Complex Analysis)', 6, 'comp2', 3, 'Exam block 1'],
  ['alg1', 'Algebra I', 7, 'comp2', 3, 'Exam block 1'],
  ['num1', 'Numerical Analysis I', 7, 'comp2', 3, 'Exam block 1'],
  ['ana3', 'Analysis III (Measure Theory)', 6, 'comp2', 3, 'Exam block 2'],
  ['theoinf', 'Theoretische Informatik', 7, 'supp', 3, ''],
  ['phys3', 'Physik III', 7, 'supp', 3, ''],
  ['mech', 'Allgemeine Mechanik', 7, 'supp', 3, ''],
  ['sst1', 'Signal- und Systemtheorie I', 4, 'supp', 5, ''],
  ['ana4', 'Analysis IV (Fourier Theory and Hilbert Spaces)', 6, 'comp2', 4, 'Exam block 2'],
  ['topo', 'Topologie', 7, 'comp2', 4, 'Exam block 2'],
  ['ws', 'Wahrscheinlichkeit und Statistik', 8, 'comp2', 4, 'Exam block 2'],
  ['alg2', 'Algebra II', 6, 'compEl', 4, ''],
  ['num2', 'Numerical Analysis II', 6, 'compEl', 4, ''],
  ['geo', 'Geometrie', 6, 'compEl', 4, ''],
  ['igt', 'Introduction to Graph Theory', 5, 'compEl', 4, ''],
  ['msnl', 'Mathematics of Signals, Networks, and Learning', 6, 'compEl', 4, ''],
  ['mmp2', 'Mathematische Methoden der Physik II', 6, 'compEl', 4, ''],
  ['dset', 'Dynamical Systems and Ergodic Theory', 5, 'compEl', 4, ''],
  ['mwrit', 'Mathematical Writing', 4, 'comp3', 6, ''],
  ['fa1', 'Functional Analysis I', 9, 'corePure', 5, ''],
  ['at1', 'Algebraic Topology I', 7, 'corePure', 5, ''],
  ['comalg', 'Commutative Algebra', 9, 'corePure', 5, ''],
  ['nt1', 'Number Theory I', 7, 'corePure', 5, ''],
  ['dg1', 'Differential Geometry I', 9, 'corePure', 5, ''],
  ['lie', 'Introduction to Lie Groups', 7, 'corePure', 5, ''],
  ['prob', 'Probability Theory', 9, 'coreApp', 5, ''],
  ['apc', 'Algorithms, Probability, and Computing', 8, 'coreApp', 5, ''],
  ['fms', 'Fundamentals of Mathematical Statistics', 9, 'coreApp', 5, ''],
  ['numpde', 'Numerical Methods for Elliptic and Parabolic PDEs', 9, 'coreApp', 5, ''],
  ['lco', 'Linear & Combinatorial Optimization', 10, 'coreApp', 5, ''],
  ['statmod', 'Statistical Modelling', 7, 'coreApp', 5, ''],
  ['mathfin', 'Mathematical Finance', 10, 'coreApp', 5, ''],
  ['mds', 'Mathematics of Data Science', 8, 'coreApp', 5, ''],
  ['mengen', 'Axiomatische Mengenlehre', 7, 'elective', 5, ''],
  ['rep', 'Representation Theory', 5, 'elective', 5, ''],
  ['advalg', 'Advanced Algorithms', 9, 'elective', 5, ''],
  ['bayes', 'Bayesian Statistics', 4, 'elective', 5, ''],
  ['gr', 'General Relativity', 10, 'elective', 5, ''],
  ['sgt', 'Structural Graph Theory', 5, 'elective', 5, ''],
  ['komb2', 'Kombinatorik II', 4, 'elective', 5, ''],
  ['mff', 'Mathematical Foundations for Finance', 4, 'elective', 5, ''],
  ['mlfi', 'Machine Learning in Finance and Insurance', 5, 'elective', 5, ''],
  ['arm', 'Applied Risk Management', 3, 'elective', 5, ''],
  ['lim', 'Life Insurance Mathematics', 4, 'elective', 5, ''],
  ['nonlife', 'Non-Life Insurance: Mathematics and Statistics', 8, 'elective', 5, ''],
  ['mmli', 'Mathematical Modelling in Life Insurance', 4, 'elective', 5, ''],
  ['rml', 'Responsible Machine Learning with Insurance Applications', 4, 'elective', 5, ''],
  ['fa2', 'Functional Analysis II', 9, 'corePure', 6, ''],
  ['at2', 'Algebraic Topology II', 7, 'corePure', 6, ''],
  ['nt2', 'Number Theory II', 7, 'corePure', 6, ''],
  ['dg2', 'Differential Geometry II', 9, 'corePure', 6, ''],
  ['alggeo', 'Algebraic Geometry', 9, 'corePure', 6, ''],
  ['symsp', 'Symmetric Spaces', 7, 'corePure', 6, ''],
  ['bm', 'Brownian Motion and Stochastic Calculus', 9, 'coreApp', 6, ''],
  ['gt', 'Graph Theory', 9, 'coreApp', 6, ''],
  ['dopt', 'Discrete Optimization', 9, 'coreApp', 6, ''],
  ['cstat', 'Computational Statistics', 8, 'coreApp', 6, ''],
  ['numhyp', 'Numerical Methods for Hyperbolic PDEs', 10, 'coreApp', 6, ''],
  ['asp', 'Applied Stochastic Processes', 7, 'coreApp', 6, ''],
  ['convex', 'Convex Optimization', 5, 'elective', 6, ''],
  ['nio', 'Network & Integer Optimization', 5, 'elective', 6, ''],
  ['crypto', 'Cryptographic Protocols', 6, 'elective', 6, ''],
  ['qrm', 'Quantitative Risk Management', 4, 'elective', 6, ''],
  ['fluid', 'Mathematical Theory in Fluid Mechanics', 4, 'elective', 6, ''],
  ['hdstat', 'High-Dimensional Statistics', 4, 'elective', 6, ''],
  ['imf', 'Introduction to Mathematical Finance', 9, 'elective', 6, ''],
  ['addcomb', 'Additive Combinatorics and Applications', 7, 'elective', 6, ''],
  ['komb1', 'Kombinatorik I', 4, 'elective', 6, ''],
  ['mntf', 'Mathematics for New Technologies in Finance', 4, 'elective', 6, ''],
  ['mlfcs', 'Machine Learning for Finance and Complex Systems', 5, 'elective', 6, ''],
  ['stlim', 'Selected Topics in Life Insurance Mathematics', 4, 'elective', 6, ''],
  ['slrm', 'Stochastic Loss Reserving Methods', 4, 'elective', 6, ''],
  ['emcav', 'Economic and Market-Consistent Actuarial Valuation', 5, 'elective', 6, ''],
  ['reins', 'Reinsurance Analytics', 4, 'elective', 6, ''],
  ['seminar', 'Seminar', 4, 'seminar', 6, ''],
  ['sempaper', 'Semester paper (Semesterarbeit)', 4, 'paper', 6, ''],
].map(([id, title, ects, cat, sem, note]) => ({ id, title, ects, cat, sem, note }));

/* Dettagli verificati sul VVZ per HS26 (semkez 2026W). */
HUB.DETAILS = {
  '2026W': {
    ana3: { number: '401-2283-00L', vvzId: 204447, lecturers: 'F. Da Lio', block: 2,
      site: 'https://metaphor.ethz.ch/x/2026/hs/401-2283-00L',
      moodle: 'https://moodle-app2.let.ethz.ch/course/view.php?id=29060',
      schedule: [['wed', '14:15', '15:00', 'HG E 5'], ['fri', '10:15', '12:00', 'HG G 3']] },
    complex: { number: '401-2303-00L', vvzId: 203391, lecturers: 'Ö. Imamoglu', block: 1,
      site: 'https://metaphor.ethz.ch/x/2026/hs/401-2303-00L/', submit: 'https://sam-up.math.ethz.ch',
      schedule: [['tue', '10:15', '11:00', 'HG F 7'], ['wed', '08:15', '10:00', 'HG E 7']] },
    alg1: { number: '401-2003-00L', vvzId: 203291, lecturers: 'R. Pandharipande', block: 1,
      site: 'https://metaphor.ethz.ch/x/2026/hs/401-2003-00L', submit: 'https://sam-up.math.ethz.ch',
      schedule: [['tue', '12:15', '14:00', 'HG G 5'], ['wed', '15:15', '16:00', 'HG G 5']] },
    num1: { number: '401-2653-21L', vvzId: 204716, lecturers: 'C. Schwab', block: 1,
      moodle: 'https://moodle-app2.let.ethz.ch/course/view.php?id=28996',
      schedule: [['mon', '14:15', '16:00', 'HG E 1.1'], ['wed', '10:15', '11:00', 'HG E 1.1']] },
    theoinf: { number: '252-0057-00L', vvzId: 204552, lecturers: 'D. Komm, H.-J. Böckenhauer',
      site: 'https://courses.csedu.inf.ethz.ch/theoinf-2026/' },
  },
};

HUB.LINKS = [
  { id: 'mystudies', url: 'https://www.lehrbetrieb.ethz.ch/myStudies/', group: 'study' },
  { id: 'moodle', url: 'https://moodle-app2.let.ethz.ch/', group: 'study' },
  { id: 'vvz', url: 'https://www.vvz.ethz.ch/', group: 'study' },
  { id: 'samup', url: 'https://sam-up.math.ethz.ch', group: 'study' },
  { id: 'video', url: 'https://video.ethz.ch/lectures.html', group: 'study' },
  { id: 'polybox', url: 'https://polybox.ethz.ch', group: 'study' },
  { id: 'calendar', url: 'https://ethz.ch/staffnet/en/news-and-events/academic-calendar.html', group: 'study' },
  { id: 'library', url: 'https://library.ethz.ch', group: 'campus' },
  { id: 'vmp', url: 'https://vmp.ethz.ch', group: 'campus' },
  { id: 'itshop', url: 'https://itshop.ethz.ch', group: 'campus' },
  { id: 'eth', url: 'https://ethz.ch', group: 'campus' },
  { id: 'dmath', url: 'https://math.ethz.ch', group: 'campus' },
];

/* Semestre attuale in base alla data: da agosto a gennaio è HS, da febbraio a luglio FS. */
HUB.currentTerm = function (d = new Date()) {
  const m = d.getMonth() + 1, y = d.getFullYear();
  if (m >= 8) return { kind: 'HS', year: y, semkez: y + 'W' };
  if (m === 1) return { kind: 'HS', year: y - 1, semkez: (y - 1) + 'W' };
  return { kind: 'FS', year: y, semkez: y + 'S' };
};

/* Date ufficiali ETH (Academic Calendar, «Dates and Deadlines for Students»).
   kind: semester | exam | enrol | holiday. Titoli tradotti in i18n.js (adm.<id>). */
HUB.ADMIN_SOURCE = 'https://ethz.ch/staffnet/en/news-and-events/academic-calendar/semesterdaten.html';
HUB.ADMIN = [
  { id: 'hsEnd', date: '2026-12-18', kind: 'semester' },
  { id: 'sessDereg', date: '2027-01-17', kind: 'exam', important: true },
  { id: 'sessLateReg', date: '2027-01-17', kind: 'exam' },
  { id: 'eosEnd', date: '2027-01-22', kind: 'exam' },
  { id: 'session', date: '2027-01-25', end: '2027-02-19', kind: 'exam', important: true },
  { id: 'retakeReg', date: '2027-02-01', end: '2027-02-14', kind: 'exam' },
  { id: 'fsStart', date: '2027-02-22', kind: 'semester', important: true },
  { id: 'semEnrol', date: '2027-03-07', kind: 'enrol', important: true },
  { id: 'examReg', date: '2027-03-08', end: '2027-03-21', kind: 'exam', important: true },
  { id: 'courseReg', date: '2027-03-21', kind: 'enrol', important: true },
  { id: 'enrolChange', date: '2027-03-21', kind: 'enrol' },
  { id: 'easter', date: '2027-03-26', end: '2027-04-04', kind: 'holiday' },
  { id: 'sechse', date: '2027-04-19', kind: 'holiday' },
  { id: 'ascension', date: '2027-05-06', kind: 'holiday' },
  { id: 'whit', date: '2027-05-17', kind: 'holiday' },
  { id: 'eosDereg', date: '2027-05-23', kind: 'exam' },
  { id: 'eosPeriod', date: '2027-05-24', end: '2027-06-18', kind: 'exam' },
  { id: 'fsEnd', date: '2027-06-04', kind: 'semester' },
  { id: 'sessDereg2', date: '2027-08-01', kind: 'exam', important: true },
  { id: 'session2', date: '2027-08-09', end: '2027-09-03', kind: 'exam', important: true },
];

/* Regole del bonus per semestre, lette dai siti dei corsi e dal VVZ (12.12.2026).
   source: 'series' (punti delle serie), 'quiz' (quiz / esercizi bonus) o 'both' (le due cose sommate)
   type:   linear    → bonus = min(rate × punti, cap)
           threshold → con almeno `need` punti: +value
           prop      → +value con `need` punti, in proporzione se sono meno
           percent   → serve il pct% dei punti (ammissione, nessun bonus sul voto se value è vuoto)
   best:   se c'è, contano solo i `best` risultati migliori (es. i 5 quiz migliori)
           unknown   → regola non pubblica
   quiz:   numero di quiz da creare e punti per quiz; seriesMax: punti massimi per serie. */
HUB.BONUS = {
  '2026W': {
    ana3: { source: 'quiz', type: 'linear', rate: 0.0125, cap: 0.125, quiz: 13, quizMax: 1, note: 'bn.ana3' },
    complex: { source: 'series', type: 'threshold', need: 8, value: 0.25, seriesMax: 2, note: 'bn.complex' },
    alg1: { source: 'quiz', type: 'prop', need: 10, value: 0.25, quiz: 13, quizMax: 1, note: 'bn.alg1' },
    theoinf: { source: 'both', type: 'percent', pct: 50, note: 'bn.theoinf' },
    num1: { source: 'series', type: 'unknown', cap: 0.25, note: 'bn.num1' },
  },
  // FS27, dal VVZ (13.12.2026): da ricontrollare sui siti dei corsi quando escono a febbraio.
  '2027S': {
    ana4: { source: 'quiz', type: 'linear', rate: 0.0125, cap: 0.125, quiz: 13, quizMax: 1, note: 'bn.ana4' },
    topo: { source: 'quiz', type: 'prop', need: 5, value: 0.25, best: 5, quiz: 7, quizMax: 1, note: 'bn.topo' },
    num2: { source: 'quiz', type: 'threshold', need: 80, value: 0.25, quiz: 2, quizMax: 60, note: 'bn.num2' },
    msnl: { source: 'series', type: 'unknown', cap: 0.25, note: 'bn.msnl' },
  },
};

/* Server delle notifiche push (cartella server/, su Cloudflare Workers).
   Vuoti finché il server non è pubblicato: l'app mostra «in arrivo». */
window.HUB.PUSH_URL = 'https://mathe-hub-push.wsdvvkfjjs.workers.dev';
window.HUB.PUSH_KEY = 'BE-AnVVfPQiGZS3c_ALRFms7Ubf-AVyCDHnrqNOlvTwrwPBxjrRs43QeEiczxpNTPxxi9yg4y0dg85gZbvgCK98';

/* Biblioteche ETH per la pagina «Orientamento» (siti ufficiali, 14.12.2026).
   h: [primo giorno, ultimo giorno (1 = lunedì … 7 = domenica), apre, chiude]. Orari normali, senza festivi.
   Nomi e note tradotti in i18n9.js (lib.<id>, lib.<id>.d). */
HUB.LIBS = [
  { id: 'main', room: 'HG H 30.1', h: [[1, 5, '08:00', '22:00'], [6, 7, '09:00', '17:00']], url: 'https://library.ethz.ch/en/about-us-and-locations/locations-and-opening-hours/reading-room.html' },
  { id: 'math', room: 'HG G 7', h: [[1, 5, '08:00', '20:00']], url: 'https://math.ethz.ch/library.html' },
  { id: 'phys', room: 'HIT E 12', h: [[1, 5, '09:00', '19:00']], url: 'https://www.phys.ethz.ch/services/physics-library.html' },
  { id: 'infk', room: 'CAB G 41', h: [[1, 5, '08:00', '19:00']], url: 'https://ethz.ch/content/specialinterest/infk/computer-science-library/en.html' },
  { id: 'green', room: 'CHN H 43', h: [[1, 5, '07:00', '21:00']], url: 'https://library.ethz.ch/en/about-us-and-locations/locations-and-opening-hours/green-library.html' },
  { id: 'gess', room: 'IFW B 35', h: [[1, 5, '07:00', '20:30']], url: 'https://library.ethz.ch/en/about-us-and-locations/locations-and-opening-hours/gess-library.html' },
  { id: 'bau', room: 'HIL E 2', h: [[1, 5, '08:00', '21:00']], url: 'https://library.ethz.ch/en/about-us-and-locations/locations-and-opening-hours/architecture-and-civil-engineering-library.html' },
];
HUB.LIB_HOURS = 'https://library.ethz.ch/en/about-us-and-locations/locations-and-opening-hours/special-opening-hours.html';

/* Periodo delle lezioni per semestre (per mostrare le lezioni nel calendario). */
// Corsi annuali con un esame unico dopo la seconda parte (sessione estiva): parte autunnale → parte primaverile.
HUB.JOINT = { ana3: 'ana4', la1: 'la2' };
HUB.LECTURES = { '2026W': ['2026-09-14', '2026-12-18'], '2027S': ['2027-02-22', '2027-06-04'] };
