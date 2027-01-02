/* Teacher Connect: sample data, used only when the address has ?demo=teacher, ?demo=lead or ?demo=principal.
   Every name here is invented. Nothing is sent or saved anywhere. */
window.TC_SAMPLE = (function () {
  "use strict";
  var DAY = "2027-01-17", DAYS = ["2027-01-17", "2027-01-18", "2027-01-19", "2027-01-20", "2027-01-21"];
  var copy = function (x) { return JSON.parse(JSON.stringify(x)); };
  var P = ["07:40-08:00", "08:00-08:35", "08:35-09:10", "09:10-09:45", "10:05-10:40", "10:40-11:15", "11:15-11:50", "11:50-12:25", "12:25-13:00"].map(function (x, i) { return { p: i, from: x.slice(0, 5), to: x.slice(6), reg: i ? 0 : 1 }; });
  var CL = ["7A", "7B", "7C", "7D", "8A", "8B", "8C", "8D", "9A", "9B", "9C", "9D", "9E", "10A", "10B", "10C", "11A", "12A"];
  var SUB = ["Islam", "Dhivehi", "English", "Maths", "Science", "Business", "Art", "Computer Science", "Quran"];
  var FN = ["Nora", "Sami", "Leena", "Omar", "Hana", "Zayn", "Mira", "Idris", "Salma", "Rafi", "Dana", "Tariq", "Yara", "Nabil", "Reem", "Karim", "Lulu", "Faris", "Amal", "Jamil", "Noor", "Basim", "Rana", "Hadi", "Selma", "Munir", "Layal", "Anwar", "Dima", "Zaki", "Asma", "Ramiz"];
  var LN = ["Waheed", "Shakir", "Latheef", "Naseer", "Rashid", "Zahir", "Moosa", "Saleem", "Habeeb", "Jaleel"];
  var me = { teacher: ["maya", "Maya Ibrahim"], lead: ["lina", "Lina Hassan"], principal: ["yusuf", "Yusuf Adam"] };
  var mail = function (x) { return x + "@example.edu"; };
  var names = {}, pool = {}, all = [];
  Object.keys(me).forEach(function (k) { names[mail(me[k][0])] = me[k][1]; });
  SUB.forEach(function (s, i) { pool[s] = [0, 1, 2, 3].map(function (k) { var n = i * 4 + k, id = "t" + n; names[mail(id)] = FN[n % 32] + " " + LN[(n * 3 + i) % 10]; all.push(mail(id)); return mail(id); }); });
  all.push(mail("maya"), mail("lina"));
  // my own timetables: [day][period] = class and subject
  var S7 = ["7D", "Science"], C7 = ["7C", "Science"], B9 = ["9B", "Biology"], D9 = ["9D", "Biology"], R7 = ["7D", "Class teacher"];
  var TT = {
    maya: [[R7, S7, 0, B9, S7, 0, 0, D9, 0], [R7, 0, C7, 0, B9, 0, D9, 0, S7], [R7, B9, 0, 0, 0, C7, 0, S7, 0], [R7, C7, D9, 0, 0, S7, 0, B9, 0], [R7, 0, S7, C7, 0, D9, 0, 0, 0]],
    lina: [[0, 0, 0, 0, ["9A", "Islam"], 0, ["9C", "Islam"], 0, 0], [0, ["9C", "Islam"], 0, 0, 0, ["9A", "Islam"], 0, 0, 0], [0, 0, ["9A", "Islam"], 0, 0, 0, 0, ["9C", "Islam"], 0], [0, 0, 0, ["9C", "Islam"], 0, 0, ["9A", "Islam"], 0, 0], [0, ["9A", "Islam"], 0, 0, ["9C", "Islam"], 0, 0, 0, 0]]
  };
  function day(d) {
    var out = [];
    CL.forEach(function (c, i) { out.push({ p: 0, c: c, s: "Class Teacher", t: [c === "7D" ? mail("maya") : mail("t" + (i * 2 % 36))] }); });
    for (var p = 1; p < 9; p++) {
      var used = {};
      CL.forEach(function (c, i) {
        if (/^1[12]/.test(c) && p === 3) return;
        var own = ["maya", "lina"].filter(function (w) { var x = TT[w][d][p]; return x && x[0] === c; })[0];
        if (own) return out.push({ p: p, c: c, s: TT[own][d][p][1], t: [mail(own)] });
        var k = (i * 2 + p * 4 + d) % 9, s = SUB[k]; for (var z = 0; z < 9 && (used[s] || 0) > 3; z++) s = SUB[(k + z) % 9];
        out.push({ p: p, c: c, s: s, t: [pool[s][used[s] || 0]] }); used[s] = (used[s] || 0) + 1;
      });
    }
    return out;
  }
  var lessons = day(0);
  // two teachers are away: some lessons are covered and some are not
  var away = [lessons.filter(function (l) { return l.p === 3 && l.c === "7A"; })[0].t[0], lessons.filter(function (l) { return l.p === 3 && l.c === "9E"; })[0].t[0]], n = 0;
  lessons.forEach(function (l) { if (l.p && away.indexOf(l.t[0]) >= 0) { l.of = l.t[0]; if (n++ % 3 === 0 && l.p === 3 || l.p > 5) l.gap = 1; else l.sub = all.filter(function (e) { return away.indexOf(e) < 0 && !/maya|lina/.test(e) && !lessons.some(function (x) { return x.p === l.p && (x.t[0] === e || x.sub === e); }); })[0]; } });
  lessons.filter(function (l) { return l.p === 3 && l.c === "7A"; })[0].gap = 1; delete lessons.filter(function (l) { return l.p === 3 && l.c === "7A"; })[0].sub;
  lessons.forEach(function (l) { if (l.p < 3 && !(l.c === "9E" && !l.p) && !(l.c === "8D" && !l.p) && !(l.c === "7D" && l.p === 1)) l.m = 1; });

  function kid(c, i) { var k = CL.indexOf(c); return { id: String(7000 + k * 40 + i), name: FN[(k * 5 + i * 7) % 32] + " " + LN[(k + i * 3) % 10], c: c }; }
  function size(c) { return 24 + CL.indexOf(c) * 7 % 9; }
  // absence cases: class, number, days, next step, what was said last
  var cases = [["9C", 3, 16, "visit", "ministry", "Visit done: returns Tuesday"], ["10B", 2, 12, "", "visit", "Visit done: returns Monday"], ["9E", 4, 10, "visit", "visit", "Meeting held on Thu 14 Jan"], ["8A", 6, 8, "", "meet", "Meeting planned for Mon 18 Jan"], ["9A", 1, 6, "meeting", "meet", "Call: no answer"], ["11A", 5, 6, "call", "meet", ""], ["7D", 9, 5, "call", "lead", "Call: travelling"], ["9B", 7, 4, "call", "lead", "Class teacher called twice"], ["7D", 4, 3, "call", "open", ""], ["8C", 2, 2, "call", "open", ""]].map(function (x) {
    var s = kid(x[0], x[1]), g = x[0].match(/^\d+/)[0], d = new Date(2027, 0, 17 - x[2] + 1);
    return { id: s.id + "-1", sid: s.id, name: s.name, c: x[0], grade: g, days: x[2], since: d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }).replace(",", ""), open: 1, pending: x[0] === "9E" ? 1 : 0, stage: x[4], need: x[3], who: x[2] < 4 ? "teacher" : "lead", report: x[2] >= 15 ? 1 : 0, last: x[5], lead: g === "9" ? "Lina Hassan" : "Omar Saleem", reminded: "", actions: x[5] ? [{ id: "a" + s.id, type: /^Visit/.test(x[5]) ? "HomeVisit" : /^Meeting/.test(x[5]) ? "Meeting" : "Call", state: /planned/.test(x[5]) ? "Planned" : "Done", plannedLabel: "Mon 18 Jan", time: "10:30", day: Math.max(2, x[2] - 2), said: /^Call: /.test(x[5]) ? x[5].slice(6) : "", note: /^Visit/.test(x[5]) ? "The parents agreed to a plan" : "", agreement: /^Visit/.test(x[5]) ? x[5].split("returns ")[1] : "", by: names[mail("lina")], label: "Thu 14 Jan" }] : [] };
  });
  function words(c) { c.text = (c.report ? "Ministry report not sent. " : "") + ({ call: c.who === "teacher" ? "Class teacher to call, day " + c.days : "Leading Teacher to call, day " + c.days, meeting: "Plan a meeting with the parent", visit: c.stage === "ministry" ? "Second home visit needed" : "Home visit needed", result: "Write what happened" }[c.need] || (c.report ? "" : "Done for today")); return c; }

  var classes = CL.map(function (c) { var ab = cases.filter(function (x) { return x.c === c; }).length + CL.indexOf(c) % 3, r = c !== "9E" && c !== "8D"; return { id: c, g: c.match(/^\d+/)[0], n: size(c), reg: r ? size(c) : 0, ab: r ? ab : 0, la: 0, ex: r && c === "7B" ? 1 : 0, home: c === "9D" || c === "7D" ? 1 : 0, need: 1 }; });
  var students = [];
  classes.forEach(function (c) {
    if (!c.reg) return;
    cases.filter(function (x) { return x.c === c.id; }).forEach(function (x) { students.push({ id: x.sid, name: x.name, c: c.id, s: "Absent", note: "", run: x.days, since: DAY, rate: 88 }); });
    for (var i = 0; i < CL.indexOf(c.id) % 3; i++) { var k = kid(c.id, 15 + i); students.push({ id: k.id, name: k.name, c: c.id, s: "Absent", note: "", run: 1, since: DAY, rate: 96 }); }
    if (c.ex) { var e = kid(c.id, 20); students.push({ id: e.id, name: e.name, c: c.id, s: "Excused", note: "School team", run: 0, since: "", rate: 97 }); }
  });
  var home = [["9D", 8, 2, "Parent request", true], ["7D", 11, 3, "Illness", false]].map(function (x) { var k = kid(x[0], x[1]); return { studentId: k.id, studentName: k.name, classId: x[0], fromPeriod: x[2], reason: x[3], note: "", emailed: x[4], hasEmail: true, canUndo: !x[4], mailLeft: x[4] ? 0 : 3, recordedBy: "Maya Ibrahim", time: "09:12" }; });
  var reminders = [], follow = { NONE: "No follow-up", DISCIPLINE: "Discipline", MAINTENANCE: "Maintenance", SAFETY: "Safety" };
  var sup = [[1, "lina"], [2, "t5"], [3, "t9"], [4, "t13"], [6, "t17"], [8, "lina"]].map(function (x) { return { p: x[0], email: mail(x[1]), name: names[mail(x[1])], done: 0, na: 0, where: "", text: "", follow: "" }; });
  sup[2].done = 1; sup[2].where = "Main gate"; sup[2].text = "Nothing to report.";
  var dutyOptions = { types: ["Beginning of session", "Interval", "End of session"], locations: ["Main gate", "Block A", "Block B", "Canteen", "Toilets", "Library", "Hall"], follow: follow };
  var work = {
    teacher: { ok: true, url: "", admin: false, leader: false, paused: "", roles: [], planDays: 7, targetTerm: "T1", duties: [], canLog: 0, plans: [],
      reports: [{ kind: "OBS", id: "O1", date: "2027-01-14", by: "Lina Hassan", class_id: "9D", subject: "Biology", days: 3 }],
      targets: [{ id: "G1", name: "Sara Moosa", c: "9B", s: "Biology", from: 41, now: 41, need: 50, plan: 0, ca: ["", ""], created: "2027-01-10" }, { id: "G2", name: "Adil Zahir", c: "9D", s: "Biology", from: 38, now: 38, need: 50, plan: 1, ca: ["", ""], created: "2027-01-10" }],
      marks: [{ no: 1, name: "Assessment 1", due: "2027-01-14", left: 2 }] },
    lead: { ok: true, url: "", admin: false, leader: true, paused: "", roles: ["LT · Grade 9"], reports: [], marks: [], plans: [], canLog: 1, dutyOptions: dutyOptions,
      week: { start: DAY, tasks: [{ key: "GRADE_MEETING", name: "Grade meetings", done: 0, of: 1, status: "due", period: "WEEK" }], report: { status: "MISSING", due: "2027-01-17 14:00", late: 0 }, reply: null } },
    principal: { ok: true, url: "", admin: true, leader: false, paused: "", roles: ["Principal"], reports: [], marks: [], plans: [], duties: [], canLog: 1, dutyOptions: dutyOptions,
      school: { reports: [{ id: "W1", name: "Omar Saleem", week: "2027-01-10", at: DAY, support: "Two parents do not answer the phone" }, { id: "W2", name: "Lina Hassan", week: "2027-01-10", at: DAY, support: "" }] } }
  };
  // absences for substitution: teachers 7A Period 3 and 9E Period 3 are away, one more asked for today, one for tomorrow
  var dept = function (e) { var k = SUB.filter(function (x) { return pool[x].indexOf(e) >= 0; })[0]; return k || "Science"; };
  var key = function (l) { return l.p + "|" + l.c.toLowerCase() + "|" + l.s.toLowerCase(); };
  function absence(id, e, d, type, reason, status, sent, by, hod) { return { id: id, date: DAYS[d], d: d, email: e, name: names[e], dept: dept(e), type: type, reason: reason, status: status, hod: hod || names[mail("lina")], sent: sent, by: by || "", at: by ? DAY + " 06:24" : "", note: "", work: {} }; }
  var ask1 = all.filter(function (e) { return away.indexOf(e) < 0 && !/maya|lina|t5$|t9$|t13|t17/.test(e) && lessons.filter(function (l) { return l.p > 3 && l.t[0] === e; }).length > 2; });
  var absences = [absence("AB1", away[0], 0, "Sick leave", "Fever since last night", "Accepted", DAY + " 06:12", "Lina Hassan"), absence("AB2", ask1[0], 0, "Family responsibility", "My daughter is in the health centre", "Waiting", DAY + " 06:31", "", names[mail("t25")]), absence("AB3", ask1[1], 1, "Sick leave", "Doctor's appointment in the morning", "Waiting", DAY + " 08:50", "")];
  function absLessons(a) { return (a.d ? day(a.d) : lessons).filter(function (l) { return l.t[0] === a.email; }).map(function (l) { return { k: key(l), p: l.p, c: l.c, s: l.s, sub: l.sub ? names[l.sub] : "", work: a.work[key(l)] || "" }; }); }
  function accept(a, by) { a.status = "Accepted"; a.by = by; a.at = DAY + " 09:24"; if (!a.d) { away.push(a.email); lessons.forEach(function (l) { if (l.t[0] === a.email) { l.of = a.email; l.gap = 1; } if (l.sub === a.email) { delete l.sub; l.gap = 1; } }); } }
  function back(a) { if (!a.d) { away = away.filter(function (e) { return e !== a.email; }); lessons.forEach(function (l) { if (l.of === a.email) { delete l.of; delete l.gap; delete l.sub; } }); } }
  var undo = {}, seq = 1;
  function api(role) {
    var who = mail(me[role][0]), wide = role === "principal", grades = role === "lead" ? ["9"] : [], mine = role === "teacher" ? ["7D"] : [];
    var sees = function (c) { return wide || mine.indexOf(c) >= 0 || grades.indexOf(c.match(/^\d+/)[0]) >= 0; };
    var cs = function (c) { var x = copy(words(c)); x.mine = (role === "teacher" && mine.indexOf(c.c) >= 0 && c.who === "teacher") || (role === "lead" && grades.indexOf(c.grade) >= 0) ? 1 : 0; x.canAct = 1; delete x.actions; return x; };
    var find = function (id) { return cases.filter(function (c) { return c.id === id; })[0]; };
    var roster = function (c) { var out = []; for (var i = 0; i < size(c); i++) { var k = kid(c, i); out.push(k); } return out.sort(function (a, b) { return a.name.localeCompare(b.name); }); };
    var people = function (q) { q = String(q).toLowerCase(); var out = []; CL.forEach(function (c) { if (sees(c)) roster(c).forEach(function (s) { if (out.length < 8 && (s.name.toLowerCase().indexOf(q) >= 0 || s.id.indexOf(q) === 0)) out.push(s); }); }); return out; };
    var ok = { success: true };
    return {
      getSchool: function () {
        return { date: DAY, now: "09:24", noSchool: "", term: { name: "Term 1", week: 1 }, nextTerm: null, me: { email: who, name: me[role][1], admin: wide, management: role !== "teacher", classes: mine, wide: wide, principal: wide, grades: grades, canSub: wide }, periods: P, threshold: 80, url: "", consoleUrl: "", subjects: {}, names: names, lessons: lessons, classes: classes.filter(function (c) { return sees(c.id); }), away: role === "teacher" ? [] : away.map(function (e) { return { email: e, reason: wide ? "Medical leave" : "" }; }), students: students.filter(function (s) { return sees(s.c); }), home: home.filter(function (h) { return h.mine === role || sees(h.classId); }).map(function (h) { h = copy(h); h.mine = h.mine === role; if (h.emailed || (wide && !h.mine)) h.mailLeft = 0; return h; }), teachers: wide ? all : [], tomorrow: { date: DAYS[1], lessons: day(1).filter(function (l) { return l.t[0] === who; }) }, reminders: reminders };
      },
      getFollow: function () { return { success: true, steps: { open: 2, lead: 4, meet: 6, principal: 6, visit: 10, ministry: 15 }, said: ["Sick, certificate coming", "Travelling", "Coming tomorrow", "No answer", "Other"], cases: cases.filter(function (c) { return sees(c.c); }).map(cs) }; },
      getWork: function () { var w = work[role]; if (role === "lead") w.duties = sup.filter(function (s) { return s.email === who; }).map(function (s) { return { p: s.p, name: s.name, done: s.done }; }); if (wide) w.sup = sup; return w; },
      getEvents: function () { return { ok: true, list: [{ all: 0, from: "08:00", to: "08:30", title: "Assembly, Grades 7 and 8", place: "Hall" }, { all: 0, from: "14:00", to: "15:00", title: "Staff meeting", place: "Staff room" }] }; },
      getMyTimetable: function () {
        var cells = []; (TT[me[role][0]] || []).forEach(function (r, d) { r.forEach(function (x, p) { if (x) cells.push({ d: d, p: p, c: x[0], s: p ? x[1] : "Register" }); }); });
        if (role === "teacher") cells.push({ d: 2, p: 3, c: "8A", s: "Science", k: "sub", of: "Omar Saleem" });
        if (role === "lead") [[0, 1], [0, 8], [1, 3], [3, 1], [4, 6]].forEach(function (x) { cells.push({ d: x[0], p: x[1], c: "", s: "Premises", k: "sup" }); });
        return { days: DAYS, cells: cells };
      },
      getRoster: function (c, d, p, s) {
        var first = role === "teacher" && lessons.filter(function (l) { return l.p === +p && l.c === c; })[0], m = first && first.m;
        return { classId: c, optionFiltered: false, classTotal: size(c), students: roster(c).map(function (k) { var a = students.filter(function (x) { return x.id === k.id; })[0]; return { studentId: k.id, fullName: k.name, classId: c, status: a && (+p || m) ? a.s : "Present", isLocked: a && a.s === "Excused", markedAt: m ? DAY : "", note: a ? a.note : "", absentBefore: a && a.s === "Absent" && +p ? 0 : "" }; }) };
      },
      saveAttendance: function (c, d, p) { lessons.forEach(function (l) { if (l.p === +p && l.c === c) l.m = 1; }); return ok; },
      getCase: function (id) { var c = find(id), x = cs(c); x.steps = this.getFollow().steps; x.hasEmail = true; x.canPlan = role === "teacher" ? 0 : 1; x.canReport = wide ? 1 : 0; x.teachers = nameOfClass(c.c); x.actions = copy(c.actions).reverse(); return { success: true, c: x }; },
      saveFollow: function (p) {
        var c = find(p.caseId), id = "n" + seq++; undo[id] = [c, c.need, c.last, c.report];
        var l = p.planned ? short(p.planned) : "";
        c.actions.push({ id: id, type: p.type, state: p.type === "Meeting" || (p.type === "HomeVisit" && !p.done) ? "Planned" : "Done", plannedLabel: l, time: p.time || "", said: p.said || "", note: p.note || "", agreement: p.agreement || "", day: c.days, by: me[role][1], label: "Sun 17 Jan", undo: 1 });
        if (p.type === "MinistryReport") { c.report = 0; c.last = "Report sent to the Ministry on Sun 17 Jan"; } else if (p.type !== "Note") { c.need = ""; c.last = p.type === "Call" ? "Call: " + p.said : p.type === "Meeting" ? "Meeting planned for " + l : p.done ? "Visit done: " + p.agreement : "Home visit planned for " + l; }
        return { success: true, id: id };
      },
      finishFollow: function (p) { return ok; },
      undoFollow: function (id) { var u = undo[id]; if (u) { u[0].need = u[1]; u[0].last = u[2]; u[0].report = u[3]; u[0].actions = u[0].actions.filter(function (a) { return a.id !== id; }); } return ok; },
      remindFollow: function (ids) { cases.forEach(function (c) { if (ids.indexOf(c.id) >= 0) c.reminded = DAY; }); return { success: true, count: ids.length }; },
      remind: function (l) { l.forEach(function (x) { reminders.push([x.key, 1, 0]); }); return ok; },
      caseReport: function () { return { success: false, error: "The PDF is not made with sample data." }; },
      getAbsence: function () {
        var row = function (a) { var x = copy(a); delete x.d; x.lessons = absLessons(a); x.late = a.status === "Waiting" && !a.d ? 1 : 0; x.can = wide || (a.hod === me[role][1] && a.status === "Waiting") ? 1 : 0; return x; }, open = absences.filter(function (a) { return a.status !== "Cancelled"; });
        return { types: ["Sick leave", "Family responsibility"], cutoff: "07:30", team: wide ? 1 : 0, principal: wide ? 1 : 0, hod: role === "teacher" ? "Lina Hassan" : "the Principal",
          mine: open.filter(function (a) { return a.email === who; }).map(row), ask: open.filter(function (a) { return a.status === "Waiting" && a.hod === (wide ? "the Principal" : me[role][1]); }).map(row), cover: wide ? open.map(row) : [],
          away: away.map(function (e) { return { email: e, name: names[e], dept: dept(e) }; }), work: lessons.filter(function (l) { return l.sub === who; }).map(function (l) { return { p: l.p, c: l.c, "for": names[l.of], work: "Page 24, questions 1 to 6" }; }) };
      },
      sendAbsence: function (p) { var a = DAYS.filter(function (d) { return d >= p.from && d <= (p.to || p.from) && d >= DAY; }); if (!a.length) throw new Error("There is no school on that day."); a.forEach(function (d) { var x = absence("M" + seq++, who, DAYS.indexOf(d), p.type, p.reason, "Waiting", DAY + " 09:24", "", role === "teacher" ? "" : "the Principal"); x.work = p.work || {}; absences.push(x); }); return { success: true, days: a, hod: role === "teacher" ? "Lina Hassan" : "the Principal" }; },
      changeAbsence: function (p) { absences.forEach(function (a) { if (a.id === p.id) { a.type = p.type; a.reason = p.reason; } }); return ok; },
      saveAbsenceWork: function (p) { absences.forEach(function (a) { if (a.id === p.id) a.work = p.work; }); return ok; },
      cancelAbsence: function (p) { absences.forEach(function (a) { if (a.id === p.id) { if (a.status === "Accepted") back(a); a.status = "Cancelled"; } }); return ok; },
      answerAbsence: function (p) { absences.forEach(function (a) { if (a.id === p.id) { if (p.accept) accept(a, me[role][1]); else { if (a.status === "Accepted") back(a); a.status = "Declined"; a.by = me[role][1]; a.at = DAY + " 09:24"; a.note = p.note; } } }); return { success: true, freed: 0 }; },
      getCover: function (p) {
        var d = DAYS.indexOf(p.date), ls = (d ? day(d) : lessons), t = ls.filter(function (l) { return l.t[0] === p.email; }), du = d ? [] : sup.filter(function (x) { return x.email === p.email; }), free = {};
        t.concat(du).forEach(function (x) { free[x.p] = all.filter(function (e) { return e !== p.email && away.indexOf(e) < 0 && !ls.some(function (l) { return l.p === x.p && (l.t[0] === e || l.sub === e); }); }).map(function (e) { return { e: e, n: names[e], d: dept(e) === dept(p.email) ? 1 : 0, l: ls.filter(function (l) { return l.p && (l.t[0] === e || l.sub === e); }).length }; }).sort(function (a, b) { return b.d - a.d || a.l - b.l; }); });
        return { date: p.date, email: p.email, name: names[p.email], lessons: t.map(function (l) { return { p: l.p, c: l.c, s: l.s, sub: l.sub || "", subName: l.sub ? names[l.sub] : "" }; }), duties: du.map(function (x) { return { p: x.p, name: "Premises supervision", sub: "" }; }), free: free };
      },
      assignDuty: function () { return ok; },
      assign: function (p) { lessons.forEach(function (l) { if (l.p === +p.period && l.c === p.classId && l.of === p.absent) { if (p.substitute) { l.sub = p.substitute; delete l.gap; } else { delete l.sub; l.gap = 1; } } }); return ok; },
      getReport: function (k, id) { return { label: "Lesson observation", class_id: "9D", subject: "Biology", date: "2027-01-14", by: "Lina Hassan", score_pct: 92, band: "Very Good", strengths: "Clear start, and every student took part.", action_points: "Leave five minutes for questions at the end." }; },
      acknowledge: function (k, id) { work.teacher.reports = []; return ok; },
      savePlan: function (id) { work.teacher.targets.forEach(function (t) { if (t.id === id) t.plan = 1; }); return ok; },
      saveMarks: function (t, no, o, e) { work.teacher.marks = []; return { success: true, saved: e.length }; },
      saveDuty: function (p) { sup.forEach(function (s) { if (s.p === p.period && s.email === who) { s.done = 1; s.na = p.na ? 1 : 0; s.where = p.locations.join(", "); s.text = p.observations; s.follow = p.follow_up === "NONE" ? "" : follow[p.follow_up]; } }); return ok; },
      getMeetingForm: function () { return { options: { roles: [{ id: "R1", role: "LT", scope: "9" }], depts: [{ id: "D1", name: "Islam" }], grades: ["9"], byDept: { D1: [{ id: "1", name: "Lina Hassan" }, { id: "2", name: names[mail("t0")] }] }, byGrade: { 9: [3, 4, 5, 6].map(function (i) { return { id: "g" + i, name: names[mail("t" + i)] }; }) } }, today: DAY }; },
      saveMeeting: function () { work.lead.week.tasks[0].done = 1; return ok; },
      getMyWeek: function () { return { week: { start: DAY, due: "2027-01-17 14:00" }, report: { id: "", status: work.lead.week.report.status }, summary: { tasks: [{ name: "Lesson observations", done: 1, expected: 1 }, { name: "Premises supervision", done: 2, expected: 5 }] } }; },
      saveWeek: function (p) { if (p.submit) work.lead.week.report.status = "SUBMITTED"; return ok; },
      getWeekReport: function (id) { var r = work.principal.school.reports.filter(function (x) { return x.id === id; })[0] || {}; return { name: r.name || "Lina Hassan", week: { start: "2027-01-10" }, canReply: wide, summary: { tasks: [{ name: "Lesson observations", done: 2, expected: 2 }] }, report: { highlights: "The parent meetings went well.", concerns: "", support_needed: r.support || "", next_week: "Visit two homes.", principal_reply: "" } }; },
      replyWeek: function (id) { work.principal.school.reports = work.principal.school.reports.filter(function (x) { return x.id !== id; }); return ok; },
      findStudents: function (q) { return people(q).map(function (s) { return { studentId: s.id, fullName: s.name, classId: s.c }; }); },
      find: people,
      getStudent: function (id) { var s; CL.forEach(function (c) { roster(c).forEach(function (k) { if (k.id === id) s = k; }); }); var a = students.filter(function (x) { return x.id === id; })[0]; return { id: id, name: s.name, c: s.c, lessons: lessons.filter(function (l) { return l.c === s.c; }).map(function (l) { return { p: l.p, s: l.s }; }), full: true, today: a ? a.s : "Present", note: a ? a.note : "", absent: a ? a.run : 1, run: a ? a.run : 0, rate: a ? a.rate : 98, home: home.some(function (h) { return h.studentId === id; }), certificate: null }; },
      sendHome: function (id, d, p, why) { var s = this.getStudent(id); home.push({ studentId: id, studentName: s.name, classId: s.c, fromPeriod: +p, reason: why, note: "", emailed: false, hasEmail: true, canUndo: true, mine: role, mailLeft: 15, recordedBy: me[role][1], time: "09:24" }); classes.forEach(function (c) { if (c.id === s.c) c.home++; }); return { success: true, studentName: s.name, lessonsUpdated: 9 - p, mailLeft: 15 }; },
      undoSendHome: function (id) { home = home.filter(function (h) { return h.studentId !== id; }); return { success: true, studentName: "the student" }; },
      emailParent: function (id) { home.forEach(function (h) { if (h.studentId === id) h.emailed = true; }); return { success: true, to: "the parent (sample only)" }; },
      grantLeave: function () { return { success: true, datesUpdated: [DAY] }; }
    };
  }
  function nameOfClass(c) { var l = lessons.filter(function (x) { return !x.p && x.c === c; })[0]; return l ? names[l.t[0]] : ""; }
  function short(s) { var d = s.split("-"); return new Date(+d[0], d[1] - 1, +d[2]).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }).replace(",", ""); }
  return {
    people: me,
    call: function (role, fn, args, ok, fail) {
      var a = api(role); setTimeout(function () { var r; try { if (!a[fn]) throw new Error("Not in the sample: " + fn); r = copy(a[fn].apply(a, copy(args || [])) || null); } catch (e) { return fail(e.message); } ok(r); }, 160);
    }
  };
})();
