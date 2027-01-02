/* Teacher Connect: the Home, Lessons, To do and Students screens.
   app.js starts this with TC_SCHOOL.start(app). Every answer comes through app.call(name, values, ok, fail),
   so these screens do not know or care where the data is kept.
   A = the school day, AB = teachers' absences for substitution, FW = absence follow-up, W = Monitoring and Evaluation, EV = school calendar, TT = my week. */
window.TC_SCHOOL = (function () {
"use strict";
var app = null, el = null;
var A = null, W = null, FW = null, EV = null, TT = null, AB = null, err = {}, at0 = 0, busy = false, view = 'teacher';
var S = { tab: 'home', p: null, moved: 0, le: '', ls: '', op: '', pop: null, f: '', sf: '', cell: null, al: {}, done: [], chg: '' };
var RS = {};                       // the class lists opened today, with taps that are not saved yet
var P = null, F = {}, seq = 0;     // the open form
var from_ = null;                  // the list to go back to when a form closes
var STAT = { P: 'Present', L: 'Late', E: 'Excused', A: 'Absent' };
var ico = function (p, w) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (w || 2) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; };
var IC = {
  away: ico('<circle cx="9" cy="8" r="3.500"/><path d="M2.500 20a6.500 6.500 0 0 1 13 0M17 8l4 4M21 8l-4 4"/>'),
  find: ico('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>'), x: ico('<path d="M6 6l12 12M18 6L6 18"/>', 2.3),
  house: ico('<path d="M4 11l8-7 8 7v8a1.500 1.500 0 0 1-1.500 1.500h-13A1.500 1.500 0 0 1 4 19zM10 20.500v-6h4v6"/>'),
  phone: ico('<path d="M6.500 3.500h3l1.500 4-2 1.500a12 12 0 0 0 6 6l1.500-2 4 1.500v3a2 2 0 0 1-2.200 2A17 17 0 0 1 4.500 5.700a2 2 0 0 1 2-2.200z"/>'),
  eye: ico('<path d="M2 12s3.600-7 10-7 10 7 10 7-3.600 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
  people: ico('<circle cx="9" cy="8" r="3.500"/><path d="M2.500 20a6.500 6.500 0 0 1 13 0M16 4.800a3.500 3.500 0 0 1 0 6.400M18 14.300a6.500 6.500 0 0 1 3.500 5.700"/>'),
  file: ico('<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>'),
  cal: ico('<rect x="3" y="4" width="18" height="17" rx="3"/><path d="M8 2v4M16 2v4M3 10h18"/><path d="m9 15 2 2 4-4"/>')
};
var MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], DAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function $(id) { return document.getElementById(id); }
function esc(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function pl(n, a, b) { return n + ' ' + (n === 1 ? a : b); }
function mins(t) { t = String(t).split(':'); return +t[0] * 60 + +t[1]; }
function dt(s) { s = String(s).slice(0, 10).split('-'); return new Date(+s[0], s[1] - 1, +s[2]); }
function longDay(s) { var d = dt(s); return DAY[d.getDay()] + ' ' + d.getDate() + ' ' + MON[d.getMonth()]; }
function shortDay(s) { var d = dt(s); return DAY[d.getDay()].slice(0, 3) + ' ' + d.getDate() + ' ' + MON[d.getMonth()].slice(0, 3); }
function daysTo(s) { return Math.round((dt(s) - dt(A.date)) / 864e5); }
function first(n) { return String(n || '').trim().split(/\s+/)[0]; }
function nm(e) { return A.names[e] || String(e || '').split('@')[0]; }
function cls(c) { return String(c).split(';').map(function (x) { return x.trim(); }).filter(String); }
/** MOHAMED ALI -> Mohamed Ali. A name that is already in small letters stays as it is. */
function nice(n) { n = String(n || '').trim(); return /[a-z]/.test(n) ? n : n.toLowerCase().replace(/(^|[\s.\-'(])([a-z])/g, function (m, a, b) { return a + b.toUpperCase(); }); }
/** The subject's full name when TeacherConnect has one for the short name in the timetable. */
function sj(s) { return A.subjects && A.subjects[String(s || '').trim().toLowerCase()] || s || ''; }
function cname(c) { return cls(c).join(', ').replace(/_/g, ' '); }
function gradeOf(c) { var k = classOf(c), m = String(c).match(/^\d+/); return m ? m[0] : k ? k.g : ''; }
function classOf(c) { return A.classes.filter(function (x) { return x.id === c; })[0]; }
function sum(a, k) { return a.reduce(function (n, x) { return n + (x[k] || 0); }, 0); }
function per(p) { return A.periods.filter(function (x) { return x.p === +p; })[0] || { p: p, from: '', to: '' }; }
function reg() { return (A.periods.filter(function (p) { return p.reg; })[0] || { p: 0 }).p; }
function pn(p) { return +p === reg() ? 'Register' : 'Period ' + p; }
/** Minutes since midnight by the school's clock, not the device's. */
function now() { return mins(A.now) + Math.floor((Date.now() - at0) / 60000); }
function hm(m) { return ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + m % 60).slice(-2); }
function cur() { var n = now(), r = A.periods.filter(function (x) { return mins(x.from) <= n && n < mins(x.to); })[0]; return r ? r.p : null; }
function started(p) { return mins(per(p).from) <= now(); }
function ended(p) { return mins(per(p).to) <= now(); }
/** The periods that have a lesson or a duty today. */
function slots() { var d = (W && W.sup || []).concat(W && W.duties || []); return A.periods.filter(function (p) { return A.lessons.some(function (l) { return l.p === p.p; }) || d.some(function (x) { return x.p === p.p; }); }); }
function showP() { var s = slots(), c = cur(), n = now(); if (c !== null && s.some(function (x) { return x.p === c; })) return c; var x = s.filter(function (y) { return mins(y.from) > n; })[0] || s[s.length - 1]; return x ? x.p : null; }
var tmr; function toast(m, bad) { var t = $('toast'); t.textContent = m; t.className = bad ? 'toast r' : 'toast'; t.hidden = false; clearTimeout(tmr); tmr = setTimeout(function () { t.hidden = true; }, bad ? 7000 : 3200); }

/* ---------------------------------------------------------------- server */
/** For reading: tries again by itself when many people open the page at the same moment. */
function read(fn, args, ok, fail, n) {
  n = n || 0;
  run_(fn, args, ok, function (m) { if (n < 3 && !/not on|not registered|access|permission|not found|sign in|not there|does not exist/i.test(m)) setTimeout(function () { read(fn, args, ok, fail, n + 1); }, 900 * (n + 1) + Math.random() * 1500); else fail(m); });
}
function loadA(done) {
  read('getSchool', [], function (v) {
    if (!v) { err.A = 'No answer from Student Attendance.'; return render(); }
    if (A && A.date !== v.date) { RS = {}; S.done = []; S.le = ''; S.moved = 0; loadF(); loadW(); loadE(); loadB(); }
    v.students.forEach(function (s) { s.name = nice(s.name); }); v.home.forEach(function (h) { h.studentName = nice(h.studentName); });
    A = v; err.A = ''; at0 = Date.now(); pick(); render(); if (done) done();
  }, function (m) { err.A = m; render(); });
}
function loadF() { read('getFollow', [], function (v) { v.cases.forEach(function (c) { c.name = nice(c.name); }); FW = v; err.F = ''; render(); }, function (m) { err.F = m; render(); }); }
function loadW() { read('getWork', [], function (v) { W = v || { ok: false, message: 'No answer from Monitoring and Evaluation.' }; err.W = W.ok ? '' : W.message; pick(); render(); }, function (m) { err.W = m; W = W || { ok: false }; render(); }); }
function loadE() { read('getEvents', [], function (v) { EV = v; render(); }, function (m) { EV = { ok: false, message: m }; render(); }); }

function loadB() {
  read('getAbsence', [], function (v) {
    [v.mine, v.ask, v.cover, v.away].forEach(function (l) { l.forEach(function (x) { x.name = nice(x.name); x.dept = String(x.dept || '').replace(/_/g, ' '); (x.lessons || []).forEach(function (y) { y.sub = nice(y.sub); }); }); });
    v.work.forEach(function (x) { x['for'] = nice(x['for']); }); AB = v; render();
  }, function () { AB = null; render(); });
}

/* ---------------------------------------------------------------- what is mine */
function lk(l) { return l.p + '|' + l.c + '|' + l.s; }
function byKey(k) { return A.lessons.filter(function (l) { return lk(l) === k; })[0]; }
function mine() { var me = A.me.email; return A.lessons.filter(function (l) { return l.sub === me || (l.t.indexOf(me) >= 0 && !(l.of === me && (l.sub || l.gap))); }); }
function covered() { var me = A.me.email; return A.lessons.filter(function (l) { return l.sub && l.of === me && l.sub !== me; }); }
function duties() { return W && W.ok && !amAway() && W.duties || []; }
/** The signed-in teacher is absent today. */
function amAway() { var me = A && A.me.email; return !!AB && AB.away.some(function (x) { return x.email === me; }); }
function title(l) { return cname(l.c) + (l.p === reg() ? ' register' : l.s ? ' ' + sj(l.s) : ''); }
function inView(c) { return view === 'principal' || (view === 'lead' ? A.me.grades.indexOf(gradeOf(c)) >= 0 : A.me.classes.indexOf(c) >= 0); }
function classes() { return A.classes.filter(function (c) { return inView(c.id); }); }
function missing() { return A.noSchool || !started(reg()) ? [] : classes().filter(function (c) { return c.need && !c.reg; }); }
function classTeacher(c) { var out = []; A.lessons.forEach(function (x) { if (x.p === reg() && cls(x.c).indexOf(c) >= 0) (x.sub ? [x.sub] : x.t).forEach(function (e) { if (out.indexOf(e) < 0) out.push(e); }); }); return out; }
function absent() { return A.students.filter(function (s) { return s.s === 'Absent' && inView(s.c); }); }
function home() { return A.home.filter(function (h) { return h.mine || inView(h.classId.trim()); }); }
/** When this person can no longer email the parent: 15 minutes after the entry, for the teacher who made it and the grade's Leading Teachers. 0 = not theirs, or over. */
function mailEnd(h) { var t = at0 + (h.mailLeft || 0) * 60000; return h.mailLeft && !h.emailed && Date.now() < t ? t : 0; }
function homeCard(h) { var n = h.filter(mailEnd).length; return !h.length ? ['Nobody', 0] : n ? [(n === 1 ? '1 parent' : n + ' parents') + ' not emailed', 1] : h.every(function (x) { return x.emailed; }) ? [h.length === 1 ? 'Parent emailed' : 'Parents emailed', 0] : ['See the list', 0]; }
function cover() { return A.lessons.filter(function (l) { return (l.sub || l.gap) && cls(l.c).some(inView); }); }
function reminded(k) { return A.reminders.some(function (r) { return r[0] === k && r[1]; }); }
function remindedMe(k) { return A.reminders.some(function (r) { return r[0] === k && r[2]; }); }

/* ---------------------------------------------------------------- absence follow-up */
function lim() { var s = FW && FW.steps || { open: 2, lead: 4, principal: 6 }; return view === 'principal' ? s.principal : view === 'lead' ? s.lead : s.open; }
function cases() { return FW && FW.cases ? FW.cases.filter(function (c) { return inView(c.c) || (view === 'lead' && (A.me.grades.indexOf(c.grade) >= 0 || (c.mine && c.need))); }) : []; }
function longAbsent() { var n = lim(); return cases().filter(function (c) { return c.days >= n || (c.mine && (c.need || c.report)); }); }
function caseOf(sid) { return FW && FW.cases ? FW.cases.filter(function (c) { return c.sid === sid; })[0] : null; }
function lead4(g) { var c = FW && FW.cases.filter(function (x) { return x.grade === g && x.lead; })[0]; return c ? c.lead : ''; }
/** One student. pre: which list the row is in, so that a form opens in the right place. */
function absRow(c, pre) {
  var key = pre + c.id, P_ = view === 'principal', rem = c.reminded === A.date, b = '', red = c.need || (P_ && c.report);
  if (P_ && c.report) b = opb(key, 'Case report', 'report:' + c.id);
  else if (c.mine && c.need) b = opb(key, { call: 'Log a call', meeting: 'Plan meeting', visit: c.stage === 'ministry' ? 'Second visit' : 'Home visit', result: 'Write notes' }[c.need], c.need + ':' + c.id);
  else if (P_ && c.need) b = '<button type="button" class="ab' + (rem ? ' u' : '') + '" data-rf="' + c.id + '"' + (rem ? ' disabled' : '') + '>' + (rem ? 'Reminded' : 'Remind') + '</button>';
  else b = opb(key, 'See notes', 'notes:' + c.id);
  var st = !P_ && c.need && !c.mine ? 'With the Leading Teacher' : c.mine && c.need === 'call' ? 'Call the parent today' : P_ ? c.text : c.text.replace(/^Ministry report not sent\. /, '');
  return grp('<span class="n"><b>' + c.days + '</b><small>' + (c.days === 1 ? 'day' : 'days') + '</small></span><button type="button" class="tx" data-pop="case:' + c.id + '"><strong>' + esc(c.name) + ', ' + esc(cname(c.c)) + '</strong>' + (c.last ? '<span class="m">' + esc(c.last.length > 110 ? c.last.slice(0, 108) + '…' : c.last) + '</span>' : '') + '<span class="stt ' + (red ? '' : 'k') + '">' + esc(st) + '</span>' + (rem && c.mine ? '<span class="stt">The Principal reminded you today</span>' : '') + (c.pending ? '<span class="m">Register not marked yet today</span>' : '') + '</button>' + b, key);
}
function firstRow(s) { return grp('<span class="n f"><b>' + s.run + '</b><small>' + (s.run === 1 ? 'day' : 'days') + '</small></span><button type="button" class="tx" data-pop="student:' + esc(s.id) + '"><strong>' + esc(s.name) + ', ' + esc(cname(s.c)) + '</strong><span class="stt g">' + (s.run > 1 ? 'Since ' + shortDay(s.since) : 'First day') + '</span></button>'); }

/* ---------------------------------------------------------------- To do: only what is due today, came in today or is late */
function tasks() {
  var out = [], add = function (k, t, s, late, b, act) { out.push({ k: k, t: t, s: s, late: late, b: b, act: act }); }, day = A.date, paused = W && W.paused === 'between terms';
  if (!A.noSchool) mine().filter(function (l) { return !l.m && (l.p === reg() ? started(l.p) : ended(l.p)); }).forEach(function (l) {
    var rem = l.p === reg() && cls(l.c).some(function (c) { return remindedMe('reg:' + c); });
    add('mark' + lk(l), 'Mark ' + title(l), (l.p === reg() ? '' : pn(l.p) + ', ') + per(l.p).from, rem ? 'You were reminded' : 'Not marked', 'Mark', 'go:' + lk(l));
  });
  (FW && FW.cases || []).forEach(function (c) {
    if (c.mine && c.need === 'result') add('res' + c.id, c.name + ', ' + cname(c.c), c.text, '', 'Write notes', 'result:' + c.id);
  });
  var rep = view === 'principal' ? cases().filter(function (c) { return c.report; }) : [];
  if (rep.length === 1) add('rep' + rep[0].id, 'Case report, ' + rep[0].name + ', ' + cname(rep[0].c), 'To the Ministry, day ' + rep[0].days, 'Due today', 'Review', 'report:' + rep[0].id);
  else if (rep.length) add('reps', rep.length + ' case reports to the Ministry', 'Up to ' + Math.max.apply(null, rep.map(function (c) { return c.days; })) + ' days absent', 'Due today', 'Review', 'pop:reps');
  if (!A.noSchool) duties().filter(function (d) { return !d.done && started(d.p); }).forEach(function (d) { add('sup' + d.p, 'Premises supervision, ' + per(d.p).from, pn(d.p), ended(d.p) ? (remindedMe('sup:' + d.p) ? 'You were reminded' : 'Not logged') : '', 'Log', 'duty:' + d.p); });
  if (!W || !W.ok) return out;
  W.reports.forEach(function (r) { add('ack' + r.id, (r.kind === 'OBS' ? 'Lesson observation, ' : 'Notebook review, ') + (r.class_id + ' ' + sj(r.subject)).trim(), 'M&E' + (r.by ? ', by ' + r.by : ''), r.days > 1 ? 'Waiting ' + r.days + ' days' : '', 'Acknowledge', 'ack:' + r.kind + ':' + r.id); });
  if (!paused) (W.targets || []).filter(function (t) { return !t.plan && t.created && addDays(t.created, W.planDays || 0) <= day; }).forEach(function (t) { var d = addDays(t.created, W.planDays || 0); add('plan' + t.id, 'Support plan for ' + t.name, 'M&E, ' + t.c + ' ' + t.s, d < day ? 'Late, was due ' + shortDay(d) : 'Due today', 'Write', 'plan:' + t.id); });
  W.marks.filter(function (c) { return c.due && c.due <= day; }).forEach(function (c) { add('ca' + c.no, c.name + ' marks', 'M&E, ' + pl(c.left, 'student', 'students'), c.due < day ? 'Late, was due ' + shortDay(c.due) : 'Due today', 'Enter', 'ca:' + c.no); });
  if (W.week && !paused) {
    var due = W.week.report.due.slice(0, 10);
    if (W.week.report.status !== 'SUBMITTED' && due <= day) add('week', 'Weekly report', 'M&E', W.week.report.late ? 'Late, was due ' + shortDay(due) + ' at ' + W.week.report.due.slice(11) : 'Due today at ' + W.week.report.due.slice(11), 'Write', 'week');
    if (due <= day) W.week.tasks.filter(function (t) { return t.done < t.of && (t.period === 'WEEK' || t.status === 'behind' || t.status === 'due'); }).forEach(function (t) {
      var n = t.of - t.done, s = 'M&E, ' + t.done + ' of ' + t.of + ' done';
      if (t.key === 'LESSON_OBS') add('obs', 'Observe ' + pl(n, 'lesson', 'lessons'), s, 'Due today', 'Open', 'link:me');
      else if (t.key === 'NOTEBOOK') add('nb', 'Review ' + pl(n, 'notebook set', 'notebook sets'), s, 'Due today', 'Open', 'link:me');
      else if (t.key === 'DEPT_MEETING' || t.key === 'GRADE_MEETING') add(t.key, (t.key === 'DEPT_MEETING' ? 'Department' : 'Grade') + ' meeting', s, 'Due today', 'Log', 'mtg:' + (t.key === 'DEPT_MEETING' ? 'DEPT' : 'GRADE'));
    });
    if (W.week.reply) add('reply', 'The Principal replied to your weekly report', 'Week of ' + shortDay(W.week.reply.week) + '. Came in today', '', 'Read', 'wreport:' + W.week.reply.id);
  }
  if (W.school) W.school.reports.filter(function (r) { return r.support || r.at === day; }).forEach(function (r) { add('wr' + r.id, (r.support ? 'Support for ' : 'Weekly report, ') + r.name, 'M&E, weekly report. ' + (r.at === day ? 'Came in today' : r.at ? 'Came in on ' + shortDay(r.at) : ''), '', 'Reply', 'wreport:' + r.id); });
  return out.filter(function (x) { return !S.done.some(function (d) { return d.k === x.k; }); });
}
function addDays(s, n) { var d = dt(s); d.setDate(d.getDate() + +n); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
/** Keeps a finished item on the list for the rest of the visit. undo: the id of an entry that can be taken back today. */
function finish(words, undo) { var k = S.op.slice(0, 2) === 't:' ? S.op.slice(2) : '', t = k && tasks().filter(function (x) { return x.k === k; })[0]; if (t) S.done.push({ k: k, t: t.t, s: words, undo: undo || '' }); close_(); toast(words); }

/* ---------------------------------------------------------------- pieces */
function opb(key, label, act) { return '<button type="button" class="ab" data-op="' + esc(key) + '" data-act="' + esc(act) + '" aria-expanded="' + (S.op === key) + '">' + esc(label) + '</button>'; }
function grp(inner, key, c) { return '<div class="grp"><div class="rw ' + (c || '') + '">' + inner + '</div>' + (key && S.op === key ? '<div class="box" id="box"></div>' : '') + '</div>'; }
function tx(t, m, c) { return '<span class="tx"><strong>' + t + '</strong>' + (m ? '<span class="' + (c || 'm') + '">' + m + '</span>' : '') + '</span>'; }
function line(t, m, end, c) { return grp(tx(t, m, c) + (end || ''), '', 's'); }
function none(t) { return '<p class="m">' + t + '</p>'; }
function skel(n) { var h = ''; for (var i = 0; i < (n || 4); i++) h += '<div class="sk"></div>'; return '<div aria-label="Loading">' + h + '</div>'; }
function more(k, a, n, f) { var all = S.al[k]; return a.slice(0, all ? 999 : n).map(f).join('') + (a.length > n ? '<button type="button" class="lk" data-al="' + k + '">' + (all ? 'Show fewer' : 'Show ' + (a.length - n) + ' more') + '</button>' : ''); }

/* ---------------------------------------------------------------- cards on top */
function inSchool() { var a = classes().filter(function (c) { return c.reg; }), n = sum(a, 'n'), i = n - sum(a, 'ab') - sum(a, 'ex') - sum(a, 'home'); return { n: n, i: i, p: n ? Math.round(i / n * 100) : 0 }; }
function evList() { return EV && EV.ok ? EV.list : []; }

/* ---------------------------------------------------------------- the class list */
function rosterOf(l) {
  var k = lk(l), r = RS[k];
  if (r) return r;
  r = RS[k] = { load: 1, m: {}, err: '' };
  read('getRoster', [l.c, A.date, String(l.p), l.s], function (v) {
    r.load = 0;
    if (!v || !v.students) { r.err = 'The class list did not come back.'; return render(); }
    r.v = v; r.was = v.students.some(function (s) { return s.markedAt && !s.isLocked; });
    v.students.forEach(function (s) { r.m[s.studentId] = (s.status || 'Present').charAt(0); });
    render();
  }, function (m) { r.load = 0; r.err = m; render(); });
  return r;
}
function count(r) { var n = { P: 0, L: 0, E: 0, A: 0 }; Object.keys(r.m).forEach(function (k) { n[r.m[k]]++; }); return (n.P + n.L) + ' here' + (n.A ? ', ' + n.A + ' absent' : '') + (n.L ? ', ' + n.L + ' late' : '') + (n.E ? ', ' + n.E + ' excused' : ''); }
function submit() {
  var l = byKey(S.le), r = RS[S.le]; if (!l || !r || r.busy) return;
  r.busy = 1; r.bad = ''; render();
  var e = r.v.students.map(function (s) { var k = r.m[s.studentId]; return { studentId: s.studentId, status: STAT[k] || 'Present', note: s.isLocked || (s.status || 'Present').charAt(0) === k ? s.note || '' : '', subject: l.s || '' }; });
  run_('saveAttendance', [l.c, A.date, String(l.p), e], function (v) {
    r.busy = 0; if (v && v.success === false) { r.bad = v.error || 'It was not saved.'; return render(); }
    r.was = 1; r.ed = 0; r.v.students.forEach(function (s) { s.status = STAT[r.m[s.studentId]]; });
    var x = byKey(lk(l)); if (x) x.m = 1; render(); toast(title(l) + ' is marked'); loadA(); if (l.p === reg()) loadF();
  }, function (m) { r.busy = 0; r.bad = m; render(); });
}

/* ---------------------------------------------------------------- the school's lessons */
function at(c, p) { return A.lessons.filter(function (l) { return l.p === p && cls(l.c).indexOf(c) >= 0; }); }
function who(l) { return l.gap ? 'No teacher' : l.sub ? nm(l.sub) : l.t.length > 1 ? first(nm(l.t[0])) + ' +' + (l.t.length - 1) : nm(l.t[0]); }
/** The full subject name, or the timetable's short one where the full name does not fit. */
function brief(s, n) { var f = sj(s); return f.length > n && s.length < f.length ? s : f; }
function say(a, n) { var g = a.some(function (l) { return l.gap; }), s = a.some(function (l) { return l.sub; }); return { k: g ? 'x' : s ? 'g' : '', s: brief(a[0].s, n || 15) + (a.length > 1 ? ' +' + (a.length - 1) : ''), t: g ? 'No teacher' : a.length > 1 ? pl(a.length, 'teacher', 'teachers') : who(a[0]) }; }
/** Who teaches at this school, is in today and has nothing in this period. Fewest lessons first. */
function free(p) {
  var no = {}, load = {}; A.away.forEach(function (a) { no[a.email] = 1; });
  A.lessons.forEach(function (l) { (l.sub ? l.t.filter(function (e) { return e !== l.of; }).concat(l.sub) : l.t).forEach(function (e) { load[e] = (load[e] || 0) + 1; if (l.p === p) no[e] = 1; }); });
  (W && W.sup || []).forEach(function (s) { if (s.p === p) no[s.email] = 1; });
  return A.teachers.filter(function (e) { return !no[e]; }).map(function (e) { return { e: e, n: load[e] || 0 }; }).sort(function (a, b) { return a.n - b.n || nm(a.e).localeCompare(nm(b.e)); });
}



/* ---------------------------------------------------------------- pop-ups that show a list */
function drawPop() { var a = S.pop.split(':'), f = LIST[a[0]], r = f && f.apply(null, a.slice(1)), o = document.querySelector('.bd'), y = o ? o.scrollTop : 0, had = !!o; if (!r) return shut(); $('pop').innerHTML = shell(r.t, r.s, r.b); document.querySelector('.bd').scrollTop = y; if (!had) document.querySelector('[data-x]').focus(); }
function bars(a) { return a.map(function (x) { return '<div class="pr"><strong>' + esc(x[0]) + '</strong><u><b style="width:' + (x[2] ? x[1] / x[2] * 100 : 0) + '%"></b></u><span class="rr">' + (x[2] ? x[1] + ' of ' + x[2] : 'Not marked') + '</span></div>'; }).join(''); }
function hereN(c) { return c.reg ? c.n - c.ab - c.ex - c.home : 0; }
var LIST = {
  'in': function () {
    var cl = classes().filter(function (c) { return c.need || c.reg; }), g = {};
    if (view !== 'principal') return { t: view === 'lead' ? 'Grade ' + A.me.grades.join(' and ') + ' in school' : 'My class', b: bars(cl.map(function (c) { return [cname(c.id), hereN(c), c.reg ? c.n : 0]; })) };
    cl.filter(function (c) { return c.reg; }).forEach(function (c) { var k = /^\d/.test(c.id) ? 'Grade ' + gradeOf(c.id) : cname(c.id); g[k] = g[k] || [k, 0, 0]; g[k][1] += hereN(c); g[k][2] += c.n; });
    return { t: 'In school', s: 'Classes with a marked register', b: bars(Object.keys(g).sort(function (a, b) { return (+a.slice(6) || 99) - (+b.slice(6) || 99); }).map(function (k) { return g[k]; })) || none('No register is marked yet.') };
  },
  abs: function () {
    var a = absent(), kOf = function (s) { return view === 'principal' ? gradeOf(s.c) || cname(s.c) : s.c; }, ks = {}, lv = A.students.filter(function (s) { return s.s === 'Excused' && inView(s.c); });
    a.forEach(function (s) { var k = kOf(s); ks[k] = (ks[k] || 0) + 1; });
    var keys = Object.keys(ks).sort(function (x, y) { return (parseInt(x) || 99) - (parseInt(y) || 99) || x.localeCompare(y); }), f = ks[S.f] ? S.f : '', on = function (s) { return !f || kOf(s) === f; };
    var list = a.filter(on).map(function (s) { return { s: s, c: caseOf(s.id) }; }).sort(function (x, y) { var n = function (z) { return z.c && (z.c.need || z.c.report) ? 1 : 0; }; return n(y) - n(x) || y.s.run - x.s.run || x.s.name.localeCompare(y.s.name); });
    var todo_ = f && view === 'principal' ? list.filter(function (x) { return x.c && x.c.need && !x.c.mine && x.c.reminded !== A.date; }) : [];
    return { t: 'Absent today', b: (keys.length > 1 ? '<div class="fl" role="group" aria-label="Show"><button type="button" data-f="" aria-pressed="' + !f + '">All<i>' + a.length + '</i></button>' + keys.map(function (k) { return '<button type="button" data-f="' + esc(k) + '" aria-pressed="' + (f === k) + '">' + (view === 'principal' && /^\d+$/.test(k) ? 'Grade ' : '') + esc(cname(k)) + '<i>' + ks[k] + '</i></button>'; }).join('') + '</div>' : '') +
      (todo_.length ? '<div class="rm"><span>' + todo_.length + ' to act on' + (lead4(f) ? '. Leading Teacher: ' + esc(lead4(f)) : '') + '</span><button type="button" class="ab" data-rf="' + todo_.map(function (x) { return x.c.id; }).join(',') + '">Remind</button></div>' : '') +
      (list.map(function (x) { return x.c ? absRow(x.c, 'p:') : firstRow(x.s); }).join('') || none(missing().length && !inSchool().n ? 'The register is not marked yet.' : 'Nobody is absent.')) +
      (lv.filter(on).length ? '<div class="sec"><h2>Excused or on leave<span class="q">' + lv.filter(on).length + '</span></h2>' + lv.filter(on).map(function (s) { return line(esc(s.name) + ', ' + esc(cname(s.c)), esc(s.note)); }).join('') + '</div>' : '') };
  },
  reps: function () { var a = cases().filter(function (c) { return c.report; }); return { t: 'Case reports to the Ministry', s: 'Download each report, send it, then mark it as sent', b: a.map(function (c) { return absRow(c, 'p:'); }).join('') || none('Every report is marked as sent.') }; },
  hm: function () { var h = home(); return { t: 'Sent home today', b: h.map(homeRow).join('') || none('Nobody was sent home today.') }; },
  reg: function () {
    var m = missing(), open = started(reg()); return { t: 'Registers', s: open ? '' : 'Open at ' + per(reg()).from, b: m.map(function (c) { var t = classTeacher(c.id), k = 'reg:' + c.id, r = reminded(k), me = t.indexOf(A.me.email) >= 0; return line(esc(cname(c.id)), esc(t.map(nm).join(', ') || 'No class teacher is set') + '. Due at ' + per(reg()).to, me || !t.length ? '' : '<button type="button" class="ab' + (r ? ' u' : '') + '" data-rm="' + esc(k) + '" data-to="' + esc(t.join(',')) + '"' + (r ? ' disabled' : '') + '>' + (r ? 'Reminded' : 'Remind') + '</button>'); }).join('') || none(open ? 'Every register is marked.' : 'Nothing is late yet.') };
  },
  cov: function () {
    var by = {}; cover().forEach(function (l) { (by[l.of] = by[l.of] || []).push(l); }); if (view === 'principal') A.away.forEach(function (a) { by[a.email] = by[a.email] || []; });
    return { t: view === 'lead' ? 'Lessons to cover' : 'Teachers away', b: Object.keys(by).map(function (e) {
      var a = A.away.filter(function (x) { return x.email === e; })[0], why = a && !/^imported from/i.test(a.reason) ? a.reason : '';
      return '<div class="grp" style="padding:12px 0"><strong style="font-weight:600">' + esc(nm(e)) + '</strong>' + (why ? '<div class="m">' + esc(why) + '</div>' : '') + '<div class="ls">' + (by[e].map(function (l) { return '<span class="' + (l.gap ? 'x' : ended(l.p) ? 'o' : 'g') + '">' + per(l.p).from + ' ' + esc(cname(l.c)) + ', ' + esc(l.gap ? 'nobody yet' : nm(l.sub)) + '</span>'; }).join('') || '<span class="o">No lessons to cover</span>') + '</div>' + (A.me.canSub ? by[e].filter(function (l) { return l.gap && !ended(l.p); }).map(function (l) { return '<button type="button" class="lk" data-pop="class:' + esc(cls(l.c)[0]) + ':' + l.p + '">Choose for ' + esc(cname(l.c)) + ' at ' + per(l.p).from + '</button>'; }).join(' &nbsp; ') : '') + '</div>';
    }).join('') || none('No teacher is entered as away.') };
  },
  away: function () { return { t: 'Teachers absent today', s: longDay(A.date), b: AB.away.map(function (x) { var g = gaps(x.email), l = A.lessons.filter(function (y) { return y.of === x.email; }); return grp('<span class="ic c-red">' + IC.away + '</span>' + tx(esc(x.name), esc(x.dept)) + (l.length ? '<span class="st ' + (g ? 'r' : 'k') + '">' + (g ? pl(g, 'lesson', 'lessons') + ' not covered' : 'All covered') + '</span>' : '')); }).join('') || none('Nobody is absent today.') }; },
  myabs: function (id) { var r = AB && AB.mine.filter(function (x) { return x.id === id; })[0]; return r ? { t: 'My absence', s: longDay(r.date) + ', ' + r.type.toLowerCase(), b: absCard(r, 1) } : { t: 'My absence', b: none('This absence was cancelled.') }; },
  req: function (id) {
    var r = reqOf(id); if (!r) return { t: 'Absence', b: none('This request was cancelled.') };
    return { t: r.name, s: r.type + ', ' + longDay(r.date), b: '<p class="qt">' + esc(r.reason) + '</p><p class="m">' + esc((r.status === 'Waiting' ? 'Waiting for ' + r.hod + '. Sent ' + shortDay(r.sent) + ' at ' + clock(r.sent) : r.status + ' by ' + r.by + ' on ' + shortDay(r.at) + ' at ' + clock(r.at)) + '.' + (r.note ? ' ' + r.note : '')) + '</p>' + (r.can ? '<div class="ch">' + (r.status !== 'Accepted' ? '<button type="button" class="b" data-ans="' + r.id + '">Accept</button>' : '') + (r.status !== 'Declined' ? '<button type="button" data-form="decline:' + r.id + '">Decline</button>' : '') + '</div>' : '') + sec(r.lessons.map(function (l) { return grp(tm(l.p) + tx(esc(title(l)), esc(l.work)) + (r.status === 'Accepted' ? '<span class="st ' + (l.sub ? 'k' : 'r') + '">' + (l.sub ? esc(l.sub) : 'No teacher') + '</span>' : '')); }).join('') || none('No lessons on that day.')) };
  },
  ev: function () { return { t: 'School events today', b: evList().map(function (e) { return grp('<span class="tm">' + (e.all ? 'All day' : e.from) + '</span>' + tx(esc(e.title), esc((e.all ? '' : 'Until ' + e.to + '. ') + e.place)), '', 's'); }).join('') }; },
  'class': function (c, p) {
    p = +p; var k = classOf(c), a = at(c, p), R = p === reg(), t = classTeacher(c), rk = 'reg:' + c, out = A.students.filter(function (s) { return s.c === c && (s.s === 'Absent' || s.s === 'Excused'); });
    var b = !k ? '' : '<p>' + (k.reg ? hereN(k) + ' of ' + k.n + ' students are in school.' : started(reg()) ? 'The register is not marked. ' + esc(t.map(nm).join(', ')) : pl(k.n, 'student', 'students') + '.') + '</p>' + (!k.reg && k.need && started(reg()) && t.length && t.indexOf(A.me.email) < 0 && (A.me.wide || view === 'lead') ? '<button type="button" class="ab" data-rm="' + esc(rk) + '" data-to="' + esc(t.join(',')) + '"' + (reminded(rk) ? ' disabled' : '') + '>' + (reminded(rk) ? 'Reminded' : 'Remind') + '</button>' : '');
    if (!R) b += a.length ? a.map(function (l) {
      var can = A.me.canSub && !ended(p) && (l.gap || l.sub), op = can && (l.gap || S.chg === lk(l)), f = op ? free(p) : [];
      return line(esc(sj(l.s) || 'Lesson'), l.gap ? esc(nm(l.of)) + ' is away. Nobody is covering yet' : l.sub ? esc(nm(l.sub)) + ' is covering for ' + esc(nm(l.of)) : esc(l.t.map(nm).join(', ')), l.sub && can && !op ? '<button type="button" class="ab" data-chg="' + esc(lk(l)) + '">Change</button>' : l.m ? '<span class="st k">Marked</span>' : ended(p) ? '<span class="st r">Not marked</span>' : '', l.gap ? 'stt' : 'm') +
        (op ? '<div class="sec" style="margin-top:12px"><h2>Free teachers<span class="q">' + f.length + '</span></h2>' + f.map(function (x) { return line(esc(nm(x.e)), pl(x.n, 'lesson', 'lessons') + ' today', '<button type="button" class="ab" data-as="' + esc(lk(l)) + '" data-sub="' + esc(x.e) + '">Assign</button>'); }).join('') + '</div>' : '');
    }).join('') : none('No lesson in this period.');
    if (out.length) b += '<div class="sec"><h2>Away today<span class="q">' + out.length + '</span></h2>' + out.map(function (s) { var z = caseOf(s.id); return z ? absRow(z, 'p:') : s.s === 'Absent' ? firstRow(s) : line(esc(s.name), 'Excused' + (s.note ? '. ' + esc(s.note) : '')); }).join('') + '</div>';
    return { t: cname(c) + ', ' + (R ? 'register' : pn(p)), s: per(p).from + ' to ' + per(p).to, b: b };
  }
};

/* ---------------------------------------------------------------- server */
var gen = 0;   // an answer for someone who has signed out is thrown away
function run_(fn, args, ok, fail) { var g = gen; app.call(fn, args || [], function (v) { if (g === gen) ok(v); }, function (m) { if (g === gen) fail(String(m || 'It did not work. Try again.').replace(/^(Error|Exception): /, '')); }); }
function loadT() { if (TT && !err.T) return; read('getMyTimetable', [], function (v) { TT = v; err.T = ''; render(); }, function (m) { err.T = m; render(); }); }
/** Which screens: the Principal (or the office), a Leading Teacher, or a teacher. */
function pick() {
  if (!A) return;
  view = A.me.principal ? 'principal' : A.me.grades.length ? 'lead' : A.me.wide ? 'principal' : 'teacher';
  if (!S.ls) S.ls = view === 'teacher' ? 'mine' : view === 'lead' ? 'g:' + A.me.grades[0] : 'all';
  if (!S.moved) S.p = showP();
  if (!S.le || !byKey(S.le)) S.le = startLesson();
}
/** The lesson to open first: the one on now, else one not marked yet, else the next one. */
function startLesson() {
  if (A.noSchool) return '';
  var m = mine(), c = cur(), x = m.filter(function (l) { return l.p === c; })[0] || m.filter(function (l) { return !l.m && ended(l.p); })[0] || m.filter(function (l) { return !started(l.p); })[0] || m[m.length - 1];
  return x ? lk(x) : '';
}

/* ---------------------------------------------------------------- pieces */
function h2(t, q, end) { return '<div class="h2"><h2>' + t + '</h2>' + (q === undefined || q === '' ? '' : '<span class="q">' + q + '</span>') + (end || '') + '</div>'; }
function sec(b) { return '<section class="sec">' + b + '</section>'; }
function note(t) { return sec('<p class="nt">' + t + '</p>'); }
function chips(l) { return '<div class="chips" role="group" aria-label="Show">' + l.map(function (x) { return '<button type="button" data-' + x[0] + '="' + esc(x[1]) + '" aria-pressed="' + x[3] + '">' + esc(x[2]) + '</button>'; }).join('') + '</div>'; }
function tm(p) { return '<span class="tm">' + per(p).from + '<small>' + (p === reg() ? 'Reg' : 'P' + p) + '</small></span>'; }
function top(t, sub) { return '<header class="head tt"><svg class="hex hex-head" aria-hidden="true"><use href="#hexes"/></svg><div class="tl"><h1>' + t + '</h1><p>' + sub + '</p></div>' + tools() + '</header>'; }
function tools() { return '<button type="button" class="rnd" data-form="find" aria-label="Find a student, teacher or class">' + IC.find + '</button><button type="button" class="rnd" data-go="profile" aria-label="Your profile">' + app.avatar() + '</button>'; }

/* ---------------------------------------------------------------- Home */
function homeHead() {
  var n = A ? now() : new Date().getHours() * 60;
  return '<header class="head"><svg class="hex hex-head" aria-hidden="true"><use href="#hexes"/></svg><div class="hbar"><div class="logo-tile"><img src="icons/logo-white.png" alt="" width="30" height="30"></div><div class="wm"><span class="wm-a">Teacher</span><span class="wm-b">Connect</span></div>' + tools() + '</div><h1 class="greet">' + (n < 720 ? 'Good morning' : n < 1020 ? 'Good afternoon' : 'Good evening') + (A ? ', ' + esc(first(nice(A.me.name))) : '') + '</h1><p class="when">' + (A ? longDay(A.date) + ', ' + hm(n) : '&nbsp;') + '</p></header>';
}
/** The blue card: the most urgent thing now. A duty that is not logged comes first, then the lesson on now, then a lesson not marked, then the next one. */
function nowCard() {
  if (A.noSchool) {
    var nx = A.noSchool === 'Between terms' && A.nextTerm ? A.nextTerm.name + ' starts on ' + longDay(A.nextTerm.from) + ', in ' + pl(daysTo(A.nextTerm.from), 'day', 'days') + '.' : A.tomorrow ? 'School starts again on ' + longDay(A.tomorrow.date) + '.' : '';
    return blue('', A.noSchool === 'Weekend' || A.noSchool === 'Between terms' ? 'No school today' : esc(A.noSchool), '', nx, null);
  }
  var c = cur(), m = mine(), all = m.map(function (l) { return { p: l.p, l: l }; }).concat(duties().map(function (d) { return { p: d.p, d: d }; })).sort(function (a, b) { return a.p - b.p; });
  if (!all.length) return '';
  var late = all.filter(function (x) { return x.d && !x.d.done && ended(x.p); })[0], on = all.filter(function (x) { return x.p === c && !(x.d && x.d.done); })[0], un = all.filter(function (x) { return x.l && !x.l.m && ended(x.p); })[0], next = all.filter(function (x) { return !started(x.p); });
  var x = late || on || un || next[0], name = function (y) { return y.d ? 'Premises supervision' : esc(title(y.l)); };
  if (!x) return blue('Today', 'No more lessons', '', A.tomorrow && A.tomorrow.lessons.length ? longDay(A.tomorrow.date) + ' starts with ' + esc(title(A.tomorrow.lessons[0])) + ' at ' + per(A.tomorrow.lessons[0].p).from : '', null);
  var z = next.filter(function (y) { return y !== x; })[0], isOn = x.p === c, missed = ended(x.p), q = per(x.p);
  var tag = x.d ? missed ? 'Premises, ' + q.from + ', not logged' : isOn ? 'Premises, until ' + q.to : 'Premises, at ' + q.from : isOn ? 'Now, until ' + q.to : missed ? q.from + ', not marked' : 'Next, at ' + q.from;
  var btn = x.d ? started(x.p) ? '<button type="button" class="big" data-form="duty:' + x.p + '">Log it</button>' : '' : '<button type="button" class="big" data-le="' + esc(lk(x.l)) + '">' + (x.l.m || !started(x.p) ? 'Open' : 'Mark class') + '</button>';
  return blue(tag, x.d ? 'Supervision' : esc(title(x.l)), btn, z ? 'Next: ' + name(z) + ' at ' + per(z.p).from : isOn || missed ? 'Nothing after this today' : '', isOn && !x.d ? q : null, missed, x.l && x.l.sub === A.me.email ? coverNote(x.l) : '');
}
/** For a substitute: who it is for, and the work that was left. */
function coverNote(l) {
  var w = AB && AB.work.filter(function (x) { return x.p === l.p && cls(x.c).join() === cls(l.c).join(); })[0];
  return '<p class="cv">You are covering for ' + esc(nm(l.of)) + (w && w.work ? '<span><b>Work left:</b> ' + esc(w.work) + '</span>' : '') + '</p>';
}
function blue(tag, t, btn, nx, q, red, cov) {
  var left = q ? mins(q.to) - now() : 0;
  return '<section class="now' + (cov ? ' cov' : '') + '"><div class="nr"><div class="nx">' + (tag ? '<div class="tag' + (red ? ' r' : '') + '">' + tag + '</div>' : '') + '<h2>' + t + '</h2></div>' + btn + '</div>' + (q ? '<div class="pb"><u><b style="width:' + Math.round(100 - left / (mins(q.to) - mins(q.from)) * 100) + '%"></b></u><span>' + pl(left, 'minute', 'minutes') + ' left</span></div>' : '') + (cov || '') + (nx ? '<p>' + nx + '</p>' : '') + '</section>';
}
function schoolCard() {
  if (A.noSchool) return nowCard();
  var x = inSchool();
  return '<button type="button" class="isc" data-pop="in"><span class="k"><span>In school</span><span>' + (x.n ? x.i + ' of ' + x.n + ' students' : 'Registers open at ' + per(reg()).from) + '</span></span><span class="v"><b>' + (x.n ? x.p + '%' : '–') + '</b><u><b style="width:' + x.p + '%"></b></u></span></button>';
}
/** The white cards. Each one opens its list. */
function cards() {
  var out = [], add = function (act, t, v, u, s, c) { out.push('<button type="button" class="cd" ' + act + '><span class="k">' + t + '</span><span class="v">' + v + (u ? ' <i>' + u + '</i>' : '') + '</span><span class="s ' + (c || '') + '">' + s + '</span></button>'); };
  var T = view === 'teacher', x = inSchool(), cl = classes(), miss = missing(), open = started(reg()), h = home(), hc = homeCard(h), big = longAbsent().filter(function (c) { return c.days >= lim(); }).length;
  var sent = function () { add('data-pop="hm"', 'Sent home', h.length, '', hc[0], hc[1] ? 'r' : ''); };
  if (cl.length) {
    if (T) add('data-pop="in"', 'My class, ' + esc(cname(A.me.classes[0])) + (A.me.classes.length > 1 ? ' +' + (A.me.classes.length - 1) : ''), x.n ? x.i : '–', x.n ? 'of ' + x.n + ' in' : '', !x.n && !open ? 'Register at ' + per(reg()).from : miss.length ? 'Register not marked' : 'Register marked', open && miss.length ? 'r' : x.n ? 'g' : '');
    if (view === 'lead') add('data-pop="in"', 'Grade ' + A.me.grades.join(' and ') + ' in school', x.n ? x.p + '%' : '–', '', x.n ? x.i + ' of ' + x.n + ' students' : 'Register at ' + per(reg()).from);
    add('data-pop="abs"', 'Absent today', x.n ? absent().length : '–', '', big ? big + ' for ' + lim() + '+ days' : 'See the list', big ? 'r' : '');
    if (view !== 'lead' || hc[1]) sent();
  } else if (h.length) sent();
  if (T) {
    var m = mine(), d = m.filter(function (l) { return l.m; }).length, nx = m.filter(function (l) { return !started(l.p); }), y = m.filter(function (l) { return l.sub === A.me.email; });
    add('data-ls="mine"', 'My lessons', d, 'of ' + m.length + ' marked', nx.length ? nx.length + ' more after this' : 'No more today');
    if (!cl.length) add('data-ls="mine"', 'Substitution', y.length, y.length === 1 ? 'lesson' : 'lessons', y.length ? 'You cover ' + esc(y.map(function (l) { return cname(l.c); }).join(', ')) : 'None for you today');
  } else {
    var need = cl.filter(function (k) { return k.need; }).length, co = cover(), g = co.filter(function (l) { return l.gap; }).length;
    add('data-pop="reg"', 'Registers', need - miss.length, 'of ' + need, open ? miss.length ? miss.length < 3 ? esc(miss.map(function (c) { return cname(c.id); }).join(' and ')) + ' not marked' : miss.length + ' not marked' : 'All marked' : 'Open at ' + per(reg()).from, miss.length ? 'r' : open ? 'g' : '');
    if (view === 'lead') add('data-pop="cov"', 'Lessons to cover', co.length, '', co.length ? g ? g + ' with no teacher' : 'All covered' : 'No teacher away', g ? 'r' : '');
    else add('data-pop="cov"', 'Teachers away', A.away.length, '', co.length ? g ? g + ' of ' + co.length + ' lessons not covered' : pl(co.length, 'lesson', 'lessons') + ' covered' : 'Nobody is entered', g ? 'r' : '');
  }
  return '<div class="cds">' + out.join('') + '</div>';
}
function evCard() {
  var l = evList(), n = now(), up = l.filter(function (e) { return e.all || mins(e.to) > n; }), s = l.length > 3 ? (up.length >= 3 ? up.slice(0, 3) : l.slice(-3)) : l, h = '<span class="k">School events today' + (l.length > 3 ? '<em>See all ' + l.length + '</em>' : '') + '</span>';
  if (!l.length) return '<div class="evc">' + h + (EV ? '<p>' + (EV.ok ? 'No events today.' : 'The school calendar did not open.') + '</p>' : skel(2)) + '</div>';
  return '<button type="button" class="evc" data-pop="ev">' + h + s.map(function (e) { return '<span class="ev' + (!e.all && mins(e.to) <= n ? ' past' : '') + '"><b>' + (e.all ? 'All day' : e.from) + '</b><span><strong>' + esc(e.title) + '</strong><small>' + esc(e.place) + '</small></span></span>'; }).join('') + '</button>';
}
function homeTab() {
  var m = AB ? AB.mine : [], now_ = m.filter(function (r) { return r.date === A.date; }), later = m.filter(function (r) { return r.date !== A.date; });
  return now_.map(function (r) { return absCard(r, 1); }).join('') + (view === 'principal' ? schoolCard() : amAway() ? '' : nowCard()) + laterCards(later) + awayRow() + (A.noSchool || amAway() && view === 'teacher' ? '' : cards()) + evCard();
}

/* ---------------------------------------------------------------- a teacher's absence, for substitution */
function dayWord(d) { return d === A.date ? 'today' : longDay(d); }
function clock(t) { return String(t || '').slice(11, 16); }
function nl(l) { var g = l.filter(function (x) { return x.p === reg(); }).length, n = l.length - g; return (g ? 'Register' + (n ? ' and ' : '') : '') + (n || !g ? pl(n, 'lesson', 'lessons') : ''); }
/** My own request: waiting, accepted or declined. full: with the lessons under it. */
function absCard(r, full) {
  var k = r.status === 'Accepted' ? ' yes' : r.status === 'Declined' ? ' no' : '', n = r.lessons.filter(function (l) { return !l.sub; }).length, past = r.date === A.date && r.lessons.length && started(r.lessons[0].p);
  var t = r.status === 'Waiting' ? 'Waiting for ' + r.hod : r.status + ' by ' + r.by, b = r.status === 'Waiting' ? 'Sent at ' + clock(r.sent) + '. The substitution team can see it too.' : r.status === 'Declined' ? r.note : !r.lessons.length ? 'You have no lessons on that day.' : n ? (n === r.lessons.length ? 'Substitutes are not chosen yet.' : n + ' of ' + r.lessons.length + ' still need a substitute.') : 'Everything is covered.';
  var acts = (r.status === 'Waiting' ? '<button type="button" data-form="absedit:' + r.id + '">Change</button>' : '') + (r.status !== 'Declined' && !(r.status === 'Accepted' && past) ? '<button type="button" data-form="abscancel:' + r.id + '">Cancel it</button>' : '') + (!full && r.status !== 'Declined' && r.lessons.length ? '<button type="button" data-pop="myabs:' + r.id + '">Lessons and work</button>' : '');
  return '<section class="now abs' + k + '"><div class="tag">Your absence, ' + dayWord(r.date) + '</div><h2>' + esc(t) + '</h2><p>' + esc(b) + '</p>' + (acts ? '<div class="ch">' + acts + '</div>' : '') + '</section>' + (full && r.status !== 'Declined' ? absWork(r) : '');
}
function absWork(r) { return r.lessons.length ? h2('My lessons and work') + sec(r.lessons.map(function (l, i) { return grp(tm(l.p) + '<span class="tx"><strong>' + esc(title(l)) + '</strong><span class="m">' + esc(l.work || 'No work left yet') + '</span>' + (r.status === 'Accepted' ? '<span class="stt ' + (l.sub ? 'k' : '') + '">' + (l.sub ? esc(l.sub) + ' covers' : 'No substitute yet') + '</span>' : '') + '</span><button type="button" class="ab" data-form="abswork:' + r.id + ':' + i + '">' + (l.work ? 'Change' : 'Add work') + '</button>'); }).join('')) : ''; }
/** The next one in full size, the others in one line each. */
function laterCards(a) { return a.length ? absCard(a[0]) + (a.length > 1 ? sec(a.slice(1).map(function (r) { return grp('<button type="button" class="tx" data-pop="myabs:' + r.id + '"><strong>Absent on ' + longDay(r.date) + '</strong><span class="stt ' + (r.status === 'Accepted' ? 'k' : r.status === 'Waiting' ? 'g' : '') + '">' + (r.status === 'Waiting' ? 'Waiting for ' + esc(r.hod) : r.status + ' by ' + esc(r.by)) + '</span></button>'); }).join('')) : '') : ''; }
function gaps(e) { return A.lessons.filter(function (l) { return l.of === e && l.gap && !ended(l.p); }).length; }
function awayRow() {
  if (!AB || A.noSchool || !AB.away.length || view === 'principal') return '';
  return '<button type="button" class="aw" data-pop="away"><span class="ic c-red">' + IC.away + '</span><span class="tx"><strong>' + pl(AB.away.length, 'teacher', 'teachers') + ' absent today</strong><span class="m">' + esc(AB.away.map(function (x) { return x.name; }).join(', ')) + '</span></span><em>See list</em></button>';
}
function absInfo(r, short_) { return esc((r.date === A.date ? 'Today' : longDay(r.date)) + ', ' + nl(r.lessons).toLowerCase() + (short_ ? '' : '. Sent ' + (r.sent.slice(0, 10) === A.date ? 'at ' : shortDay(r.sent) + ' at ') + clock(r.sent))); }
/** In To do: requests that wait for me. */
function askPart() {
  if (!AB || !AB.ask.length) return '';
  return h2('Absence requests', AB.ask.length) + sec(AB.ask.map(function (r) { var k = 'x:' + r.id; return '<div class="grp rq"><div class="rw"><span class="ic c-amber">' + IC.away + '</span><span class="tx"><strong>' + esc(r.name) + ', ' + esc(r.type.toLowerCase()) + '</strong><span class="m">' + absInfo(r) + '</span></span></div><p class="qt">' + esc(r.reason) + '</p><div class="ch"><button type="button" class="b" data-ans="' + r.id + '">Accept</button>' + '<button type="button" data-op="' + k + '" data-act="decline:' + r.id + '" aria-expanded="' + (S.op === k) + '">Decline</button></div>' + (S.op === k ? '<div class="box" id="box"></div>' : '') + '</div>'; }).join(''));
}
/** In To do, for those who choose substitutes: everyone absent or waiting, day by day. */
function coverPart() {
  if (!AB || !AB.team) return '';
  var seen = {}, days = {}, put_ = function (d, h) { (days[d] = days[d] || []).push(h); }, asked = AB.ask.map(function (r) { return r.id; });
  AB.cover.forEach(function (r) {
    if (r.status === 'Accepted') seen[r.date + r.email] = 1;
    if (asked.indexOf(r.id) >= 0 || r.email === A.me.email && r.status !== 'Accepted') return;
    var n = r.lessons.filter(function (l) { return !l.sub; }).length, m = absInfo(r, 1) + (r.status === 'Accepted' ? '. Accepted by ' + esc(r.by) : r.status === 'Waiting' ? '. Sent at ' + clock(r.sent) : '');
    var st = r.status === 'Accepted' ? !r.lessons.length ? '<span class="stt k">No lessons to cover</span>' : n ? '<span class="stt">' + (n === r.lessons.length ? 'Nothing is covered yet' : n + ' of ' + r.lessons.length + ' not covered') + '</span>' : '<span class="stt k">All covered</span>' : r.status === 'Declined' ? '<span class="stt g">Declined by ' + esc(r.by) + '</span>' : r.late ? '<span class="stt">No answer from the HoD by ' + AB.cutoff + '</span>' : '<span class="stt g">Waiting for ' + esc(r.hod) + '</span>';
    var b = r.status === 'Accepted' ? '<button type="button" class="ab" data-form="cover:' + r.date + ':' + r.email + '">' + (n ? 'Choose substitutes' : 'See or change') + '</button>' : r.status === 'Waiting' && r.late ? '<button type="button" class="ab" data-ans="' + r.id + '" data-then="1">Accept and cover</button>' : '';
    put_(r.date, covRow('<button type="button" class="tx" data-pop="req:' + r.id + '"><strong>' + esc(r.name) + '</strong><span class="m">' + m + '</span>' + st + '</button>', b));
  });
  if (!A.noSchool) AB.away.forEach(function (x) {   // entered in the Admin Console, without a request
    if (seen[A.date + x.email]) return;
    var l = A.lessons.filter(function (y) { return y.of === x.email; }), n = l.filter(function (y) { return y.gap; }).length;
    put_(A.date, covRow(tx(esc(x.name), 'Entered in the Admin Console').replace(/<\/span>$/, '<span class="stt ' + (n ? '' : 'k') + '">' + (n ? n + ' of ' + l.length + ' not covered' : l.length ? 'All covered' : 'No lessons to cover') + '</span></span>'), '<button type="button" class="ab" data-form="cover:' + A.date + ':' + x.email + '">' + (n ? 'Choose substitutes' : 'See or change') + '</button>'));
  });
  var k = Object.keys(days).sort(); if (!k.length) return '';
  return k.map(function (d) { return h2('Substitution', d === A.date ? 'today' : longDay(d)) + sec(days[d].join('')); }).join('') + (AB.cover.some(function (r) { return r.status === 'Waiting' && !r.late && asked.indexOf(r.id) < 0; }) ? '<p class="m">A waiting request is shown early so that you can plan. If the HoD has not answered by ' + AB.cutoff + ' on the day, you can accept it here.</p>' : '');
}
function covRow(t, b) { return '<div class="grp rq"><div class="rw"><span class="ic c-amber">' + IC.away + '</span>' + t + '</div>' + (b ? '<div class="ch">' + b + '</div>' : '') + '</div>'; }
function reqOf(id) { return AB && AB.ask.concat(AB.cover, AB.mine).filter(function (r) { return r.id === id; })[0]; }
function answer(el, id, then) {
  var r = reqOf(id); quick(el, 'answerAbsence', [{ id: id, accept: true }], function (v) {
    AB.ask = AB.ask.filter(function (x) { return x.id !== id; }); S.done.push({ t: 'Accepted the absence of ' + r.name, s: dayWord(r.date).replace(/^t/, 'T') });
    render(); toast('Accepted' + (v.freed ? '. ' + pl(v.freed, 'lesson', 'lessons') + ' they were covering need a new substitute' : '')); loadB(); loadA();
    if (then) { from_ = null; form('cover:' + r.date + ':' + r.email); }
  });
}
function wkey(l) { return Number(l.p) + '|' + cls(l.c).map(function (x) { return x.toLowerCase().replace(/[\s_]+/g, ''); }).sort().join(';') + '|' + String(l.s || '').toLowerCase().replace(/\s+/g, ' ').trim(); }

/* ---------------------------------------------------------------- Lessons */
function hasMine() { return mine().length + covered().length + duties().length > 0; }
function lessonsTab() {
  var nav = '', s = S.ls, mineToo = view !== 'principal' || hasMine();
  if (view === 'teacher') nav = '<div class="seg" role="group" aria-label="Show"><button type="button" data-ls="mine" aria-pressed="' + (s !== 'week') + '">Today</button><button type="button" data-ls="week" aria-pressed="' + (s === 'week') + '">My week</button></div>';
  else if (mineToo) nav = chips((view === 'lead' ? A.me.grades.map(function (g) { return ['ls', 'g:' + g, 'Grade ' + g, s === 'g:' + g]; }) : [['ls', 'all', 'Whole school', s === 'all']]).concat([['ls', 'mine', 'My lessons', s === 'mine'], ['ls', 'week', 'My week', s === 'week']]));
  return nav + (s === 'week' ? week() : A.noSchool ? nowCard() : s === 'mine' ? day() + lesson() : wall() + (view === 'lead' ? lead() : ''));
}
/** Today's lessons and duties, five across. Free periods are left out. */
function day() {
  var m = mine(), c = cur(), t = [];
  m.forEach(function (x) { var late = !x.m && (x.p === reg() ? started(x.p) : ended(x.p)), sb = x.sub === A.me.email; t.push([x.p, '<button type="button" class="to ' + (x.p === c ? 'on ' : '') + (x.m ? 'ok' : x.p === c ? 'nw' : late ? 'no' : sb ? 'sb' : '') + '" data-le="' + esc(lk(x)) + '" aria-pressed="' + (S.le === lk(x)) + '" aria-label="' + esc(title(x) + ', ' + per(x.p).from + (x.m ? ', marked' : late ? ', not marked' : '') + (sb ? ', you are covering' : '')) + '"><small>' + (x.p === c ? 'Now' : per(x.p).from) + '</small><b>' + esc(cname(x.c)) + '</b><small>' + esc(x.p === reg() ? 'Register' : brief(x.s, 9)) + '</small></button>']); });
  duties().forEach(function (d) { t.push([d.p, '<button type="button" class="to ' + (d.p === c ? 'on ' : '') + (d.done ? 'ok' : ended(d.p) ? 'no' : d.p === c ? 'nw' : '') + '"' + (d.done || !started(d.p) ? ' disabled' : ' data-form="duty:' + d.p + '"') + ' aria-label="Premises supervision, ' + per(d.p).from + (d.done ? ', logged' : ended(d.p) ? ', not logged' : '') + '"><small>' + (d.p === c ? 'Now' : per(d.p).from) + '</small><b>Sup.</b><small>Premises</small></button>']); });
  t.sort(function (a, b) { return a[0] - b[0]; });
  return t.length ? '<div class="tt5" role="group" aria-label="My day">' + t.map(function (x) { return x[1]; }).join('') + '</div>' : note('You have no lessons today.');
}
function canMark() { var l = byKey(S.le), r = RS[S.le]; return S.tab === 'lessons' && S.ls === 'mine' && l && !A.noSchool && r && r.v && r.v.students.length && !(r.was && !r.ed) ? r : null; }
function foot() {
  var r = canMark(); if (!r) return '';
  return '<div class="ft">' + (r.bad ? '<p class="bad" role="alert">' + esc(r.bad) + '</p>' : '') + '<button type="button" class="go" data-submit="1"' + (r.busy ? ' disabled' : '') + '>' + (r.busy ? 'Saving…' : r.was ? 'Save changes' : 'Submit') + '</button><span id="cnt" aria-live="polite">' + count(r) + '</span></div>';
}
function lesson() {
  var l = byKey(S.le); if (!l) return '';
  var p = per(l.p), on = l.p === cur(), box = function (t, b) { return h + sec('<p class="nt">' + t + '</p>' + (b ? '<div class="ch">' + b + '</div>' : '')); };
  var r = started(l.p) || RS[S.le] && RS[S.le].early ? rosterOf(l) : null, mark = canMark();
  var h = '<div class="hd"><h2>' + esc(title(l)) + '</h2><p>' + (on ? 'Now, until ' + p.to : (l.p === reg() ? '' : pn(l.p) + ', ') + p.from + ' to ' + p.to) + '.' + (mark ? ' Tap anyone who is not here.' : '') + '</p></div>' + (l.sub === A.me.email ? '<section class="now cov sm">' + coverNote(l) + '</section>' : '');
  if (!r) return box('The class list opens when the lesson starts.', '<button type="button" data-early="1">Open it now</button>');
  if (r.load) return h + sec(skel(6));
  if (r.err) return box(esc(r.err), '<button type="button" data-again="ros">Try again</button>');
  if (!r.v.students.length) return box('No students are listed for this lesson.');
  if (r.was && !r.ed) return box('<b>Marked.</b> ' + count(r) + '.', '<button type="button" data-ed="1">Change it</button>');
  var two = cls(l.c).length > 1;
  return h + (r.v.optionFiltered ? '<p class="m">' + r.v.students.length + ' of ' + r.v.classTotal + ' students take ' + esc(sj(r.v.optionSubject)) + '.</p>' : '') + '<div class="ros">' + r.v.students.map(function (s) {
    var k = r.m[s.studentId], b = s.absentBefore === '' || s.absentBefore == null ? '' : String(s.absentBefore) === '0' ? 'Absent at the register' : 'Absent in Period ' + s.absentBefore, sub = s.isLocked ? s.note || 'Set by the office' : b;
    return '<button type="button" class="' + k + '" data-m="' + esc(s.studentId) + '"' + (s.isLocked ? ' disabled' : '') + '><span>' + esc(nice(s.fullName)) + (sub || two ? '<i>' + esc([two ? cname(s.classId) : '', sub].filter(String).join(', ')) + '</i>' : '') + '</span><small>' + (k === 'P' ? '' : STAT[k]) + '</small></button>';
  }).join('') + '</div>';
}
function timeBar() {
  var s = slots(), seg = [], n = now(), c = cur(), p = S.p; if (!s.length) return '';
  s.forEach(function (x, i) { seg.push([mins(x.from), mins(x.to), x.p]); var y = s[i + 1]; if (y && mins(y.from) - mins(x.to) >= 5) seg.push([mins(x.to), mins(y.from), null]); });
  var x = per(p);
  return '<div class="ph"><h2>' + pn(p) + '</h2><span>' + x.from + ' to ' + x.to + (p === c ? ', ' + pl(mins(x.to) - n, 'minute', 'minutes') + ' left' : '') + '</span>' + (S.moved ? '<button type="button" class="lk" data-now="1">Back to now</button>' : '') + '</div><div class="trk" role="group" aria-label="Periods">' + seg.map(function (q) {
    var f = '--f:' + Math.max(q[1] - q[0], q[2] === null ? 12 : 28); if (q[2] === null) return '<i style="' + f + '" title="Break"></i>';
    return '<button type="button" style="' + f + ';--w:' + Math.max(0, Math.min(100, (n - q[0]) / (q[1] - q[0]) * 100)) + '%" class="' + (q[1] <= n ? 'pa' : q[0] <= n ? 'nw' : '') + '" data-p="' + q[2] + '" aria-pressed="' + (p === q[2]) + '" aria-label="' + pn(q[2]) + ', ' + hm(q[0]) + '">' + (q[2] === reg() ? 'Reg' : q[2]) + '</button>';
  }).join('') + '</div>';
}
function wall() {
  var p = S.p, R = p === reg(), g1 = view === 'lead' ? S.ls.slice(2) : '', L = classes().filter(function (c) { return !g1 || gradeOf(c.id) === g1; }).sort(function (a, b) { return (+gradeOf(a.id) || 99) - (+gradeOf(b.id) || 99) || a.id.localeCompare(b.id); }), n = view === 'lead' ? 15 : 11;
  var h = timeBar() + '<div class="wl' + (view === 'lead' ? ' w2' : '') + '">' + L.map(function (c) {
    var b = '<b>' + esc(cname(c.id)) + '</b>', a = at(c.id, p), d = 'data-pop="class:' + esc(c.id) + ':' + p + '"';
    if (R) { var miss = c.need && !c.reg && started(p); return '<button type="button" class="lc ' + (miss ? 'x' : '') + '" ' + d + '>' + b + '<span>' + (c.reg ? hereN(c) + ' of ' + c.n + ' in' : pl(c.n, 'student', 'students')) + '</span><small>' + (c.reg ? 'Marked' : miss ? 'Not marked' : '') + '</small></button>'; }
    if (!a.length) return '<button type="button" class="lc z" ' + d + '>' + b + '<small>No lesson</small></button>';
    var s = say(a, n); return '<button type="button" class="lc ' + s.k + '" ' + d + '>' + b + '<span>' + esc(s.s) + '</span><small>' + esc(s.t) + (s.k === 'g' && view === 'lead' ? ' covers' : '') + '</small></button>';
  }).join('') + '</div>';
  if (R || view === 'lead' || !A.teachers.length) return h;
  var f = free(p), gap = ended(p) ? null : A.lessons.filter(function (l) { return l.p === p && l.gap; })[0], all = S.al.free;
  return h + h2('Free teachers', f.length, gap && A.me.canSub ? '<button type="button" class="lk" data-pop="class:' + esc(cls(gap.c)[0]) + ':' + p + '">Assign for ' + esc(cname(gap.c)) + '</button>' : '') + '<div class="ls">' + f.slice(0, all ? 999 : 6).map(function (x) { return '<span>' + esc(nm(x.e)) + '</span>'; }).join('') + (f.length > 6 ? '<button type="button" data-al="free">' + (all ? 'Show fewer' : f.length - 6 + ' more') + '</button>' : '') + '</div>';
}
/** A Leading Teacher's own lessons and duties under the grade. */
function lead() {
  var a = mine().map(function (l) { return [l.p, grp(tm(l.p) + tx(esc(title(l)), l.sub === A.me.email ? 'Covering for ' + esc(nm(l.of)) : '') + (l.m ? '<span class="st k">Marked</span>' : started(l.p) ? '<button type="button" class="ab" data-le="' + esc(lk(l)) + '">Mark</button>' : '<span class="st">Later</span>'))]; })
    .concat(duties().map(function (d) { return [d.p, grp(tm(d.p) + tx('Premises supervision', !d.done && ended(d.p) ? 'Not logged' : '', 'stt') + (d.done ? '<span class="st k">Logged</span>' : started(d.p) ? '<button type="button" class="ab" data-form="duty:' + d.p + '">Log</button>' : '<span class="st">Later</span>'))]; })).sort(function (x, y) { return x[0] - y[0]; });
  return a.length ? h2('My lessons today') + sec(a.map(function (x) { return x[1]; }).join('')) : '';
}
/** My week: Sunday to Thursday across, the periods down. */
function week() {
  if (err.T) return sec('<p class="nt">' + esc(err.T) + '</p><div class="ch"><button type="button" data-again="week">Try again</button></div>');
  if (!TT) return sec(skel(8));
  if (!TT.cells.length) return note('You have no lessons in the timetable for ' + sub_() + '.');
  var ps = A.periods.filter(function (p) { return !p.reg || TT.cells.some(function (c) { return c.p === p.p; }); }), g = '<div class="wk"><span></span>' + TT.days.map(function (d) { return '<div class="wd' + (d === A.date ? ' on' : '') + '">' + DAY[dt(d).getDay()].slice(0, 3) + '<small>' + dt(d).getDate() + '</small></div>'; }).join('');
  var off = TT.off || [];
  ps.forEach(function (p) {
    g += '<div class="wt">' + p.from + '</div>';
    TT.days.forEach(function (d, i) {
      var a = TT.cells.filter(function (c) { return c.d === i && c.p === p.p; }), x = a[0], k = i + ':' + p.p, today = d === A.date;
      if (!x) { g += '<div class="we' + (today ? ' on' : '') + '"></div>'; return; }
      g += '<button type="button" class="wc ' + (x.k || (today ? 'on' : '')) + '" data-cell="' + k + '" aria-pressed="' + (S.cell === k) + '" aria-label="' + esc(DAY[dt(d).getDay()] + ' ' + p.from + ', ' + (x.k === 'sup' ? 'Premises supervision' : cname(x.c) + ' ' + sj(x.s))) + '"><b>' + (x.k === 'sup' ? 'Sup.' : esc(cname(x.c))) + '</b><small>' + esc(x.k === 'sub' ? 'Cover' : brief(x.s, 9)) + '</small></button>';
    });
  });
  g += '</div>';
  off.forEach(function (o, i) { if (o && o !== 'Weekend') g += '<p class="m">' + DAY[dt(TT.days[i]).getDay()] + ': ' + esc(o === 'Between terms' ? 'no school' : o) + '</p>'; });
  var z = S.cell && S.cell.split(':'), c = z && TT.cells.filter(function (q) { return q.d === +z[0] && q.p === +z[1]; }), one = c && c[0];
  return g + (one ? '<div class="wi ' + (one.k || '') + '" aria-live="polite"><b>' + esc(one.k === 'sup' ? 'Premises supervision' : c.map(function (q) { return cname(q.c) + ' ' + sj(q.s); }).join(', ')) + ', ' + DAY[dt(TT.days[one.d]).getDay()] + ' at ' + per(one.p).from + '</b><span>' + pn(one.p) + ', until ' + per(one.p).to + (one.k === 'sub' ? '. You are covering for ' + esc(one.of) : '') + '</span></div>' : '<p class="m">Tap a lesson to see its details. Yellow is a lesson you cover, green is premises supervision.</p>');
}

/* ---------------------------------------------------------------- To do */
function todoTab() {
  var a = tasks(), h = askPart(); if (h && a.length) h += h2('Other things', a.length);
  if (a.length) h += sec(a.map(function (x) { var k = 't:' + x.k; return grp(tx(esc(x.t), esc(x.s)).replace(/<\/span>$/, x.late ? '<span class="stt">' + esc(x.late) + '</span></span>' : '</span>') + (/^(go|link|pop):/.test(x.act) ? '<button type="button" class="ab" data-' + { go: 'le', link: 'link', pop: 'pop' }[x.act.split(':')[0]] + '="' + esc(x.act.slice(x.act.indexOf(':') + 1)) + '">' + x.b + '</button>' : opb(k, x.b, x.act)), k); }).join(''));
  if (!W || !FW && !err.F) h += sec(skel(3)); else if (!a.length && !h) h += note(S.done.length ? 'Everything for today is done.' : 'Nothing is due today.');
  if (err.W) h += '<p class="m">Monitoring and Evaluation did not open. ' + esc(err.W) + '</p>';
  if (S.done.length) h += h2('Done today') + sec(S.done.slice().reverse().map(function (d) { return grp(tx(esc(d.t), esc(d.s)) + (d.undo ? '<button type="button" class="ab" data-undo="' + esc(d.undo) + '">Undo</button>' : '<span class="st k">Done</span>')); }).join(''));
  return h + coverPart() + supervision();
}
function supervision() {
  if (view !== 'principal' || A.noSchool || !W || !W.sup) return '';
  var a = W.sup, due = a.filter(function (s) { return ended(s.p); }), log = a.filter(function (s) { return s.done; }).length;
  var near = a.filter(function (s) { return started(s.p) || s.done; }), rest = a.filter(function (s) { return near.indexOf(s) < 0; }), show = S.al.sv ? a : near.concat(rest.slice(0, 1));
  return h2('Premises supervision', a.length ? log + ' of ' + Math.max(due.length, log) + ' logged' : '') + (a.length ? sec(show.map(function (s) {
    var late = !s.done && ended(s.p), r = reminded('sup:' + s.p);
    return grp(tm(s.p) + '<span class="tx"><strong>' + esc(s.name) + '</strong>' + (s.done ? '<span class="m">' + (s.na ? '<b class="late">Could not do it. </b>' : s.where ? esc(s.where) + '. ' : '') + esc(s.text) + '</span>' + (s.follow ? '<span class="fu">Follow-up: ' + esc(s.follow) + '</span>' : '') : late ? '<span class="stt">Not logged</span>' : '<span class="m">' + (started(s.p) ? 'On duty now' : 'Later') + '</span>') + '</span>' + (s.done ? '<span class="st k">Logged</span>' : late ? '<button type="button" class="ab" data-rm="sup:' + s.p + '" data-to="' + esc(s.email) + '"' + (r ? ' disabled' : '') + '>' + (r ? 'Reminded' : 'Remind') + '</button>' : ''));
  }).join('') + (a.length > near.length + 1 || S.al.sv ? '<button type="button" class="lk ln" data-al="sv">' + (S.al.sv ? 'Show fewer' : 'Show the whole day') + '</button>' : '')) : note('No premises supervision is timetabled for today.'));
}

/* ---------------------------------------------------------------- Students */
function keyOf(c) { return view === 'principal' ? gradeOf(c) || cname(c) : c; }
function studentsTab() {
  if (view === 'teacher' && !A.me.classes.length) return note('You are not a class teacher, so there is no class to follow here. Use the search button to find a student you teach.');
  var ks = [], h = A.noSchool ? [] : home(), a = longAbsent(), nav = '';
  if (view !== 'teacher') {
    classes().forEach(function (c) { var k = keyOf(c.id); if (ks.indexOf(k) < 0) ks.push(k); });
    ks.sort(function (x, y) { return (parseInt(x) || 99) - (parseInt(y) || 99) || x.localeCompare(y); }); if (ks.indexOf(S.sf) < 0) S.sf = '';
    nav = chips([['sf', '', 'All', !S.sf]].concat(ks.map(function (k) { return ['sf', k, (view === 'principal' && /^\d+$/.test(k) ? 'Grade ' : '') + cname(k), S.sf === k]; })));
    if (S.sf) { a = a.filter(function (c) { return keyOf(c.c) === S.sf; }); h = h.filter(function (x) { return keyOf(x.classId.trim()) === S.sf; }); }
  }
  return nav + h2('Absent ' + lim() + ' days or more', FW ? a.length : '') + (!FW ? sec(err.F ? '<p class="nt">' + esc(err.F) + '</p>' : skel(5)) : a.length ? sec(more('ab', a, 5, function (c) { return absRow(c, 'a:'); })) : note('Nobody today.')) + h2('Sent home', h.length) + (h.length ? sec(h.map(homeRow).join('')) : note('Nobody was sent home today.'));
}
function homeRow(h) { return grp(tm(+h.fromPeriod) + '<button type="button" class="tx" data-pop="home1:' + esc(h.studentId) + '"><strong>' + esc(h.studentName) + ', ' + esc(cname(h.classId)) + '</strong><span class="m">' + esc(h.reason) + '</span>' + (h.emailed ? '' : mailEnd(h) ? '<span class="stt">Parent not emailed</span>' : '<span class="m">' + (h.hasEmail ? 'No email sent' : 'No parent email on file') + '</span>') + '</button>' + (h.emailed ? '<span class="st k">Emailed</span>' : mailEnd(h) ? '<button type="button" class="ab" data-mail="' + esc(h.studentId) + '" data-till="' + mailEnd(h) + '">Email parent</button>' : '')); }

/* ---------------------------------------------------------------- drawing */
function sub_() {
  if (S.tab === 'lessons') return S.ls === 'week' && TT ? dt(TT.days[0]).getDate() + (dt(TT.days[0]).getMonth() === dt(TT.days[4]).getMonth() ? '' : ' ' + MON[dt(TT.days[0]).getMonth()]) + ' to ' + dt(TT.days[4]).getDate() + ' ' + MON[dt(TT.days[4]).getMonth()] : longDay(A.date);
  if (S.tab === 'todo') { if (!W || !FW && !err.F) return longDay(A.date); var n = tasks().length + (AB ? AB.ask.length : 0); return n ? n + ' to do today' : 'Nothing left for today'; }
  return view === 'principal' ? 'Whole school' : view === 'lead' ? 'Grade ' + A.me.grades.join(' and ') : A.me.classes.length ? 'My class, ' + esc(A.me.classes.map(cname).join(', ')) : longDay(A.date);
}
function page() {
  var T = { lessons: 'Lessons', todo: 'To do', students: 'Students' }[S.tab], hd = T ? top(T, A ? sub_() : '&nbsp;') : homeHead();
  if (!A) return hd + '<div class="sc"><div class="in">' + (err.A ? sec('<p class="nt"><b>This did not open.</b> ' + esc(err.A) + '</p><div class="ch">' + (/sign in again/i.test(err.A) ? '<button type="button" data-signin="1">Sign in again</button>' : '<button type="button" data-again="all">Try again</button>') + '<button type="button" data-go="apps">Open the apps</button></div>') : sec(skel(4)) + sec(skel(5))) + '</div></div>';
  return hd + '<div class="sc"><div class="in">' + ({ lessons: lessonsTab, todo: todoTab, students: studentsTab }[S.tab] || homeTab)() + '</div></div>' + foot();
}
/** Draws the tab again. The open form is moved over as it is, so nothing typed is lost. */
function render() {
  if (!el || el.hidden) return;
  var old = $('box'), sc = el.querySelector('.sc'), ch = el.querySelector('.chips'), y = sc ? sc.scrollTop : 0, x = ch ? ch.scrollLeft : 0, act = document.activeElement, keepF = old && old.contains(act);
  if (old) old.remove();
  el.innerHTML = page(); app.plus(!!A && !S.op, !!A && !!canMark());
  if (A && S.pop && S.pop !== 'form') drawPop();
  if (S.op) { var n = $('box'); if (n && old) { n.replaceWith(old); if (keepF) act.focus({ preventScroll: true }); } else if (!n && !busy) { S.op = ''; P = null; seq++; return render(); } }
  sc = el.querySelector('.sc'); if (sc) sc.scrollTop = y; ch = el.querySelector('.chips'); if (ch) ch.scrollLeft = x;
}
function go(tab, top_) { S.tab = tab; app.tab(tab); render(); var sc = el.querySelector('.sc'); if (top_ && sc) sc.scrollTop = 0; }
function shell(t, s, b, fo) { return '<div class="scrim" data-bg="1"></div><div class="sheet' + (/type="search"/.test(b) ? ' full' : '') + '" role="dialog" aria-modal="true" aria-label="' + esc(t) + '"><div class="sh-top"><div><h2>' + esc(t) + '</h2>' + (s ? '<p>' + esc(s) + '</p>' : '') + '</div><button type="button" class="sh-x" data-x="1" aria-label="Close">' + IC.x + '</button></div><div class="bd">' + b + '</div>' + (fo ? '<div class="fo" id="fo">' + fo + '</div>' : '') + '</div>'; }
function openPop(k) { S.op = ''; P = null; seq++; S.pop = k; render(); }
function shut() { if (busy) return; S.op = ''; S.pop = null; P = null; S.f = ''; S.chg = ''; seq++; $('pop').innerHTML = ''; render(); }


/* ---------------------------------------------------------------- forms: inside a row, or in a pop-up */
/** p: { t title, s sub, b body, btn, ok function, extra } */
function show(p) {
  P = p; var foot = (p.btn ? '<button type="button" class="b" data-ok="1">' + p.btn + '</button>' : '') + (p.extra || '');
  if (S.op && $('box')) { $('box').innerHTML = (p.top || '') + p.b + '<div id="perr" role="alert"></div><div class="acts">' + foot + '</div>'; return; }
  S.pop = 'form'; $('pop').innerHTML = shell(p.t, p.s, p.b + '<div id="perr" role="alert"></div>', foot); document.querySelector('[data-x]').focus();
}
/** Opens at once with grey lines, then shows what comes back, unless the person has moved on. */
function wait(t, fn, args, then) {
  var n = ++seq; show({ t: t, b: skel(4) });
  read(fn, args, function (v) { if (n === seq) then(v); }, function (m) { if (n === seq) show({ t: t, b: none(esc(m)) }); });
}
function close_() { if (busy) return; seq++; P = null; if (S.op) { S.op = ''; return render(); } if (from_) { S.pop = from_; from_ = null; return render(); } shut(); }
function perr(m) { var e = $('perr'); if (e) { e.innerHTML = m ? '<p class="bad">' + esc(m) + '</p>' : ''; if (m) e.scrollIntoView({ block: 'nearest' }); } else if (m) toast(m, 1); }
/** Saves once: the buttons stay off until the answer comes. */
function save(fn, args, done) {
  if (busy) return; busy = true; perr('');
  var l = [].slice.call(document.querySelectorAll('.acts button,.fo button')), b = document.querySelector('[data-ok]'), t = b && b.textContent; l.forEach(function (x) { x.disabled = true; }); if (b) b.textContent = 'Saving…';
  var back = function (m) { busy = false; l.forEach(function (x) { x.disabled = false; }); if (b) b.textContent = t; perr(m); };
  run_(fn, args, function (v) { if (v && v.success === false) return back(v.error || 'It was not saved.'); busy = false; done(v); }, back);
}
/** A button that saves straight away, such as Remind. */
function quick(el, fn, args, done) {
  if (busy) return; busy = true; var t = el.textContent; el.disabled = true; el.textContent = 'Saving…';
  var back = function (m) { busy = false; el.disabled = false; el.textContent = t; toast(m, 1); render(); };
  run_(fn, args, function (v) { if (v && v.success === false) return back(v.error || 'It was not saved.'); busy = false; done(v); }, back);
}
function fld(l, inner) { return '<div class="f">' + (l ? '<span>' + l + '</span>' : '') + inner + '</div>'; }
function opts(k, l, multi) { return '<div class="ch" data-k="' + k + '"' + (multi ? ' data-multi="1"' : '') + '>' + l.map(function (o) { var v = Array.isArray(o) ? o[0] : o, n = Array.isArray(o) ? o[1] : o, on = multi ? (F[k] || []).indexOf(v) >= 0 : F[k] === v; return '<button type="button" data-v="' + esc(v) + '" aria-pressed="' + on + '">' + esc(n) + '</button>'; }).join('') + '</div>'; }
function area(id, ph, v) { return '<textarea id="' + id + '" aria-label="' + esc(ph || 'Text') + '" placeholder="' + esc(ph || '') + '">' + esc(v || '') + '</textarea>'; }
function val(id) { var e = $(id); return e ? e.value.trim() : ''; }
function days_(c) { return FW && FW.cases.filter(function (x) { return x.id === c; })[0]; }

/* absence: what was done so far */
function history_(c, n) {
  var a = c.actions.filter(function (x) { return x.type !== 'Reminder'; }), T = { Call: 'Call', Meeting: 'Meeting', HomeVisit: 'Home visit', Note: 'Note', MinistryReport: 'Report sent to the Ministry' };
  if (!a.length) return '';
  return '<div class="hs">' + a.slice(0, n || 99).map(function (x) {
    var st = x.state === 'Planned' ? ' planned for ' + x.plannedLabel + (x.time ? ', ' + x.time : '') : x.state === 'Missed' ? ' did not happen' : '';
    return '<div><b>Day ' + x.day + '</b> ' + T[x.type] + st + (x.said ? ': ' + esc(x.said) : '') + (x.note ? '. ' + esc(x.note) : '') + (x.agreement ? '. Agreed: ' + esc(x.agreement) : '') + ' <i>' + esc(x.by) + ', ' + esc(x.label) + '</i>' + (x.undo ? ' <button type="button" class="lk" style="min-height:0" data-undo="' + esc(x.id) + '">Take back</button>' : '') + '</div>';
  }).join('') + (a.length > (n || 99) ? '<div class="m">And ' + (a.length - n) + ' more</div>' : '') + '</div>';
}
function caseForm(id, then) { var k = days_(id); wait(k ? k.name + ', ' + cname(k.c) : 'Student', 'getCase', [id], function (r) { then(r.c); }); }
function saved(words, v) { finish(words, v && v.id); loadF(); }
function head_(c) { return { t: nice(c.name) + ', ' + cname(c.c), s: 'Absent ' + pl(c.days, 'day', 'days') + ' in a row, since ' + c.since }; }
function put(c, p) { var h = head_(c); p.t = h.t; p.s = h.s; show(p); }
function pdf(id) {
  var b = document.querySelector('[data-pdf]'), t = b && b.textContent; if (b) { b.disabled = true; b.textContent = 'Making the PDF…'; }
  var end = function () { if (b) { b.disabled = false; b.textContent = t; } };
  run_('caseReport', [id], function (r) { end(); if (!r.success) return perr(r.error); var s = atob(r.base64), u = new Uint8Array(s.length), i; for (i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([u], { type: 'application/pdf' })); a.download = r.filename; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 9000); }, function (m) { end(); perr(m); });
}
var PDF = '<button type="button" class="sec2" data-pdf="1">Case report (PDF)</button>';

var FORM = {
  call: function (id) { caseForm(id, function (c) { F.said = ''; put(c, { b: history_(c, 4) + fld('What did the parent say?', opts('said', FW.said)) + fld('', area('nt', 'What was said?')), btn: 'Save call', ok: function () { if (!F.said) return perr('Choose what the parent said.'); save('saveFollow', [{ caseId: id, type: 'Call', said: F.said, note: val('nt') }], function (v) { saved('Call saved', v); }); } }); }); },
  meeting: function (id) { caseForm(id, function (c) { put(c, { b: history_(c, 4) + '<div class="r2">' + fld('Date of the meeting', '<input type="date" id="d1" min="' + A.date + '">') + fld('Time', '<input type="time" id="t1">') + '</div>' + fld('Plan to bring ' + esc(first(nice(c.name))) + ' back', area('nt', 'What the parent said on the call, and the plan')), btn: 'Save plan', ok: function () { if (!val('d1')) return perr('Choose the date.'); if (!val('nt')) return perr('Write the plan to bring the student back.'); save('saveFollow', [{ caseId: id, type: 'Meeting', planned: val('d1'), time: val('t1'), note: val('nt') }], function (v) { saved('Meeting planned', v); }); } }); }); },
  visit: function (id) { caseForm(id, function (c) { F.done = 'plan'; var draw = function () { var d = F.done === 'done', o = { d: val('d1') || (d ? A.date : ''), n: val('nt'), a: val('ag') }; put(c, { b: history_(c, 4) + fld(c.stage === 'ministry' ? 'Second home visit' : 'Home visit', opts('done', [['plan', 'Planned'], ['done', 'Done']])) + '<div class="r2">' + fld('Date of the visit', '<input type="date" id="d1" value="' + (d && o.d > A.date ? A.date : !d && o.d < A.date ? '' : o.d) + '" ' + (d ? 'max' : 'min') + '="' + A.date + '">') + (d ? '' : fld('Time', '<input type="time" id="t1">')) + '</div>' + fld('', area('nt', d ? 'Who went, and what was discussed?' : 'Who goes, and what will you discuss?', o.n)) + (d ? fld('Agreement with the parents', area('ag', 'When and how will ' + first(nice(c.name)) + ' return?', o.a)) : ''), btn: 'Save visit', ok: function () { if (!val('d1')) return perr('Choose the date.'); if (d && !val('ag')) return perr('Write what was agreed with the parents.'); save('saveFollow', [{ caseId: id, type: 'HomeVisit', planned: val('d1'), time: val('t1'), note: val('nt'), agreement: val('ag'), done: d }], function (v) { saved(d ? 'Visit saved' : 'Visit planned', v); }); } }); P.on = function (k) { if (k === 'done') draw(); }; }; draw(); }); },
  result: function (id) { caseForm(id, function (c) { F.hap = 'yes'; var act = c.actionId, draw = function () { var y = F.hap === 'yes', n = val('nt'), a = val('ag'); put(c, { b: history_(c, 3) + fld('Did it happen?', opts('hap', [['yes', 'Yes'], ['no', 'No']])) + fld('', area('nt', y ? 'What was said?' : 'Why not? You can plan a new date after this.', n)) + (y ? fld('What was agreed?', area('ag', 'When and how will ' + first(nice(c.name)) + ' return?', a)) : ''), btn: 'Save', ok: function () { if (y && !val('ag')) return perr('Write what was agreed.'); if (!y && !val('nt')) return perr('Write why it did not happen.'); save('finishFollow', [{ id: act, happened: y, note: val('nt'), agreement: val('ag') }], function () { saved('Notes saved'); }); } }); P.on = function (k) { if (k === 'hap') draw(); }; }; draw(); }); },
  report: function (id) { caseForm(id, function (c) { put(c, { b: history_(c, 5) + '<p>The case report has every absence, call, meeting and visit. The app does not send it: download it, send it to the Ministry, then mark it as sent.</p>', btn: 'Mark as sent', extra: PDF, id: id, ok: function () { save('saveFollow', [{ caseId: id, type: 'MinistryReport' }], function (v) { saved('Marked as sent', v); }); } }); }); },
  notes: function (id) { caseForm(id, function (c) { put(c, { b: (history_(c) || none('Nothing is written yet.')) + (c.canAct ? fld('Add a note', area('nt', 'Write a note')) : ''), btn: c.canAct ? 'Save note' : '', extra: c.canPlan ? PDF : '', id: id, ok: function () { if (!val('nt')) return perr('Write the note.'); save('saveFollow', [{ caseId: id, type: 'Note', note: val('nt') }], function (v) { saved('Note saved', v); }); } }); }); },
  'case': function (id) { caseForm(id, function (c) {
    var b = []; if (c.canAct && c.open) b.push(['call', 'Log a call']); if (c.canPlan && c.open) b.push(['meeting', 'Plan a meeting'], ['visit', 'Home visit']); if (c.need === 'result' && c.canPlan) b.push(['result', 'Write notes']); if (c.canReport && c.report) b.push(['report', 'Mark report as sent']);
    put(c, { b: '<p><span class="stt ' + (c.need || c.report ? '' : 'k') + '">' + esc(c.text) + '</span>' + (c.teachers ? '<span class="m">Class teacher: ' + esc(c.teachers) + (c.lead ? '. Leading Teacher: ' + esc(c.lead) : '') + '</span>' : '') + '</p>' + (b.length ? '<div class="ch">' + b.map(function (x) { return '<button type="button" data-form="' + x[0] + ':' + id + '">' + x[1] + '</button>'; }).join('') + '</div>' : '') + (history_(c) || none('Nothing is written yet.')) + (c.canAct ? fld('Add a note', area('nt', 'Write a note')) : ''), btn: c.canAct ? 'Save note' : '', extra: c.canPlan ? PDF : '', id: id, ok: function () { if (!val('nt')) return perr('Write the note.'); save('saveFollow', [{ caseId: id, type: 'Note', note: val('nt') }], function (v) { saved('Note saved', v); }); } });
  }); },

  student: function (id) {
    wait('Student', 'getStudent', [id], function (s) {
      var c = cur(), l = c === null ? null : s.lessons.filter(function (x) { return x.p === c; })[0], where = A.noSchool ? 'No school today' : s.home ? 'Sent home today' : s.today === 'Absent' ? 'Not in school today' : c === null ? 'No lesson at this time' : l ? cname(s.c) + ', ' + (c === reg() ? 'register' : sj(l.s)) + withWho(s.c, c, l.s) : c === reg() ? cname(s.c) + ', register' : 'No lesson in ' + pn(c);
      var k = caseOf(s.id);
      show({ t: nice(s.name), s: cname(s.c) + ', ' + s.id, b: line('Now', esc(where)) + (s.full ? (s.today ? line('Register today', esc(s.today + (s.note ? ', ' + s.note : ''))) : '') + (s.rate === null || s.rate === undefined ? '' : line('This term', s.rate + '% in school, ' + pl(s.absent, 'day', 'days') + ' absent' + (s.run ? ', ' + s.run + ' in a row now' : ''), '', s.rate < A.threshold ? 'stt' : 'm')) + (s.run ? line('Medical certificate', s.certificate ? shortDay(s.certificate.from) + ' to ' + shortDay(s.certificate.to) : 'Not received') : '') : '') + (k ? '<button type="button" class="lk" data-form="case:' + k.id + '">Open the absence case</button>' : '') });
    });
  },
  home1: function (id) {
    var h = A.home.filter(function (x) { return x.studentId === id; })[0]; if (!h) return shut();
    show({ t: h.studentName, s: cname(h.classId) + ', sent home from ' + pn(h.fromPeriod), b: line('Reason', esc(h.reason + (h.note ? '. ' + h.note : ''))) + line('Recorded by', esc(h.recordedBy + ' at ' + h.time)) + line('Parent email', h.emailed ? 'Sent' : h.hasEmail ? 'Not sent' : 'No email address on file'), btn: mailEnd(h) ? 'Email parent' : '', till: mailEnd(h), extra: h.canUndo ? '<button type="button" class="sec2" data-uh="' + esc(id) + '">Undo sent home</button>' : '', ok: function () { save('emailParent', [id], function (x) { shut(); toast('Emailed ' + x.to); loadA(); }); } });
  },

  'new': function () {
    var ok = W && W.ok, l = startLesson(), q = [
      ['le', l, 'Mark attendance', l && !A.noSchool ? esc(title(byKey(l))) + ', ' + per(byKey(l).p).from : '', 'cal', 'sky', l && !A.noSchool],
      ['form', 'home', 'Send a student home', 'Marks the rest of the day Excused', 'house', 'red', !A.noSchool],
      ['form', 'calls', 'Log a parent call', 'For a student who is absent', 'phone', 'green', FW && FW.cases.some(function (c) { return c.canAct; })],
      ['pop', 'cov', 'Assign a substitute', cover().filter(function (x) { return x.gap && !ended(x.p); }).length + ' lessons with no teacher', 'people', 'amber', A.me.canSub && !A.noSchool],
      ['form', 'duty', 'Log a duty', 'One that is not on your timetable', 'eye', 'green', ok && W.canLog && !A.noSchool],
      ['form', 'mtg', 'Log a meeting', 'Department or grade', 'people', 'sky', ok && W.week],
      ['form', 'week', 'Weekly report', ok && W.week ? 'Due ' + shortDay(W.week.report.due) + ' at ' + W.week.report.due.slice(11) : '', 'file', 'purple', ok && W.week],
      ['form', 'absence', 'Report my absence', 'So that your lessons can be covered', 'away', 'amber', AB],
      ['form', 'leave', 'Grant official leave', 'School events and approved leave', 'cal', 'amber', A.me.admin]
    ].filter(function (x) { return x[6]; }), links = [['me/observations', 'Observations and reviews'], ['me/reflection', 'Write a reflection'], ['shine/myshine', 'My Shine']];
    show({ t: 'Quick actions', b: q.map(function (x) { return '<button type="button" class="qr" data-' + x[0] + '="' + esc(x[1]) + '"><span class="ic c-' + x[5] + '">' + IC[x[4]] + '</span><span><b>' + x[2] + '</b><small>' + x[3] + '</small></span></button>'; }).join('') + '<div class="lab">Open in the app</div><div class="ch">' + links.map(function (x) { return '<button type="button" data-link="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>' });
  },
  /** Choose the student first, then write the call. The ones who need a call today come first. */
  calls: function () {
    var a = FW.cases.filter(function (c) { return c.canAct; }).sort(function (x, y) { return (y.mine && y.need === 'call' ? 1 : 0) - (x.mine && x.need === 'call' ? 1 : 0) || y.days - x.days; });
    show({ t: 'Log a parent call', s: 'Choose the student', b: a.map(function (c) { return '<button type="button" class="pic" data-form="call:' + esc(c.id) + '"><strong>' + esc(c.name) + ', ' + esc(cname(c.c)) + '</strong><span class="m">Absent ' + pl(c.days, 'day', 'days') + (c.mine && c.need === 'call' ? '. <b class="late">Call today</b>' : '') + '</span></button>'; }).join('') });
  },
  absence: function () {
    var A0 = !A.noSchool && !(A.lessons.some(mineToo) && A.lessons.filter(mineToo).every(function (l) { return ended(l.p); })), nx = A.tomorrow && A.tomorrow.date, has = function (d) { return AB.mine.some(function (r) { return r.date === d && r.status !== 'Declined'; }); };
    var l = []; if (A0 && !has(A.date)) l.push([A.date, 'Today, ' + shortDay(A.date).slice(4)]); if (nx && !has(nx)) l.push([nx, daysTo(nx) === 1 ? 'Tomorrow, ' + shortDay(nx).slice(4) : shortDay(nx)]); l.push(['more', 'Other days']);
    F.day = l[0][0]; F.type = '';
    var draw = function () {
      var o = { n: val('nt'), a: val('d1'), b: val('d2') }, one = F.day !== 'more', ls = one ? (F.day === A.date ? A.lessons : A.tomorrow.lessons).filter(mineToo) : [];
      F.ls = ls;
      show({ t: 'Report my absence', s: 'For substitution only. Send your official leave request as usual.', b: fld('Why?', opts('type', AB.types)) + fld('Which day?', opts('day', l)) + (one ? '' : '<div class="r2">' + fld('First day', '<input type="date" id="d1" min="' + A.date + '" value="' + o.a + '">') + fld('Last day', '<input type="date" id="d2" min="' + A.date + '" value="' + o.b + '">') + '</div>') + fld('Reason', area('nt', 'Write the reason', o.n)) + (ls.length ? fld('Work for your lessons <i>(you can add it later)</i>', ls.map(function (x, i) { return '<details class="wkd"><summary>' + tm(x.p) + '<strong>' + esc(title(x)) + '</strong><em>Add work</em></summary>' + area('w' + i, 'What should the class do?') + '</details>'; }).join('')) : one ? '' : '<p class="hint">You can add work for each day after you send this.</p>') + '<p class="hint">This goes to ' + esc(AB.hod) + ' and the substitution team. Only they and the Principal can see the reason.</p>',
        btn: 'Send', ok: function () {
          if (!F.type) return perr('Choose why you will be absent.'); if (!one && !val('d1')) return perr('Choose the first day.'); if (val('nt').length < 3) return perr('Write the reason.');
          var w = {}; F.ls.forEach(function (x, i) { var v = val('w' + i); if (v) w[wkey(x)] = v; });
          save('sendAbsence', [{ type: F.type, reason: val('nt'), from: one ? F.day : val('d1'), to: one ? '' : val('d2'), work: w }], function (v) { shut(); toast('Sent to ' + v.hod + ' and the substitution team' + (v.mailFailed ? '. The email did not go out, so please tell them' : ''), v.mailFailed); S.tab === 'home' || go('home', 1); loadB(); });
        } });
      P.on = function (k) { if (k === 'day') draw(); };
    };
    draw();
  },
  absedit: function (id) { var r = reqOf(id); F.type = r.type; show({ t: 'Change my absence', s: longDay(r.date) + '. To change the day, cancel it and send a new one.', b: fld('Why?', opts('type', AB.types)) + fld('Reason', area('nt', 'Write the reason', r.reason)), btn: 'Save', ok: function () { if (val('nt').length < 3) return perr('Write the reason.'); save('changeAbsence', [{ id: id, type: F.type, reason: val('nt') }], function () { shut(); toast('Changed'); loadB(); }); } }); },
  abscancel: function (id) { var r = reqOf(id); show({ t: 'Cancel my absence?', s: longDay(r.date), b: '<p>' + (r.status === 'Accepted' ? 'Your lessons come back to you, and the substitutes for that day are taken away. ' : '') + esc(r.hod).replace(/^the/, 'The') + ' and the substitution team are told.</p>', btn: 'Yes, cancel it', ok: function () { save('cancelAbsence', [{ id: id }], function () { shut(); toast('Cancelled'); loadB(); loadA(); }); } }); },
  abswork: function (id, i) { var r = reqOf(id), l = r.lessons[+i]; show({ t: title(l), s: longDay(r.date) + ' at ' + per(l.p).from, b: fld('Work for this lesson', area('nt', 'What should the class do?', l.work)) + '<p class="hint">The substitute sees this in Teacher Connect.</p>', btn: 'Save', ok: function () { var w = {}; r.lessons.forEach(function (x, n) { var v = n === +i ? val('nt') : x.work; if (v) w[x.k] = v; }); save('saveAbsenceWork', [{ id: id, work: w }], function () { l.work = val('nt'); var b = from_; from_ = null; if (b) { P = null; seq++; openPop(b); } else shut(); toast('Saved'); loadB(); }); } }); },
  decline: function (id) { var r = reqOf(id); show({ t: 'Decline, ' + r.name, s: longDay(r.date), b: fld('Why? The teacher sees this.', area('nt', 'Write a short reason')) + (r.status === 'Accepted' ? '<p class="hint">The substitutes for that day are taken away.</p>' : ''), btn: 'Decline', ok: function () { if (!val('nt')) return perr('Write why, so that the teacher knows.'); save('answerAbsence', [{ id: id, accept: false, note: val('nt') }], function () { S.op = ''; shut(); toast('Declined. ' + first(r.name) + ' is told'); loadB(); loadA(); }); } }); },
  /** Substitutes for one absent teacher's day: the lessons, the register and premises supervision. */
  cover: function (date, email) {
    wait('Choose substitutes', 'getCover', [{ date: date, email: email }], function (r) {
      F.cv = r; r.lessons.forEach(function (l) { l.subName = nice(l.subName); }); r.rows = r.lessons.map(function (l) { return { p: l.p, t: title(l), sub: l.subName, c: l.c, s: l.s }; }).concat(r.duties.map(function (d) { return { p: d.p, t: 'Premises supervision', sub: nice(d.sub), d: 1 }; })).sort(function (a, b) { return a.p - b.p; }); drawCover();
    });
  },
  find: function () { S.q = ''; show({ t: 'Find', b: '<input type="search" id="q" autocomplete="off" placeholder="Student, teacher or class" aria-label="Student, teacher or class"><div id="found"></div>' }); $('q').focus(); },
  home: function () { studentForm('Send a student home', function () { F.period = String(cur() === null || cur() === reg() ? (A.periods.filter(function (p) { return !p.reg && !ended(p.p); })[0] || { p: '' }).p : cur()); return fld('From', opts('period', slots().filter(function (p) { return !p.reg; }).map(function (p) { return [String(p.p), 'P' + p.p + ', ' + p.from]; }))) + fld('Reason', opts('why', ['Illness', 'Parent request', 'Family emergency', 'Other'])) + fld('', area('nt', 'Note (optional)')) + '<p class="hint">The rest of the day is marked Excused. No email goes to the parent until you press Email parent.</p>'; }, 'Send home', function (st) {
    if (!F.period) return perr('Choose the period.'); if (!F.why) return perr('Choose a reason.');
    save('sendHome', [st.studentId, A.date, F.period, F.why, val('nt')], function (r) { loadA(); show({ t: nice(r.studentName), s: 'Sent home from ' + pn(F.period), b: '<p>Recorded. ' + (r.lessonsUpdated ? pl(r.lessonsUpdated, 'lesson is', 'lessons are') + ' marked Excused.' : 'There are no more lessons today.') + '</p>' + (r.mailLeft ? '<p class="hint">You can email the parent for the next ' + r.mailLeft + ' minutes.</p>' : ''), btn: r.mailLeft ? 'Email parent' : '', till: Date.now() + (r.mailLeft || 0) * 60000, extra: '<button type="button" class="sec2" data-x="1">Close</button>', ok: function () { save('emailParent', [st.studentId], function (x) { shut(); toast('Emailed ' + x.to); loadA(); }); } }); });
  }); },
  leave: function () { studentForm('Grant official leave', function () { return '<div class="r2">' + fld('From', '<input type="date" id="d1" value="' + A.date + '">') + fld('To', '<input type="date" id="d2" value="' + A.date + '">') + '</div>' + fld('Reason', opts('why', [['School representation (sports/inter-school)', 'School representation'], ['National representation', 'National representation'], ['Parent-requested authorised release', 'Parent request'], ['Other approved leave', 'Other']])); }, 'Grant leave', function (st) {
    var a = val('d1'), b = val('d2'); if (!a || !b) return perr('Choose both dates.'); if (b < a) return perr('The last day is before the first day.'); if (!F.why) return perr('Choose a reason.');
    save('grantLeave', [st.studentId, a, b, F.why], function (r) { shut(); toast('Leave granted for ' + pl(r.datesUpdated.length, 'school day', 'school days')); loadA(); loadF(); });
  }); },

  duty: function (p) {
    var o = W.dutyOptions, a = p === undefined ? null : +p; F.loc = []; F.fu = 'NONE'; F.na = '';
    show({ t: a === null ? 'Log another duty' : 'Premises supervision', s: a === null ? 'Today' : pn(a) + ', ' + per(a).from + ' to ' + per(a).to,
      b: (a === null ? fld('When', opts('type', o.types)) : '') + fld('Where did you go?', opts('loc', o.locations, 1)) + fld('What did you see?', '<div class="ch" style="margin-bottom:8px"><button type="button" data-fill="nt|Nothing to report">Nothing to report</button></div>' + area('nt', 'Write what you saw')) + fld('Follow-up', opts('fu', Object.keys(o.follow).map(function (k) { return [k, k === 'NONE' ? 'None' : o.follow[k]]; }))) + (a === null ? '' : fld('', opts('na', [['yes', 'I could not do this duty']]))),
      btn: 'Save log', ok: function () {
        if (a === null && !F.type) return perr('Choose when the duty was.'); if (F.na !== 'yes' && !F.loc.length) return perr('Choose where.'); if (!val('nt')) return perr(F.na === 'yes' ? 'Write why you could not do it.' : 'Write what you saw, or press Nothing to report.');
        save('saveDuty', [{ date: A.date, kind: a === null ? 'ADDITIONAL' : 'ASSIGNED', period: a === null ? '' : a, duty_type: F.type || '', locations: F.loc, observations: val('nt'), follow_up: F.fu, na: F.na === 'yes' }], function () { finish('Logged'); duties().forEach(function (x) { if (x.p === a) x.done = 1; }); render(); loadW(); });
      } });
  },
  mtg: function (type) {
    wait('Log a meeting', 'getMeetingForm', [], function (r) {
      var o = r.options; F.mt = type || 'DEPT'; F.att = [];
      var scopes = function () { return F.mt === 'DEPT' ? o.depts.map(function (d) { return [d.id, d.name]; }) : o.grades.map(function (g) { return [g, 'Grade ' + g]; }); };
      var rl = function () { return o.roles.filter(function (x) { return x.role === (F.mt === 'DEPT' ? 'HOD' : 'LT'); })[0]; };
      var people = function () { F.att = ((F.mt === 'DEPT' ? o.byDept : o.byGrade)[F.sc] || []).map(function (x) { return x.id; }); };
      var pre = function () { var s = scopes(), q = rl(), h = q ? F.mt === 'DEPT' ? q.scope : q.scope.replace(/[^0-9]/g, '') : ''; F.sc = (s.filter(function (x) { return x[0] === h; })[0] || s[0] || [''])[0]; people(); };
      var draw = function () {
        var k = { ag: val('ag'), de: val('de') }, l = (F.mt === 'DEPT' ? o.byDept : o.byGrade)[F.sc] || [];
        show({ t: 'Log a meeting', b: fld('Meeting', opts('mt', [['DEPT', 'Department'], ['GRADE', 'Grade']])) + fld(F.mt === 'DEPT' ? 'Department' : 'Grade', opts('sc', scopes())) + fld('Date', '<input type="date" id="md" max="' + r.today + '" value="' + (F.md || r.today) + '">') + fld('Who came? Tap a name to take it off', opts('att', l.map(function (x) { return [x.id, x.name]; }), 1)) + fld('Agenda', area('ag', 'Agenda', k.ag)) + fld('What was decided', area('de', 'What was decided', k.de)), btn: 'Save meeting', ok: function () {
          var q = rl() || o.roles[0]; if (!val('ag')) return perr('Add the agenda.'); if (!F.att.length) return perr('Mark who came.'); if (!val('de')) return perr('Write what was decided.');
          save('saveMeeting', [{ type: F.mt, role_id: q ? q.id : '', date: val('md'), scope_value: F.sc, title: '', attendees: F.att, others: '', agenda: val('ag'), decisions: val('de'), minutes_link: '', actions: [], status: 'FINAL' }], function () { finish('Meeting saved'); loadW(); });
        } });
        P.on = function (k) { if (k === 'mt' || k === 'sc') { F.md = val('md'); k === 'mt' ? pre() : people(); draw(); } };
      };
      pre(); draw();
    });
  },
  week: function () {
    wait('Your weekly report', 'getMyWeek', [], function (r) {
      if (r.report.status === 'SUBMITTED') return FORM.wreport(r.report.id);
      var t = r.report, send = function (sub) { var p = { week_start: r.week.start, highlights: val('w1'), concerns: val('w2'), support_needed: val('w3'), next_week: val('w4'), submit: sub }; if (sub && !p.highlights && !p.concerns && !p.support_needed && !p.next_week) return perr('Write at least one part before you send it.'); save('saveWeek', [p], function () { if (sub) finish('Sent'); else { close_(); toast('Draft saved'); } loadW(); }); };
      show({ t: 'Your weekly report', s: 'Week of ' + shortDay(r.week.start) + ', due ' + shortDay(r.week.due) + ' ' + r.week.due.slice(11), b: '<p class="m">' + r.summary.tasks.filter(function (x) { return x.expected; }).map(function (x) { return esc(x.name) + ' ' + x.done + ' of ' + x.expected; }).join(', ') + '</p>' + fld('What went well', area('w1', 'What went well', t.highlights)) + fld('Concerns', area('w2', 'Concerns', t.concerns)) + fld('Support you need from the Principal', area('w3', 'Support you need', t.support_needed)) + fld('Plan for next week', area('w4', 'Plan for next week', t.next_week)), btn: 'Send', extra: '<button type="button" class="sec2" data-draft="1">Save draft</button>', ok: function () { send(true); }, draft: function () { send(false); } });
    });
  },
  wreport: function (id) {
    wait('Weekly report', 'getWeekReport', [id], function (r) {
      var x = r.report, tx_ = function (l, v) { return v ? fld(l, '<p class="txt" style="margin:0">' + esc(v) + '</p>') : ''; }, can = r.canReply && !x.principal_reply;
      show({ t: r.name, s: 'Week of ' + shortDay(r.week.start), b: '<p class="m">' + r.summary.tasks.filter(function (k) { return k.expected; }).map(function (k) { return esc(k.name) + ' ' + k.done + ' of ' + k.expected; }).join(', ') + '</p>' + tx_('What went well', x.highlights) + tx_('Concerns', x.concerns) + tx_('Needs support with', x.support_needed) + tx_('Plan for next week', x.next_week) + tx_('Reply from the Principal', x.principal_reply) + (can ? fld('Your reply', area('rp', 'The reply goes to them by email')) : ''), btn: can ? 'Send' : '', ok: function () { if (!val('rp')) return perr('Write a reply first.'); save('replyWeek', [id, val('rp')], function () { finish('Reply sent'); loadW(); }); } });
    });
  },
  ack: function (kind, id) {
    wait(kind === 'OBS' ? 'Lesson observation' : 'Notebook review', 'getReport', [kind, id], function (r) {
      show({ t: r.label, s: (r.class_id + ' ' + r.subject).trim(), b: '<p class="m">' + esc(shortDay(r.date) + ', by ' + r.by) + (r.score_pct === null ? '' : '. ' + r.score_pct + '%, ' + esc(r.band)) + '</p>' + (r.strengths ? fld('Went well', '<p class="txt" style="margin:0">' + esc(r.strengths) + '</p>') : '') + (r.action_points ? fld('Next step', '<p class="txt" style="margin:0">' + esc(r.action_points) + '</p>') : '') + fld('', area('rp', 'Write a reply (optional)')) + '<p class="hint">A PDF copy is emailed to you and to ' + esc(r.by) + '.</p>', btn: 'I have read it', extra: '<button type="button" class="sec2" data-link="me">Full report</button>', ok: function () { save('acknowledge', [kind, id, val('rp')], function () { finish('Acknowledged'); W.reports = W.reports.filter(function (x) { return x.id !== id; }); render(); }); } });
    });
  },
  plan: function (id) {
    var t = W.targets.filter(function (x) { return x.id === id; })[0]; if (!t) return;
    show({ t: 'Support plan for ' + t.name, s: t.c + ' ' + t.s, b: '<p>Last exam ' + t.from + ', needs ' + t.need + '.</p>' + fld('', area('pt', 'What will you do to help, and when?')), btn: 'Save plan', ok: function () { if (!val('pt')) return perr('Write the plan first.'); save('savePlan', [id, val('pt')], function () { finish('Saved'); t.plan = 1; render(); }); } });
  },
  ca: function (no) {
    no = +no; var c = W.marks.filter(function (x) { return x.no === no; })[0], l = W.targets.filter(function (t) { return t.ca[no - 1] === ''; }); if (!c) return;
    show({ t: c.name + ' marks', b: fld('Marks are out of', '<input type="number" id="oo" min="1" inputmode="numeric" aria-label="Marks are out of">') + l.map(function (t) { return '<div class="str"><span><strong style="font-weight:600">' + esc(t.name) + '</strong><br><i class="m" style="font-style:normal">' + esc(t.c + ' ' + t.s) + '</i></span><input type="number" class="mk_" data-rec="' + esc(t.id) + '" min="0" step="any" inputmode="decimal" aria-label="Mark for ' + esc(t.name) + '"></div>'; }).join('') + '<p class="hint" style="margin-top:10px">Leave a box empty if the student did not sit it.</p>', btn: 'Save marks', ok: function () { var o = +val('oo'), e = [].map.call(document.querySelectorAll('.mk_'), function (x) { return { recId: x.dataset.rec, raw: x.value.trim() }; }).filter(function (x) { return x.raw !== ''; }); if (!(o > 0)) return perr('Write what the marks are out of.'); if (!e.length) return perr('Enter at least one mark.'); if (e.some(function (x) { return +x.raw < 0 || +x.raw > o; })) return perr('Every mark must be from 0 to ' + o + '.'); save('saveMarks', [W.targetTerm, no, o, e], function (r) { if (e.length === l.length) finish(pl(r.saved, 'mark', 'marks') + ' saved'); else { close_(); toast(pl(r.saved, 'mark', 'marks') + ' saved'); } loadW(); }); } });
  }
};
function mineToo(l) { return l.t.indexOf(A.me.email) >= 0; }
/** Names that became busy in the same sitting are left out. */
function drawCover() {
  var r = F.cv, n = r.rows.filter(function (x) { return x.sub; }).length, y = document.querySelector('.bd'); y = y ? y.scrollTop : 0;
  show({ t: nice(r.name) + ', ' + (r.date === A.date ? 'today' : shortDay(r.date)), s: r.rows.length ? n + ' of ' + r.rows.length + ' covered' : '', b: r.rows.map(function (x, i) {
    var f = (r.free[x.p] || []).filter(function (z) { return !r.rows.some(function (q) { return q !== x && q.p === x.p && q.e === z.e; }); }), all = F.op === i, open = !x.sub || F.ch === i;
    return '<div class="cvr">' + tm(x.p) + '<div><strong>' + esc(x.t) + '</strong>' + (x.sub ? '<div class="cs"><span>' + esc(x.sub) + '</span><button type="button" data-cc="' + i + '">' + (F.ch === i ? 'Keep' : 'Change') + '</button></div>' : '<span class="stt">No teacher</span>') + (open ? f.length ? '<div class="ch">' + f.slice(0, all ? 40 : 3).map(function (z) { return '<button type="button" class="pk" data-cv="' + i + ':' + z.e + '"><b>' + esc(nice(z.n)) + '</b><small>' + (z.d ? 'Same department, ' : '') + pl(z.l, 'lesson', 'lessons') + '</small></button>'; }).join('') + (f.length > 3 ? '<button type="button" class="lk" data-co="' + i + '">' + (all ? 'Fewer' : f.length - 3 + ' more') + '</button>' : '') + (x.sub ? '<button type="button" class="lk" data-cv="' + i + ':">Nobody</button>' : '') + '</div>' : '<p class="m">Nobody is free in this period.</p>' : '') + '</div></div>';
  }).join('') || none('No lessons or supervision on that day.') });
  y = y && document.querySelector('.bd') ? (document.querySelector('.bd').scrollTop = y) : 0;
}
function coverPick(el, v) {
  var i = +v.split(':')[0], e = v.slice(v.indexOf(':') + 1), r = F.cv, x = r.rows[i], z = (r.free[x.p] || []).filter(function (q) { return q.e === e; })[0];
  quick(el, x.d ? 'assignDuty' : 'assign', [x.d ? { date: r.date, period: x.p, absent: r.email, substitute: e } : { date: r.date, period: String(x.p), classId: x.c, subject: x.s, absent: r.email, substitute: e }], function () { if (F.cv !== r) return; x.sub = z ? nice(z.n) : ''; x.e = e; F.ch = F.op = null; drawCover(); toast(z ? nice(z.n) + ' takes ' + x.t : 'Taken away'); loadA(); loadB(); if (x.d) loadW(); });
}
function withWho(c, p, s) { var l = at(c, p).filter(function (x) { return p === reg() || x.s === s; })[0]; return l ? ' with ' + (l.sub ? nm(l.sub) : l.gap ? 'no teacher yet' : l.t.map(nm).join(', ')) : ''; }

/** A form that starts with choosing a student. */
function studentForm(t, fields, btn, ok) {
  show({ t: t, b: fld('Student', '<input type="search" id="sq" autocomplete="off" placeholder="Type a name or index number" aria-label="Student"><div id="shits"></div>') + fields(), btn: btn, ok: function () { if (!F.st) return perr('Choose a student first.'); ok(F.st); } });
  $('sq').focus();
}
var sT; function hunt(q) {
  clearTimeout(sT); F.st = null; var el = $('shits'); if (q.trim().length < 2) { el.innerHTML = ''; return; }
  sT = setTimeout(function () { el.innerHTML = skel(2); run_('findStudents', [q], function (l) { if (!$('shits') || val('sq') !== q.trim()) return; F.hits = l || []; $('shits').innerHTML = F.hits.map(function (s, i) { return '<button type="button" class="pic" data-st="' + i + '"><strong>' + esc(nice(s.fullName)) + '</strong><span class="m">' + esc(cname(s.classId) + ', ' + s.studentId) + '</span></button>'; }).join('') || none('No student with that name.'); }, function (m) { if ($('shits')) $('shits').innerHTML = none(esc(m)); }); }, 350);
}
function found(q) {
  S.q = q; q = q.trim().toLowerCase(); var el = $('found'); if (q.length < 2) { el.innerHTML = ''; return; }
  var c = A.noSchool ? null : cur(), h = '', n = 0;
  Object.keys(A.names).forEach(function (e) {
    if (n > 7 || (A.names[e].toLowerCase().indexOf(q) < 0 && e.indexOf(q) !== 0)) return; n++;
    var gone = A.lessons.some(function (l) { return l.of === e; }) || A.away.some(function (a) { return a.email === e; }), l = c === null ? null : A.lessons.filter(function (x) { return x.p === c && (x.sub === e || (x.t.indexOf(e) >= 0 && x.of !== e)); })[0];
    h += '<div class="pic"><strong>' + esc(A.names[e]) + '</strong><span class="m">' + (A.noSchool ? 'No school today' : gone ? 'Away today' : c === null ? 'No lesson at this time' : l ? (l.sub === e ? 'Substitute in ' : 'In ') + esc(title(l)) + ' until ' + per(c).to : 'No lesson in ' + pn(c)) + '</span></div>';
  });
  var ids = {}; A.lessons.forEach(function (l) { cls(l.c).forEach(function (x) { ids[x] = 1; }); });
  Object.keys(ids).sort().filter(function (x) { return x.toLowerCase().indexOf(q) === 0; }).slice(0, 6).forEach(function (x) { h += '<button type="button" class="pic" data-pop="class:' + esc(x) + ':' + (showP() === null ? 0 : showP()) + '"><strong>Class ' + esc(cname(x)) + '</strong><span class="m">See the lesson now</span></button>'; });
  el.innerHTML = h + '<div id="fstu">' + skel(1) + '</div>';
  clearTimeout(sT); sT = setTimeout(function () { run_('find', [q], function (l) { var d = $('fstu'); if (!d || S.q.trim().toLowerCase() !== q) return; d.innerHTML = (l || []).map(function (s) { return '<button type="button" class="pic" data-pop="student:' + esc(s.id) + '"><strong>' + esc(nice(s.name)) + '</strong><span class="m">' + esc(cname(s.c) + ', ' + s.id) + '</span></button>'; }).join('') || (h ? '' : none('Nothing found. ' + (view === 'teacher' ? 'You can find teachers, classes, and students in the classes you teach.' : 'Try a name, an index number or a class.'))); }, function (m) { var d = $('fstu'); if (d) d.innerHTML = none(esc(m)); }); }, 350);
}

/* ---------------------------------------------------------------- clicks */
function form(act) { var a = act.split(':'), fn = FORM[a[0]]; if (!fn) return; F = {}; P = null; seq++; fn.apply(null, a.slice(1)); }
document.addEventListener('click', function (e) {
  var g = function (a) { return e.target.closest('[data-' + a + ']'); }, x, r;
  if ((x = g('m'))) { r = RS[S.le]; if (!r || r.busy) return; var ks = 'PALE', k = ks[(ks.indexOf(r.m[x.dataset.m]) + 1) % 4]; r.m[x.dataset.m] = k; r.dirty = 1; x.className = k; x.querySelector('small').textContent = k === 'P' ? '' : STAT[k]; $('cnt').textContent = count(r); return; }
  if (busy) return;
  if (g('x') || e.target.dataset.bg) { if (S.op) { S.op = ''; P = null; } if (S.pop === 'form' && from_) { S.pop = from_; from_ = null; P = null; seq++; $('pop').innerHTML = ''; return render(); } return shut(); }
  if (g('ok')) return P && P.ok && P.ok();
  if (g('draft')) return P.draft();
  if (g('pdf')) return pdf(P.id);
  if ((x = g('v'))) { var c = x.closest('[data-k]'), n = c.dataset.k, v = x.dataset.v; if (c.dataset.multi) { F[n] = F[n] || []; F[n] = F[n].indexOf(v) >= 0 ? F[n].filter(function (z) { return z !== v; }) : F[n].concat(v); x.setAttribute('aria-pressed', F[n].indexOf(v) >= 0); } else { F[n] = n === 'na' && F[n] === v ? '' : v; c.querySelectorAll('[data-v]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.v === F[n]); }); } perr(''); if (P && P.on) P.on(n); return; }
  if ((x = g('fill'))) { var f = x.dataset.fill.split('|'); $(f[0]).value = f[1]; return; }
  if ((x = g('st'))) { F.st = F.hits[+x.dataset.st]; $('sq').value = nice(F.st.fullName); $('shits').innerHTML = '<p class="hint" style="margin-top:6px">' + esc(cname(F.st.classId) + ', ' + F.st.studentId) + '</p>'; return perr(''); }
  if ((x = g('link'))) return app.openModule(x.dataset.link === 'att' ? 'attendance' : x.dataset.link);
  if ((x = g('undo'))) { var id = x.dataset.undo; return quick(x, 'undoFollow', [id], function () { S.done = S.done.filter(function (d) { return d.undo !== id; }); if (P) close_(); render(); toast('Taken back'); loadF(); }); }
  if ((x = g('uh'))) return save('undoSendHome', [x.dataset.uh], function (v) { shut(); toast('Undone for ' + v.studentName); loadA(); });
  if ((x = g('mail'))) return quick(x, 'emailParent', [x.dataset.mail], function (v) { A.home.forEach(function (h) { if (h.studentId === x.dataset.mail) h.emailed = true; }); render(); toast('Emailed ' + v.to); });
  if ((x = g('rf'))) { var ids = x.dataset.rf.split(','); return quick(x, 'remindFollow', [ids], function () { FW.cases.forEach(function (c) { if (ids.indexOf(c.id) >= 0) c.reminded = A.date; }); render(); toast('Reminded. They see it in Teacher Connect'); }); }
  if ((x = g('rm'))) { var key = x.dataset.rm; return quick(x, 'remind', [[{ key: key, to: x.dataset.to.split(',') }]], function () { A.reminders.push([key, 1, 0]); render(); toast('Reminded. They see it in Teacher Connect'); }); }
  if ((x = g('as'))) { var l = byKey(x.dataset.as), sub = x.dataset.sub; return quick(x, 'assign', [{ date: A.date, period: String(l.p), classId: l.c, subject: l.s, absent: l.of, substitute: sub }], function () { l.sub = sub; delete l.gap; S.chg = ''; render(); toast(nm(sub) + ' takes ' + title(l)); loadA(); }); }
  if ((x = g('ans'))) return answer(x, x.dataset.ans, x.dataset.then);
  if ((x = g('cv'))) return coverPick(x, x.dataset.cv);
  if ((x = g('cc'))) { F.ch = F.ch === +x.dataset.cc ? null : +x.dataset.cc; return drawCover(); }
  if ((x = g('co'))) { F.op = F.op === +x.dataset.co ? null : +x.dataset.co; return drawCover(); }
  if ((x = g('chg'))) { S.chg = x.dataset.chg; return render(); }
  if ((x = g('op'))) { var was = S.op === x.dataset.op; S.op = ''; P = null; seq++; if ($('box')) $('box').remove(); if (was) return render(); S.op = x.dataset.op; render(); return form(x.dataset.act); }
  if ((x = g('form'))) { if (!A) return; if (S.pop && S.pop !== 'form') from_ = S.pop; if (S.op) { S.op = ''; render(); } return form(x.dataset.form); }
  if ((x = g('pop'))) { if (!A) return; var a = x.dataset.pop, h = a.split(':')[0]; if (LIST[h]) { from_ = null; return openPop(a); } if (S.pop && S.pop !== 'form') from_ = S.pop; if (S.op) { S.op = ''; render(); } return form(a); }
  if ((x = g('le'))) { S.le = x.dataset.le; S.ls = 'mine'; if (S.pop) { S.pop = null; from_ = null; P = null; $('pop').innerHTML = ''; } return go('lessons', 1); }
  if ((x = g('ls'))) { S.ls = x.dataset.ls; S.cell = null; S.op = ''; if (S.ls === 'week') loadT(); return go('lessons', 1); }
  if ((x = g('cell'))) { S.cell = x.dataset.cell; return render(); }
  if ((x = g('sf'))) { S.sf = x.dataset.sf; S.op = ''; return render(); }
  if ((x = g('tab'))) { S.op = ''; return go(x.dataset.tab, 1); }
  if (g('early')) { rosterOf(byKey(S.le)).early = 1; return render(); }
  if (g('ed')) { RS[S.le].ed = 1; return render(); }
  if (g('submit')) return submit();
  if ((x = g('p'))) { S.p = +x.dataset.p; S.moved = S.p !== showP() ? 1 : 0; return render(); }
  if (g('now')) { S.moved = 0; S.p = showP(); return render(); }
  if ((x = g('al'))) { S.al[x.dataset.al] = !S.al[x.dataset.al]; return render(); }
  if ((x = g('f'))) { S.f = x.dataset.f; S.op = ''; return render(); }
  if ((x = g('again'))) { if (x.dataset.again === 'ros') { delete RS[S.le]; return render(); } err = {}; render(); return start(); }
});
document.addEventListener('input', function (e) { if (e.target.id === 'q') found(e.target.value); else if (e.target.id === 'sq') hunt(e.target.value); else if (P && $('perr') && $('perr').firstChild) perr(''); });
document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape' && (S.pop || S.op) && !busy) { from_ = null; shut(); }
  if (e.key === 'Tab' && S.pop) { var l = [].filter.call($('pop').querySelectorAll('button,input,textarea'), function (b) { return !b.disabled && b.offsetParent; }); if (!l.length) return; if (e.shiftKey && document.activeElement === l[0]) { e.preventDefault(); l[l.length - 1].focus(); } else if (!e.shiftKey && document.activeElement === l[l.length - 1]) { e.preventDefault(); l[0].focus(); } }
});


/* ---------------------------------------------------------------- start, and stay up to date */
function start() { loadA(); loadF(); loadW(); loadE(); loadB(); if (S.ls === 'week') loadT(); }
var on_ = false;
function clean() {
  on_ = false; A = W = FW = EV = TT = AB = P = from_ = null; err = {}; busy = false; RS = {}; F = {}; seq++; gen++;
  S = { tab: 'home', p: null, moved: 0, le: '', ls: '', op: '', pop: null, f: '', sf: '', cell: null, al: {}, done: [], chg: '' };
  if (el) el.innerHTML = ''; $('pop').innerHTML = '';
}
var last = Date.now();
function idle() { return on_ && el && !el.hidden && !document.hidden && !P && !busy && !S.op && !Object.keys(RS).some(function (k) { return RS[k].busy; }); }
function fresh(ms) { if (!idle() || Date.now() - last < ms) return; last = Date.now(); loadA(); setTimeout(loadF, 900 + Math.random() * 2000); setTimeout(loadW, 2500 + Math.random() * 3000); setTimeout(loadE, 5000); setTimeout(loadB, 1500 + Math.random() * 2000); }
/** Takes away an Email parent button when its time is over, also in an open window. */
setInterval(function () {
  if (busy) return;
  [].forEach.call(document.querySelectorAll('[data-till]'), function (b) { if (Date.now() >= +b.dataset.till) b.remove(); });
  if (P && P.till && Date.now() >= P.till) { var b = document.querySelector('[data-ok]'); P.till = 0; if (b) b.remove(); }
}, 5000);
setInterval(function () { if (A && idle()) { if (!S.moved) S.p = showP(); render(); } fresh(6e5 + Math.random() * 12e4); }, 60000);
document.addEventListener('visibilitychange', function () { if (!document.hidden) fresh(12e4); });

return {
  start: function (a, box_) { app = a; el = box_; },
  /** Someone signed in, or signed out: nothing of the person before stays. */
  forget: function () { clean(); },
  fresh: function () { clean(); },
  show: function (tab) { if (busy) return; S.op = ''; go(tab, 1); if (!on_) { on_ = true; start(); } },
  plus: function () { if (A) form('new'); },
  close: function () { if (S.pop && !busy) { from_ = null; shut(); } }
};
})();
