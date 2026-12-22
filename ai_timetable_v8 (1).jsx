import { useState } from "react";

/* Admin account — system-wide, all departments */
const INIT_ADMIN = { id:0, username:"admin@academ.ai", password:"Admin@2024", role:"Admin", name:"Mr. System Admin", dept:"ALL", avatar:"🛡️", mustChangePass:false };

const INIT_USERS = [
  INIT_ADMIN,
  { id:1, username:"hod@cse.edu",    password:"HoD@2024",   role:"HOD",          name:"Dr. Meera Krishnan", dept:"CSE", avatar:"👩‍💼", mustChangePass:false },
  { id:2, username:"coord@cse.edu",  password:"Coord@2024", role:"Coordinator",  name:"Prof. Arjun Nair",   dept:"CSE", avatar:"👨‍💻", mustChangePass:false },
  { id:3, username:"fac1@cse.edu",   password:"Fac@2024",   role:"Faculty",      name:"Dr. Suresh Babu",    dept:"CSE", avatar:"👨‍🏫", mustChangePass:false },
  { id:4, username:"fac2@cse.edu",   password:"Fac@2024",   role:"Faculty",      name:"Dr. Priya Menon",    dept:"CSE", avatar:"👩‍🏫", mustChangePass:false },
  { id:5, username:"fac3@cse.edu",   password:"Fac@2024",   role:"Faculty",      name:"Prof. Rajan Kumar",  dept:"CSE", avatar:"🧑‍🏫", mustChangePass:false },
  { id:6, username:"lab1@cse.edu",   password:"Lab@2024",   role:"LabInstructor",name:"Mr. Kiran Raj",      dept:"CSE", avatar:"🔬",   mustChangePass:false },
];

/* Default time-slot configuration */
const INIT_SLOT_CONFIG = [
  { id:1, start:"09:00", end:"10:00", type:"class" },
  { id:2, start:"10:00", end:"11:00", type:"class" },
  { id:3, start:"11:00", end:"11:15", type:"short_break" },
  { id:4, start:"11:15", end:"12:15", type:"class" },
  { id:5, start:"12:15", end:"13:15", type:"lunch_break" },
  { id:6, start:"13:15", end:"14:15", type:"class" },
  { id:7, start:"14:15", end:"15:15", type:"class" },
  { id:8, start:"15:15", end:"16:15", type:"class" },
];
function slotsToLabels(cfg){ return cfg.filter(s=>s.type==="class").map(s=>`${s.start}-${s.end}`); }

/* Detect hard conflicts: same faculty OR same room in same day+slot across sections */
function detectConflicts(tt, sections) {
  const alerts = [];
  const facMap = {}, roomMap = {};
  sections.forEach(sec => {
    if (!tt[sec.id]) return;
    DAYS.forEach(day => {
      const daySlots = Object.keys(tt[sec.id][day] || {});
      daySlots.forEach(slot => {
        const cell = tt[sec.id][day][slot];
        if (!cell || cell.break || !cell.subj) return;
        const key = `${day}||${slot}`;
        // Faculty/lab-instructor conflict
        subjectStaffIds(cell.subj).forEach(staffId => {
          const fk = `fac-${staffId}-${key}`;
          if (facMap[fk]) {
            alerts.push({ type:"faculty", msg:`⚠️ Staff conflict: ${cell.subj.code} — same faculty/lab instructor assigned to Sec ${facMap[fk]} & Sec ${sec.name} on ${day} at ${slot}`, day, slot, sec1:facMap[fk], sec2:sec.name });
          } else { facMap[fk] = sec.name; }
        });
        // Room conflict
        if (cell.room) {
          const rk = `room-${cell.room.id}-${key}`;
          if (roomMap[rk]) {
            alerts.push({ type:"room", msg:`🏛 Room conflict: ${cell.room.code} — double-booked for Sec ${roomMap[rk]} & Sec ${sec.name} on ${day} at ${slot}`, day, slot, sec1:roomMap[rk], sec2:sec.name });
          } else { roomMap[rk] = sec.name; }
        }
      });
    });
  });
  return alerts;
}

/* Get current slot label from slotConfig based on wall-clock time */
function getCurrentSlot(slotConfig) {
  const now = new Date();
  const hh = now.getHours(), mm = now.getMinutes();
  const cur = hh * 60 + mm;
  for (const s of slotConfig) {
    const [sh,sm] = s.start.split(":").map(Number);
    const [eh,em] = s.end.split(":").map(Number);
    if (cur >= sh*60+sm && cur < eh*60+em) return `${s.start}-${s.end}`;
  }
  return null;
}

/* Get current day name */
function getCurrentDay() {
  const d = new Date().getDay(); // 0=Sun
  return ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"][d];
}

const INIT_SUBJECTS = [
  { id:1,  code:"CS401", name:"Machine Learning",          credits:4, type:"Theory", faculty_id:3, semesters:[7], isElective:false, combinedSections:[] },
  { id:2,  code:"CS402", name:"Database Systems",          credits:4, type:"Theory", faculty_id:4, semesters:[7], isElective:false, combinedSections:[] },
  { id:3,  code:"CS403", name:"Web Technologies",          credits:3, type:"Theory", faculty_id:5, semesters:[7], isElective:false, combinedSections:[] },
  { id:4,  code:"CS404", name:"ML Lab",                    credits:2, type:"Lab",    faculty_id:3, lab_instructor_id:6, semesters:[7], isElective:false, combinedSections:[] },
  { id:5,  code:"CS405", name:"DBMS Lab",                  credits:2, type:"Lab",    faculty_id:4, lab_instructor_id:6, semesters:[7], isElective:false, combinedSections:[] },
  { id:6,  code:"CS406", name:"Operating Systems",         credits:4, type:"Theory", faculty_id:5, semesters:[7], isElective:false, combinedSections:[] },
  { id:7,  code:"CS407", name:"Computer Networks",         credits:3, type:"Theory", faculty_id:3, semesters:[7], isElective:false, combinedSections:[] },
  { id:8,  code:"CS408", name:"Software Engineering",      credits:3, type:"Theory", faculty_id:4, semesters:[7], isElective:false, combinedSections:[] },
  { id:9,  code:"CS301", name:"Data Structures",           credits:4, type:"Theory", faculty_id:2, semesters:[5], isElective:false, combinedSections:[] },
  { id:10, code:"CS302", name:"Algorithm Design",          credits:3, type:"Theory", faculty_id:2, semesters:[5], isElective:false, combinedSections:[] },
  { id:11, code:"CS409E",name:"Cloud Computing",           credits:3, type:"Theory", faculty_id:3, semesters:[7], isElective:true,  combinedSections:[1,2] },
  { id:12, code:"CS410E",name:"Cyber Security",            credits:3, type:"Theory", faculty_id:4, semesters:[7], isElective:true,  combinedSections:[] },
];

const INIT_ROOMS = [
  { id:1, code:"LH-101",  capacity:60, type:"Lecture", floor:"1st", facilities:"Projector, AC" },
  { id:2, code:"LH-102",  capacity:60, type:"Lecture", floor:"1st", facilities:"Projector, AC" },
  { id:3, code:"LH-103",  capacity:60, type:"Lecture", floor:"2nd", facilities:"Projector, Board" },
  { id:4, code:"LAB-201", capacity:30, type:"Lab",     floor:"2nd", facilities:"30 PCs, AC, Printer" },
  { id:5, code:"LAB-202", capacity:30, type:"Lab",     floor:"3rd", facilities:"30 PCs, AC, Server" },
];

const INIT_SECTIONS = [
  { id:1, name:"A", semester:7, year:"2024-25", dept:"CSE", faculty_ids:[2,3,4,5], strength:60, room_ids:[1,4] },
  { id:2, name:"B", semester:7, year:"2024-25", dept:"CSE", faculty_ids:[2,3,4,5], strength:58, room_ids:[2,5] },
  { id:3, name:"C", semester:5, year:"2024-25", dept:"CSE", faculty_ids:[2,3,5],   strength:55, room_ids:[3,4] },
];

/* ── College departments registry ─────────────────────────────── */
const INIT_DEPTS = [
  { id:1,  code:"CSE",   name:"Computer Science & Engineering",        color:"#3B82F6" },
  { id:2,  code:"ECE",   name:"Electronics & Communication Engineering",color:"#8B5CF6" },
  { id:3,  code:"EEE",   name:"Electrical & Electronics Engineering",   color:"#F59E0B" },
  { id:4,  code:"MECH",  name:"Mechanical Engineering",                color:"#10B981" },
  { id:5,  code:"CIVIL", name:"Civil Engineering",                     color:"#EF4444" },
  { id:6,  code:"MBA",   name:"Master of Business Administration",     color:"#EC4899" },
  { id:7,  code:"MCA",   name:"Master of Computer Applications",       color:"#06B6D4" },
  { id:8,  code:"IT",    name:"Information Technology",                color:"#0EA5E9" },
  { id:9,  code:"AIDS",  name:"AI & Data Science",                     color:"#6366F1" },
  { id:10, code:"AIML",  name:"AI & Machine Learning",                 color:"#14B8A6" },
];

const DAYS  = ["Monday","Tuesday","Wednesday","Thursday","Friday"];
const SLOTS = ["9:00-10:00","10:00-11:00","11:00-12:00","12:00-1:00","2:00-3:00","3:00-4:00","4:00-5:00"];
const SUB_COLORS = ["#3B82F6","#0EA5E9","#06B6D4","#6366F1","#8B5CF6","#EC4899","#14B8A6","#F59E0B","#10B981","#F97316"];
const _cc = {};
function sCol(code) {
  if (!_cc[code]) _cc[code] = SUB_COLORS[Object.keys(_cc).length % SUB_COLORS.length];
  return _cc[code];
}
function getSubjectSemesters(subj) {
  if (Array.isArray(subj?.semesters) && subj.semesters.length) return subj.semesters.map(Number);
  if (subj?.semester) return [+subj.semester];
  return [];
}
function subjectAppliesToSection(subj, sec) {
  const sems = getSubjectSemesters(subj);
  return !sems.length || sems.includes(+sec.semester);
}
function subjectStaffIds(subj) {
  return [subj?.faculty_id, subj?.co_faculty_id, subj?.co_faculty2_id, subj?.lab_instructor_id].filter(Boolean).map(Number);
}
function subjectCode(subj) {
  return subj?.code || subj?.subject_code || subj?.courseCode || subj?.course_code || "CODE";
}
function slotStartMinutes(slot) {
  const [h,m] = (slot || "00:00").split("-")[0].split(":").map(Number);
  return h * 60 + m;
}
function getLabInstructorSessions(tt, labUserId, sections, subjects, slotConfig) {
  if (!tt) return [];
  const myLabSubjects = subjects.filter(s => s.type === "Lab" && +s.lab_instructor_id === +labUserId);
  const cfg = (slotConfig && slotConfig.length) ? slotConfig : INIT_SLOT_CONFIG;
  const orderedLabels = cfg.map(c => `${c.start}-${c.end}`);
  const rows = [];
  sections.forEach(sec => DAYS.forEach(day => {
    const daySlots = orderedLabels.filter(sl => tt?.[sec.id]?.[day]?.hasOwnProperty(sl));
    daySlots.forEach((slot, idx) => {
      const cell = tt?.[sec.id]?.[day]?.[slot];
      if (!cell || cell.break || !cell.lab || cell.labPart !== 1 || !myLabSubjects.some(s => s.id === cell.subj?.id)) return;
      const slot2 = daySlots.slice(idx + 1).find(sl2 => {
        const c2 = tt?.[sec.id]?.[day]?.[sl2];
        return c2 && !c2.break && c2.lab && c2.labPart === 2 && c2.subj?.id === cell.subj?.id;
      });
      rows.push({ sec, day, slot, slot2: slot2 || "", cell });
    });
  }));
  return rows.sort((a,b) => DAYS.indexOf(a.day) - DAYS.indexOf(b.day) || slotStartMinutes(a.slot) - slotStartMinutes(b.slot));
}

/* ─────────────────────────────────────────────────────────────────
   AI Timetable Generator
   • Uses slotConfig — only class-type slots are schedulable
   • Break slots are stored in the grid as { type: "break", ... }
   • Guarantees at least MIN_CLASSES_PER_DAY class slots filled per
     section per day (default 4) via post-pass balancing
   • Labs occupy 2 consecutive class slots on the same day
   • Tracks faculty + room conflicts; auto-resolves where possible
───────────────────────────────────────────────────────────────── */
function generateTimetable(sections, subjects, rooms, dynSlots, fullSlotConfig, sectionRooms={}) {
  const MIN_PER_DAY = 4;
  const activeSlots = (dynSlots && dynSlots.length) ? dynSlots : SLOTS;
  const allSlotCfg  = (fullSlotConfig && fullSlotConfig.length) ? fullSlotConfig : INIT_SLOT_CONFIG;

  const tt = {};
  // GLOBAL faculty busy: key = "facId|day|slot" — prevents same faculty in 2 sections at same time
  const gFacBusy = {};
  // GLOBAL room busy: key = "roomId|day|slot"
  const gRoomBusy = {};
  const conflicts = [];

  // Helper: global faculty key (cross-section)
  const fKey  = (facId, day, sl) => `${facId}|${day}|${sl}`;
  const rKey  = (roomId, day, sl) => `${roomId}|${day}|${sl}`;

  // Initialise grid
  sections.forEach(sec => {
    tt[sec.id] = {};
    DAYS.forEach(d => {
      tt[sec.id][d] = {};
      allSlotCfg.forEach(cfg => {
        const lbl = `${cfg.start}-${cfg.end}`;
        tt[sec.id][d][lbl] = cfg.type === "class"
          ? null
          : { type:cfg.type, break:true, label:cfg.type==="lunch_break"?"🍽 Lunch Break":"☕ Short Break" };
      });
    });
  });

  // Helper: count filled class slots for a section+day
  const dayCount = (secId, day) =>
    activeSlots.filter(sl => tt[secId][day][sl] && !tt[secId][day][sl].break).length;

  // Helper: pick a room — prefer sectionRooms-designated rooms, then section.room_ids, then any
  const pickRoom = (sec, type, day, sl) => {
    const cfg = sectionRooms[sec.id];
    const desigId = type==="Lab" ? cfg?.labRoomId : cfg?.lectureRoomId;
    if (desigId) {
      const r = rooms.find(r => r.id===+desigId && !gRoomBusy[rKey(r.id,day,sl)]);
      if (r) return r;
    }
    // Fall back to section.room_ids, then any room of right type
    const fromIds = (sec.room_ids||[]).map(rid=>rooms.find(r=>r.id===rid)).filter(r=>r&&r.type===type&&!gRoomBusy[rKey(r.id,day,sl)]);
    if (fromIds.length) return fromIds[0];
    return rooms.find(r => r.type===type && !gRoomBusy[rKey(r.id,day,sl)]);
  };

  // Build consecutive slot pairs for labs (no break between)
  const labPairs = [];
  for (let i=0; i<activeSlots.length-1; i++) {
    const i1 = allSlotCfg.findIndex(c=>`${c.start}-${c.end}`===activeSlots[i]);
    const i2 = allSlotCfg.findIndex(c=>`${c.start}-${c.end}`===activeSlots[i+1]);
    if (i2===i1+1) labPairs.push([activeSlots[i], activeSlots[i+1]]);
  }

  // ── PHASE 1: Labs ─────────────────────────────────────────────
  for (const sec of sections) {
    for (const subj of subjects.filter(s=>s.type==="Lab" && subjectAppliesToSection(s, sec))) {
      let placed=false, t=0;
      while (!placed && t++<600) {
        const dayOrder = [...DAYS].sort(()=>Math.random()-.5);
        for (const d of dayOrder) {
          if (placed) break;
          for (const [s1,s2] of labPairs) {
            const room = pickRoom(sec,"Lab",d,s1);
            if (!room || gRoomBusy[rKey(room.id,d,s2)]) continue;
            // Check GLOBAL faculty free for both slots
            const busyStaff = subjectStaffIds(subj);
            if (busyStaff.some(fid => gFacBusy[fKey(fid,d,s1)] || gFacBusy[fKey(fid,d,s2)])) continue;
            if (tt[sec.id][d][s1]===null && tt[sec.id][d][s2]===null) {
              const cell={subj,room,section:sec,lab:true};
              tt[sec.id][d][s1]={...cell,labPart:1};
              tt[sec.id][d][s2]={...cell,labPart:2};
              busyStaff.forEach(fid => {
                gFacBusy[fKey(fid,d,s1)]=true;
                gFacBusy[fKey(fid,d,s2)]=true;
              });
              gRoomBusy[rKey(room.id,d,s1)]=true;
              gRoomBusy[rKey(room.id,d,s2)]=true;
              placed=true; break;
            }
          }
        }
      }
      if (!placed) conflicts.push({msg:`Lab ${subj.code} unplaced — Sec ${sec.name}`,resolved:false});
    }
  }

  // ── PHASE 2: Theory (global faculty check) ────────────────────
  for (const sec of sections) {
    for (const subj of subjects.filter(s=>s.type==="Theory" && subjectAppliesToSection(s, sec))) {
      let sess=subj.credits>=4?3:2, t=0;
      while (sess>0 && t++<800) {
        const dayOrder=[...DAYS].sort((a,b)=>dayCount(sec.id,a)-dayCount(sec.id,b));
        let placed=false;
        for (const d of dayOrder) {
          if (placed) break;
          const slotOrder=[...activeSlots].sort(()=>Math.random()-.5);
          for (const sl of slotOrder) {
            if (gFacBusy[fKey(subj.faculty_id,d,sl)]) continue; // GLOBAL check
            const room=pickRoom(sec,"Lecture",d,sl);
            if (!room) continue;
            if (tt[sec.id][d][sl]===null) {
              tt[sec.id][d][sl]={subj,room,section:sec};
              gFacBusy[fKey(subj.faculty_id,d,sl)]=true;
              gRoomBusy[rKey(room.id,d,sl)]=true;
              sess--; placed=true; break;
            }
          }
        }
      }
    }
  }

  // ── PHASE 3: Min 4 classes per day ───────────────────────────
  for (const sec of sections) {
    for (const d of DAYS) {
      let cnt=dayCount(sec.id,d);
      if (cnt>=MIN_PER_DAY) continue;
      const candidates=subjects.filter(s=>s.type==="Theory" && subjectAppliesToSection(s, sec) &&
        !activeSlots.some(sl=>tt[sec.id][d][sl]&&!tt[sec.id][d][sl].break&&tt[sec.id][d][sl].subj?.id===s.id)
      );
      let tries=0;
      while (cnt<MIN_PER_DAY && tries++<300) {
        const subj=candidates[Math.floor(Math.random()*candidates.length)];
        if (!subj) break;
        const slotOrder=[...activeSlots].sort(()=>Math.random()-.5);
        for (const sl of slotOrder) {
          if (gFacBusy[fKey(subj.faculty_id,d,sl)]) continue;
          const room=pickRoom(sec,"Lecture",d,sl);
          if (!room) continue;
          if (tt[sec.id][d][sl]===null) {
            tt[sec.id][d][sl]={subj,room,section:sec};
            gFacBusy[fKey(subj.faculty_id,d,sl)]=true;
            gRoomBusy[rKey(room.id,d,sl)]=true;
            cnt++; break;
          }
        }
      }
      if (cnt<MIN_PER_DAY) conflicts.push({msg:`Sec ${sec.name} ${d}: only ${cnt}/${MIN_PER_DAY} placed`,resolved:false});
    }
  }

  return {timetable:tt, conflicts};
}

function countSessions(tt, facId, sections) {
  if (!tt) return 0;
  let n = 0;
  sections.forEach(sec => DAYS.forEach(d => {
    const daySlots = tt[sec.id]?.[d] ? Object.keys(tt[sec.id][d]) : [];
    daySlots.forEach(sl => {
      const c = tt[sec.id][d][sl];
      if (c && !c.break && c.subj && (c.subj.faculty_id===facId || c.subj.lab_instructor_id===facId) && (!c.lab || c.labPart===1)) n++;
    });
  }));
  return n;
}

function getFacultySessions(tt, facId, sections) {
  if (!tt) return [];
  const rows = [];
  sections.forEach(sec => DAYS.forEach(d => {
    const daySlots = tt[sec.id]?.[d] ? Object.keys(tt[sec.id][d]) : [];
    daySlots.forEach(sl => {
      const c = tt[sec.id][d][sl];
      if (c && !c.break && c.subj && (
        c.subj.faculty_id===facId ||
        c.subj.co_faculty_id===facId ||
        c.subj.co_faculty2_id===facId ||
        c.subj.lab_instructor_id===facId
      ) && (!c.lab || c.labPart===1))
        rows.push({ sec, day:d, slot:sl, cell:c });
    });
  }));
  return rows;
}
const G = `
@import url('https://fonts.googleapis.com/css2?family=Baloo+2:wght@400;500;600;700;800&family=Quicksand:wght@400;500;600;700&display=swap');
*{box-sizing:border-box;margin:0;padding:0;}
body{font-family:'Quicksand',sans-serif;background:linear-gradient(155deg,#EFF6FF 0%,#DBEAFE 55%,#E0F2FE 100%);min-height:100vh;}
::-webkit-scrollbar{width:7px;height:7px;}
::-webkit-scrollbar-track{background:#DBEAFE;}
::-webkit-scrollbar-thumb{background:#93C5FD;border-radius:10px;}
input,select,textarea{font-family:'Quicksand',sans-serif;background:#fff;border:2px solid #BFDBFE;border-radius:12px;color:#1e3a5f;padding:10px 14px;font-size:13px;outline:none;width:100%;transition:all .2s;font-weight:600;}
input:focus,select:focus,textarea:focus{border-color:#3B82F6;box-shadow:0 0 0 4px rgba(59,130,246,.13);}
.card{background:rgba(255,255,255,.94);border-radius:20px;padding:22px;border:2px solid #BFDBFE;
  box-shadow:inset 1px 1px 0 rgba(255,255,255,.9),4px 4px 0 #93C5FD,0 8px 28px rgba(59,130,246,.10);}
.btn{border:none;cursor:pointer;border-radius:13px;font-weight:700;font-size:13px;padding:10px 20px;transition:all .18s;font-family:'Quicksand',sans-serif;}
.btn:active{transform:scale(.96);}
.btn-primary{background:linear-gradient(135deg,#3B82F6,#0EA5E9);color:white;box-shadow:3px 3px 0 #1D4ED8,0 4px 14px rgba(59,130,246,.28);}
.btn-primary:hover{transform:translateY(-2px);box-shadow:4px 5px 0 #1D4ED8,0 8px 20px rgba(59,130,246,.36);}
.btn-success{background:linear-gradient(135deg,#06B6D4,#10B981);color:white;box-shadow:3px 3px 0 #0E7490;}
.btn-success:hover{transform:translateY(-2px);}
.btn-warn{background:linear-gradient(135deg,#F59E0B,#F97316);color:white;box-shadow:3px 3px 0 #B45309;}
.btn-warn:hover{transform:translateY(-2px);}
.btn-danger{background:linear-gradient(135deg,#EF4444,#DC2626);color:white;box-shadow:3px 3px 0 #991B1B;}
.btn-danger:hover{transform:translateY(-2px);}
.btn-ghost{background:rgba(59,130,246,.08);color:#3B82F6;border:2px solid rgba(59,130,246,.25);}
.btn-ghost:hover{background:rgba(59,130,246,.15);}
.btn-sm{padding:6px 13px;font-size:12px;border-radius:10px;}
.badge{display:inline-flex;align-items:center;gap:4px;padding:3px 10px;border-radius:20px;font-size:11px;font-weight:700;}
.badge-admin  {background:#1E293B;color:#94A3B8;border:1.5px solid #475569;}
.badge-hod    {background:#DBEAFE;color:#1D4ED8;border:1.5px solid #93C5FD;}
.badge-coord  {background:#E0E7FF;color:#4338CA;border:1.5px solid #A5B4FC;}
.badge-faculty{background:#D1FAE5;color:#065F46;border:1.5px solid #6EE7B7;}
.badge-lab    {background:#EDE9FE;color:#5B21B6;border:1.5px solid #C4B5FD;}
.badge-success{background:#D1FAE5;color:#065F46;border:1.5px solid #6EE7B7;}
.badge-warning{background:#FEF3C7;color:#92400E;border:1.5px solid #FCD34D;}
.badge-danger {background:#FEE2E2;color:#991B1B;border:1.5px solid #FCA5A5;}
.badge-info   {background:#E0F2FE;color:#0369A1;border:1.5px solid #7DD3FC;}
.nav-btn{background:none;border:none;cursor:pointer;padding:8px 13px;border-radius:12px;color:#64748B;
  font-size:12.5px;font-weight:700;transition:all .18s;display:flex;align-items:center;gap:5px;
  font-family:'Quicksand',sans-serif;white-space:nowrap;}
.nav-btn:hover{background:#DBEAFE;color:#2563EB;}
.nav-btn.active{background:linear-gradient(135deg,#3B82F6,#0EA5E9);color:white;box-shadow:3px 3px 0 #1D4ED8,0 4px 12px rgba(59,130,246,.28);}
table{width:100%;border-collapse:collapse;font-size:13px;}
th{background:#EFF6FF;padding:10px 13px;text-align:left;color:#6B7280;font-weight:700;text-transform:uppercase;font-size:10px;letter-spacing:.6px;border-bottom:2px solid #DBEAFE;}
td{padding:10px 13px;border-bottom:1px solid #EFF6FF;color:#334155;font-weight:600;}
tr:last-child td{border-bottom:none;}
tr:hover td{background:#F0F9FF;}
.spin{animation:spin 1s linear infinite;display:inline-block;}
@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
.fade-in{animation:fadeIn .32s ease;}
@keyframes fadeIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}
.bounce{animation:bounceY 1.5s ease infinite;}
@keyframes bounceY{0%,100%{transform:translateY(0)}45%,55%{transform:translateY(-10px)}}
.float{animation:floatY 3s ease-in-out infinite;}
@keyframes floatY{0%,100%{transform:translateY(0)}50%{transform:translateY(-7px)}}
.tt-cell{border-radius:10px;padding:5px 7px;font-size:11px;font-weight:700;color:white;line-height:1.45;
  cursor:pointer;transition:transform .15s,box-shadow .15s;
  box-shadow:2px 2px 0 rgba(0,0,0,.22),inset 0 1px 0 rgba(255,255,255,.25);}
.tt-cell:hover{transform:translateY(-2px) scale(1.04);box-shadow:3px 4px 0 rgba(0,0,0,.26);}
.tt-empty{background:rgba(219,234,254,.45);border-radius:10px;min-height:58px;
  display:flex;align-items:center;justify-content:center;font-size:20px;
  cursor:pointer;border:2px dashed #93C5FD;transition:all .2s;color:#93C5FD;}
.tt-empty:hover{background:#DBEAFE;border-color:#3B82F6;color:#3B82F6;}
.tt-dim{background:rgba(241,245,249,.5);border-radius:10px;min-height:58px;border:1.5px solid #E2E8F0;}
.section-tab{background:rgba(255,255,255,.85);border:2px solid #93C5FD;cursor:pointer;
  padding:7px 17px;border-radius:13px;font-size:13px;font-weight:700;color:#3B82F6;
  transition:all .18s;font-family:'Quicksand',sans-serif;box-shadow:2px 2px 0 #BFDBFE;}
.section-tab.active{background:linear-gradient(135deg,#3B82F6,#0EA5E9);color:white;border-color:transparent;box-shadow:3px 3px 0 #1D4ED8,0 4px 12px rgba(59,130,246,.28);}
.section-tab:hover:not(.active){background:#DBEAFE;}
.fac-tab{background:rgba(255,255,255,.85);border:2px solid #A5B4FC;cursor:pointer;
  padding:6px 13px;border-radius:11px;font-size:12px;font-weight:700;color:#6366F1;
  transition:all .18s;font-family:'Quicksand',sans-serif;box-shadow:2px 2px 0 #C7D2FE;display:flex;align-items:center;gap:5px;}
.fac-tab.active{background:linear-gradient(135deg,#6366F1,#8B5CF6);color:white;border-color:transparent;box-shadow:3px 3px 0 #4338CA;}
.fac-tab:hover:not(.active){background:#EEF2FF;}
.notif-dot{width:9px;height:9px;background:#EF4444;border-radius:50%;display:inline-block;animation:pulse 1.5s infinite;border:2px solid white;}
@keyframes pulse{0%,100%{transform:scale(1);opacity:1}50%{transform:scale(1.4);opacity:.7}}
.modal-overlay{position:fixed;inset:0;background:rgba(15,23,42,.52);z-index:1000;display:flex;align-items:center;justify-content:center;backdrop-filter:blur(6px);}
.modal{background:white;border-radius:22px;padding:28px;width:min(540px,92vw);max-height:88vh;overflow-y:auto;
  box-shadow:6px 6px 0 #93C5FD,0 24px 60px rgba(59,130,246,.20);border:2px solid #BFDBFE;}
.stat-pill{border-radius:18px;padding:16px 18px;display:flex;align-items:center;gap:13px;transition:transform .18s;}
.stat-pill:hover{transform:translateY(-2px);}
.progress-bar{height:8px;background:#DBEAFE;border-radius:4px;overflow:hidden;}
.progress-fill{height:100%;border-radius:4px;}
`;
export default function App() {
  const [users,setUsers]         = useState(INIT_USERS);
  const [slotConfig,setSlotConfig]= useState(INIT_SLOT_CONFIG);
  // sectionRooms: { [sectionId]: { lectureRoomId, labRoomId } }
  const [sectionRooms,setSectionRooms] = useState({});
  const [depts,setDepts]         = useState(INIT_DEPTS);
  const [subjects,setSubjects]   = useState(INIT_SUBJECTS);
  const [rooms,setRooms]         = useState(INIT_ROOMS);
  const [sections,setSections]   = useState(INIT_SECTIONS);
  const [user,setUser]           = useState(null);
  const [tt,setTt]               = useState(null);
  const [conflicts,setConflicts] = useState([]);
  const [conflictAlerts,setConflictAlerts] = useState([]);
  const [generating,setGenerating]=useState(false);
  const [published,setPublished] = useState(false);
  const [approvalSubmitted,setApprovalSubmitted] = useState(false);
  const [editReqs,setEditReqs]   = useState([]);
  const [notifs,setNotifs]       = useState([]);
  const [auditLog,setAuditLog]   = useState([{id:1,ts:"2024-07-01 09:00",user:"System",action:"HOD account initialised",level:"info"}]);
  const [tab,setTab]             = useState("dashboard");
  const [toast,setToast]         = useState(null);
  const [loginForm,setLoginForm] = useState({username:"",password:""});
  const [loginErr,setLoginErr]   = useState("");
  const [pwModal,setPwModal]     = useState(false);
  // Dashboard generate semester filter
  const [genSemFilter,setGenSemFilter] = useState(null);
  // Re-publish tracking: after editing, coordinator can re-publish; HOD notifies all
  const [republishPending,setRepublishPending] = useState(false);

  const pushToast=(msg,type="success")=>{setToast({msg,type});setTimeout(()=>setToast(null),3200);};
  const pushNotif=(to,msg,type="info")=>setNotifs(p=>[{id:Date.now(),to,msg,type,ts:new Date().toLocaleTimeString(),read:false},...p]);
  const addAudit=(action,lvl="info")=>setAuditLog(p=>[{id:Date.now(),ts:new Date().toLocaleString(),user:user?.name||"System",action,level:lvl},...p]);

  const handleLogin=()=>{
    const found=users.find(u=>u.username===loginForm.username&&u.password===loginForm.password);
    if(found){setUser(found);setLoginErr("");}
    else setLoginErr("Invalid credentials — use the quick-login cards below.");
  };
  const handleLogout=()=>{setUser(null);setTab("dashboard");setLoginForm({username:"",password:""});};

  const handleGenerate=async(selectedSemesters=null)=>{
    if(published){pushToast("Approved timetable is locked and cannot be regenerated.","warning");return;}
    const semFilter = Array.isArray(selectedSemesters) && selectedSemesters.length ? selectedSemesters.map(Number) : null;
    const genSections = semFilter ? sections.filter(s=>semFilter.includes(+s.semester)) : sections;
    if(!genSections.length){pushToast("No sections found for selected semester(s).","error");return;}
    const genSubjects = subjects.filter(sub=>genSections.some(sec=>subjectAppliesToSection(sub,sec)));
    setGenerating(true);setApprovalSubmitted(false);setConflicts([]);
    addAudit(`AI generation triggered${semFilter?` for Sem ${semFilter.join(", ")}`:""}`,"action");
    await new Promise(r=>setTimeout(r,2600));
    const res=generateTimetable(genSections,genSubjects,rooms,slotsToLabels(slotConfig),slotConfig,sectionRooms);
    // If a specific semester was chosen, MERGE its sections into the existing timetable
    // so other semesters' already-generated data is preserved
    const merged = semFilter
      ? {...(tt||{}), ...res.timetable}   // spread: new semester keys overwrite, old kept
      : res.timetable;                    // full regeneration — replace everything
    setTt(merged);
    setConflicts(res.conflicts);
    // Detect conflicts across ALL sections currently in the merged timetable
    const allGenSections = semFilter ? sections : genSections;
    const hardAlerts=detectConflicts(merged, allGenSections);
    setConflictAlerts(hardAlerts);
    if(hardAlerts.length) pushToast(`⚠️ ${hardAlerts.length} hard conflict(s) detected!`,"error");
    addAudit(`Timetable generated — ${res.conflicts.length} soft conflicts auto-resolved`,"success");
    setGenerating(false);
    pushToast(`Timetable generated${semFilter?` for Sem ${semFilter.join(", ")} (other semesters preserved)`:""}!`);
    setTab("timetable");
  };
  const handlePublish=(force=false)=>{
    // Pre-publish conflict check
    if(conflictAlerts.length>0 && !force){
      const msg=`There are ${conflictAlerts.length} unresolved conflict(s) in the timetable.\n\nConflicts:\n${conflictAlerts.slice(0,5).map(a=>a.msg).join("\n")}${conflictAlerts.length>5?"\n...and "+(conflictAlerts.length-5)+" more":""}\n\nPublish anyway?`;
      if(!window.confirm(msg)) return;
    }
    setPublished(true);
    setApprovalSubmitted(false);
    addAudit(`Timetable approved & published by HOD${conflictAlerts.length>0?" (with "+conflictAlerts.length+" unresolved conflicts)":""}`, "success");
    pushNotif("Coordinator","HOD approved & published the timetable! Notify all faculty.","success");
    pushNotif("Faculty","Your timetable is live — check it now!","info");
    pushToast(conflictAlerts.length>0?"🚀 Published (with conflicts — review recommended)":"🚀 Published! Coordinator notified.");
  };
  const submitForApproval=()=>{
    if(!tt){pushToast("Generate a timetable before submitting for approval.","error");return;}
    if(published){pushToast("Timetable is already approved and published.","warning");return;}
    setApprovalSubmitted(true);
    pushNotif("HOD",`${user.name} submitted the timetable for approval.`,"warning");
    addAudit("Coordinator submitted timetable for HOD approval","action");
    pushToast("Submitted to HoD for approval.");
  };
  const submitEditReq=(note,secId,day,slot)=>{
    setEditReqs(p=>[{id:Date.now(),faculty:user.name,note,secId,day,slot,ts:new Date().toLocaleString(),status:"Pending"},...p]);
    addAudit(`Edit request by ${user.name}`,"action");
    pushNotif("Coordinator",`${user.name}: "${note}"`,"warning");
    pushToast("Edit request submitted!");
  };
  const resolveReq=(id,action)=>{
    setEditReqs(p=>p.map(r=>r.id===id?{...r,status:action}:r));
    pushNotif("Faculty",`Your edit request was ${action.toLowerCase()}.`);
    pushToast(`Request ${action}.`);
  };
  const editCell=(secId,day,slot,cell)=>{
    setTt(prev=>{
      const n=JSON.parse(JSON.stringify(prev));
      n[secId][day][slot]=cell;
      const alerts=detectConflicts(n,sections);
      setConflictAlerts(alerts);
      if(alerts.length)      pushToast(`⚠️ ${alerts.length} conflict(s) still remain`,"error");
      else if(prev[secId]?.[day]?.[slot]) pushToast("✅ Conflict resolved — timetable is clean!","success");
      return n;
    });
    if(published) setRepublishPending(true);
    addAudit(`Manual edit: Sec ${sections.find(s=>s.id===secId)?.name} ${day} ${slot}`,"action");
  };
  const handleRepublish=()=>{
    setRepublishPending(false);
    // Re-publish notifies HOD only — HOD then decides whether to cascade to all
    pushNotif("HOD","📝 Coordinator has edited and re-published the timetable. Please review and notify all staff if satisfied.","warning");
    addAudit("Coordinator re-published modified timetable — HOD notified for review","success");
    pushToast("🔄 Re-published! HoD has been notified to review.");
  };
  const handleHoDNotifyModification=()=>{
    // HOD notifies all about modifications
    pushNotif("Coordinator","📢 HoD has notified all staff of timetable modifications.","info");
    pushNotif("Faculty","📢 Important: Your timetable has been modified. Please review your schedule.","warning");
    addAudit("HoD broadcast timetable modification notification to all accounts","action");
    pushToast("📢 All accounts notified of timetable modification.");
  };
  const clearCell=(secId,day,slot)=>{
    setTt(prev=>{const n=JSON.parse(JSON.stringify(prev));n[secId][day][slot]=null;return n;});
    if(published) setRepublishPending(true);
    addAudit(`Cell deleted: Sec ${sections.find(s=>s.id===secId)?.name} ${day} ${slot}`,"action");
  };
  const changePassword=(oldPw,newPw)=>{
    if(oldPw!==user.password){pushToast("Current password incorrect","error");return;}
    setUsers(p=>p.map(u=>u.id===user.id?{...u,password:newPw,mustChangePass:false}:u));
    setUser(prev=>({...prev,password:newPw,mustChangePass:false}));
    addAudit("Password changed");pushToast("Password updated!");setPwModal(false);
  };

  const myNotifs=notifs.filter(n=>n.to===user?.role||(n.to==="Faculty"&&["Faculty","LabInstructor"].includes(user?.role))||(n.to==="Coordinator"&&user?.role==="Coordinator"));
  const unreadCount=myNotifs.filter(n=>!n.read).length;
  const markRead=()=>setNotifs(p=>p.map(n=>({...n,read:true})));

  if(!user) return <LoginPage loginForm={loginForm} setLoginForm={setLoginForm} handleLogin={handleLogin} loginErr={loginErr} users={users}/>;
  if(user.mustChangePass) return <ForceChangePw onSave={changePassword}/>;

  const canEdit=user.role==="HOD"||user.role==="Coordinator";
  const isAdmin = user.role==="Admin";
  const TABS=[
    {id:"dashboard",   icon:"🏠",label:"Dashboard"},
    ...(isAdmin?[{id:"admin_panel",icon:"🛡️",label:"Admin Panel"}]:[]),
    ...(canEdit           ?[{id:"sections",   icon:"📂",label:"Sections"}]:[]),
    ...((user.role==="HOD"||user.role==="Coordinator") ?[{id:"subjects",   icon:"📚",label:"Subjects"}]:[]),
    ...(user.role==="HOD" ?[{id:"rooms",      icon:"🏛", label:"Rooms"}]:[]),
    ...(user.role==="HOD"||isAdmin ?[{id:"faculty_mgmt",icon:"👨‍🏫",label:"Faculty"}]:[]),
    ...(user.role==="HOD"||isAdmin ?[{id:"slot_config", icon:"⏰",label:"Time Slots"}]:[]),
    ...(user.role!=="LabInstructor"&&!isAdmin?[{id:"timetable",icon:"📅",label:"Timetable"}]:[]),
    ...(canEdit?[{id:"conflicts",icon:"🚨",label:"Conflicts"}]:[]),
    ...(!isAdmin?[{id:"my_schedule", icon:"🗓️",label:"My Schedule"}]:[]),
    ...(canEdit           ?[{id:"users",      icon:"👥",label:"Users"}]:[]),
    ...(!isAdmin?[{id:"requests",    icon:"📬",label:"Requests"}]:[]),
    ...(user.role==="LabInstructor"?[{id:"lab",icon:"🔬",label:"Lab View"}]:[]),
    {id:"notifs",      icon:"🔔",label:"Notifs"},
    ...(user.role==="HOD"||isAdmin ?[{id:"audit",      icon:"📋",label:"Audit"}]:[]),
  ];

  return (
    <div style={{fontFamily:"'Quicksand',sans-serif",minHeight:"100vh",background:"linear-gradient(155deg,#EFF6FF 0%,#DBEAFE 55%,#E0F2FE 100%)"}}>
      <style>{G}</style>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"10px 20px",background:"rgba(255,255,255,.90)",borderBottom:"2px solid #BFDBFE",position:"sticky",top:0,zIndex:100,backdropFilter:"blur(12px)",boxShadow:"0 2px 12px rgba(59,130,246,.10)"}}>
        <div style={{display:"flex",alignItems:"center",gap:11}}>
          <div style={{width:42,height:42,borderRadius:13,background:"linear-gradient(135deg,#3B82F6,#0EA5E9)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:22,boxShadow:"3px 3px 0 #1D4ED8"}}>🗓️</div>
          <div>
            <div style={{fontFamily:"'Baloo 2',cursive",fontSize:20,color:"#1D4ED8",lineHeight:1,fontWeight:800}}>AcademAI ✨</div>
            <div style={{fontSize:10,color:"#93C5FD",fontWeight:700}}>Smart Timetable System</div>
          </div>
        </div>
        <nav style={{display:"flex",gap:2,flexWrap:"wrap",maxWidth:"62vw"}}>
          {TABS.map(t=>(
            <button key={t.id} className={`nav-btn ${tab===t.id?"active":""}`} onClick={()=>setTab(t.id)}>
              {t.icon} {t.label}
              {t.id==="notifs"&&unreadCount>0&&<span className="notif-dot" style={{marginLeft:2}}/>}
            </button>
          ))}
        </nav>
        <div style={{display:"flex",alignItems:"center",gap:8}}>
          <button onClick={()=>{setTab("notifs");markRead();}} style={{background:"#DBEAFE",border:"2px solid #BFDBFE",borderRadius:12,width:38,height:38,cursor:"pointer",position:"relative",fontSize:18,boxShadow:"2px 2px 0 #93C5FD"}}>
            🔔{unreadCount>0&&<span className="notif-dot" style={{position:"absolute",top:3,right:3}}/>}
          </button>
          <button onClick={()=>setPwModal(true)} style={{background:"#DBEAFE",border:"2px solid #BFDBFE",borderRadius:12,width:38,height:38,cursor:"pointer",fontSize:18,boxShadow:"2px 2px 0 #93C5FD"}}>🔐</button>
          <div style={{textAlign:"right"}}>
            <div style={{fontWeight:800,fontSize:14,color:"#1E3A5F"}}>{user.avatar} {user.name.split(" ")[0]}</div>
            <span className={`badge badge-${user.role==="HOD"?"hod":user.role==="Admin"?"admin":user.role==="Coordinator"?"coord":user.role==="LabInstructor"?"lab":"faculty"}`} style={{fontSize:10}}>{user.role}</span>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={handleLogout}>👋 Out</button>
        </div>
      </div>
      {toast&&(
        <div className="fade-in" style={{position:"fixed",top:72,right:20,background:toast.type==="error"?"#FEE2E2":toast.type==="warning"?"#FEF3C7":"#D1FAE5",border:`2px solid ${toast.type==="error"?"#EF4444":toast.type==="warning"?"#F59E0B":"#10B981"}`,borderRadius:16,padding:"12px 20px",zIndex:9999,fontSize:14,fontWeight:700,color:"#1E3A5F",boxShadow:"4px 4px 0 rgba(59,130,246,.15)"}}>
          {toast.msg}
        </div>
      )}
      {pwModal&&<ChangePwModal onSave={changePassword} onClose={()=>setPwModal(false)}/>}
      <div style={{padding:"22px",maxWidth:1480,margin:"0 auto"}} className="fade-in">
        {tab==="dashboard"    &&<Dashboard user={user} tt={tt} subjects={subjects} rooms={rooms} users={users} sections={sections} conflicts={conflicts} conflictAlerts={conflictAlerts} published={published} generating={generating} onGenerate={handleGenerate} onPublish={handlePublish} onSubmitApproval={submitForApproval} approvalSubmitted={approvalSubmitted} editReqs={editReqs} slotConfig={slotConfig} republishPending={republishPending} onRepublish={handleRepublish} onHoDNotify={handleHoDNotifyModification} genSemFilter={genSemFilter} setGenSemFilter={setGenSemFilter}/>}
        {tab==="timetable"    &&<TimetablePage tt={tt} sections={sections} subjects={subjects} rooms={rooms} generating={generating} onGenerate={handleGenerate} onPublish={handlePublish} published={published} user={user} onEditCell={editCell} onClearCell={clearCell} users={users} onSubmitEditReq={submitEditReq} slotConfig={slotConfig} conflictAlerts={conflictAlerts} sectionRooms={sectionRooms} setSectionRooms={setSectionRooms} onSubmitApproval={submitForApproval} approvalSubmitted={approvalSubmitted} republishPending={republishPending} onRepublish={handleRepublish} onHoDNotify={handleHoDNotifyModification}/>}
        {tab==="conflicts"    &&<ConflictsPage conflicts={conflicts} conflictAlerts={conflictAlerts} sections={sections}/>} 
        {tab==="my_schedule"  &&<MySchedulePage tt={tt} user={user} users={users} subjects={subjects} sections={sections} slotConfig={slotConfig} conflictAlerts={conflictAlerts} published={published}/>}
        {tab==="sections"     &&<SectionsPage sections={sections} setSections={setSections} users={users} rooms={rooms} user={user} depts={depts} addAudit={addAudit} pushToast={pushToast}/>}
        {tab==="subjects"     &&<SubjectsPage subjects={subjects} setSubjects={setSubjects} users={users} user={user} sections={sections} addAudit={addAudit} pushToast={pushToast}/>}
        {tab==="rooms"        &&<RoomsPage rooms={rooms} setRooms={setRooms} user={user} addAudit={addAudit} pushToast={pushToast}/>}
        {tab==="faculty_mgmt" &&<FacultyMgmtPage users={users} setUsers={setUsers} user={user} depts={depts} addAudit={addAudit} pushToast={pushToast}/>}
        {tab==="users"        &&<UsersPage users={users} setUsers={setUsers} user={user} depts={depts} addAudit={addAudit} pushToast={pushToast}/>}
        {tab==="requests"     &&<RequestsPage editReqs={editReqs} user={user} onSubmit={submitEditReq} onResolve={resolveReq}/>}
        {tab==="lab"          &&<LabView tt={tt} subjects={subjects} sections={sections} user={user} slotConfig={slotConfig}/>}
        {tab==="notifs"       &&<NotifsPage notifs={myNotifs}/>}
        {tab==="audit"        &&<AuditPage auditLog={auditLog}/>}
        {tab==="slot_config"  &&<SlotConfigPage slotConfig={slotConfig} setSlotConfig={setSlotConfig} user={user} addAudit={addAudit} pushToast={pushToast}/>}
        {tab==="admin_panel"  &&<AdminPanel users={users} setUsers={setUsers} depts={depts} setDepts={setDepts} user={user} addAudit={addAudit} pushToast={pushToast}/>}
      </div>
    </div>
  );
}
function LoginPage({loginForm,setLoginForm,handleLogin,loginErr,users}){
  return(
    <div style={{minHeight:"100vh",background:"linear-gradient(135deg,#1D4ED8 0%,#0EA5E9 55%,#06B6D4 100%)",display:"flex",alignItems:"center",justifyContent:"center",padding:24,fontFamily:"'Quicksand',sans-serif"}}>
      <style>{G}</style>
      <div style={{position:"fixed",top:"-10%",left:"-6%",width:440,height:440,borderRadius:"50%",background:"rgba(255,255,255,.08)",pointerEvents:"none"}}/>
      <div style={{position:"fixed",bottom:"-12%",right:"-4%",width:520,height:520,borderRadius:"50%",background:"rgba(255,255,255,.06)",pointerEvents:"none"}}/>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",width:"min(960px,96vw)",borderRadius:28,overflow:"hidden",boxShadow:"8px 8px 0 rgba(0,0,0,.18),0 32px 80px rgba(0,0,0,.25)"}}>
        <div style={{background:"rgba(255,255,255,.12)",backdropFilter:"blur(20px)",padding:48,display:"flex",flexDirection:"column",justifyContent:"space-between",borderRight:"2px solid rgba(255,255,255,.14)"}}>
          <div>
            <div style={{fontFamily:"'Baloo 2',cursive",fontSize:34,color:"white",fontWeight:800,marginBottom:6}}>AcademAI ✨</div>
            <div style={{fontSize:13,color:"rgba(255,255,255,.82)",marginBottom:28,lineHeight:1.7,fontWeight:600}}>AI-driven timetable scheduling with per-faculty personal views, conflict detection and full RBAC.</div>
            <div style={{display:"flex",flexDirection:"column",gap:10}}>
              {[["🤖","AI CSP solver — zero hard conflicts"],["🔐","RBAC: HOD · Coordinator · Faculty · Lab"],["📅","Personal timetable per faculty — all semesters"],["👨‍💻","Coordinators can teach their own classes"],["⚡","Manual edit + auto conflict resolution"],["📬","HOD approval with coordinator notification"]].map(([icon,text])=>(
                <div key={text} style={{display:"flex",alignItems:"center",gap:12,background:"rgba(255,255,255,.12)",borderRadius:13,padding:"9px 13px",border:"1px solid rgba(255,255,255,.14)"}}>
                  <span style={{fontSize:19}}>{icon}</span>
                  <span style={{fontSize:13,color:"white",fontWeight:600}}>{text}</span>
                </div>
              ))}
            </div>
          </div>
          <div style={{display:"flex",gap:14,fontSize:38,marginTop:22}}>
            {["🎓","📚","🤖","🌊"].map((e,i)=><span key={i} className="bounce" style={{animationDelay:`${i*.22}s`}}>{e}</span>)}
          </div>
        </div>
        <div style={{background:"rgba(255,255,255,.97)",padding:48}}>
          <div style={{fontFamily:"'Baloo 2',cursive",fontSize:28,color:"#1D4ED8",fontWeight:800,marginBottom:4}}>Welcome Back! 👋</div>
          <div style={{fontSize:13,color:"#94A3B8",marginBottom:26,fontWeight:600}}>Sign in to your dashboard</div>
          <div style={{marginBottom:13}}>
            <label style={{fontSize:11,color:"#64748B",fontWeight:700,display:"block",marginBottom:6,textTransform:"uppercase",letterSpacing:".5px"}}>Email</label>
            <input value={loginForm.username} onChange={e=>setLoginForm(p=>({...p,username:e.target.value}))} placeholder="Enter email" onKeyDown={e=>e.key==="Enter"&&handleLogin()}/>
          </div>
          <div style={{marginBottom:17}}>
            <label style={{fontSize:11,color:"#64748B",fontWeight:700,display:"block",marginBottom:6,textTransform:"uppercase",letterSpacing:".5px"}}>Password</label>
            <input type="password" value={loginForm.password} onChange={e=>setLoginForm(p=>({...p,password:e.target.value}))} placeholder="Enter password" onKeyDown={e=>e.key==="Enter"&&handleLogin()}/>
          </div>
          {loginErr&&<div style={{background:"#FEE2E2",border:"2px solid #EF4444",borderRadius:12,padding:"10px 14px",fontSize:12,color:"#991B1B",marginBottom:16,fontWeight:700}}>⚠️ {loginErr}</div>}
          <button className="btn btn-primary" style={{width:"100%",padding:14,fontSize:15,marginBottom:22}} onClick={handleLogin}>Sign In →</button>
          <div style={{borderTop:"2px dashed #BFDBFE",paddingTop:17}}>
            <div style={{fontSize:11,color:"#94A3B8",fontWeight:700,marginBottom:11,textTransform:"uppercase",letterSpacing:".5px"}}>🚀 Quick Login</div>
            <div style={{display:"flex",flexDirection:"column",gap:7,maxHeight:295,overflowY:"auto"}}>
              {users.map(u=>(
                <button key={u.id} onClick={()=>setLoginForm({username:u.username,password:u.password})}
                  style={{background:"#F8FBFF",border:"2px solid #BFDBFE",borderRadius:13,padding:"9px 13px",cursor:"pointer",display:"flex",justifyContent:"space-between",alignItems:"center",transition:"all .15s",fontFamily:"'Quicksand',sans-serif",boxShadow:"2px 2px 0 #DBEAFE"}}
                  onMouseOver={e=>{e.currentTarget.style.borderColor="#3B82F6";e.currentTarget.style.background="#EFF6FF";}}
                  onMouseOut={e=>{e.currentTarget.style.borderColor="#BFDBFE";e.currentTarget.style.background="#F8FBFF";}}>
                  <div style={{display:"flex",alignItems:"center",gap:9}}>
                    <span style={{fontSize:20}}>{u.avatar}</span>
                    <div style={{textAlign:"left"}}>
                      <div style={{fontSize:13,fontWeight:800,color:"#1E3A5F"}}>{u.name}</div>
                      <div style={{fontSize:11,color:"#94A3B8"}}>{u.username}</div>
                    </div>
                  </div>
                  <span className={`badge badge-${u.role==="HOD"?"hod":u.role==="Coordinator"?"coord":u.role==="LabInstructor"?"lab":"faculty"}`}>{u.role}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ForceChangePw({onSave}){
  const [o,setO]=useState(""); const [n,setN]=useState(""); const [c,setC]=useState("");
  return(
    <div style={{minHeight:"100vh",background:"linear-gradient(135deg,#1D4ED8,#0EA5E9)",display:"flex",alignItems:"center",justifyContent:"center"}}>
      <style>{G}</style>
      <div className="card" style={{width:400,textAlign:"center"}}>
        <div style={{fontSize:64,marginBottom:12}} className="float">🔐</div>
        <div style={{fontFamily:"'Baloo 2',cursive",fontSize:22,color:"#1D4ED8",fontWeight:800,marginBottom:6}}>Change Your Password</div>
        <div style={{fontSize:13,color:"#64748B",marginBottom:22,fontWeight:600}}>Required before accessing your account.</div>
        <div style={{display:"flex",flexDirection:"column",gap:10}}>
          <input type="password" placeholder="Current password" value={o} onChange={e=>setO(e.target.value)}/>
          <input type="password" placeholder="New password" value={n} onChange={e=>setN(e.target.value)}/>
          <input type="password" placeholder="Confirm" value={c} onChange={e=>setC(e.target.value)}/>
          <button className="btn btn-primary" style={{marginTop:8}} onClick={()=>{if(n!==c){alert("Passwords don't match");return;}onSave(o,n);}}>Update Password</button>
        </div>
      </div>
    </div>
  );
}

function ChangePwModal({onSave,onClose}){
  const [o,setO]=useState(""); const [n,setN]=useState(""); const [c,setC]=useState("");
  return(
    <div className="modal-overlay" onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div className="modal fade-in">
        <div style={{display:"flex",justifyContent:"space-between",marginBottom:18}}>
          <div style={{fontFamily:"'Baloo 2',cursive",fontSize:20,color:"#1D4ED8",fontWeight:800}}>🔐 Change Password</div>
          <button style={{background:"none",border:"none",fontSize:22,cursor:"pointer",color:"#94A3B8"}} onClick={onClose}>✕</button>
        </div>
        <div style={{display:"flex",flexDirection:"column",gap:12}}>
          <div><label style={{fontSize:11,color:"#64748B",fontWeight:700,display:"block",marginBottom:5}}>CURRENT</label><input type="password" value={o} onChange={e=>setO(e.target.value)}/></div>
          <div><label style={{fontSize:11,color:"#64748B",fontWeight:700,display:"block",marginBottom:5}}>NEW</label><input type="password" value={n} onChange={e=>setN(e.target.value)}/></div>
          <div><label style={{fontSize:11,color:"#64748B",fontWeight:700,display:"block",marginBottom:5}}>CONFIRM</label><input type="password" value={c} onChange={e=>setC(e.target.value)}/></div>
          <div style={{display:"flex",gap:10,marginTop:8}}>
            <button className="btn btn-primary" style={{flex:1}} onClick={()=>{if(n!==c){alert("Passwords don't match");return;}onSave(o,n);}}>Update</button>
            <button className="btn btn-ghost" style={{flex:1}} onClick={onClose}>Cancel</button>
          </div>
        </div>
      </div>
    </div>
  );
}
function Dashboard({user,tt,subjects,rooms,users,sections,conflicts,conflictAlerts=[],published,generating,onGenerate,onPublish,onSubmitApproval,approvalSubmitted=false,editReqs,slotConfig,republishPending=false,onRepublish,onHoDNotify,genSemFilter,setGenSemFilter}){
  const canEdit=user.role==="HOD"||user.role==="Coordinator";
  const currentSemesters=[...new Set(sections.map(s=>+s.semester))].sort((a,b)=>a-b);
  const pending=editReqs.filter(r=>r.status==="Pending").length;
  const teachingUsers=users.filter(u=>["HOD","Faculty","Coordinator","LabInstructor"].includes(u.role));
  const facToShow=user.role==="HOD"?teachingUsers:teachingUsers.filter(u=>u.id===user.id);

  // ── Live class helpers ────────────────────────────────────────
  const cfg = (slotConfig&&slotConfig.length)?slotConfig:INIT_SLOT_CONFIG;
  const curDay  = getCurrentDay();
  const curSlot = getCurrentSlot(cfg);
  const isTodayWeekday = DAYS.includes(curDay);

  // All classes happening RIGHT NOW (current day+slot) across all sections
  const liveNow = [];
  if(tt && isTodayWeekday && curSlot){
    sections.forEach(sec=>{
      const cell=tt[sec.id]?.[curDay]?.[curSlot];
      if(cell&&!cell.break&&cell.subj) liveNow.push({sec,cell,slot:curSlot});
    });
  }

  // Next class slot for a given user
  const getNextClass = (facId) => {
    if(!tt||!isTodayWeekday) return null;
    // Look through today's remaining slots, then tomorrow, etc.
    const daysFromToday = [...DAYS.slice(DAYS.indexOf(curDay)||0), ...DAYS.slice(0,DAYS.indexOf(curDay)||0)];
    const classSlots = cfg.filter(s=>s.type==="class").map(s=>`${s.start}-${s.end}`);
    for(const day of daysFromToday){
      const isToday = day===curDay;
      for(const sl of classSlots){
        // Skip past slots for today
        if(isToday && curSlot){
          const [sh,sm]=sl.split("-")[0].split(":").map(Number);
          const [ch,cm]=(curSlot||"00:00").split("-")[0].split(":").map(Number);
          if(sh*60+sm <= ch*60+cm) continue;
        }
        for(const sec of sections){
          const cell=tt[sec.id]?.[day]?.[sl];
          if(cell&&!cell.break&&cell.subj&&cell.subj.faculty_id===facId)
            return {day,slot:sl,cell,sec};
        }
      }
    }
    return null;
  };

  const myNextClass = user.role!=="Admin" ? getNextClass(user.id) : null;

  const stats=[
    {label:"Sections", value:sections.length,     icon:"📂",bg:"#DBEAFE",accent:"#3B82F6",sh:"#93C5FD"},
    {label:"Subjects", value:subjects.length,      icon:"📚",bg:"#EDE9FE",accent:"#6366F1",sh:"#C4B5FD"},
    {label:"Rooms",    value:rooms.length,         icon:"🏛", bg:"#D1FAE5",accent:"#10B981",sh:"#6EE7B7"},
    {label:"Faculty",  value:teachingUsers.length, icon:"👨‍🏫",bg:"#FEF3C7",accent:"#F59E0B",sh:"#FCD34D"},
    {label:"Soft Conflicts",value:conflicts.length,icon:"⚡", bg:"#E0F2FE",accent:"#0EA5E9",sh:"#7DD3FC"},
    {label:"Pending",  value:pending,              icon:"📬",bg:"#FEE2E2",accent:"#EF4444",sh:"#FCA5A5"},
  ];

  return(
    <div>
      {/* ── HERO ── */}
      <div style={{background:"linear-gradient(135deg,#1D4ED8,#3B82F6,#0EA5E9)",borderRadius:22,padding:"26px 30px",marginBottom:20,position:"relative",overflow:"hidden",boxShadow:"6px 6px 0 #1E40AF"}}>
        <div style={{position:"absolute",right:22,top:"50%",transform:"translateY(-50%)",fontSize:88,opacity:.12,pointerEvents:"none"}}>🗓️</div>
        <div style={{fontFamily:"'Baloo 2',cursive",fontSize:26,color:"white",fontWeight:800,marginBottom:4}}>{user.avatar} Hey {user.name.split(" ")[0]}! Ready to plan? 🌊</div>
        <div style={{color:"rgba(255,255,255,.82)",fontSize:13,fontWeight:700,marginBottom:12}}>{user.role} · {user.dept} · Academic Year 2025–26</div>
        {/* Semester filter for generate */}
        {canEdit&&!published&&(
          <div style={{marginBottom:14,background:"rgba(255,255,255,.13)",borderRadius:14,padding:"10px 16px",border:"1.5px solid rgba(255,255,255,.22)",display:"inline-flex",alignItems:"center",gap:10,flexWrap:"wrap"}}>
            <span style={{color:"rgba(255,255,255,.85)",fontSize:12,fontWeight:700}}>🎓 Generate for:</span>
            <button onClick={()=>setGenSemFilter(null)}
              style={{padding:"4px 12px",borderRadius:9,border:`2px solid ${genSemFilter===null?"white":"rgba(255,255,255,.4)"}`,background:genSemFilter===null?"white":"rgba(255,255,255,.12)",color:genSemFilter===null?"#1D4ED8":"white",fontWeight:800,fontSize:12,cursor:"pointer"}}>
              All Semesters
            </button>
            {currentSemesters.map(sem=>(
              <button key={sem} onClick={()=>setGenSemFilter(p=>p&&p[0]===sem?null:[sem])}
                style={{padding:"4px 12px",borderRadius:9,border:`2px solid ${genSemFilter&&genSemFilter[0]===sem?"white":"rgba(255,255,255,.4)"}`,background:genSemFilter&&genSemFilter[0]===sem?"white":"rgba(255,255,255,.12)",color:genSemFilter&&genSemFilter[0]===sem?"#1D4ED8":"white",fontWeight:800,fontSize:12,cursor:"pointer"}}>
                Sem {sem}
              </button>
            ))}
          </div>
        )}
        <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
          {canEdit&&<button className="btn" style={{background:"white",color:"#1D4ED8",boxShadow:"3px 3px 0 rgba(0,0,0,.15)",fontWeight:800}} onClick={()=>onGenerate(genSemFilter)} disabled={generating||published}>{generating?<><span className="spin">⟳</span> Generating…</>:published?"🔒 Approved - Locked":genSemFilter?`🤖 Generate Sem ${genSemFilter.join(",")} Timetable`:"🤖 Generate Timetable"}</button>}
          {user.role==="Coordinator"&&tt&&!published&&<button className="btn btn-success" onClick={onSubmitApproval} disabled={approvalSubmitted}>{approvalSubmitted?"📨 Submitted to HOD":"📨 Submit to HOD"}</button>}
          {user.role==="HOD"&&tt&&!published&&<button className="btn btn-success" onClick={onPublish}>🚀 Approve & Publish</button>}
          {published&&<span style={{background:"rgba(255,255,255,.22)",borderRadius:13,padding:"10px 18px",color:"white",fontWeight:800,fontSize:14,border:"2px solid rgba(255,255,255,.3)"}}>✅ Timetable Live!</span>}
          {/* Re-publish button for Coordinator after edits — notifies HOD only */}
          {user.role==="Coordinator"&&published&&republishPending&&(
            <button className="btn" style={{background:"#FEF3C7",color:"#92400E",border:"2px solid #FCD34D",fontWeight:800,boxShadow:"3px 3px 0 #FCD34D"}} onClick={onRepublish}>
              🔄 Re-Publish to HoD
            </button>
          )}
          {/* HoD notify all — visible whenever any edit is pending */}
          {user.role==="HOD"&&republishPending&&(
            <button className="btn" style={{background:"#F59E0B",color:"white",border:"2px solid #D97706",fontWeight:900,boxShadow:"3px 3px 0 #D97706"}} onClick={onHoDNotify}>
              📢 Notify All of Modification
            </button>
          )}
        </div>
      </div>


      {/* ── HOD edit-alert banner on dashboard ── */}
      {user.role==="HOD"&&republishPending&&(
        <div style={{background:"#FEF9C3",border:"2.5px solid #FDE047",borderRadius:16,padding:"14px 20px",marginBottom:16,display:"flex",alignItems:"center",gap:14,boxShadow:"4px 4px 0 #FCD34D"}}>
          <span style={{fontSize:28}}>✏️</span>
          <div style={{flex:1}}>
            <div style={{fontWeight:900,fontSize:15,color:"#78350F"}}>Timetable has unsaved modification(s)</div>
            <div style={{fontSize:12,color:"#92400E",marginTop:3}}>You or the Coordinator have edited the published timetable. Click <strong>Notify All</strong> to inform all faculty, coordinators and lab staff of the changes.</div>
          </div>
          <button className="btn" style={{background:"#F59E0B",color:"white",fontWeight:900,border:"none",boxShadow:"3px 3px 0 #D97706",whiteSpace:"nowrap"}} onClick={onHoDNotify}>
            📢 Notify All
          </button>
        </div>
      )}
      <div className="card" style={{marginBottom:16,display:"flex",alignItems:"center",justifyContent:"space-between",gap:14,flexWrap:"wrap",background:"rgba(255,255,255,.96)"}}>
        <div>
          <div style={{fontFamily:"'Baloo 2',cursive",fontSize:18,color:"#1D4ED8",fontWeight:800}}>🎓 Semesters Commencing Currently</div>
          <div style={{fontSize:12,color:"#94A3B8",fontWeight:700,marginTop:2}}>Active semester list from the section registry. Use filter above to generate per semester.</div>
        </div>
        <div style={{display:"flex",gap:8,flexWrap:"wrap",alignItems:"center"}}>
          {currentSemesters.length?currentSemesters.map(sem=>{
            const semSections=sections.filter(s=>+s.semester===sem);
            const semSubjects=subjects.filter(sub=>semSections.some(sec=>subjectAppliesToSection(sub,sec)));
            const electives=semSubjects.filter(s=>s.isElective);
            return(
              <div key={sem} className="section-tab" style={{cursor:"default",pointerEvents:"none"}}>
                Sem {sem} · {semSections.length} sec · {semSubjects.length} subj{electives.length>0?` · ${electives.length} elective${electives.length!==1?"s":""}` :""}
              </div>
            );
          }):(
            <span className="badge badge-warning">No active semesters</span>
          )}
        </div>
      </div>

      {/* Conflict banner — visible to HOD and Coordinator only; auto-clears when all resolved */}
      {(user.role==="HOD"||user.role==="Coordinator")&&conflictAlerts.length>0&&(
        <div style={{background:"#FEF2F2",border:"2px solid #FECACA",borderRadius:14,padding:"12px 18px",marginBottom:16,display:"flex",alignItems:"center",gap:12,boxShadow:"3px 3px 0 #FCA5A5"}}>
          <span style={{fontSize:22}}>🚨</span>
          <div style={{flex:1}}>
            <div style={{fontWeight:800,fontSize:14,color:"#DC2626"}}>{conflictAlerts.length} conflict(s) detected — cells marked red on the Timetable tab</div>
            <div style={{fontSize:12,color:"#94A3B8",marginTop:2}}>Go to 📅 Timetable → hover red cells for details. Edit to resolve — this alert clears automatically.</div>
          </div>
          <span style={{fontSize:11,fontWeight:700,color:"#DC2626",background:"#FEE2E2",borderRadius:8,padding:"4px 10px",border:"1.5px solid #FCA5A5",whiteSpace:"nowrap"}}>{conflictAlerts.length} issue{conflictAlerts.length!==1?"s":""}</span>
        </div>
      )}

      {/* ── STATS ── */}
      <div style={{display:"grid",gridTemplateColumns:"repeat(6,1fr)",gap:12,marginBottom:20}}>
        {stats.map(s=>(
          <div key={s.label} className="stat-pill" style={{background:s.bg,border:`2px solid ${s.sh}`,boxShadow:`4px 4px 0 ${s.sh}`}}>
            <span style={{fontSize:30}}>{s.icon}</span>
            <div>
              <div style={{fontFamily:"'Baloo 2',cursive",fontSize:28,color:s.accent,fontWeight:800,lineHeight:1}}>{s.value}</div>
              <div style={{fontSize:11,color:s.accent,fontWeight:700,opacity:.82}}>{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* ── NEXT CLASS / LIVE CLASS ── */}
      <div style={{display:"grid",gridTemplateColumns:user.role==="HOD"?"1fr":"1fr 1fr",gap:14,marginBottom:18}}>
        {/* HOD: live classes happening now across all sections */}
        {user.role==="HOD"&&(
          <div className="card">
            <div style={{fontFamily:"'Baloo 2',cursive",fontSize:18,color:"#1D4ED8",fontWeight:800,marginBottom:4}}>
              🔴 Live Now — {curDay} · {curSlot||"No active slot"}
            </div>
            <div style={{fontSize:12,color:"#94A3B8",fontWeight:700,marginBottom:14}}>
              Classes happening this moment across all sections
            </div>
            {!tt||!isTodayWeekday?(
              <div style={{textAlign:"center",padding:"20px 0",color:"#94A3B8",fontWeight:700}}>
                {!tt?"Generate a timetable first":"No classes on weekends 🎉"}
              </div>
            ):liveNow.length===0?(
              <div style={{textAlign:"center",padding:"20px 0"}}>
                <div style={{fontSize:40}} className="float">☕</div>
                <div style={{fontWeight:700,color:"#94A3B8",marginTop:8}}>
                  {curSlot?`No classes at ${curSlot}`:"Outside class hours"}
                </div>
              </div>
            ):(
              <div style={{display:"flex",flexDirection:"column",gap:8}}>
                {liveNow.map((item,i)=>{
                  const fac=users.find(u=>u.id===item.cell.subj?.faculty_id);
                  return(
                    <div key={i} style={{display:"flex",alignItems:"center",gap:10,background:`${sCol(item.cell.subj.code)}10`,borderRadius:14,padding:"10px 14px",border:`2px solid ${sCol(item.cell.subj.code)}33`,boxShadow:`3px 3px 0 ${sCol(item.cell.subj.code)}22`}}>
                      <div style={{width:8,height:44,borderRadius:4,background:sCol(item.cell.subj.code),flexShrink:0}}/>
                      <div style={{flex:1}}>
                        <div style={{display:"flex",gap:6,alignItems:"center",flexWrap:"wrap"}}>
                          <span style={{fontWeight:900,fontSize:14,color:sCol(subjectCode(item.cell.subj))}}>{subjectCode(item.cell.subj)}</span>
                          <span style={{fontSize:13,fontWeight:700,color:"#1E3A5F"}}>{item.cell.subj.name}</span>
                          {item.cell.lab&&<span className="badge badge-lab" style={{fontSize:10}}>🔬 Lab</span>}
                        </div>
                        <div style={{display:"flex",gap:6,marginTop:4,flexWrap:"wrap"}}>
                          <span className="badge badge-info">Sec {item.sec.name} · Sem {item.sec.semester}</span>
                          <span className="badge badge-success">{item.cell.room?.code}</span>
                          {fac&&<span style={{fontSize:11,color:"#64748B",fontWeight:700}}>{fac.avatar} {fac.name}</span>}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Non-HOD: My next class */}
        {user.role!=="HOD"&&user.role!=="Admin"&&(
          <div className="card">
            <div style={{fontFamily:"'Baloo 2',cursive",fontSize:18,color:"#1D4ED8",fontWeight:800,marginBottom:4}}>🔴 Live Now</div>
            <div style={{fontSize:12,color:"#94A3B8",fontWeight:700,marginBottom:14}}>Your current class</div>
            {!tt?(
              <div style={{textAlign:"center",padding:"16px 0",color:"#94A3B8",fontWeight:700}}>No timetable generated yet</div>
            ):(()=>{
              const myLive=liveNow.find(l=>l.cell.subj?.faculty_id===user.id);
              if(!myLive) return <div style={{textAlign:"center",padding:"16px 0"}}><div style={{fontSize:36}} className="float">☕</div><div style={{fontWeight:700,color:"#94A3B8",marginTop:6}}>No class right now</div></div>;
              return(
                <div style={{background:`${sCol(myLive.cell.subj.code)}10`,borderRadius:14,padding:"14px",border:`2px solid ${sCol(myLive.cell.subj.code)}33`}}>
                  <div style={{fontWeight:900,fontSize:18,color:sCol(subjectCode(myLive.cell.subj))}}>{subjectCode(myLive.cell.subj)}</div>
                  <div style={{fontSize:14,fontWeight:700,color:"#1E3A5F",marginBottom:6}}>{myLive.cell.subj.name}</div>
                  <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                    <span className="badge badge-info">Sec {myLive.sec.name}</span>
                    <span className="badge badge-success">{myLive.cell.room?.code}</span>
                    <span className="badge badge-warning">{curSlot}</span>
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        {/* Next class (everyone except Admin) */}
        {user.role!=="Admin"&&(
          <div className="card">
            <div style={{fontFamily:"'Baloo 2',cursive",fontSize:18,color:"#10B981",fontWeight:800,marginBottom:4}}>⏭ Next Class Up</div>
            <div style={{fontSize:12,color:"#94A3B8",fontWeight:700,marginBottom:14}}>
              {user.role==="HOD"?"Next class for any section":"Your next scheduled class"}
            </div>
            {!tt?(
              <div style={{textAlign:"center",padding:"16px 0",color:"#94A3B8",fontWeight:700}}>No timetable generated yet</div>
            ):(()=>{
              const getNext=user.role==="HOD"
                ?(() => {
                    // HOD sees soonest class for any section
                    const classSlots=cfg.filter(s=>s.type==="class").map(s=>`${s.start}-${s.end}`);
                    for(const day of DAYS){
                      const isToday=day===curDay;
                      for(const sl of classSlots){
                        if(isToday&&curSlot){
                          const [sh,sm]=sl.split("-")[0].split(":").map(Number);
                          const [ch,cm]=(curSlot||"00:00").split("-")[0].split(":").map(Number);
                          if(sh*60+sm<=ch*60+cm) continue;
                        }
                        for(const sec of sections){
                          const cell=tt[sec.id]?.[day]?.[sl];
                          if(cell&&!cell.break&&cell.subj) return {day,slot:sl,cell,sec};
                        }
                      }
                    }
                    return null;
                  })()
                : myNextClass;
              if(!getNext) return <div style={{textAlign:"center",padding:"16px 0"}}><div style={{fontSize:36}} className="float">✅</div><div style={{fontWeight:700,color:"#94A3B8",marginTop:6}}>No more classes today</div></div>;
              const fac=users.find(u=>u.id===getNext.cell.subj?.faculty_id);
              return(
                <div style={{background:"#F0FDF4",borderRadius:14,padding:"14px",border:"2px solid #6EE7B7",boxShadow:"3px 3px 0 #6EE7B7"}}>
                  <div style={{display:"flex",gap:6,marginBottom:8}}>
                    <span className="badge badge-warning">{getNext.day}</span>
                    <span className="badge badge-info">{getNext.slot}</span>
                  </div>
                  <div style={{fontWeight:900,fontSize:17,color:sCol(subjectCode(getNext.cell.subj))}}>{subjectCode(getNext.cell.subj)}</div>
                  <div style={{fontSize:13,fontWeight:700,color:"#1E3A5F",marginBottom:6}}>{getNext.cell.subj.name}</div>
                  <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                    <span className="badge badge-info">Sec {getNext.sec.name} · Sem {getNext.sec.semester}</span>
                    <span className="badge badge-success">{getNext.cell.room?.code}</span>
                    {fac&&user.role==="HOD"&&<span style={{fontSize:11,color:"#64748B",fontWeight:700}}>{fac.avatar} {fac.name}</span>}
                  </div>
                </div>
              );
            })()}
          </div>
        )}
      </div>

      {/* ── SESSIONS PER WEEK ── */}
      <div className="card" style={{marginBottom:18}}>
        <div style={{fontFamily:"'Baloo 2',cursive",fontSize:20,color:"#1D4ED8",fontWeight:800,marginBottom:16}}>
          {user.role==="HOD"?"👨‍🏫 All Teaching Staff — Sessions Per Week":"📅 Your Sessions This Week"}
        </div>
        {!tt?(
          <div style={{textAlign:"center",padding:"28px 0",color:"#94A3B8",fontWeight:700}}>
            <div style={{fontSize:36}} className="float">📊</div>
            <div style={{marginTop:8}}>Generate a timetable first to see session data.</div>
          </div>
        ):(
          <div style={{display:"flex",flexDirection:"column",gap:10}}>
            {facToShow.map(fac=>{
              const count=countSessions(tt,fac.id,sections);
              const mySubs=subjects.filter(s=>s.faculty_id===fac.id);
              const pct=Math.min(100,Math.round(count/18*100));
              const isMe=fac.id===user.id;
              return(
                <div key={fac.id} style={{background:isMe?"#EFF6FF":"#F8FBFF",borderRadius:16,padding:"14px 18px",border:`2px solid ${isMe?"#93C5FD":"#E2E8F0"}`,boxShadow:isMe?"3px 3px 0 #BFDBFE":"none"}}>
                  <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:8}}>
                    <span style={{fontSize:28}}>{fac.avatar}</span>
                    <div style={{flex:1}}>
                      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                        <div style={{fontWeight:800,fontSize:14,color:"#1E3A5F"}}>{fac.name}{isMe&&<span style={{marginLeft:6,fontSize:11,color:"#3B82F6",fontWeight:700}}>(You)</span>}</div>
                        <div style={{fontFamily:"'Baloo 2',cursive",fontSize:22,color:"#3B82F6",fontWeight:800}}>{count}<span style={{fontSize:12,color:"#94A3B8",fontWeight:700,marginLeft:4}}>sessions/wk</span></div>
                      </div>
                      <div style={{display:"flex",gap:6,flexWrap:"wrap",marginBottom:7}}>
                        <span className={`badge badge-${fac.role==="Coordinator"?"coord":fac.role==="LabInstructor"?"lab":"faculty"}`}>{fac.role}</span>
                        {mySubs.map(s=><span key={s.id} style={{fontSize:10,padding:"2px 7px",borderRadius:8,background:`${sCol(s.code)}22`,color:sCol(s.code),fontWeight:700,border:`1.5px solid ${sCol(s.code)}44`}}>{s.code}</span>)}
                      </div>
                      <div className="progress-bar"><div className="progress-fill" style={{width:`${pct}%`,background:"linear-gradient(90deg,#3B82F6,#0EA5E9)"}}/></div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16}}>
        <div className="card">
          <div style={{fontFamily:"'Baloo 2',cursive",fontSize:18,color:"#1D4ED8",fontWeight:800,marginBottom:14}}>📊 System Status</div>
          {[{label:"Timetable Generated",done:!!tt},{label:"HOD Approved & Published",done:published},{label:"AI Conflicts Resolved",done:conflicts.length>0},{label:"Edit Requests Clear",done:pending===0,warn:pending>0},{label:`Hard Conflicts (${conflictAlerts.length})`,done:conflictAlerts.length===0,warn:conflictAlerts.length>0}].map(item=>(
            <div key={item.label} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"10px 0",borderBottom:"1px solid #EFF6FF"}}>
              <span style={{fontSize:13,fontWeight:700,color:"#475569"}}>{item.label}</span>
              <span className={`badge ${item.warn?"badge-danger":item.done?"badge-success":"badge-danger"}`}>
                {item.warn?(item.label.includes("Request")?`${pending} pending`:`${conflictAlerts.length} conflicts`):item.done?"✓ Clear":"Pending"}
              </span>
            </div>
          ))}
        </div>
        <div className="card">
          <div style={{fontFamily:"'Baloo 2',cursive",fontSize:18,color:"#1D4ED8",fontWeight:800,marginBottom:14}}>🏗️ Architecture</div>
          {[{emoji:"🖥️",layer:"Presentation",items:"React · Baloo 2 · Quicksand",color:"#3B82F6",sh:"#93C5FD"},{emoji:"⚙️",layer:"Application",items:"Node.js · Express · JWT",color:"#6366F1",sh:"#C4B5FD"},{emoji:"🤖",layer:"AI Engine",items:"Python · OR-Tools · FastAPI",color:"#0EA5E9",sh:"#7DD3FC"},{emoji:"🗄️",layer:"Data",items:"PostgreSQL 16 · Redis · Knex",color:"#10B981",sh:"#6EE7B7"}].map(l=>(
            <div key={l.layer} style={{display:"flex",alignItems:"center",gap:10,padding:"9px 0",borderBottom:"1px solid #EFF6FF"}}>
              <div style={{width:36,height:36,borderRadius:10,background:`${l.color}18`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:20,border:`2px solid ${l.sh}`,boxShadow:`2px 2px 0 ${l.sh}`,flexShrink:0}}>{l.emoji}</div>
              <div><div style={{fontWeight:800,fontSize:13,color:l.color}}>{l.layer}</div><div style={{fontSize:11,color:"#94A3B8",fontWeight:600}}>{l.items}</div></div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function MySchedulePage({tt,user,users,subjects,sections,slotConfig,conflictAlerts=[],published=false}){
  // Include HOD and LabInstructor as selectable — everyone who may have a schedule
  const teachable = users.filter(u=>["HOD","Faculty","Coordinator","LabInstructor"].includes(u.role));
  const defaultId = user.id; // Always start with current user's own schedule
  const [selId,   setSelId]   = useState(defaultId);
  const [viewMode,setViewMode]= useState("consolidated"); // "consolidated" | "per_section"
  const [labGridMode,setLabGridMode]= useState("consolidated"); // lab grid: "consolidated" | "per_section"

  const selFac    = users.find(u=>u.id===selId);

  /* All subjects this faculty handles (primary or co-faculty) */
  const primarySubjects = subjects.filter(s=>s.faculty_id===selId||s.co_faculty_id===selId||s.co_faculty2_id===selId);
  /* For LabInstructor: labs they are assigned to — these count as their courses */
  const labInstrSubjects = selFac?.role==="LabInstructor"
    ? subjects.filter(s=>s.type==="Lab"&&s.lab_instructor_id===selId)
    : [];
  /* Combined: for LabInstructors their labs ARE their subjects; for others just primary */
  const mySubjects = selFac?.role==="LabInstructor"
    ? [...new Map([...primarySubjects,...labInstrSubjects].map(s=>[s.id,s])).values()]
    : primarySubjects;
  const mySubCodes = new Set(mySubjects.map(s=>s.id));

  /* Lab sessions in timetable for this lab instructor */
  // labInstrSessions: BOTH parts of each lab session (labPart 1 & 2)
  // labPart===1 entries are used for grids (start of 2-hr block)
  // All entries used for session count (2 slots = 1 lab = 2 sessions)
  const labInstrSessions = selFac?.role==="LabInstructor"
    ? (() => {
        const rows=[];
        if(!tt) return rows;
        sections.forEach(sec=>DAYS.forEach(d=>{
          const daySlots=tt[sec.id]?.[d]?Object.keys(tt[sec.id][d]):[];
          daySlots.forEach(sl=>{
            const c=tt[sec.id][d][sl];
            // Include both parts — part1 used for grid anchor, part2 shows duration
            if(c&&!c.break&&c.lab&&labInstrSubjects.some(s=>s.id===c.subj?.id))
              rows.push({sec,day:d,slot:sl,cell:c,isAnchor:c.labPart===1});
          });
        }));
        return rows;
      })()
    : [];
  // Anchor sessions only (labPart===1) — used for building grids
  const labInstrAnchors = labInstrSessions.filter(s=>s.isAnchor);

  /* All sessions this faculty has across every section */
  const allSessions = getFacultySessions(tt, selId, sections);

  /* Sections actually used by this faculty (may grow over time) */
  const activeSectionIds = [...new Set(allSessions.map(s=>s.sec.id))];
  const activeSections   = sections.filter(s=>activeSectionIds.includes(s.id))
                                   .sort((a,b)=>a.semester-b.semester||a.name.localeCompare(b.name));

  /* Subject summary: for each subject, list every (section, semester) they teach it */
  const subjectSummary = mySubjects.map(sub=>{
    const secs = allSessions
      .filter(s=>s.cell.subj.id===sub.id)
      .map(s=>s.sec);
    const unique = [...new Map(secs.map(s=>[s.id,s])).values()];
    const totalSessions = allSessions.filter(s=>s.cell.subj.id===sub.id).length;
    return { sub, sections:unique, totalSessions };
  });

  // ── WORKLOAD TABLE computation ──────────────────────────────────
  // For each subject this faculty handles, across each section it appears in:
  // No. of Hours/Week = sections_handled × hours_per_section_per_week
  // For lab sessions: each anchor slot = 2 hrs (continuous 2-hour block)
  // For LabInstructor: labs are their primary courses
  // No. of Units/Week = subject credits
  const workloadRows = [];
  // For LabInstructors, also include sessions found via labInstrSessions (where they appear as lab_instructor)
  const labInstrSessionsForWorkload = selFac?.role==="LabInstructor" ? labInstrSessions : [];
  mySubjects.forEach(sub=>{
    // For lab subjects assigned to a LabInstructor, use labInstrSessions; otherwise use allSessions
    const isLabInstrSub = selFac?.role==="LabInstructor" && sub.type==="Lab" && sub.lab_instructor_id===selId;
    const subSessions = isLabInstrSub
      ? labInstrSessionsForWorkload.filter(s=>s.cell.subj?.id===sub.id)
      : allSessions.filter(s=>s.cell.subj?.id===sub.id);
    const secMap={};
    subSessions.forEach(({sec,cell})=>{
      if(!secMap[sec.id]) secMap[sec.id]={sec,count:0};
      // lab anchor = 2 hrs; lab continuation (labPart!==1) = skip (already counted); theory = 1 hr
      secMap[sec.id].count += (sub.type==="Lab" && cell.lab && cell.labPart===1) ? 2
                             : (sub.type==="Lab" && cell.lab) ? 0
                             : 1;
    });
    const handledSections=Object.values(secMap).filter(x=>x.count>0);
    const uniqueSems=[...new Set(handledSections.map(x=>x.sec.semester))];
    uniqueSems.forEach(sem=>{
      const semSecs=handledSections.filter(x=>x.sec.semester===sem);
      const numSections=semSecs.length;
      const hoursPerSec=semSecs.length>0?semSecs[0].count:0;
      const totalHours=semSecs.reduce((a,x)=>a+x.count,0);
      // Multiplication string e.g. "2 sections × 3 hrs = 6"
      // Always show multiplication: "N sections × H hrs/sec = Total"
      const multiStr = `${numSections} × ${hoursPerSec} = ${totalHours}`;
      workloadRows.push({
        sem,
        code:sub.code,
        name:sub.name,
        sections:semSecs.map(x=>`Sec ${x.sec.name}`).join(", "),
        numSections,
        hoursPerSec,
        totalHours,
        multiStr,
        credits:sub.credits,
        isElective:sub.isElective||false,
        type:sub.type,
      });
    });
  });
  const totalWorkloadHours=workloadRows.reduce((a,r)=>a+r.totalHours,0);
  const totalWorkloadUnits=workloadRows.reduce((a,r)=>a+r.credits,0);

  // Build ordered slot list from slotConfig
  const cfg = (slotConfig && slotConfig.length) ? slotConfig : INIT_SLOT_CONFIG;
  const orderedSlots = cfg.map(c=>({ label:`${c.start}-${c.end}`, type:c.type, start:c.start, end:c.end }));
  const classSlotLabels = orderedSlots.filter(s=>s.type==="class").map(s=>s.label);

  // Consolidated grid: day -> slot -> list of sessions
  const consolidatedGrid={};
  DAYS.forEach(d=>{ consolidatedGrid[d]={}; orderedSlots.forEach(s=>{ consolidatedGrid[d][s.label]=[]; }); });
  allSessions.forEach(({day,slot,cell,sec})=>{
    if(consolidatedGrid[day] && consolidatedGrid[day][slot]!==undefined)
      consolidatedGrid[day][slot].push({cell,sec});
  });

  // Per-section grids
  const sectionGrids={};
  activeSections.forEach(sec=>{
    sectionGrids[sec.id]={};
    DAYS.forEach(d=>{ sectionGrids[sec.id][d]={}; orderedSlots.forEach(s=>{ sectionGrids[sec.id][d][s.label]=null; }); });
  });
  allSessions.forEach(({sec,day,slot,cell})=>{
    if(sectionGrids[sec.id] && sectionGrids[sec.id][day])
      sectionGrids[sec.id][day][slot]={cell,sec};
  });

  const totalSessions = allSessions.length;
  const totalSections = activeSections.length;
  const totalSemesters= [...new Set(activeSections.map(s=>s.semester))].length;

  if(!tt) return(
    <div style={{textAlign:"center",padding:"70px 0"}}>
      <div style={{fontSize:88}} className="float">🗓️</div>
      <div style={{fontFamily:"'Baloo 2',cursive",fontSize:26,color:"#1D4ED8",fontWeight:800,marginTop:12}}>No Timetable Generated Yet</div>
      <div style={{color:"#94A3B8",marginTop:8,fontWeight:600,fontSize:14}}>Generate a timetable from the Dashboard to see personal schedules.</div>
    </div>
  );

  return(
    <div>
      {/* ── TOP HEADER ── */}
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:18,flexWrap:"wrap",gap:12}}>
        <div>
          <div style={{fontFamily:"'Baloo 2',cursive",fontSize:26,color:"#1D4ED8",fontWeight:800}}>🗓️ Personal Timetable</div>
          <div style={{fontSize:13,color:"#94A3B8",fontWeight:700}}>Consolidated view — only subjects, sections &amp; semesters you handle</div>
        </div>
        <DownloadTimetableBtn tt={tt} sections={sections} subjects={subjects} users={users} slotConfig={slotConfig} published={published} user={user}/>
        {user.role==="HOD"&&(
          <div>
            <div style={{fontSize:11,color:"#64748B",fontWeight:700,marginBottom:8,textTransform:"uppercase",letterSpacing:".5px"}}>👁 Browse Faculty</div>
            <div style={{display:"flex",gap:7,flexWrap:"wrap"}}>
              {teachable.map(f=>(
                <button key={f.id} className={`fac-tab ${selId===f.id?"active":""}`} onClick={()=>setSelId(f.id)}>
                  {f.avatar} {f.name.split(" ").slice(-1)[0]}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ── FACULTY HERO CARD ── */}
      <div style={{background:"linear-gradient(135deg,#1D4ED8,#3B82F6,#0EA5E9)",borderRadius:22,padding:"22px 28px",marginBottom:20,boxShadow:"6px 6px 0 #1E40AF",position:"relative",overflow:"hidden"}}>
        <div style={{position:"absolute",right:20,top:"50%",transform:"translateY(-50%)",fontSize:90,opacity:.1,pointerEvents:"none"}}>🎓</div>
        <div style={{display:"flex",alignItems:"center",gap:18,flexWrap:"wrap"}}>
          <div style={{width:68,height:68,borderRadius:20,background:"rgba(255,255,255,.22)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:40,border:"3px solid rgba(255,255,255,.38)",boxShadow:"inset 0 1px 0 rgba(255,255,255,.3)"}}>
            {selFac?.avatar}
          </div>
          <div style={{flex:1}}>
            <div style={{fontFamily:"'Baloo 2',cursive",fontSize:24,color:"white",fontWeight:800,marginBottom:6}}>{selFac?.name}</div>
            <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
              {[
                {label:selFac?.role,         icon:"🏷️"},
                {label:`${totalSessions} sessions/wk`, icon:"📅"},
                {label:`${mySubjects.length} subjects`, icon:"📚"},
                {label:`${totalSections} sections`,    icon:"📂"},
                {label:`${totalSemesters} semester(s)`,icon:"🎓"},
              ].map(({label,icon})=>(
                <span key={label} style={{background:"rgba(255,255,255,.18)",borderRadius:11,padding:"4px 12px",fontSize:12,color:"white",fontWeight:700,border:"1px solid rgba(255,255,255,.28)",display:"flex",alignItems:"center",gap:5}}>
                  {icon} {label}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ── LAB INSTRUCTOR ASSIGNED LAB SCHEDULE ── */}
      {selFac?.role==="LabInstructor"&&(
        <div className="card" style={{marginBottom:18,border:"2px solid #C4B5FD",boxShadow:"4px 4px 0 #C4B5FD",background:"rgba(237,233,254,.6)"}}>
          <div style={{fontFamily:"'Baloo 2',cursive",fontSize:18,color:"#6366F1",fontWeight:800,marginBottom:14}}>
            🔬 Assigned Lab Schedule — {selFac?.name?.split(" ")[0]}
          </div>

          {/* Lab subjects with faculty + instructor mapping */}
          {labInstrSubjects.length===0?(
            <div style={{textAlign:"center",padding:"20px 0",color:"#94A3B8",fontWeight:700}}>No lab subjects assigned as instructor yet.</div>
          ):(
            <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(280px,1fr))",gap:12,marginBottom:18}}>
              {labInstrSubjects.map(sub=>{
                const primaryFac=users.find(u=>u.id===sub.faculty_id);
                const secsTaught=[...new Map(labInstrAnchors.filter(s=>s.cell.subj?.id===sub.id).map(s=>[s.sec.id,s.sec])).values()];
                const weekSessions=labInstrAnchors.filter(s=>s.cell.subj?.id===sub.id).length;
                return(
                  <div key={sub.id} style={{background:"white",borderRadius:16,padding:"14px 16px",border:"2px solid #C4B5FD",boxShadow:"3px 3px 0 #C4B5FD"}}>
                    <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:10}}>
                      <div style={{width:8,height:44,borderRadius:4,background:"linear-gradient(135deg,#6366F1,#8B5CF6)",flexShrink:0}}/>
                      <div style={{flex:1}}>
                        <div style={{fontWeight:900,fontSize:15,color:"#6366F1"}}>{sub.code}</div>
                        <div style={{fontSize:12,color:"#334155",fontWeight:700}}>{sub.name}</div>
                        <span className="badge badge-lab" style={{fontSize:10,marginTop:4,display:"inline-block"}}>Lab · {sub.credits} cr</span>
                      </div>
                    </div>
                    {/* Primary faculty for this lab */}
                    <div style={{background:"#EDE9FE",borderRadius:10,padding:"8px 10px",marginBottom:8}}>
                      <div style={{fontSize:10,color:"#5B21B6",fontWeight:700,marginBottom:4,textTransform:"uppercase",letterSpacing:".4px"}}>Subject Faculty</div>
                      <div style={{display:"flex",alignItems:"center",gap:7}}>
                        <span style={{fontSize:18}}>{primaryFac?.avatar||"👨‍🏫"}</span>
                        <div>
                          <div style={{fontWeight:800,fontSize:13,color:"#1E3A5F"}}>{primaryFac?.name||"—"}</div>
                          <span className={`badge badge-${primaryFac?.role==="Coordinator"?"coord":"faculty"}`} style={{fontSize:9}}>{primaryFac?.role}</span>
                        </div>
                      </div>
                    </div>
                    <div style={{background:"#F0E8FF",borderRadius:10,padding:"8px 10px"}}>
                      <div style={{fontSize:10,color:"#5B21B6",fontWeight:700,marginBottom:4,textTransform:"uppercase",letterSpacing:".4px"}}>Lab Instructor (You)</div>
                      <div style={{display:"flex",alignItems:"center",gap:7}}>
                        <span style={{fontSize:18}}>{selFac?.avatar}</span>
                        <div>
                          <div style={{fontWeight:800,fontSize:13,color:"#1E3A5F"}}>{selFac?.name}</div>
                          <div style={{display:"flex",gap:5,flexWrap:"wrap",marginTop:2}}>
                            <span className="badge badge-lab" style={{fontSize:9}}>Lab Instructor</span>
                            <span className="badge badge-success" style={{fontSize:9}}>{weekSessions} session{weekSessions!==1?"s":""}/wk</span>
                          </div>
                        </div>
                      </div>
                    </div>
                    {secsTaught.length>0&&(
                      <div style={{marginTop:8,display:"flex",flexWrap:"wrap",gap:5}}>
                        <span style={{fontSize:10,color:"#64748B",fontWeight:700,width:"100%"}}>Assigned Sections:</span>
                        {secsTaught.map(sec=>(
                          <span key={sec.id} style={{fontSize:10,padding:"2px 8px",borderRadius:7,background:"#EDE9FE",color:"#6366F1",fontWeight:700,border:"1.5px solid #C4B5FD"}}>
                            Sec {sec.name} · Sem {sec.semester}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Lab session grid — per section */}
          {labInstrSessions.length>0&&(()=>{
            const cfg2=(slotConfig&&slotConfig.length)?slotConfig:INIT_SLOT_CONFIG;
            const ordSlots=cfg2.map(c=>({label:`${c.start}-${c.end}`,type:c.type,start:c.start,end:c.end}));
            const labSecs=[...new Map(labInstrAnchors.map(s=>[s.sec.id,s.sec])).values()].sort((a,b)=>a.semester-b.semester||a.name.localeCompare(b.name));
            return(
              <div>
                <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:12,flexWrap:"wrap",gap:8}}>
                  <div style={{fontFamily:"'Baloo 2',cursive",fontSize:15,color:"#6366F1",fontWeight:800}}>📅 Weekly Lab Grid</div>
                  <div style={{display:"flex",gap:6}}>
                    <button onClick={()=>setLabGridMode("consolidated")} className={`fac-tab ${labGridMode==="consolidated"?"active":""}`}>🔀 Consolidated</button>
                    <button onClick={()=>setLabGridMode("per_section")}  className={`fac-tab ${labGridMode==="per_section"?"active":""}`}>📂 Per Section</button>
                  </div>
                </div>

                {/* ── CONSOLIDATED LAB GRID ── */}
                {labGridMode==="consolidated"&&(()=>{
                  // Build consolidated: day -> slot -> list of {cell,sec}
                  const consGrid={};
                  DAYS.forEach(d=>{consGrid[d]={};ordSlots.forEach(sl=>{consGrid[d][sl.label]=[];});});
                  labInstrAnchors.forEach(({sec,day,slot,cell})=>{
                    if(consGrid[day]&&consGrid[day][slot]!==undefined) consGrid[day][slot].push({cell,sec});
                  });
                  return(
                    <div style={{overflowX:"auto",marginBottom:16}}>
                      <div style={{fontSize:11,color:"#94A3B8",fontWeight:700,marginBottom:10}}>
                        All sections stacked per slot — purple = your labs, ☕🍽 = breaks
                      </div>
                      <div style={{display:"grid",gridTemplateColumns:`70px repeat(${ordSlots.length},1fr)`,gap:3,minWidth:Math.max(700,ordSlots.length*100)}}>
                        <div style={{background:"#EDE9FE",borderRadius:8,padding:"6px 3px",textAlign:"center",fontSize:9,fontWeight:800,color:"#6366F1"}}>Day</div>
                        {ordSlots.map(sl=>(
                          <div key={sl.label} style={{background:sl.type==="class"?"#EDE9FE":sl.type==="short_break"?"#FEF9C3":"#DCFCE7",borderRadius:8,padding:"5px 3px",textAlign:"center",fontSize:8,fontWeight:800,color:sl.type==="class"?"#6366F1":sl.type==="short_break"?"#92400E":"#065F46",lineHeight:1.3}}>
                            {sl.type!=="class"&&<div>{sl.type==="short_break"?"☕":"🍽"}</div>}
                            <div>{sl.start}</div><div style={{opacity:.7}}>–{sl.end}</div>
                          </div>
                        ))}
                        {DAYS.map(day=>(
                          <>
                            <div key={day} style={{background:"linear-gradient(135deg,#6366F1,#8B5CF6)",borderRadius:8,display:"flex",alignItems:"center",justifyContent:"center",color:"white",fontWeight:800,fontSize:10,boxShadow:"2px 2px 0 #4338CA",minHeight:42}}>{day.slice(0,3)}</div>
                            {ordSlots.map(sl=>{
                              if(sl.type!=="class") return <div key={sl.label} style={{background:sl.type==="short_break"?"#FEF9C3":"#DCFCE7",borderRadius:7,minHeight:52,display:"flex",alignItems:"center",justifyContent:"center",fontSize:14}}>{sl.type==="short_break"?"☕":"🍽"}</div>;
                              const entries=(consGrid[day]?.[sl.label])||[];
                              return(
                                <div key={sl.label} style={{minHeight:52,padding:2,display:"flex",flexDirection:"column",gap:2}}>
                                  {entries.length>0?entries.map((e,ei)=>{
                                    const pFac=users.find(u=>u.id===e.cell.subj?.faculty_id);
                                    return(
                                      <div key={ei} style={{flex:1,background:"linear-gradient(135deg,#6366F1,#8B5CF6)",borderRadius:7,padding:"3px 4px",color:"white",fontSize:9,fontWeight:700,boxShadow:"1px 1px 0 #4338CA"}}>
                                        <div style={{fontWeight:900,fontSize:10}}>{subjectCode(e.cell.subj)}</div>
                                        <div style={{fontSize:8,opacity:.9,background:"rgba(255,255,255,.2)",borderRadius:3,padding:"1px 3px",display:"inline-block",marginTop:1}}>Sec {e.sec.name}·Sem {e.sec.semester}</div>
                                        <div style={{fontSize:7,opacity:.85}}>{e.cell.room?.code} 🔬</div>
                                        {pFac&&<div style={{fontSize:7,opacity:.8,background:"rgba(255,255,255,.15)",borderRadius:3,padding:"1px 3px",marginTop:1}}>{pFac.avatar} {pFac.name.split(" ").slice(-1)}</div>}
                                      </div>
                                    );
                                  }):<div style={{background:"rgba(241,245,249,.5)",borderRadius:7,flex:1,border:"1.5px solid #E2E8F0"}}/>}
                                </div>
                              );
                            })}
                          </>
                        ))}
                      </div>
                      <div style={{marginTop:10,display:"flex",gap:10,flexWrap:"wrap"}}>
                        {[{bg:"#EDE9FE",color:"#6366F1",l:"🟣 Your lab sessions"},{bg:"#FEF9C3",color:"#92400E",l:"☕ Short break"},{bg:"#DCFCE7",color:"#065F46",l:"🍽 Lunch break"}].map(b=>(
                          <div key={b.l} style={{display:"flex",alignItems:"center",gap:5,background:b.bg,borderRadius:8,padding:"3px 10px",border:`1.5px solid ${b.color}30`}}>
                            <span style={{fontSize:11,color:b.color,fontWeight:700}}>{b.l}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })()}

                {/* ── PER-SECTION LAB GRID ── */}
                {labGridMode==="per_section"&&<div>{labSecs.map(sec=>{
                  const secGrid={};
                  DAYS.forEach(d=>{secGrid[d]={};ordSlots.forEach(sl=>{secGrid[d][sl.label]=null;});});
                  labInstrAnchors.filter(s=>s.sec.id===sec.id).forEach(({day,slot,cell})=>{secGrid[day][slot]={cell,sec};});
                  const primaryFacForSec=users.find(u=>u.id===labInstrSubjects.find(s=>labInstrAnchors.some(ls=>ls.sec.id===sec.id&&ls.cell.subj?.id===s.id))?.faculty_id);
                  return(
                    <div key={sec.id} style={{marginBottom:16}}>
                      <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:8}}>
                        <div style={{width:40,height:40,borderRadius:12,background:"linear-gradient(135deg,#6366F1,#8B5CF6)",display:"flex",alignItems:"center",justifyContent:"center",fontFamily:"'Baloo 2',cursive",fontSize:18,color:"white",fontWeight:800,boxShadow:"2px 2px 0 #4338CA"}}>{sec.name}</div>
                        <div>
                          <div style={{fontFamily:"'Baloo 2',cursive",fontSize:15,color:"#1E3A5F",fontWeight:800}}>Section {sec.name} · Sem {sec.semester}</div>
                          <div style={{display:"flex",gap:6}}>
                            <span className="badge badge-lab" style={{fontSize:10}}>Lab Instructor: {selFac?.name}</span>
                            {primaryFacForSec&&<span className="badge badge-faculty" style={{fontSize:10}}>Faculty: {primaryFacForSec.name}</span>}
                          </div>
                        </div>
                      </div>
                      <div style={{overflowX:"auto"}}>
                        <div style={{display:"grid",gridTemplateColumns:`70px repeat(${ordSlots.length},1fr)`,gap:3,minWidth:Math.max(700,ordSlots.length*100)}}>
                          <div style={{background:"#EDE9FE",borderRadius:8,padding:"6px 3px",textAlign:"center",fontSize:9,fontWeight:800,color:"#6366F1"}}>Day</div>
                          {ordSlots.map(sl=>(
                            <div key={sl.label} style={{background:sl.type==="class"?"#EDE9FE":sl.type==="short_break"?"#FEF9C3":"#DCFCE7",borderRadius:8,padding:"5px 3px",textAlign:"center",fontSize:8,fontWeight:800,color:sl.type==="class"?"#6366F1":sl.type==="short_break"?"#92400E":"#065F46",lineHeight:1.3}}>
                              {sl.type!=="class"&&<div>{sl.type==="short_break"?"☕":"🍽"}</div>}
                              <div>{sl.start}</div><div style={{opacity:.7}}>–{sl.end}</div>
                            </div>
                          ))}
                          {DAYS.map(day=>(
                            <>
                              <div key={day} style={{background:"linear-gradient(135deg,#6366F1,#8B5CF6)",borderRadius:8,display:"flex",alignItems:"center",justifyContent:"center",color:"white",fontWeight:800,fontSize:10,boxShadow:"2px 2px 0 #4338CA"}}>{day.slice(0,3)}</div>
                              {ordSlots.map(sl=>{
                                if(sl.type!=="class") return <div key={sl.label} style={{background:sl.type==="short_break"?"#FEF9C3":"#DCFCE7",borderRadius:7,minHeight:52,display:"flex",alignItems:"center",justifyContent:"center",fontSize:14}}>{sl.type==="short_break"?"☕":"🍽"}</div>;
                                const entry=secGrid[day]?.[sl.label];
                                if(!entry) return <div key={sl.label} style={{background:"rgba(241,245,249,.5)",borderRadius:7,minHeight:52,border:"1.5px solid #E2E8F0"}}/>;
                                const pFac=users.find(u=>u.id===entry.cell.subj?.faculty_id);
                                return(
                                  <div key={sl.label} style={{minHeight:52,padding:2}}>
                                    <div style={{background:"linear-gradient(135deg,#6366F1,#8B5CF6)",borderRadius:8,height:"100%",padding:"4px 5px",color:"white",fontSize:10,fontWeight:700,boxShadow:"2px 2px 0 #4338CA"}}>
                                      <div style={{fontWeight:900}}>{subjectCode(entry.cell.subj)}</div>
                                      <div style={{fontSize:8,opacity:.9}}>🔬 {entry.cell.room?.code}</div>
                                      {pFac&&<div style={{fontSize:7,opacity:.85,background:"rgba(255,255,255,.2)",borderRadius:3,padding:"1px 3px",marginTop:1}}>{pFac.avatar} {pFac.name.split(" ").slice(-1)}</div>}
                                      <div style={{fontSize:7,opacity:.8}}>Pt {entry.cell.labPart}/2</div>
                                    </div>
                                  </div>
                                );
                              })}
                            </>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })}</div>}
              </div>
            );
          })()}
        </div>
      )}

      {/* ── SUBJECT SUMMARY PANEL ── */}
      <div className="card" style={{marginBottom:18}}>
        <div style={{fontFamily:"'Baloo 2',cursive",fontSize:18,color:"#1D4ED8",fontWeight:800,marginBottom:14}}>
          📚 Subject Summary — Everything {selFac?.name?.split(" ")[0]} Handles
        </div>
        {subjectSummary.length===0?(
          <div style={{textAlign:"center",padding:"20px 0",color:"#94A3B8",fontWeight:700}}>No subjects assigned yet.</div>
        ):(
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(260px,1fr))",gap:12}}>
            {subjectSummary.map(({sub,sections:secs,totalSessions:ts})=>(
              <div key={sub.id} style={{background:`${sCol(sub.code)}0d`,border:`2px solid ${sCol(sub.code)}33`,borderRadius:16,padding:"14px 16px",boxShadow:`3px 3px 0 ${sCol(sub.code)}22`}}>
                <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:10}}>
                  <div style={{width:10,height:38,borderRadius:4,background:sCol(sub.code),flexShrink:0,boxShadow:`1px 1px 0 ${sCol(sub.code)}88`}}/>
                  <div style={{flex:1}}>
                    <div style={{fontWeight:900,fontSize:15,color:sCol(sub.code)}}>{sub.code}</div>
                    <div style={{fontSize:12,color:"#334155",fontWeight:700}}>{sub.name}</div>
                  </div>
                  <div style={{textAlign:"right"}}>
                    <span className={`badge ${sub.type==="Lab"?"badge-warning":"badge-coord"}`}>{sub.type}</span>
                    <div style={{fontSize:10,color:"#94A3B8",fontWeight:700,marginTop:4}}>{sub.credits} credits</div>
                  </div>
                </div>
                {/* Sections + semesters this subject is taught in */}
                {secs.length===0?(
                  <div style={{fontSize:11,color:"#94A3B8",fontWeight:600}}>Not yet scheduled in any section</div>
                ):(
                  <div>
                    <div style={{fontSize:10,color:"#64748B",fontWeight:700,marginBottom:5,textTransform:"uppercase",letterSpacing:".4px"}}>Taught in:</div>
                    <div style={{display:"flex",flexWrap:"wrap",gap:5}}>
                      {secs.map(s=>(
                        <span key={s.id} style={{background:"white",border:`1.5px solid ${sCol(sub.code)}55`,borderRadius:8,padding:"3px 8px",fontSize:11,fontWeight:700,color:sCol(sub.code)}}>
                          Sec {s.name} · Sem {s.semester}
                        </span>
                      ))}
                    </div>
                    <div style={{marginTop:8,fontSize:11,color:"#64748B",fontWeight:700}}>{ts} session{ts!==1?"s":""}/week total</div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── WORKLOAD TABLE ── rendered AFTER timetable grids — see below ── */}

      {/* ── VIEW MODE TOGGLE ── */}
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:14,flexWrap:"wrap",gap:10}}>
        <div style={{fontFamily:"'Baloo 2',cursive",fontSize:18,color:"#1D4ED8",fontWeight:800}}>
          {viewMode==="consolidated"?"🔀 Consolidated Weekly View":"📂 Per-Section Views"}
        </div>
        <div style={{display:"flex",gap:8}}>
          <button className={`section-tab ${viewMode==="consolidated"?"active":""}`} onClick={()=>setViewMode("consolidated")}>
            🔀 Consolidated
          </button>
          <button className={`section-tab ${viewMode==="per_section"?"active":""}`} onClick={()=>setViewMode("per_section")}>
            📂 Per Section
          </button>
        </div>
      </div>

      {/* ── CONSOLIDATED VIEW ── */}
      {viewMode==="consolidated"&&(
        <div className="card" style={{overflowX:"auto",marginBottom:16}}>
          <div style={{fontSize:12,color:"#94A3B8",fontWeight:700,marginBottom:12}}>
            Break slots shown in context. Multiple sections in same slot appear stacked.
          </div>
          <div style={{display:"grid",gridTemplateColumns:`100px repeat(${orderedSlots.length},1fr)`,gap:3,minWidth:Math.max(900,orderedSlots.length*110)}}>
            <div style={{background:"#DBEAFE",borderRadius:9,padding:"8px 4px",textAlign:"center",fontSize:10,fontWeight:800,color:"#3B82F6"}}>DAY \ TIME</div>
            {orderedSlots.map(s=>(
              <div key={s.label} style={{
                background:s.type==="class"?"#DBEAFE":s.type==="short_break"?"#FEF9C3":"#DCFCE7",
                borderRadius:9,padding:"5px 3px",textAlign:"center",fontSize:9,fontWeight:800,
                color:s.type==="class"?"#3B82F6":s.type==="short_break"?"#92400E":"#065F46",lineHeight:1.3
              }}>
                {s.type!=="class"&&<div style={{fontSize:10}}>{s.type==="short_break"?"☕":"🍽"}</div>}
                <div>{s.start}</div><div style={{opacity:.75}}>–{s.end}</div>
              </div>
            ))}
            {DAYS.map(day=>(
              <>
                <div key={day} style={{background:"linear-gradient(135deg,#1D4ED8,#3B82F6)",borderRadius:9,padding:"8px 6px",display:"flex",alignItems:"center",justifyContent:"center",color:"white",fontWeight:800,fontSize:11,boxShadow:"2px 2px 0 #1E40AF"}}>{day.slice(0,3)}</div>
                {orderedSlots.map(s=>{
                  if(s.type!=="class") return(
                    <div key={s.label} style={{background:s.type==="short_break"?"#FEF9C3":"#DCFCE7",borderRadius:8,minHeight:68,display:"flex",alignItems:"center",justifyContent:"center",fontSize:18,border:`1.5px solid ${s.type==="short_break"?"#FCD34D":"#6EE7B7"}`}}>
                      {s.type==="short_break"?"☕":"🍽"}
                    </div>
                  );
                  const entries=(consolidatedGrid[day]?.[s.label])||[];
                  return(
                    <div key={s.label} style={{minHeight:68,padding:3,display:"flex",flexDirection:"column",gap:2}}>
                      {entries.length>0?entries.map((e,ei)=>(
                        <div key={ei} className="tt-cell" style={{background:sCol(subjectCode(e.cell.subj)),flex:1}}>
                          <div style={{fontWeight:900,fontSize:12,background:"rgba(255,255,255,.26)",borderRadius:5,padding:"1px 5px",display:"inline-block"}}>{subjectCode(e.cell.subj)}</div>
                          <div style={{fontSize:8,opacity:.95,background:"rgba(255,255,255,.22)",borderRadius:4,padding:"1px 4px",marginTop:1,display:"inline-block"}}>Sec {e.sec.name} · Sem {e.sec.semester}</div>
                          <div style={{fontSize:8,opacity:.85}}>{e.cell.room?.code}</div>
                          {e.cell.lab&&<div style={{fontSize:7,background:"rgba(255,255,255,.25)",borderRadius:3,padding:"1px 3px",marginTop:1}}>🔬 {e.cell.labPart}/2</div>}
                        </div>
                      )):<div className="tt-dim" style={{minHeight:62}}/>}
                    </div>
                  );
                })}
              </>
            ))}
          </div>
          <div style={{marginTop:14,display:"flex",flexWrap:"wrap",gap:8,alignItems:"center"}}>
            {[{bg:"#FEF9C3",color:"#92400E",icon:"☕",label:"Short Break"},{bg:"#DCFCE7",color:"#065F46",icon:"🍽",label:"Lunch Break"}].map(b=>(
              <div key={b.label} style={{display:"flex",alignItems:"center",gap:5,background:b.bg,borderRadius:8,padding:"3px 10px",border:`1.5px solid ${b.color}30`}}>
                <span style={{fontSize:13}}>{b.icon}</span><span style={{fontSize:10,color:b.color,fontWeight:700}}>{b.label}</span>
              </div>
            ))}
            <div style={{width:1,height:14,background:"#E2E8F0",margin:"0 4px"}}/>
            {mySubjects.map(s=>(
              <div key={s.id} style={{display:"flex",alignItems:"center",gap:4}}>
                <div style={{width:11,height:11,borderRadius:3,background:sCol(s.code)}}/>
                <span style={{fontSize:10,color:"#64748B",fontWeight:700}}>{s.code} — {s.name}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── PER-SECTION VIEW ── */}
      {viewMode==="per_section"&&(
        <div style={{display:"flex",flexDirection:"column",gap:18}}>
          {activeSections.length===0&&(
            <div className="card" style={{textAlign:"center",padding:"30px 0"}}>
              <div style={{fontSize:48}} className="float">📭</div>
              <div style={{fontWeight:700,color:"#94A3B8",marginTop:10}}>No sections scheduled yet for this faculty.</div>
            </div>
          )}
          {activeSections.map(sec=>{
            const secSessions = allSessions.filter(s=>s.sec.id===sec.id);
            const secSubjects = [...new Map(secSessions.map(s=>[s.cell.subj.id,s.cell.subj])).values()];
            return(
              <div key={sec.id} className="card">
                {/* Section header */}
                <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:14}}>
                  <div style={{width:50,height:50,borderRadius:14,background:"linear-gradient(135deg,#1D4ED8,#0EA5E9)",display:"flex",alignItems:"center",justifyContent:"center",fontFamily:"'Baloo 2',cursive",fontSize:24,color:"white",fontWeight:800,boxShadow:"3px 3px 0 #1E40AF"}}>{sec.name}</div>
                  <div>
                    <div style={{fontFamily:"'Baloo 2',cursive",fontSize:18,color:"#1E3A5F",fontWeight:800}}>Section {sec.name}</div>
                    <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                      <span className="badge badge-info">Semester {sec.semester}</span>
                      <span className="badge badge-warning">{sec.year}</span>
                      <span className="badge badge-success">{secSessions.length} sessions/wk</span>
                      {secSubjects.map(s=>(
                        <span key={s.id} style={{fontSize:10,padding:"3px 8px",borderRadius:8,background:`${sCol(s.code)}18`,color:sCol(s.code),fontWeight:800,border:`1.5px solid ${sCol(s.code)}44`}}>{s.code}</span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Section-specific timetable grid — break-aware */}
                <div style={{overflowX:"auto"}}>
                  <div style={{display:"grid",gridTemplateColumns:`88px repeat(${orderedSlots.length},1fr)`,gap:3,minWidth:Math.max(820,orderedSlots.length*108)}}>
                    <div style={{background:"#EFF6FF",borderRadius:9,padding:"7px 4px",textAlign:"center",fontSize:10,fontWeight:800,color:"#3B82F6"}}>DAY</div>
                    {orderedSlots.map(s=>(
                      <div key={s.label} style={{
                        background:s.type==="class"?"#EFF6FF":s.type==="short_break"?"#FEF9C3":"#DCFCE7",
                        borderRadius:9,padding:"5px 3px",textAlign:"center",fontSize:8,fontWeight:800,
                        color:s.type==="class"?"#3B82F6":s.type==="short_break"?"#92400E":"#065F46",lineHeight:1.3
                      }}>
                        {s.type!=="class"&&<div style={{fontSize:9}}>{s.type==="short_break"?"☕":"🍽"}</div>}
                        <div>{s.start}</div><div style={{opacity:.7}}>–{s.end}</div>
                      </div>
                    ))}
                    {DAYS.map(day=>(
                      <>
                        <div key={day} style={{background:"linear-gradient(135deg,#3B82F6,#0EA5E9)",borderRadius:9,padding:"7px 5px",display:"flex",alignItems:"center",justifyContent:"center",color:"white",fontWeight:800,fontSize:10,boxShadow:"2px 2px 0 #1D4ED8"}}>{day.slice(0,3)}</div>
                        {orderedSlots.map(s=>{
                          if(s.type!=="class") return(
                            <div key={s.label} style={{background:s.type==="short_break"?"#FEF9C3":"#DCFCE7",borderRadius:7,minHeight:54,display:"flex",alignItems:"center",justifyContent:"center",fontSize:16,border:`1.5px solid ${s.type==="short_break"?"#FCD34D":"#6EE7B7"}`}}>
                              {s.type==="short_break"?"☕":"🍽"}
                            </div>
                          );
                          const entry = sectionGrids[sec.id]?.[day]?.[s.label];
                          const subEntry = entry && !entry.break ? entry : null;
                          return(
                            <div key={s.label} style={{minHeight:56,padding:2}}>
                              {subEntry?(()=>{
                                const isC=conflictAlerts.some(a=>a.day===day&&a.slot===s.label&&(a.sec1===sec.name||a.sec2===sec.name));
                                return(
                                  <div className="tt-cell" style={{background:isC?"linear-gradient(135deg,#DC2626,#B91C1C)":sCol(subjectCode(subEntry.cell.subj)),height:"100%",fontSize:10,outline:isC?"3px solid #FCA5A5":"none",outlineOffset:"-2px"}} title={isC?"⚠️ Conflict at this slot":""}>
                                    {isC&&<div style={{fontSize:8,fontWeight:900,opacity:.9}}>⚠️</div>}
                                    <div style={{fontWeight:900,fontSize:12,background:"rgba(255,255,255,.26)",borderRadius:5,padding:"1px 5px",display:"inline-block"}}>{subjectCode(subEntry.cell.subj)}</div>
                                    <div style={{fontSize:8,opacity:.9}}>{subEntry.cell.room?.code}</div>
                                    {subEntry.cell.lab&&<div style={{fontSize:7,background:"rgba(255,255,255,.25)",borderRadius:3,padding:"1px 3px",marginTop:1}}>🔬 {subEntry.cell.labPart}/2</div>}
                                  </div>
                                );
                              })():<div className="tt-dim" style={{minHeight:52}}/>}
                            </div>
                          );
                        })}
                      </>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── FULL SESSION LIST ── */}
      <div className="card" style={{marginTop:16}}>
        <div style={{fontFamily:"'Baloo 2',cursive",fontSize:17,color:"#1D4ED8",fontWeight:800,marginBottom:13}}>
          📋 Complete Session List ({allSessions.length} sessions)
        </div>
        {allSessions.length===0?(
          <div style={{textAlign:"center",padding:"22px 0",color:"#94A3B8",fontWeight:700}}>No sessions scheduled yet.</div>
        ):(
          <table>
            <thead><tr><th>Subject</th><th>Section</th><th>Semester</th><th>Day</th><th>Slot</th><th>Room</th><th>Type</th></tr></thead>
            <tbody>
              {allSessions
                .sort((a,b)=>a.sec.semester-b.sec.semester||a.sec.name.localeCompare(b.sec.name)||DAYS.indexOf(a.day)-DAYS.indexOf(b.day))
                .map((s,i)=>(
                <tr key={i}>
                  <td>
                    <div style={{display:"flex",alignItems:"center",gap:7}}>
                      <div style={{width:10,height:10,borderRadius:3,background:sCol(s.cell.subj.code),flexShrink:0}}/>
                      <span style={{color:sCol(subjectCode(s.cell.subj)),fontWeight:900}}>{subjectCode(s.cell.subj)}</span>
                      <span style={{color:"#475569"}}>{s.cell.subj.name}</span>
                    </div>
                  </td>
                  <td><span className="badge badge-info">Sec {s.sec.name}</span></td>
                  <td><span className="badge badge-coord">Sem {s.sec.semester}</span></td>
                  <td style={{fontWeight:700}}>{s.day}</td>
                  <td style={{fontSize:12,color:"#64748B"}}>{s.slot}</td>
                  <td><span className="badge badge-success">{s.cell.room.code}</span></td>
                  <td><span className={`badge ${s.cell.lab?"badge-lab":"badge-faculty"}`}>{s.cell.lab?"🔬 Lab":"📖 Theory"}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* ── WORKLOAD TABLE — shown after all timetable grids ── */}
      <div className="card" style={{marginBottom:18,border:"2px solid #C7D2FE",boxShadow:"4px 4px 0 #C7D2FE",background:"rgba(238,242,255,.55)"}}>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:14,flexWrap:"wrap",gap:10}}>
          <div>
            <div style={{fontFamily:"'Baloo 2',cursive",fontSize:18,color:"#4338CA",fontWeight:800}}>📊 Teaching Workload — {selFac?.name}</div>
            <div style={{fontSize:12,color:"#94A3B8",fontWeight:700,marginTop:2}}>Weekly distribution of hours and credit units across all sections</div>
          </div>
          <div style={{display:"flex",gap:10}}>
            <div style={{background:"#EEF2FF",border:"2px solid #C7D2FE",borderRadius:12,padding:"8px 16px",textAlign:"center"}}>
              <div style={{fontWeight:900,fontSize:20,color:"#4338CA"}}>{totalWorkloadHours}</div>
              <div style={{fontSize:10,color:"#6366F1",fontWeight:700}}>Total Hrs/Wk</div>
            </div>
            <div style={{background:"#EDE9FE",border:"2px solid #C4B5FD",borderRadius:12,padding:"8px 16px",textAlign:"center"}}>
              <div style={{fontWeight:900,fontSize:20,color:"#7C3AED"}}>{totalWorkloadUnits}</div>
              <div style={{fontSize:10,color:"#8B5CF6",fontWeight:700}}>Total Units/Wk</div>
            </div>
          </div>
        </div>
        {workloadRows.length===0?(
          <div style={{textAlign:"center",padding:"20px 0",color:"#94A3B8",fontWeight:700}}>No workload data — generate a timetable first.</div>
        ):(
          <div style={{overflowX:"auto"}}>
            <table>
              <thead>
                <tr>
                  <th>Semester</th>
                  <th>Course Code</th>
                  <th>Course Title</th>
                  <th>Section(s)</th>
                  <th>Type</th>
                  <th>No. of Hours / Week</th>
                  <th>No. of Units / Week</th>
                </tr>
              </thead>
              <tbody>
                {workloadRows.map((row,i)=>(
                  <tr key={i}>
                    <td><span className="badge badge-info">Sem {row.sem}</span></td>
                    <td><span style={{fontWeight:900,color:sCol(row.code)}}>{row.code}</span>{row.isElective&&<span className="badge badge-warning" style={{marginLeft:6,fontSize:9}}>Elective</span>}</td>
                    <td style={{fontWeight:700,color:"#334155"}}>{row.name}</td>
                    <td style={{fontSize:12,color:"#64748B"}}>{row.sections}</td>
                    <td><span className={`badge ${row.type==="Lab"?"badge-warning":"badge-coord"}`}>{row.type}</span></td>
                    <td style={{textAlign:"center",fontWeight:800,color:"#4338CA",fontSize:13}}>
                      <span title={`${row.numSections} section${row.numSections>1?"s":""} × ${row.hoursPerSec} hr${row.hoursPerSec>1?"s":""}/section`}>
                        <span style={{color:"#64748B",fontSize:11,fontWeight:700}}>{row.numSections} × {row.hoursPerSec} =&nbsp;</span>
                        <span style={{fontSize:15,color:"#1D4ED8"}}>{row.totalHours}</span>
                      </span>
                    </td>
                    <td style={{textAlign:"center",fontWeight:800,color:"#7C3AED",fontSize:15}}>{row.credits}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr style={{background:"#EEF2FF"}}>
                  <td colSpan={5} style={{fontWeight:800,color:"#4338CA",textAlign:"right"}}>Total</td>
                  <td style={{textAlign:"center",fontWeight:900,color:"#4338CA",fontSize:16}}>{totalWorkloadHours}</td>
                  <td style={{textAlign:"center",fontWeight:900,color:"#7C3AED",fontSize:16}}>{totalWorkloadUnits}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
function TimetablePage({tt,sections,subjects,rooms,generating,onGenerate,onPublish,published,user,onEditCell,onClearCell,users,onSubmitEditReq,slotConfig,conflictAlerts=[],sectionRooms={},setSectionRooms,onSubmitApproval,approvalSubmitted=false,republishPending=false,onRepublish,onHoDNotify}){
  const [view,setView]=useState("section");
  const [selectedSem,setSelectedSem]=useState("all");
  const [activeSec,setActiveSec]=useState(sections[0]?.id);
  const [editModal,setEditModal]=useState(null);
  const [reqModal,setReqModal]=useState(null);
  const [showRoomAssign,setShowRoomAssign]=useState(false);
  const canEdit=user.role==="HOD"||user.role==="Coordinator";
  // HOD can always edit even after publishing; Coordinator cannot edit a published timetable
  const canEditCells = user.role==="HOD" || user.role==="Coordinator"; // Both HOD and Coordinator can edit even after publishing
  const availableSemesters=[...new Set(sections.map(s=>+s.semester))].sort((a,b)=>a-b);
  const visibleSections=selectedSem==="all"?sections:sections.filter(s=>+s.semester===+selectedSem);
  const visibleSubjects=selectedSem==="all"?subjects:subjects.filter(s=>getSubjectSemesters(s).includes(+selectedSem));

  if(generating) return(
    <div style={{display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",height:420,gap:20}}>
      <div style={{fontSize:80}} className="bounce">🤖</div>
      <div style={{fontFamily:"'Baloo 2',cursive",fontSize:26,color:"#1D4ED8",fontWeight:800}}>AI Engine Thinking…</div>
      <div style={{color:"#94A3B8",fontSize:13,fontWeight:700}}>Running CSP · Detecting conflicts · Optimising</div>
      <div className="progress-bar" style={{width:320}}><div className="progress-fill" style={{background:"linear-gradient(90deg,#3B82F6,#0EA5E9)",width:"74%"}}/></div>
    </div>
  );
  if(!tt) return(
    <div style={{display:"flex",flexDirection:"column",alignItems:"center",height:420,justifyContent:"center",gap:14}}>
      <div style={{fontSize:80}} className="float">📅</div>
      <div style={{fontFamily:"'Baloo 2',cursive",fontSize:24,color:"#1D4ED8",fontWeight:800}}>No Timetable Yet!</div>
      <div style={{color:"#94A3B8",fontWeight:700}}>Generate one from the dashboard to get started.</div>
      {canEdit&&<button className="btn btn-primary" onClick={()=>onGenerate(selectedSem==="all"?null:[+selectedSem])} disabled={published}>{published?"🔒 Approved - Locked":"🤖 Generate Now"}</button>}
    </div>
  );

  return(
    <div>
      {/* Re-publish / Notify All banner — shown for both Coordinator and HOD after any edit */}
      {republishPending&&(
        <div style={{background:"#FEF9C3",border:"2.5px solid #FDE047",borderRadius:14,padding:"13px 18px",marginBottom:16,display:"flex",alignItems:"center",gap:12,boxShadow:"4px 4px 0 #FCD34D"}}>
          <span style={{fontSize:24}}>✏️</span>
          <div style={{flex:1}}>
            <div style={{fontWeight:900,fontSize:14,color:"#78350F"}}>Timetable has pending modification(s)</div>
            <div style={{fontSize:12,color:"#92400E",marginTop:2}}>
              {user.role==="Coordinator"
                ?"Edits detected — click Re-Publish to send to HoD for review."
                :"Edits detected — click Notify All to inform all faculty and coordinators."}
            </div>
          </div>
          {user.role==="Coordinator"&&onRepublish&&(
            <button className="btn" style={{background:"#F59E0B",color:"white",fontWeight:900,border:"none",boxShadow:"3px 3px 0 #D97706",whiteSpace:"nowrap"}} onClick={onRepublish}>🔄 Re-Publish to HoD</button>
          )}
          {user.role==="HOD"&&onHoDNotify&&(
            <button className="btn" style={{background:"#EF4444",color:"white",fontWeight:900,border:"none",boxShadow:"3px 3px 0 #DC2626",whiteSpace:"nowrap"}} onClick={onHoDNotify}>📢 Notify All</button>
          )}
        </div>
      )}
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:18,flexWrap:"wrap",gap:12}}>
        <div>
          <div style={{fontFamily:"'Baloo 2',cursive",fontSize:24,color:"#1D4ED8",fontWeight:800}}>📅 Academic Timetable</div>
          <div style={{fontSize:12,color:"#94A3B8",fontWeight:700}}>CSE · 2024–25 · {published?"✅ Published":"⏳ Draft"}</div>
        </div>
        <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
          {["section","faculty"].map(v=>(
            <button key={v} className={`section-tab ${view===v?"active":""}`} onClick={()=>setView(v)}>
              {v==="section"?"📂 Section View":"👨‍🏫 Faculty-in-Section"}
            </button>
          ))}
          <select value={selectedSem} onChange={e=>{const val=e.target.value;setSelectedSem(val);const next=(val==="all"?sections:sections.filter(s=>+s.semester===+val))[0];if(next)setActiveSec(next.id);}} style={{width:145,padding:"6px 10px",fontSize:12}}>
            <option value="all">All Semesters</option>{availableSemesters.map(sem=><option key={sem} value={sem}>Semester {sem}</option>)}
          </select>
          {canEdit&&<button className="btn btn-primary btn-sm" onClick={()=>onGenerate(selectedSem==="all"?null:[+selectedSem])} disabled={published}>{published?"🔒 Locked":"🤖 Generate"}</button>}
          {user.role==="Coordinator"&&tt&&!published&&<button className="btn btn-success btn-sm" onClick={onSubmitApproval} disabled={approvalSubmitted}>{approvalSubmitted?"📨 Submitted":"📨 Submit"}</button>}
          {user.role==="HOD"&&!published&&<button className="btn btn-success btn-sm" onClick={onPublish}>🚀 Publish</button>}
          <DownloadTimetableBtn tt={tt} sections={sections} subjects={subjects} users={users} slotConfig={slotConfig} published={published} user={user}/>
        </div>
      </div>
      <div style={{display:"flex",gap:8,marginBottom:14,flexWrap:"wrap",alignItems:"center"}}>
        {visibleSections.map(s=>(
          <button key={s.id} className={`section-tab ${activeSec===s.id?"active":""}`} onClick={()=>setActiveSec(s.id)}>
            Section {s.name} · Sem {s.semester}
          </button>
        ))}
        {canEdit&&setSectionRooms&&(
          <button className="btn btn-ghost btn-sm" style={{marginLeft:"auto"}} onClick={()=>setShowRoomAssign(p=>!p)}>
            🏛 {showRoomAssign?"Hide":"Assign"} Rooms
          </button>
        )}
      </div>

      {/* Room assignment panel */}
      {showRoomAssign&&canEdit&&setSectionRooms&&(
        <div className="card" style={{marginBottom:16,background:"#F0F9FF",border:"2px solid #BFDBFE"}}>
          <div style={{fontFamily:"'Baloo 2',cursive",fontSize:16,color:"#1D4ED8",fontWeight:800,marginBottom:12}}>🏛 Designated Room Assignments</div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(280px,1fr))",gap:12}}>
            {sections.map(sec=>(
              <div key={sec.id} style={{background:"white",borderRadius:14,padding:"14px",border:"2px solid #BFDBFE",boxShadow:"3px 3px 0 #DBEAFE"}}>
                <div style={{fontFamily:"'Baloo 2',cursive",fontSize:14,color:"#1D4ED8",fontWeight:800,marginBottom:10}}>
                  Section {sec.name} · Sem {sec.semester}
                </div>
                <div style={{display:"flex",flexDirection:"column",gap:8}}>
                  <div>
                    <label style={{fontSize:10,color:"#64748B",fontWeight:700,display:"block",marginBottom:4}}>LECTURE ROOM</label>
                    <select value={sectionRooms[sec.id]?.lectureRoomId||""}
                      onChange={e=>setSectionRooms(p=>({...p,[sec.id]:{...p[sec.id],lectureRoomId:e.target.value||null}}))}
                      style={{fontSize:12,padding:"6px 10px"}}>
                      <option value="">— Auto-assign —</option>
                      {rooms.filter(r=>r.type==="Lecture").map(r=><option key={r.id} value={r.id}>{r.code} (cap {r.capacity})</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={{fontSize:10,color:"#64748B",fontWeight:700,display:"block",marginBottom:4}}>LAB ROOM</label>
                    <select value={sectionRooms[sec.id]?.labRoomId||""}
                      onChange={e=>setSectionRooms(p=>({...p,[sec.id]:{...p[sec.id],labRoomId:e.target.value||null}}))}
                      style={{fontSize:12,padding:"6px 10px"}}>
                      <option value="">— Auto-assign —</option>
                      {rooms.filter(r=>r.type==="Lab").map(r=><option key={r.id} value={r.id}>{r.code} (cap {r.capacity})</option>)}
                    </select>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div style={{marginTop:12,fontSize:12,color:"#64748B",fontWeight:700}}>
            💡 Designated rooms are used first during AI generation. If busy, the system falls back to any available room.
          </div>
        </div>
      )}

      <div style={{display:"grid",gridTemplateColumns:canEdit?"220px 1fr":"1fr",gap:16,alignItems:"start"}}>
        {/* Faculty list sidebar — HOD/Coordinator only */}
        {canEdit&&(
          <div className="card" style={{padding:"16px",position:"sticky",top:76}}>
            <div style={{fontFamily:"'Baloo 2',cursive",fontSize:15,color:"#1D4ED8",fontWeight:800,marginBottom:12}}>👨‍🏫 Faculty List</div>
            <div style={{display:"flex",flexDirection:"column",gap:8}}>
              {users.filter(u=>["HOD","Faculty","Coordinator","LabInstructor"].includes(u.role)).map(fac=>{
                const activeSections = sections.filter(sec=>(sec.faculty_ids||[]).includes(fac.id));
                const subjList = subjects.filter(s=>s.faculty_id===fac.id);
                return(
                  <div key={fac.id} style={{background:"#F8FBFF",borderRadius:12,padding:"10px 12px",border:"2px solid #BFDBFE",boxShadow:"2px 2px 0 #DBEAFE"}}>
                    <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:6}}>
                      <span style={{fontSize:20}}>{fac.avatar}</span>
                      <div style={{flex:1,minWidth:0}}>
                        <div style={{fontWeight:800,fontSize:12,color:"#1E3A5F",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{fac.name}</div>
                        <span className={`badge badge-${fac.role==="Coordinator"?"coord":fac.role==="LabInstructor"?"lab":"faculty"}`} style={{fontSize:9}}>{fac.role}</span>
                      </div>
                    </div>
                    {subjList.length>0&&(
                      <div style={{display:"flex",flexWrap:"wrap",gap:4,marginBottom:4}}>
                        {subjList.map(s=>(
                          <span key={s.id} style={{fontSize:9,padding:"1px 6px",borderRadius:6,background:`${sCol(s.code)}18`,color:sCol(s.code),fontWeight:800,border:`1px solid ${sCol(s.code)}33`}}>{s.code}</span>
                        ))}
                      </div>
                    )}
                    {activeSections.length>0&&(
                      <div style={{display:"flex",flexWrap:"wrap",gap:3}}>
                        {activeSections.map(sec=>(
                          <span key={sec.id} className="badge badge-info" style={{fontSize:9}}>Sec {sec.name}</span>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
        {/* Timetable grid */}
        <div>
          <TTGrid timetable={tt[activeSec]} secId={activeSec} sections={sections} canEdit={canEditCells} users={users} showFaculty={view==="faculty"} slotConfig={slotConfig} conflictAlerts={conflictAlerts}
            onEditClick={(si,d,sl,c)=>setEditModal({secId:si,day:d,slot:sl,cell:c})}
            onReqClick={(si,d,sl,c)=>setReqModal({secId:si,day:d,slot:sl,cell:c})}
          />
        </div>
      </div>
      {editModal&&canEditCells&&<CellEditModal {...editModal} subjects={visibleSubjects.length?visibleSubjects:subjects} rooms={rooms}
        onSave={cell=>{onEditCell(editModal.secId,editModal.day,editModal.slot,cell);setEditModal(null);}}
        onClear={()=>{onClearCell(editModal.secId,editModal.day,editModal.slot);setEditModal(null);}}
        onClose={()=>setEditModal(null)}
      />}
      {reqModal&&!canEdit&&(
        <div className="modal-overlay" onClick={e=>e.target===e.currentTarget&&setReqModal(null)}>
          <div className="modal fade-in">
            <div style={{fontFamily:"'Baloo 2',cursive",fontSize:20,color:"#1D4ED8",fontWeight:800,marginBottom:16}}>📬 Submit Edit Request</div>
            <ReqForm onSubmit={note=>{onSubmitEditReq(note,reqModal.secId,reqModal.day,reqModal.slot);setReqModal(null);}} onClose={()=>setReqModal(null)}/>
          </div>
        </div>
      )}
    </div>
  );
}

function TTGrid({timetable,secId,sections,canEdit,users,showFaculty,slotConfig,conflictAlerts=[],onEditClick,onReqClick}){
  const sec = sections.find(s=>s.id===secId);
  // Build set of conflicting slots for this section: "day|slot"
  const conflictSet = new Set(
    conflictAlerts
      .filter(a=>a.sec1===sec?.name||a.sec2===sec?.name)
      .map(a=>`${a.day}|${a.slot}`)
  );
  const isConflict = (day,slot) => conflictSet.has(`${day}|${slot}`);
  // Build ordered slot list from slotConfig (or fallback to INIT_SLOT_CONFIG)
  const cfg = (slotConfig && slotConfig.length) ? slotConfig : INIT_SLOT_CONFIG;
  const orderedSlots = cfg.map(c=>({ label:`${c.start}-${c.end}`, type:c.type, start:c.start, end:c.end }));
  const classSlots   = orderedSlots.filter(s=>s.type==="class");

  const breakBg   ={short_break:"#FEF9C3", lunch_break:"#DCFCE7"};
  const breakColor={short_break:"#92400E", lunch_break:"#065F46"};
  const breakIcon ={short_break:"☕",      lunch_break:"🍽"};
  const breakLabel={short_break:"Short Break", lunch_break:"Lunch Break"};

  return(
    <div className="card" style={{overflowX:"auto"}}>
      <div style={{fontFamily:"'Baloo 2',cursive",fontSize:15,color:"#1D4ED8",fontWeight:800,marginBottom:12}}>
        Section {sec?.name} · Sem {sec?.semester} · {sec?.year}
        {showFaculty&&<span style={{marginLeft:10,fontSize:12,color:"#94A3B8",fontWeight:700}}>— with faculty names</span>}
      </div>
      <div style={{display:"grid",gridTemplateColumns:`90px repeat(${orderedSlots.length},1fr)`,gap:3,minWidth:Math.max(860,orderedSlots.length*110)}}>
        {/* Header row */}
        <div style={{background:"#DBEAFE",borderRadius:9,padding:"8px 4px",textAlign:"center",fontSize:10,fontWeight:800,color:"#3B82F6"}}>DAY \ TIME</div>
        {orderedSlots.map(s=>(
          <div key={s.label} style={{
            background:s.type==="class"?"#DBEAFE":s.type==="short_break"?"#FEF9C3":"#DCFCE7",
            borderRadius:9,padding:"5px 3px",textAlign:"center",
            fontSize:9,fontWeight:800,
            color:s.type==="class"?"#3B82F6":breakColor[s.type],
            lineHeight:1.3
          }}>
            {s.type!=="class"&&<div style={{fontSize:10}}>{breakIcon[s.type]}</div>}
            <div>{s.start}</div>
            <div style={{opacity:.75}}>–{s.end}</div>
            {s.type!=="class"&&<div style={{fontSize:8,opacity:.8}}>{breakLabel[s.type]}</div>}
          </div>
        ))}

        {/* Day rows */}
        {DAYS.map(day=>(
          <>
            <div key={day} style={{background:"linear-gradient(135deg,#1D4ED8,#3B82F6)",borderRadius:9,padding:"8px 5px",display:"flex",alignItems:"center",justifyContent:"center",color:"white",fontWeight:800,fontSize:11,boxShadow:"2px 2px 0 #1E40AF"}}>{day.slice(0,3)}</div>
            {orderedSlots.map(s=>{
              const cell = timetable?.[day]?.[s.label];
              const isBreak = s.type !== "class";

              if (isBreak) return(
                <div key={s.label} style={{background:breakBg[s.type],borderRadius:8,minHeight:58,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",border:`1.5px solid ${breakColor[s.type]}30`,padding:"4px"}}>
                  <div style={{fontSize:16}}>{breakIcon[s.type]}</div>
                  <div style={{fontSize:8,fontWeight:800,color:breakColor[s.type],textAlign:"center",lineHeight:1.2}}>{breakLabel[s.type]}</div>
                </div>
              );

              const subCell = cell && !cell.break ? cell : null;
              const fac = subCell ? users.find(u=>u.id===subCell.subj?.faculty_id) : null;
              return(
                <div key={s.label} style={{minHeight:62,padding:3}}>
                  {subCell?(
                    <div className="tt-cell" style={{
                        background:isConflict(day,s.label)?"#EF4444":sCol(subjectCode(subCell.subj)),
                        height:"100%",
                        outline:isConflict(day,s.label)?"3px solid #DC2626":"none",
                        outlineOffset:"-2px",
                        position:"relative"
                      }}
                      title={isConflict(day,s.label)?conflictAlerts.find(a=>a.day===day&&a.slot===s.label)?.msg:""}
                      onClick={()=>canEdit?onEditClick(secId,day,s.label,subCell):onReqClick(secId,day,s.label,subCell)}>
                      {isConflict(day,s.label)&&(
                        <div style={{position:"absolute",top:2,right:3,fontSize:9,background:"rgba(0,0,0,.25)",borderRadius:4,padding:"1px 4px",fontWeight:900}}>⚠ CLASH</div>
                      )}
                      <div style={{fontWeight:900,fontSize:12,letterSpacing:0,background:"rgba(255,255,255,.26)",borderRadius:5,padding:"1px 5px",display:"inline-block",marginBottom:2}}>{subjectCode(subCell.subj)}</div>
                      {showFaculty&&fac&&<div style={{fontSize:8,opacity:.92}}>{fac.avatar} {fac.name.split(" ").slice(-1)}</div>}
                      <div style={{fontSize:8,opacity:.85}}>{subCell.room?.code}</div>
                      {subCell.lab&&<div style={{fontSize:7,background:"rgba(255,255,255,.25)",borderRadius:3,padding:"1px 3px",marginTop:1}}>🔬 {subCell.labPart}/2</div>}
                    </div>
                  ):(
                    <div className="tt-empty" onClick={()=>canEdit&&onEditClick(secId,day,s.label,null)} style={{minHeight:58}}>{canEdit?"+":""}</div>
                  )}
                </div>
              );
            })}
          </>
        ))}
      </div>

      {/* Legend */}
      <div style={{marginTop:14,display:"flex",flexWrap:"wrap",gap:10,alignItems:"center"}}>
        {[
          {bg:"#FEF9C3",color:"#92400E",icon:"☕",label:"Short Break"},
          {bg:"#DCFCE7",color:"#065F46",icon:"🍽",label:"Lunch Break"},
        ].map(b=>(
          <div key={b.label} style={{display:"flex",alignItems:"center",gap:5,background:b.bg,borderRadius:8,padding:"3px 10px",border:`1.5px solid ${b.color}30`}}>
            <span style={{fontSize:13}}>{b.icon}</span>
            <span style={{fontSize:10,color:b.color,fontWeight:700}}>{b.label}</span>
          </div>
        ))}
        <div style={{width:1,height:16,background:"#E2E8F0",margin:"0 4px"}}/>
        {INIT_SUBJECTS.map(s=>(
          <div key={s.id} style={{display:"flex",alignItems:"center",gap:4}}>
            <div style={{width:11,height:11,borderRadius:3,background:sCol(s.code)}}/>
            <span style={{fontSize:10,color:"#64748B",fontWeight:700}}>{s.code}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function CellEditModal({secId,day,slot,cell,subjects,rooms,onSave,onClear,onClose}){
  const [subjId,setSubjId]=useState(cell?.subj.id||"");
  const [roomId,setRoomId]=useState(cell?.room.id||"");
  const [lab,setLab]=useState(cell?.lab||false);
  const subj=subjects.find(s=>s.id===+subjId);
  const room=rooms.find(r=>r.id===+roomId);
  return(
    <div className="modal-overlay" onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div className="modal fade-in">
        <div style={{display:"flex",justifyContent:"space-between",marginBottom:18}}>
          <div style={{fontFamily:"'Baloo 2',cursive",fontSize:20,color:"#1D4ED8",fontWeight:800}}>✏️ Edit Slot</div>
          <button style={{background:"none",border:"none",fontSize:22,cursor:"pointer",color:"#94A3B8"}} onClick={onClose}>✕</button>
        </div>
        <div style={{background:"#EFF6FF",borderRadius:12,padding:"10px 14px",marginBottom:16,fontSize:13,fontWeight:700,color:"#3B82F6"}}>📅 {day} · {slot}</div>
        <div style={{display:"flex",flexDirection:"column",gap:12}}>
          <div><label style={{fontSize:11,color:"#64748B",fontWeight:700,display:"block",marginBottom:5}}>SUBJECT</label>
            <select value={subjId} onChange={e=>setSubjId(e.target.value)}>
              <option value="">-- Select --</option>
              {subjects.map(s=><option key={s.id} value={s.id}>{s.code} — {s.name} ({s.type})</option>)}
            </select>
          </div>
          <div><label style={{fontSize:11,color:"#64748B",fontWeight:700,display:"block",marginBottom:5}}>ROOM</label>
            <select value={roomId} onChange={e=>setRoomId(e.target.value)}>
              <option value="">-- Select --</option>
              {rooms.map(r=><option key={r.id} value={r.id}>{r.code} ({r.type}, {r.capacity} seats)</option>)}
            </select>
          </div>
          <label style={{display:"flex",alignItems:"center",gap:8,fontWeight:700,fontSize:13,color:"#475569",cursor:"pointer"}}>
            <input type="checkbox" checked={lab} onChange={e=>setLab(e.target.checked)} style={{width:"auto"}}/>
            Mark as Lab session 🔬
          </label>
        </div>
        <div style={{display:"flex",gap:10,marginTop:20}}>
          <button className="btn btn-primary" style={{flex:1}} onClick={()=>{if(!subj||!room)return;onSave({subj,room,lab,labPart:1});}}>💾 Save</button>
          {cell&&<button className="btn btn-danger btn-sm" onClick={onClear}>🗑</button>}
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
        </div>
      </div>
    </div>
  );
}

function ReqForm({onSubmit,onClose}){
  const [note,setNote]=useState("");
  return(
    <div>
      <textarea value={note} onChange={e=>setNote(e.target.value)} placeholder="Describe the timetable change needed…" rows={3} style={{marginBottom:12,resize:"none"}}/>
      <div style={{display:"flex",gap:10}}>
        <button className="btn btn-primary" style={{flex:1}} onClick={()=>{if(!note.trim())return;onSubmit(note);}}>Submit</button>
        <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
      </div>
    </div>
  );
}
function SectionsPage({sections,setSections,users,rooms,user,depts=[],addAudit,pushToast}){
  const [editId,setEditId]=useState(null);
  const [showAdd,setShowAdd]=useState(false);
  const [form,setForm]=useState({name:"",semester:7,year:"2024-25",dept:depts[0]?.code||"CSE",strength:60});
  const [fIds,setFIds]=useState([]);
  const [addRIds,setAddRIds]=useState([]);
  const staff=users.filter(u=>["HOD","Faculty","Coordinator","LabInstructor"].includes(u.role));
  const canEdit=user.role==="HOD"||user.role==="Coordinator";
  const toggleF=id=>setFIds(p=>p.includes(id)?p.filter(x=>x!==id):[...p,id]);
  const add=()=>{
    if(!form.name)return pushToast("Enter section name","error");
    setSections(p=>[...p,{...form,id:Date.now(),semester:+form.semester,strength:+form.strength,faculty_ids:fIds,room_ids:addRIds}]);
    addAudit(`Section ${form.name} added`);pushToast(`Section ${form.name} added!`);
    setShowAdd(false);setForm({name:"",semester:7,year:"2024-25",dept:"CSE",strength:60});setFIds([]);
  };
  const saveEdit=(id,updated)=>{setSections(p=>p.map(s=>s.id===id?{...s,...updated}:s));addAudit("Section updated");pushToast("Section updated!");setEditId(null);};

  return(
    <div>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:18}}>
        <div style={{fontFamily:"'Baloo 2',cursive",fontSize:22,color:"#1D4ED8",fontWeight:800}}>📂 Sections ({sections.length})</div>
        {canEdit&&<button className="btn btn-primary" onClick={()=>setShowAdd(true)}>➕ Add Section</button>}
      </div>
      <div style={{display:"flex",flexDirection:"column",gap:14}}>
        {sections.map(sec=>(
          <SectionCard key={sec.id} sec={sec} staff={staff} rooms={rooms} canEdit={canEdit}
            onEdit={()=>setEditId(sec.id)}
            onRemove={()=>{setSections(p=>p.filter(x=>x.id!==sec.id));pushToast("Removed.");}}
            onSave={saveEdit} isEditing={editId===sec.id}/>
        ))}
      </div>
      {showAdd&&(
        <div className="modal-overlay" onClick={e=>e.target===e.currentTarget&&setShowAdd(false)}>
          <div className="modal fade-in">
            <div style={{fontFamily:"'Baloo 2',cursive",fontSize:20,color:"#1D4ED8",fontWeight:800,marginBottom:16}}>➕ New Section</div>
            <div style={{display:"flex",flexDirection:"column",gap:12}}>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
                <div><label style={{fontSize:10,color:"#64748B",fontWeight:700,display:"block",marginBottom:4}}>NAME</label><input value={form.name} onChange={e=>setForm(p=>({...p,name:e.target.value}))} placeholder="D"/></div>
                <div><label style={{fontSize:10,color:"#64748B",fontWeight:700,display:"block",marginBottom:4}}>SEMESTER</label><select value={form.semester} onChange={e=>setForm(p=>({...p,semester:e.target.value}))}>{[1,2,3,4,5,6,7,8].map(n=><option key={n}>{n}</option>)}</select></div>
                <div><label style={{fontSize:10,color:"#64748B",fontWeight:700,display:"block",marginBottom:4}}>YEAR</label><input value={form.year} onChange={e=>setForm(p=>({...p,year:e.target.value}))}/></div>
                <div><label style={{fontSize:10,color:"#64748B",fontWeight:700,display:"block",marginBottom:4}}>STRENGTH</label><input type="number" value={form.strength} onChange={e=>setForm(p=>({...p,strength:e.target.value}))}/></div>
                <div><label style={{fontSize:10,color:"#64748B",fontWeight:700,display:"block",marginBottom:4}}>DEPT</label>
                  <select value={form.dept} onChange={e=>setForm(p=>({...p,dept:e.target.value}))}>
                    {(depts.length?depts:INIT_DEPTS).map(d=><option key={d.id} value={d.code}>{d.code} — {d.name}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label style={{fontSize:10,color:"#64748B",fontWeight:700,display:"block",marginBottom:8}}>TEACHING STAFF (incl. Coordinators)</label>
                <div style={{display:"flex",flexWrap:"wrap",gap:8}}>
                  {staff.map(f=>(
                    <button key={f.id} onClick={()=>toggleF(f.id)} style={{padding:"6px 12px",borderRadius:10,border:`2px solid ${fIds.includes(f.id)?"#3B82F6":"#BFDBFE"}`,background:fIds.includes(f.id)?"#DBEAFE":"white",cursor:"pointer",fontFamily:"'Quicksand',sans-serif",fontWeight:700,fontSize:12,color:fIds.includes(f.id)?"#1D4ED8":"#64748B",boxShadow:fIds.includes(f.id)?"2px 2px 0 #93C5FD":"none"}}>
                      {f.avatar} {f.name}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label style={{fontSize:10,color:"#64748B",fontWeight:700,display:"block",marginBottom:8}}>🏛 DESIGNATED ROOMS (optional)</label>
                <div style={{display:"flex",flexWrap:"wrap",gap:8}}>
                  {rooms.map(r=>(
                    <button key={r.id} onClick={()=>setAddRIds(p=>p.includes(r.id)?p.filter(x=>x!==r.id):[...p,r.id])}
                      style={{padding:"5px 12px",borderRadius:10,border:`2px solid ${addRIds.includes(r.id)?"#10B981":"#BFDBFE"}`,background:addRIds.includes(r.id)?"#D1FAE5":"white",cursor:"pointer",fontFamily:"'Quicksand',sans-serif",fontWeight:700,fontSize:12,color:addRIds.includes(r.id)?"#065F46":"#64748B",boxShadow:addRIds.includes(r.id)?"2px 2px 0 #6EE7B7":"none"}}>
                      {r.type==="Lab"?"🔬":"🏛"} {r.code}
                    </button>
                  ))}
                </div>
              </div>
              <div style={{display:"flex",gap:10,marginTop:8}}>
                <button className="btn btn-primary" style={{flex:1}} onClick={add}>Add Section</button>
                <button className="btn btn-ghost" onClick={()=>setShowAdd(false)}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SectionCard({sec,staff,rooms,canEdit,onEdit,onRemove,onSave,isEditing}){
  const [form,setForm]=useState({...sec});
  const [fIds,setFIds]=useState([...(sec.faculty_ids||[])]);
  const [rIds,setRIds]=useState([...(sec.room_ids||[])]);
  const toggleF=id=>setFIds(p=>p.includes(id)?p.filter(x=>x!==id):[...p,id]);
  const assigned=staff.filter(f=>sec.faculty_ids.includes(f.id));
  return(
    <div className="card">
      {isEditing?(
        <div>
          <div style={{fontFamily:"'Baloo 2',cursive",fontSize:17,color:"#1D4ED8",fontWeight:800,marginBottom:12}}>✏️ Editing Section {sec.name}</div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:10,marginBottom:12}}>
            <div><label style={{fontSize:10,color:"#64748B",fontWeight:700,display:"block",marginBottom:4}}>NAME</label><input value={form.name} onChange={e=>setForm(p=>({...p,name:e.target.value}))}/></div>
            <div><label style={{fontSize:10,color:"#64748B",fontWeight:700,display:"block",marginBottom:4}}>SEM</label><select value={form.semester} onChange={e=>setForm(p=>({...p,semester:+e.target.value}))}>{[1,2,3,4,5,6,7,8].map(n=><option key={n}>{n}</option>)}</select></div>
            <div><label style={{fontSize:10,color:"#64748B",fontWeight:700,display:"block",marginBottom:4}}>YEAR</label><input value={form.year} onChange={e=>setForm(p=>({...p,year:e.target.value}))}/></div>
            <div><label style={{fontSize:10,color:"#64748B",fontWeight:700,display:"block",marginBottom:4}}>STRENGTH</label><input type="number" value={form.strength} onChange={e=>setForm(p=>({...p,strength:+e.target.value}))}/></div>
          </div>
          <div style={{marginBottom:12}}>
            <label style={{fontSize:10,color:"#64748B",fontWeight:700,display:"block",marginBottom:8}}>FACULTY / COORDINATOR</label>
            <div style={{display:"flex",flexWrap:"wrap",gap:8}}>
              {staff.map(f=>(
                <button key={f.id} onClick={()=>toggleF(f.id)} style={{padding:"6px 12px",borderRadius:10,border:`2px solid ${fIds.includes(f.id)?"#3B82F6":"#BFDBFE"}`,background:fIds.includes(f.id)?"#DBEAFE":"white",cursor:"pointer",fontFamily:"'Quicksand',sans-serif",fontWeight:700,fontSize:12,color:fIds.includes(f.id)?"#1D4ED8":"#64748B",boxShadow:fIds.includes(f.id)?"2px 2px 0 #93C5FD":"none"}}>
                  {f.avatar} {f.name}
                </button>
              ))}
            </div>
          </div>
          <div style={{marginBottom:12}}>
            <label style={{fontSize:10,color:"#64748B",fontWeight:700,display:"block",marginBottom:8}}>🏛 DESIGNATED ROOMS (optional — generator will prefer these)</label>
            <div style={{display:"flex",flexWrap:"wrap",gap:8}}>
              {rooms.map(r=>(
                <button key={r.id} onClick={()=>setRIds(p=>p.includes(r.id)?p.filter(x=>x!==r.id):[...p,r.id])}
                  style={{padding:"5px 12px",borderRadius:10,border:`2px solid ${rIds.includes(r.id)?"#10B981":"#BFDBFE"}`,background:rIds.includes(r.id)?"#D1FAE5":"white",cursor:"pointer",fontFamily:"'Quicksand',sans-serif",fontWeight:700,fontSize:12,color:rIds.includes(r.id)?"#065F46":"#64748B",boxShadow:rIds.includes(r.id)?"2px 2px 0 #6EE7B7":"none"}}>
                  {r.type==="Lab"?"🔬":"🏛"} {r.code}
                </button>
              ))}
            </div>
          </div>
          <div style={{display:"flex",gap:10}}>
            <button className="btn btn-success btn-sm" onClick={()=>onSave(sec.id,{...form,faculty_ids:fIds,room_ids:rIds})}>💾 Save</button>
            <button className="btn btn-ghost btn-sm" onClick={()=>{}}>Cancel</button>
          </div>
        </div>
      ):(
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
          <div style={{flex:1}}>
            <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:10}}>
              <div style={{width:52,height:52,borderRadius:15,background:"linear-gradient(135deg,#1D4ED8,#0EA5E9)",display:"flex",alignItems:"center",justifyContent:"center",fontFamily:"'Baloo 2',cursive",fontSize:24,color:"white",fontWeight:800,boxShadow:"3px 3px 0 #1E40AF"}}>{sec.name}</div>
              <div>
                <div style={{fontFamily:"'Baloo 2',cursive",fontSize:18,color:"#1E3A5F",fontWeight:800}}>Section {sec.name}</div>
                <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                  <span className="badge badge-info">Sem {sec.semester}</span>
                  <span className="badge badge-warning">{sec.year}</span>
                  <span className="badge badge-success">{sec.strength} students</span>
                </div>
              </div>
            </div>
            <div style={{fontSize:11,color:"#94A3B8",fontWeight:700,marginBottom:6}}>ASSIGNED STAFF</div>
            <div style={{display:"flex",gap:8,flexWrap:"wrap",marginBottom:8}}>
              {assigned.map(f=><span key={f.id} style={{background:"#EFF6FF",border:"2px solid #BFDBFE",borderRadius:10,padding:"4px 10px",fontSize:12,fontWeight:700,color:"#3B82F6",boxShadow:"2px 2px 0 #BFDBFE"}}>{f.avatar} {f.name}</span>)}
              {assigned.length===0&&<span style={{color:"#94A3B8",fontSize:12}}>No staff assigned</span>}
            </div>
            {(sec.room_ids||[]).length>0&&(
              <div>
                <div style={{fontSize:11,color:"#94A3B8",fontWeight:700,marginBottom:5}}>DESIGNATED ROOMS</div>
                <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                  {(sec.room_ids||[]).map(rid=>{const r=rooms?.find(x=>x.id===rid);return r?<span key={rid} style={{background:"#ECFDF5",border:"2px solid #6EE7B7",borderRadius:10,padding:"3px 10px",fontSize:11,fontWeight:700,color:"#065F46"}}>{r.type==="Lab"?"🔬":"🏛"} {r.code}</span>:null;})}
                </div>
              </div>
            )}
          </div>
          {canEdit&&<div style={{display:"flex",gap:8}}>
            <button className="btn btn-warn btn-sm" onClick={onEdit}>✏️</button>
            <button className="btn btn-danger btn-sm" onClick={onRemove}>🗑</button>
          </div>}
        </div>
      )}
    </div>
  );
}

// ── SubjectFormPanel: stable component defined OUTSIDE SubjectsPage ──────────
// Being outside prevents remount on every keystroke (fixes single-char-at-a-time bug)
function SubjectFormPanel({title,onSubmit,submitLabel,form,setForm,teachers,labStaff,allSections,editId,onCancel}){
  // Local refs to hold in-progress text without triggering parent re-render on every keystroke
  const codeRef  = React.useRef(form.code);
  const nameRef  = React.useRef(form.name);

  // Sync refs when form changes from outside (e.g. startEdit populates values)
  React.useEffect(()=>{ codeRef.current=form.code; nameRef.current=form.name; },[form.code,form.name]);

  return(
    <div className="card" style={{height:"fit-content"}}>
      <div style={{fontFamily:"'Baloo 2',cursive",fontSize:18,color:"#1D4ED8",fontWeight:800,marginBottom:14}}>{title}</div>
      <div style={{display:"flex",flexDirection:"column",gap:10}}>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
          {/* CODE — uncontrolled input with defaultValue; flushes to form.code on blur */}
          <div>
            <label style={{fontSize:10,color:"#64748B",fontWeight:700,display:"block",marginBottom:4}}>CODE *</label>
            <input
              key={"code-"+editId}
              defaultValue={form.code}
              onChange={e=>{codeRef.current=e.target.value;}}
              onBlur={e=>setForm(p=>({...p,code:e.target.value}))}
              placeholder="CS409"
            />
          </div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:6}}>
            <div><label style={{fontSize:10,color:"#64748B",fontWeight:700,display:"block",marginBottom:4}}>CREDITS</label>
              <select value={form.credits} onChange={e=>setForm(p=>({...p,credits:e.target.value}))}>{[2,3,4].map(c=><option key={c}>{c}</option>)}</select>
            </div>
            <div><label style={{fontSize:10,color:"#64748B",fontWeight:700,display:"block",marginBottom:4}}>TYPE</label>
              <select value={form.type} onChange={e=>setForm(p=>({...p,type:e.target.value}))}><option>Theory</option><option>Lab</option></select>
            </div>
          </div>
        </div>
        {/* NAME — uncontrolled; flushes on blur */}
        <div>
          <label style={{fontSize:10,color:"#64748B",fontWeight:700,display:"block",marginBottom:4}}>NAME *</label>
          <input
            key={"name-"+editId}
            defaultValue={form.name}
            onChange={e=>{nameRef.current=e.target.value;}}
            onBlur={e=>setForm(p=>({...p,name:e.target.value}))}
            placeholder="Artificial Intelligence"
          />
        </div>
        <div><label style={{fontSize:10,color:"#64748B",fontWeight:700,display:"block",marginBottom:6}}>SEMESTERS *</label>
          <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
            {[1,2,3,4,5,6,7,8].map(sem=>(
              <button key={sem} type="button"
                onClick={()=>setForm(p=>{const cur=p.semesters||[];return {...p,semesters:cur.includes(sem)?cur.filter(x=>x!==sem):[...cur,sem]};})}
                style={{padding:"5px 10px",borderRadius:9,border:`2px solid ${(form.semesters||[]).includes(sem)?"#3B82F6":"#BFDBFE"}`,background:(form.semesters||[]).includes(sem)?"#DBEAFE":"white",color:(form.semesters||[]).includes(sem)?"#1D4ED8":"#64748B",fontWeight:800,cursor:"pointer"}}>
                Sem {sem}
              </button>
            ))}
          </div>
        </div>
        <div><label style={{fontSize:10,color:"#64748B",fontWeight:700,display:"block",marginBottom:4}}>PRIMARY FACULTY *</label>
          <select value={form.faculty_id} onChange={e=>setForm(p=>({...p,faculty_id:e.target.value}))}>
            <option value="">-- Select primary faculty --</option>
            {teachers.map(f=><option key={f.id} value={f.id}>{f.avatar} {f.name} ({f.role})</option>)}
          </select>
        </div>
        <div><label style={{fontSize:10,color:"#64748B",fontWeight:700,display:"block",marginBottom:4}}>CO-FACULTY 1 (optional)</label>
          <select value={form.co_faculty_id} onChange={e=>setForm(p=>({...p,co_faculty_id:e.target.value}))}>
            <option value="">-- None --</option>
            {teachers.filter(f=>f.id!==+form.faculty_id).map(f=><option key={f.id} value={f.id}>{f.avatar} {f.name}</option>)}
          </select>
        </div>
        <div><label style={{fontSize:10,color:"#64748B",fontWeight:700,display:"block",marginBottom:4}}>CO-FACULTY 2 (optional)</label>
          <select value={form.co_faculty2_id} onChange={e=>setForm(p=>({...p,co_faculty2_id:e.target.value}))}>
            <option value="">-- None --</option>
            {teachers.filter(f=>f.id!==+form.faculty_id&&f.id!==+form.co_faculty_id).map(f=><option key={f.id} value={f.id}>{f.avatar} {f.name}</option>)}
          </select>
        </div>
        {form.type==="Lab"&&(
          <div style={{background:"#FFF7ED",border:"2px solid #FED7AA",borderRadius:12,padding:"10px 14px"}}>
            <label style={{fontSize:10,color:"#92400E",fontWeight:800,display:"block",marginBottom:6}}>LAB INSTRUCTOR * (mandatory for Lab)</label>
            <select value={form.lab_instructor_id} onChange={e=>setForm(p=>({...p,lab_instructor_id:e.target.value}))}>
              <option value="">-- Select lab instructor --</option>
              {labStaff.map(l=><option key={l.id} value={l.id}>{l.avatar} {l.name}</option>)}
            </select>
            {!form.lab_instructor_id&&<div style={{fontSize:11,color:"#DC2626",fontWeight:700,marginTop:6}}>⚠ Lab Instructor is mandatory</div>}
          </div>
        )}
        {/* Elective toggle */}
        <div style={{background:"#F0FDF4",border:"2px solid #86EFAC",borderRadius:12,padding:"10px 14px"}}>
          <label style={{display:"flex",alignItems:"center",gap:10,cursor:"pointer",fontWeight:800,fontSize:13,color:"#065F46"}}>
            <input type="checkbox" checked={form.isElective||false}
              onChange={e=>setForm(p=>({...p,isElective:e.target.checked,combinedSections:e.target.checked?p.combinedSections:[]}))}
              style={{width:"auto",accentColor:"#10B981"}}/>
            ⚡ Mark as Elective Subject
          </label>
          {form.isElective&&(
            <div style={{marginTop:10}}>
              <div style={{fontSize:10,color:"#065F46",fontWeight:700,marginBottom:6,textTransform:"uppercase"}}>Combined Sections (can share same class slot)</div>
              <div style={{fontSize:11,color:"#64748B",marginBottom:8,fontWeight:600}}>Select sections where this elective runs as a combined (shared) class — same faculty handles all selected sections simultaneously.</div>
              <div style={{display:"flex",flexWrap:"wrap",gap:6}}>
                {allSections.map(sec=>(
                  <button key={sec.id} type="button"
                    onClick={()=>setForm(p=>{const cur=p.combinedSections||[];return{...p,combinedSections:cur.includes(sec.id)?cur.filter(x=>x!==sec.id):[...cur,sec.id]};})}
                    style={{padding:"5px 11px",borderRadius:10,border:`2px solid ${(form.combinedSections||[]).includes(sec.id)?"#10B981":"#86EFAC"}`,background:(form.combinedSections||[]).includes(sec.id)?"#DCFCE7":"white",color:(form.combinedSections||[]).includes(sec.id)?"#065F46":"#94A3B8",fontWeight:800,cursor:"pointer",fontSize:12}}>
                    Sec {sec.name} · Sem {sec.semester}
                  </button>
                ))}
              </div>
              {(form.combinedSections||[]).length>1&&(
                <div style={{marginTop:8,background:"#DCFCE7",border:"1.5px solid #86EFAC",borderRadius:9,padding:"6px 10px",fontSize:11,color:"#065F46",fontWeight:700}}>
                  ✅ Combined class: {(form.combinedSections||[]).length} sections will share the same time slot
                </div>
              )}
            </div>
          )}
        </div>
        <div style={{display:"flex",gap:8,marginTop:4}}>
          <button className="btn btn-primary" style={{flex:1}} onClick={()=>{
            // Flush any pending ref values before submitting
            setForm(p=>({...p,code:codeRef.current,name:nameRef.current}));
            // Small delay to allow state update before validation
            setTimeout(onSubmit,0);
          }}>{submitLabel}</button>
          {editId&&<button className="btn btn-ghost" onClick={onCancel}>Cancel</button>}
        </div>
      </div>
    </div>
  );
}

function SubjectsPage({subjects,setSubjects,users,sections,user,addAudit,pushToast}){
  const isHOD      = user.role==="HOD";
  const canView    = user.role==="HOD"||user.role==="Coordinator";
  const [editId,setEditId] = useState(null);
  const [form,setForm]     = useState({code:"",name:"",credits:3,type:"Theory",semesters:[7],faculty_id:"",co_faculty_id:"",co_faculty2_id:"",lab_instructor_id:"",isElective:false,combinedSections:[]});
  const teachers   = users.filter(u=>["HOD","Faculty","Coordinator"].includes(u.role));
  const labStaff   = users.filter(u=>u.role==="LabInstructor");
  const allSections = sections||[];

  const validate=()=>{
    if(!form.code||!form.name)          return pushToast("Subject code & name are required","error");
    if(!form.faculty_id)                return pushToast("Primary faculty is required","error");
    if(form.type==="Lab"&&!form.lab_instructor_id) return pushToast("Lab Instructor is mandatory for Lab subjects","error");
    return true;
  };
  const add=()=>{
    if(validate()!==true)return;
    setSubjects(p=>[...p,{...form,id:Date.now(),credits:+form.credits,semesters:(form.semesters||[]).map(Number),faculty_id:+form.faculty_id,co_faculty_id:+form.co_faculty_id||null,co_faculty2_id:+form.co_faculty2_id||null,lab_instructor_id:+form.lab_instructor_id||null,isElective:form.isElective,combinedSections:(form.combinedSections||[]).map(Number)}]);
    addAudit(`Subject added: ${form.code}`,"success");
    pushToast(`${form.code} added!`);
    setForm({code:"",name:"",credits:3,type:"Theory",semesters:[7],faculty_id:"",co_faculty_id:"",co_faculty2_id:"",lab_instructor_id:"",isElective:false,combinedSections:[]});
  };
  const startEdit=(s)=>{setEditId(s.id);setForm({code:s.code,name:s.name,credits:s.credits,type:s.type,semesters:getSubjectSemesters(s).length?getSubjectSemesters(s):[7],faculty_id:s.faculty_id||"",co_faculty_id:s.co_faculty_id||"",co_faculty2_id:s.co_faculty2_id||"",lab_instructor_id:s.lab_instructor_id||"",isElective:s.isElective||false,combinedSections:s.combinedSections||[]});};
  const saveEdit=()=>{
    if(validate()!==true)return;
    setSubjects(p=>p.map(s=>s.id===editId?{...s,...form,credits:+form.credits,semesters:(form.semesters||[]).map(Number),faculty_id:+form.faculty_id,co_faculty_id:+form.co_faculty_id||null,co_faculty2_id:+form.co_faculty2_id||null,lab_instructor_id:+form.lab_instructor_id||null,isElective:form.isElective,combinedSections:(form.combinedSections||[]).map(Number)}:s));
    addAudit(`Subject edited: ${form.code}`,"action");
    pushToast("Subject updated!");
    setEditId(null);
  };
  const remove=(id)=>{
    const s=subjects.find(x=>x.id===id);
    setSubjects(p=>p.filter(x=>x.id!==id));
    addAudit(`Subject removed: ${s.code}`);
    pushToast("Removed.");
  };

  // FormPanel is defined as SubjectFormPanel above SubjectsPage to avoid re-mount on every render

  return(
    <div>
      {!canView&&<div className="card" style={{textAlign:"center",padding:"40px 0",color:"#94A3B8",fontWeight:700}}>📚 Subject Registry — View Only</div>}
      <div style={{display:"grid",gridTemplateColumns:isHOD?"1fr 380px":"1fr",gap:20}}>
        <div className="card">
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}>
            <div style={{fontFamily:"'Baloo 2',cursive",fontSize:20,color:"#1D4ED8",fontWeight:800}}>📚 Subject Registry ({subjects.length})</div>
            {!isHOD&&<span className="badge badge-warning">HOD-only edit access</span>}
          </div>
          <div style={{display:"flex",flexDirection:"column",gap:10}}>
            {subjects.map((s,i)=>{
              const pFac   = users.find(u=>u.id===s.faculty_id);
              const coFac  = users.find(u=>u.id===s.co_faculty_id);
              const coFac2 = users.find(u=>u.id===s.co_faculty2_id);
              const labIns = users.find(u=>u.id===s.lab_instructor_id);
              const isEditing = editId===s.id;
              return(
                <div key={s.id} style={{background:isEditing?"#EFF6FF":"#F8FBFF",border:`2px solid ${isEditing?"#93C5FD":"#E2E8F0"}`,borderRadius:16,padding:"14px 16px",boxShadow:isEditing?"3px 3px 0 #BFDBFE":"none"}}>
                  <div style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",gap:12}}>
                    <div style={{display:"flex",alignItems:"center",gap:10,flex:1}}>
                      <div style={{width:8,height:44,borderRadius:4,background:sCol(s.code),flexShrink:0}}/>
                      <div style={{flex:1}}>
                        <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:4}}>
                          <span style={{fontWeight:900,fontSize:15,color:sCol(s.code)}}>{s.code}</span>
                          <span style={{fontWeight:700,fontSize:14,color:"#1E3A5F"}}>{s.name}</span>
                          <span className={`badge ${s.type==="Lab"?"badge-warning":"badge-coord"}`}>{s.type}</span>
                          <span className="badge badge-info">{s.credits} cr</span>
                          <span className="badge badge-success">Sem {getSubjectSemesters(s).join(", ")||"All"}</span>
                          {s.isElective&&<span className="badge" style={{background:"#DCFCE7",color:"#065F46",border:"1.5px solid #86EFAC"}}>⚡ Elective</span>}
                          {s.isElective&&(s.combinedSections||[]).length>1&&<span className="badge badge-success" style={{fontSize:9}}>🔗 Combined: {(s.combinedSections||[]).length} secs</span>}
                        </div>
                        <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                          {pFac&&<span style={{fontSize:11,fontWeight:700,color:pFac.role==="HOD"?"#1D4ED8":"#1D4ED8",background:pFac.role==="HOD"?"#DBEAFE":"#DBEAFE",borderRadius:8,padding:"2px 8px",border:"1.5px solid #BFDBFE"}}>{pFac.role==="HOD"?"👩‍💼":"👨‍🏫"} {pFac.name}{pFac.role==="HOD"&&<span style={{marginLeft:4,fontSize:9,background:"#1D4ED8",color:"white",borderRadius:4,padding:"1px 5px"}}>HOD</span>}</span>}
                          {coFac&&<span style={{fontSize:11,fontWeight:700,color:"#6366F1",background:"#EDE9FE",borderRadius:8,padding:"2px 8px",border:"1.5px solid #C4B5FD"}}>🤝 {coFac.name}{coFac.role==="HOD"&&<span style={{marginLeft:4,fontSize:9,background:"#4338CA",color:"white",borderRadius:4,padding:"1px 5px"}}>HOD</span>}</span>}
                          {coFac2&&<span style={{fontSize:11,fontWeight:700,color:"#6366F1",background:"#EDE9FE",borderRadius:8,padding:"2px 8px",border:"1.5px solid #C4B5FD"}}>🤝 {coFac2.name}{coFac2.role==="HOD"&&<span style={{marginLeft:4,fontSize:9,background:"#4338CA",color:"white",borderRadius:4,padding:"1px 5px"}}>HOD</span>}</span>}
                          {labIns&&<span style={{fontSize:11,fontWeight:700,color:"#5B21B6",background:"#EDE9FE",borderRadius:8,padding:"2px 8px",border:"1.5px solid #C4B5FD"}}>🔬 {labIns.name}</span>}
                        </div>
                      </div>
                    </div>
                    {isHOD&&(
                      <div style={{display:"flex",gap:6,flexShrink:0}}>
                        <button className="btn btn-warn btn-sm" onClick={()=>startEdit(s)}>✏️</button>
                        <button className="btn btn-danger btn-sm" onClick={()=>remove(s.id)}>🗑</button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        {isHOD&&(
          editId
            ? <SubjectFormPanel key={"edit-"+editId} title="✏️ Edit Subject" onSubmit={saveEdit} submitLabel="💾 Save Changes" form={form} setForm={setForm} teachers={teachers} labStaff={labStaff} allSections={allSections} editId={editId} onCancel={()=>setEditId(null)}/>
            : <SubjectFormPanel key="add-new" title="➕ Add Subject" onSubmit={add} submitLabel="Add Subject 📚" form={form} setForm={setForm} teachers={teachers} labStaff={labStaff} allSections={allSections} editId={null} onCancel={()=>{}}/>
        )}
      </div>
    </div>
  );
}
function RoomsPage({rooms,setRooms,user,addAudit,pushToast}){
  const [editId,setEditId]=useState(null);
  const [form,setForm]=useState({code:"",capacity:60,type:"Lecture",floor:"1st",facilities:""});
  const add=()=>{if(!form.code)return pushToast("Enter code","error");setRooms(p=>[...p,{...form,id:Date.now(),capacity:+form.capacity}]);addAudit(`Room added: ${form.code}`);pushToast(`${form.code} added!`);setForm({code:"",capacity:60,type:"Lecture",floor:"1st",facilities:""});};
  const save=(id)=>{setRooms(p=>p.map(r=>r.id===id?{...r,...form,capacity:+form.capacity}:r));addAudit("Room edited");pushToast("Updated!");setEditId(null);};
  const remove=(id)=>{const r=rooms.find(x=>x.id===id);setRooms(p=>p.filter(x=>x.id!==id));addAudit(`Room removed: ${r.code}`);pushToast("Removed.");};
  const startEdit=(r)=>{setEditId(r.id);setForm({code:r.code,capacity:r.capacity,type:r.type,floor:r.floor,facilities:r.facilities});};
  return(
    <div style={{display:"grid",gridTemplateColumns:"1fr 310px",gap:20}}>
      <div className="card">
        <div style={{fontFamily:"'Baloo 2',cursive",fontSize:20,color:"#1D4ED8",fontWeight:800,marginBottom:16}}>🏛 Room Resources ({rooms.length})</div>
        <table>
          <thead><tr><th>#</th><th>Code</th><th>Type</th><th>Floor</th><th>Cap</th><th>Facilities</th><th></th></tr></thead>
          <tbody>
            {rooms.map((r,i)=>(
              <tr key={r.id}>
                {editId===r.id?(
                  <>
                    <td>{i+1}</td>
                    <td><input value={form.code} onChange={e=>setForm(p=>({...p,code:e.target.value}))} style={{padding:"4px 8px",fontSize:12}}/></td>
                    <td><select value={form.type} onChange={e=>setForm(p=>({...p,type:e.target.value}))} style={{padding:"4px",fontSize:12}}><option>Lecture</option><option>Lab</option></select></td>
                    <td><input value={form.floor} onChange={e=>setForm(p=>({...p,floor:e.target.value}))} style={{padding:"4px 8px",fontSize:12}}/></td>
                    <td><input type="number" value={form.capacity} onChange={e=>setForm(p=>({...p,capacity:e.target.value}))} style={{padding:"4px 8px",fontSize:12}}/></td>
                    <td><input value={form.facilities} onChange={e=>setForm(p=>({...p,facilities:e.target.value}))} style={{padding:"4px 8px",fontSize:12}}/></td>
                    <td style={{display:"flex",gap:4}}><button className="btn btn-success btn-sm" onClick={()=>save(r.id)}>💾</button><button className="btn btn-ghost btn-sm" onClick={()=>setEditId(null)}>✕</button></td>
                  </>
                ):(
                  <>
                    <td style={{color:"#CBD5E1"}}>{i+1}</td>
                    <td style={{fontWeight:900,color:"#0EA5E9"}}>{r.code}</td>
                    <td><span className={`badge ${r.type==="Lab"?"badge-warning":"badge-info"}`}>{r.type}</span></td>
                    <td style={{fontSize:12}}>{r.floor}</td>
                    <td>{r.capacity}</td>
                    <td style={{fontSize:11,color:"#94A3B8"}}>{r.facilities}</td>
                    <td style={{display:"flex",gap:6}}><button className="btn btn-warn btn-sm" onClick={()=>startEdit(r)}>✏️</button><button className="btn btn-danger btn-sm" onClick={()=>remove(r.id)}>🗑</button></td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="card" style={{height:"fit-content"}}>
        <div style={{fontFamily:"'Baloo 2',cursive",fontSize:18,color:"#1D4ED8",fontWeight:800,marginBottom:14}}>➕ Add Room</div>
        <div style={{display:"flex",flexDirection:"column",gap:10}}>
          <div><label style={{fontSize:10,color:"#64748B",fontWeight:700,display:"block",marginBottom:4}}>CODE</label><input value={form.code} onChange={e=>setForm(p=>({...p,code:e.target.value}))} placeholder="LH-104"/></div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
            <div><label style={{fontSize:10,color:"#64748B",fontWeight:700,display:"block",marginBottom:4}}>TYPE</label><select value={form.type} onChange={e=>setForm(p=>({...p,type:e.target.value}))}><option>Lecture</option><option>Lab</option></select></div>
            <div><label style={{fontSize:10,color:"#64748B",fontWeight:700,display:"block",marginBottom:4}}>FLOOR</label><input value={form.floor} onChange={e=>setForm(p=>({...p,floor:e.target.value}))} placeholder="2nd"/></div>
          </div>
          <div><label style={{fontSize:10,color:"#64748B",fontWeight:700,display:"block",marginBottom:4}}>CAPACITY</label><input type="number" value={form.capacity} onChange={e=>setForm(p=>({...p,capacity:e.target.value}))}/></div>
          <div><label style={{fontSize:10,color:"#64748B",fontWeight:700,display:"block",marginBottom:4}}>FACILITIES</label><input value={form.facilities} onChange={e=>setForm(p=>({...p,facilities:e.target.value}))} placeholder="Projector, AC"/></div>
          <button className="btn btn-primary" onClick={add} style={{marginTop:4}}>Add Room 🏛</button>
        </div>
      </div>
    </div>
  );
}

function FacultyMgmtPage({users,setUsers,user,depts=[],addAudit,pushToast}){
  const [form,setForm]=useState({name:"",username:"",password:"",role:"Faculty",dept:depts[0]?.code||"CSE",avatar:"👨‍🏫"});
  const AVATARS=["👨‍🏫","👩‍🏫","🧑‍🏫","👨‍💻","👩‍💻","🔬","🧪","👨‍🔬","👩‍🔬"];
  const faculty=users.filter(u=>["Faculty","LabInstructor"].includes(u.role));
  const add=()=>{
    if(!form.name||!form.username||!form.password)return pushToast("Fill all fields","error");
    if(users.find(u=>u.username===form.username))return pushToast("Email exists","error");
    setUsers(p=>[...p,{...form,id:Date.now(),mustChangePass:true}]);
    addAudit(`Faculty added: ${form.name}`);
    pushToast(`${form.name} added! Must change password on first login.`);
    setForm({name:"",username:"",password:"",role:"Faculty",dept:"CSE",avatar:"👨‍🏫"});
  };
  const remove=(id)=>{const u=users.find(x=>x.id===id);setUsers(p=>p.filter(x=>x.id!==id));addAudit(`Faculty removed: ${u.name}`);pushToast(`${u.name} removed.`);};
  return(
    <div style={{display:"grid",gridTemplateColumns:"1fr 360px",gap:20}}>
      <div className="card">
        <div style={{fontFamily:"'Baloo 2',cursive",fontSize:20,color:"#1D4ED8",fontWeight:800,marginBottom:16}}>👨‍🏫 Faculty Directory ({faculty.length})</div>
        <div style={{display:"flex",flexDirection:"column",gap:11}}>
          {faculty.map(f=>(
            <div key={f.id} style={{display:"flex",alignItems:"center",justifyContent:"space-between",background:"#F8FBFF",borderRadius:16,padding:"13px 17px",border:"2px solid #BFDBFE",boxShadow:"3px 3px 0 #DBEAFE"}}>
              <div style={{display:"flex",alignItems:"center",gap:13}}>
                <div style={{width:50,height:50,borderRadius:14,background:"linear-gradient(135deg,#3B82F6,#0EA5E9)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:26,boxShadow:"3px 3px 0 #1D4ED8"}}>{f.avatar}</div>
                <div>
                  <div style={{fontWeight:800,fontSize:15,color:"#1E3A5F"}}>{f.name}</div>
                  <div style={{fontSize:12,color:"#94A3B8"}}>{f.username}</div>
                  <div style={{display:"flex",gap:6,marginTop:4}}>
                    <span className={`badge ${f.role==="LabInstructor"?"badge-lab":"badge-faculty"}`}>{f.role}</span>
                    {f.mustChangePass&&<span className="badge badge-warning">🔐 Temp</span>}
                  </div>
                </div>
              </div>
              <button className="btn btn-danger btn-sm" onClick={()=>remove(f.id)}>🗑</button>
            </div>
          ))}
        </div>
      </div>
      <div className="card" style={{height:"fit-content"}}>
        <div style={{fontFamily:"'Baloo 2',cursive",fontSize:18,color:"#1D4ED8",fontWeight:800,marginBottom:14}}>➕ Add Faculty</div>
        <div style={{display:"flex",flexDirection:"column",gap:10}}>
          <div><label style={{fontSize:10,color:"#64748B",fontWeight:700,display:"block",marginBottom:6}}>AVATAR</label>
            <div style={{display:"flex",flexWrap:"wrap",gap:6}}>
              {AVATARS.map(a=>(
                <button key={a} onClick={()=>setForm(p=>({...p,avatar:a}))} style={{fontSize:22,background:form.avatar===a?"#DBEAFE":"#F8FBFF",border:`2px solid ${form.avatar===a?"#3B82F6":"#BFDBFE"}`,borderRadius:10,padding:"4px 8px",cursor:"pointer",boxShadow:form.avatar===a?"2px 2px 0 #93C5FD":"none"}}>{a}</button>
              ))}
            </div>
          </div>
          <div><label style={{fontSize:10,color:"#64748B",fontWeight:700,display:"block",marginBottom:4}}>FULL NAME</label><input value={form.name} onChange={e=>setForm(p=>({...p,name:e.target.value}))} placeholder="Dr. Jane Doe"/></div>
          <div><label style={{fontSize:10,color:"#64748B",fontWeight:700,display:"block",marginBottom:4}}>EMAIL</label><input value={form.username} onChange={e=>setForm(p=>({...p,username:e.target.value}))} placeholder="jane@cse.edu"/></div>
          <div><label style={{fontSize:10,color:"#64748B",fontWeight:700,display:"block",marginBottom:4}}>TEMP PASSWORD</label><input type="password" value={form.password} onChange={e=>setForm(p=>({...p,password:e.target.value}))}/></div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
            <div><label style={{fontSize:10,color:"#64748B",fontWeight:700,display:"block",marginBottom:4}}>ROLE</label>
              <select value={form.role} onChange={e=>setForm(p=>({...p,role:e.target.value}))}><option value="Faculty">Faculty</option><option value="LabInstructor">Lab Instructor</option></select>
            </div>
            <div><label style={{fontSize:10,color:"#64748B",fontWeight:700,display:"block",marginBottom:4}}>DEPARTMENT</label>
              <select value={form.dept} onChange={e=>setForm(p=>({...p,dept:e.target.value}))}>
                {(depts.length?depts:INIT_DEPTS).map(d=><option key={d.id} value={d.code}>{d.code}</option>)}
              </select>
            </div>
          </div>
          <div style={{background:"#EFF6FF",border:"2px solid #BFDBFE",borderRadius:12,padding:"10px 14px",fontSize:12,fontWeight:700,color:"#1D4ED8"}}>💡 New faculty must change password on first login.</div>
          <button className="btn btn-primary" onClick={add} style={{marginTop:4}}>Add Faculty 👨‍🏫</button>
        </div>
      </div>
    </div>
  );
}

function UsersPage({users,setUsers,user,depts=[],addAudit,pushToast}){
  const [form,setForm]=useState({name:"",username:"",password:"",role:"Coordinator",dept:depts[0]?.code||"CSE",avatar:"👨‍💻"});
  const add=()=>{
    if(!form.name||!form.username||!form.password)return pushToast("Fill all fields","error");
    if(users.find(u=>u.username===form.username))return pushToast("Email exists","error");
    setUsers(p=>[...p,{...form,id:Date.now(),mustChangePass:true}]);
    addAudit(`Account created: ${form.name}`);pushToast(`${form.name} created!`);
    setForm({name:"",username:"",password:"",role:"Coordinator",dept:"CSE",avatar:"👨‍💻"});
  };
  const changeRole=(id,role)=>{const u=users.find(x=>x.id===id);setUsers(p=>p.map(x=>x.id===id?{...x,role}:x));addAudit(`Role: ${u.name}→${role}`);pushToast(`${u.name} is now ${role}`);};
  const remove=(id)=>{const u=users.find(x=>x.id===id);if(u.role==="HOD")return pushToast("Cannot remove HOD","error");setUsers(p=>p.filter(x=>x.id!==id));addAudit(`Removed: ${u.name}`);pushToast(`${u.name} removed.`);};
  return(
    <div style={{display:"grid",gridTemplateColumns:"1fr 320px",gap:20}}>
      <div className="card">
        <div style={{fontFamily:"'Baloo 2',cursive",fontSize:20,color:"#1D4ED8",fontWeight:800,marginBottom:16}}>👥 All Accounts ({users.length})</div>
        <table>
          <thead><tr><th>#</th><th>User</th><th>Email</th><th>Role</th>{user.role==="HOD"&&<th></th>}</tr></thead>
          <tbody>
            {users.map((u,i)=>(
              <tr key={u.id}>
                <td style={{color:"#CBD5E1"}}>{i+1}</td>
                <td style={{fontWeight:800}}>{u.avatar} {u.name}{u.id===user.id&&<span style={{fontSize:10,color:"#3B82F6",marginLeft:6}}>YOU</span>}</td>
                <td style={{fontSize:12,color:"#94A3B8"}}>{u.username}</td>
                <td>{user.role==="HOD"&&u.id!==user.id?(<select value={u.role} onChange={e=>changeRole(u.id,e.target.value)} style={{width:"auto",padding:"4px 8px",fontSize:12}}><option>HOD</option><option>Coordinator</option><option>Faculty</option><option>LabInstructor</option></select>):(<span className={`badge badge-${u.role==="HOD"?"hod":u.role==="Coordinator"?"coord":u.role==="LabInstructor"?"lab":"faculty"}`}>{u.role}</span>)}</td>
                {user.role==="HOD"&&<td>{u.id!==user.id?<button className="btn btn-danger btn-sm" onClick={()=>remove(u.id)}>🗑</button>:<span style={{fontSize:11,color:"#94A3B8"}}>—</span>}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {user.role==="HOD"&&(
        <div className="card" style={{height:"fit-content"}}>
          <div style={{fontFamily:"'Baloo 2',cursive",fontSize:18,color:"#1D4ED8",fontWeight:800,marginBottom:14}}>➕ Create Account</div>
          <div style={{display:"flex",flexDirection:"column",gap:10}}>
            <div><label style={{fontSize:10,color:"#64748B",fontWeight:700,display:"block",marginBottom:4}}>NAME</label><input value={form.name} onChange={e=>setForm(p=>({...p,name:e.target.value}))} placeholder="Dr. John Doe"/></div>
            <div><label style={{fontSize:10,color:"#64748B",fontWeight:700,display:"block",marginBottom:4}}>EMAIL</label><input value={form.username} onChange={e=>setForm(p=>({...p,username:e.target.value}))} placeholder="john@cse.edu"/></div>
            <div><label style={{fontSize:10,color:"#64748B",fontWeight:700,display:"block",marginBottom:4}}>TEMP PASSWORD</label><input type="password" value={form.password} onChange={e=>setForm(p=>({...p,password:e.target.value}))}/></div>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
              <div><label style={{fontSize:10,color:"#64748B",fontWeight:700,display:"block",marginBottom:4}}>ROLE</label><select value={form.role} onChange={e=>setForm(p=>({...p,role:e.target.value}))}><option>Coordinator</option><option>Faculty</option><option>LabInstructor</option></select></div>
              <div><label style={{fontSize:10,color:"#64748B",fontWeight:700,display:"block",marginBottom:4}}>DEPARTMENT</label>
                <select value={form.dept} onChange={e=>setForm(p=>({...p,dept:e.target.value}))}>
                  {(depts.length?depts:INIT_DEPTS).map(d=><option key={d.id} value={d.code}>{d.code}</option>)}
                </select>
              </div>
            </div>
            <button className="btn btn-primary" onClick={add} style={{marginTop:4}}>Create Account</button>
          </div>
        </div>
      )}
    </div>
  );
}
function ConflictsPage({conflicts=[],conflictAlerts=[],sections=[]}){
  const hasHard=conflictAlerts.length>0;
  const hasSoft=conflicts.length>0;
  return(
    <div>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:18,flexWrap:"wrap",gap:10}}>
        <div>
          <div style={{fontFamily:"'Baloo 2',cursive",fontSize:22,color:"#DC2626",fontWeight:800}}>🚨 Timetable Conflicts</div>
          <div style={{fontSize:12,color:"#94A3B8",fontWeight:700}}>Hard clashes and generation warnings for HoD and Coordinator review.</div>
        </div>
        <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
          <span className="badge badge-danger">{conflictAlerts.length} hard</span>
          <span className="badge badge-warning">{conflicts.length} soft</span>
        </div>
      </div>
      <div className="card" style={{marginBottom:16,borderColor:hasHard?"#FCA5A5":"#6EE7B7",boxShadow:`4px 4px 0 ${hasHard?"#FCA5A5":"#6EE7B7"}`}}>
        <div style={{fontFamily:"'Baloo 2',cursive",fontSize:18,color:hasHard?"#DC2626":"#065F46",fontWeight:800,marginBottom:12}}>Hard Conflicts</div>
        {!hasHard? <div style={{textAlign:"center",padding:"24px",color:"#10B981",fontWeight:800}}>No faculty or room clashes detected.</div> :
          <table><thead><tr><th>Type</th><th>Day</th><th>Slot</th><th>Sections</th><th>Details</th></tr></thead><tbody>{conflictAlerts.map((c,i)=>(
            <tr key={i}><td><span className="badge badge-danger">{c.type}</span></td><td>{c.day}</td><td>{c.slot}</td><td>{c.sec1} / {c.sec2}</td><td style={{color:"#475569"}}>{c.msg}</td></tr>
          ))}</tbody></table>}
      </div>
      <div className="card">
        <div style={{fontFamily:"'Baloo 2',cursive",fontSize:18,color:"#F59E0B",fontWeight:800,marginBottom:12}}>Soft Generation Warnings</div>
        {!hasSoft? <div style={{textAlign:"center",padding:"24px",color:"#94A3B8",fontWeight:700}}>No placement warnings.</div> :
          <table><thead><tr><th>#</th><th>Status</th><th>Message</th></tr></thead><tbody>{conflicts.map((c,i)=>(
            <tr key={i}><td>{i+1}</td><td><span className={`badge badge-${c.resolved?"success":"warning"}`}>{c.resolved?"Resolved":"Open"}</span></td><td>{c.msg}</td></tr>
          ))}</tbody></table>}
      </div>
    </div>
  );
}
function RequestsPage({editReqs,user,onSubmit,onResolve}){
  const [note,setNote]=useState("");
  const canResolve=user.role==="HOD"||user.role==="Coordinator";
  return(
    <div>
      {!canResolve&&(
        <div className="card" style={{marginBottom:18}}>
          <div style={{fontFamily:"'Baloo 2',cursive",fontSize:18,color:"#1D4ED8",fontWeight:800,marginBottom:12}}>📝 Submit Edit Request</div>
          <div style={{display:"flex",gap:10}}>
            <textarea value={note} onChange={e=>setNote(e.target.value)} placeholder="Describe the timetable change needed…" rows={2} style={{resize:"none"}}/>
            <button className="btn btn-primary" style={{whiteSpace:"nowrap"}} onClick={()=>{if(!note.trim())return;onSubmit(note,"","","");setNote("");}}>Send 📬</button>
          </div>
        </div>
      )}
      <div className="card">
        <div style={{fontFamily:"'Baloo 2',cursive",fontSize:18,color:"#1D4ED8",fontWeight:800,marginBottom:14}}>📬 Edit Requests ({editReqs.length})</div>
        {editReqs.length===0?(
          <div style={{textAlign:"center",padding:"40px 0"}}>
            <div style={{fontSize:56}} className="float">📭</div>
            <div style={{fontWeight:700,color:"#94A3B8",marginTop:10}}>No requests yet</div>
          </div>
        ):(
          <table>
            <thead><tr><th>Faculty</th><th>Request</th><th>Time</th><th>Status</th>{canResolve&&<th>Action</th>}</tr></thead>
            <tbody>
              {editReqs.map(r=>(
                <tr key={r.id}>
                  <td style={{fontWeight:800}}>{r.faculty}</td>
                  <td style={{maxWidth:280,color:"#475569"}}>{r.note}</td>
                  <td style={{fontSize:11,color:"#94A3B8"}}>{r.ts}</td>
                  <td><span className={`badge badge-${r.status==="Approved"?"success":r.status==="Rejected"?"danger":"warning"}`}>{r.status}</span></td>
                  {canResolve&&r.status==="Pending"&&(
                    <td><div style={{display:"flex",gap:6}}>
                      <button className="btn btn-success btn-sm" onClick={()=>onResolve(r.id,"Approved")}>✓ Approve</button>
                      <button className="btn btn-danger btn-sm"  onClick={()=>onResolve(r.id,"Rejected")}>✕</button>
                    </div></td>
                  )}
                  {canResolve&&r.status!=="Pending"&&<td/>}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

function LabView({tt,subjects,sections,user,slotConfig}){
  const myLabSubjects=subjects.filter(s=>s.type==="Lab"&&s.lab_instructor_id===user.id);
  const allSessions=getLabInstructorSessions(tt,user.id,sections,subjects,slotConfig);
  const mySections=sections.filter(sec=>allSessions.some(s=>s.sec.id===sec.id));
  const [activeSec,setActiveSec]=useState(mySections[0]?.id||sections[0]?.id);
  const currentSecId=mySections.some(s=>s.id===activeSec)?activeSec:mySections[0]?.id;
  const curDay=getCurrentDay();
  const curSlot=getCurrentSlot(slotConfig||INIT_SLOT_CONFIG);
  const currentLab=allSessions.find(s=>s.day===curDay&&(s.slot===curSlot||s.slot2===curSlot));
  const nextLab=allSessions.find(s=>DAYS.indexOf(s.day)>DAYS.indexOf(curDay)||(s.day===curDay&&slotStartMinutes(s.slot)>slotStartMinutes(curSlot||"00:00-00:00")));
  if(!tt) return(
    <div style={{textAlign:"center",padding:"60px 0"}}>
      <div style={{fontSize:80}} className="float">🔬</div>
      <div style={{fontFamily:"'Baloo 2',cursive",fontSize:24,color:"#6366F1",fontWeight:800}}>No Timetable Yet</div>
      <div style={{color:"#94A3B8",marginTop:8,fontWeight:600}}>Ask HOD or Coordinator to generate first.</div>
    </div>
  );
  return(
    <div>
      <div style={{background:"linear-gradient(135deg,#6366F1,#8B5CF6)",borderRadius:22,padding:"22px 28px",marginBottom:20,boxShadow:"5px 5px 0 #4338CA"}}>
        <div style={{fontFamily:"'Baloo 2',cursive",fontSize:24,color:"white",fontWeight:800}}>🔬 Lab Instructor Dashboard</div>
        <div style={{fontSize:13,fontWeight:700,color:"rgba(255,255,255,.82)",marginTop:4}}>
          {user.avatar} {user.name} · {myLabSubjects.length} lab subject(s) · {allSessions.length} sessions/week
        </div>
        <div style={{display:"flex",gap:10,marginTop:14}}>
          <div style={{background:"rgba(255,255,255,.2)",borderRadius:13,padding:"10px 18px",textAlign:"center",border:"1px solid rgba(255,255,255,.25)"}}>
            <div style={{fontFamily:"'Baloo 2',cursive",fontSize:26,color:"white",fontWeight:800}}>{allSessions.length}</div>
            <div style={{fontSize:11,color:"rgba(255,255,255,.8)",fontWeight:700}}>Lab Sessions/Week</div>
          </div>
          <div style={{background:"rgba(255,255,255,.2)",borderRadius:13,padding:"10px 18px",textAlign:"center",border:"1px solid rgba(255,255,255,.25)"}}>
            <div style={{fontFamily:"'Baloo 2',cursive",fontSize:26,color:"white",fontWeight:800}}>{myLabSubjects.length}</div>
            <div style={{fontSize:11,color:"rgba(255,255,255,.8)",fontWeight:700}}>Lab Subjects</div>
          </div>
          <div style={{background:"rgba(255,255,255,.2)",borderRadius:13,padding:"10px 18px",textAlign:"center",border:"1px solid rgba(255,255,255,.25)"}}>
            <div style={{fontFamily:"'Baloo 2',cursive",fontSize:26,color:"white",fontWeight:800}}>{sections.length}</div>
            <div style={{fontSize:11,color:"rgba(255,255,255,.8)",fontWeight:700}}>Sections</div>
          </div>
        </div>
      </div>

      <div style={{display:"grid",gridTemplateColumns:"repeat(2,minmax(0,1fr))",gap:14,marginBottom:16}}>
        {[{title:"🔴 Live Now",item:currentLab,empty:"No lab right now"},{title:"⏭ Next Class Up",item:nextLab,empty:"No upcoming lab found"}].map(box=>(
          <div key={box.title} className="card" style={{borderColor:box.item?"#C4B5FD":"#BFDBFE"}}>
            <div style={{fontFamily:"'Baloo 2',cursive",fontSize:17,color:box.title.includes("Live")?"#6366F1":"#10B981",fontWeight:800,marginBottom:10}}>{box.title}</div>
            {box.item?(
              <div style={{background:"#EDE9FE",borderRadius:14,padding:14,border:"2px solid #C4B5FD"}}>
                <div style={{fontWeight:900,fontSize:18,color:"#6366F1"}}>{subjectCode(box.item.cell.subj)}</div>
                <div style={{fontWeight:800,color:"#1E3A5F",marginBottom:6}}>{box.item.cell.subj.name}</div>
                <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                  <span className="badge badge-info">Sec {box.item.sec.name} · Sem {box.item.sec.semester}</span>
                  <span className="badge badge-lab">{box.item.cell.room?.code}</span>
                  <span className="badge badge-warning">{box.item.day} {box.item.slot}</span>
                  {box.item.slot2&&<span className="badge badge-warning">{box.item.slot2}</span>}
                </div>
              </div>
            ):<div style={{textAlign:"center",padding:"20px",color:"#94A3B8",fontWeight:700}}>{box.empty}</div>}
          </div>
        ))}
      </div>

      <div className="card" style={{marginBottom:16}}>
        <div style={{fontFamily:"'Baloo 2',cursive",fontSize:17,color:"#6366F1",fontWeight:800,marginBottom:12}}>📋 My Lab Sessions</div>
        {allSessions.length===0?(
          <div style={{textAlign:"center",padding:"22px",color:"#94A3B8",fontWeight:700}}>No lab sessions assigned yet.</div>
        ):(
          <table>
            <thead><tr><th>Subject</th><th>Section</th><th>Semester</th><th>Day</th><th>Slot</th><th>Room</th><th>Duration</th></tr></thead>
            <tbody>
              {allSessions.map((s,i)=>(
                <tr key={i}>
                  <td><span style={{color:sCol(subjectCode(s.cell.subj)),fontWeight:900}}>{subjectCode(s.cell.subj)}</span> {s.cell.subj.name}</td>
                  <td><span className="badge badge-info">Sec {s.sec.name}</span></td>
                  <td><span className="badge badge-coord">Sem {s.sec.semester}</span></td>
                  <td style={{fontWeight:700}}>{s.day}</td>
                  <td style={{fontSize:12}}>{s.slot}{s.slot2&&<><br/><span style={{fontSize:10,color:'#94A3B8',fontStyle:'italic'}}>→ {s.slot2}</span></>}</td>
                  <td><span className="badge badge-lab">{s.cell.room?.code||s.cell.room?.code}</span></td>
                  <td><span className="badge badge-success">2 hrs 🔬</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div style={{fontFamily:"'Baloo 2',cursive",fontSize:17,color:"#6366F1",fontWeight:800,marginBottom:12}}>🗓️ Lab Timetable Grid</div>
      <div style={{display:"flex",gap:8,marginBottom:13,flexWrap:"wrap"}}>
        {mySections.map(s=>(
          <button key={s.id} className={`section-tab ${activeSec===s.id?"active":""}`}
            style={{borderColor:"#C4B5FD"}} onClick={()=>setActiveSec(s.id)}>
            Section {s.name} · Sem {s.semester}
          </button>
        ))}
      </div>
      <div className="card" style={{overflowX:"auto"}}>
        {(()=>{
          const lcfg=(slotConfig&&slotConfig.length)?slotConfig:INIT_SLOT_CONFIG;
          const lSlots=lcfg.map(c=>({label:`${c.start}-${c.end}`,type:c.type,start:c.start,end:c.end}));
          return(
            <div>
              <div style={{display:"grid",gridTemplateColumns:`90px repeat(${lSlots.length},1fr)`,gap:3,minWidth:Math.max(860,lSlots.length*110)}}>
                <div style={{background:"#EDE9FE",borderRadius:9,padding:"8px 4px",textAlign:"center",fontSize:10,fontWeight:800,color:"#6366F1"}}>DAY \ TIME</div>
                {lSlots.map(s=>(
                  <div key={s.label} style={{
                    background:s.type==="class"?"#EDE9FE":s.type==="short_break"?"#FEF9C3":"#DCFCE7",
                    borderRadius:9,padding:"5px 3px",textAlign:"center",fontSize:9,fontWeight:800,
                    color:s.type==="class"?"#6366F1":s.type==="short_break"?"#92400E":"#065F46",lineHeight:1.3
                  }}>
                    {s.type!=="class"&&<div>{s.type==="short_break"?"☕":"🍽"}</div>}
                    <div>{s.start}</div><div style={{opacity:.7}}>–{s.end}</div>
                  </div>
                ))}
                {DAYS.map(day=>(
                  <>
                    <div key={day} style={{background:"linear-gradient(135deg,#6366F1,#8B5CF6)",borderRadius:9,padding:"8px 6px",display:"flex",alignItems:"center",justifyContent:"center",color:"white",fontWeight:800,fontSize:11,boxShadow:"2px 2px 0 #4338CA"}}>{day.slice(0,3)}</div>
                    {lSlots.map(s=>{
                      if(s.type!=="class") return(
                        <div key={s.label} style={{background:s.type==="short_break"?"#FEF9C3":"#DCFCE7",borderRadius:8,minHeight:62,display:"flex",alignItems:"center",justifyContent:"center",fontSize:20,border:`1.5px solid ${s.type==="short_break"?"#FCD34D":"#6EE7B7"}`}}>
                          {s.type==="short_break"?"☕":"🍽"}
                        </div>
                      );
                      const cell=tt[currentSecId]?.[day]?.[s.label];
                      const isMine=cell&&!cell.break&&cell.lab&&myLabSubjects.some(x=>x.id===cell.subj?.id);
                      const isOther=cell&&!cell.break&&cell.subj&&!isMine;
                      return(
                        <div key={s.label} style={{minHeight:62,padding:3}}>
                          {isMine?(
                            <div className="tt-cell" style={{background:"linear-gradient(135deg,#6366F1,#8B5CF6)",height:"100%",boxShadow:"2px 2px 0 #4338CA"}}>
                              <div style={{fontWeight:900,fontSize:12,background:"rgba(255,255,255,.26)",borderRadius:5,padding:"1px 5px",display:"inline-block"}}>{subjectCode(cell.subj)}</div>
                              <div style={{fontSize:9}}>🔬 {cell.room?.code}</div>
                              <div style={{fontSize:8,background:"rgba(255,255,255,.2)",borderRadius:4,padding:"1px 4px",marginTop:2}}>Part {cell.labPart}/2</div>
                            </div>
                          ):isOther?(
                            <div style={{background:"#F1F5F9",borderRadius:8,height:"100%",minHeight:56,display:"flex",alignItems:"center",justifyContent:"center",fontSize:11,color:"#475569",fontWeight:900,border:"1.5px solid #E2E8F0"}}>{subjectCode(cell.subj)}</div>
                          ):(
                            <div className="tt-dim"/>
                          )}
                        </div>
                      );
                    })}
                  </>
                ))}
              </div>
              <div style={{marginTop:12,display:"flex",gap:10,flexWrap:"wrap"}}>
                {[{bg:"#EDE9FE",color:"#6366F1",l:"🟣 Your lab sessions"},{bg:"#F1F5F9",color:"#94A3B8",l:"⬜ Other classes"},{bg:"#FEF9C3",color:"#92400E",l:"☕ Short break"},{bg:"#DCFCE7",color:"#065F46",l:"🍽 Lunch break"}].map(b=>(
                  <div key={b.l} style={{display:"flex",alignItems:"center",gap:5,background:b.bg,borderRadius:8,padding:"3px 10px",border:`1.5px solid ${b.color}30`}}>
                    <span style={{fontSize:11,color:b.color,fontWeight:700}}>{b.l}</span>
                  </div>
                ))}
              </div>
            </div>
          );
        })()}
      </div>
    </div>
  );
}

function NotifsPage({notifs}){
  const ti={success:"✅",info:"ℹ️",warning:"⚠️",error:"❌"};
  const tb={success:"#D1FAE5",info:"#DBEAFE",warning:"#FEF3C7",error:"#FEE2E2"};
  const tbo={success:"#6EE7B7",info:"#93C5FD",warning:"#FCD34D",error:"#FCA5A5"};
  return(
    <div>
      <div style={{fontFamily:"'Baloo 2',cursive",fontSize:22,color:"#1D4ED8",fontWeight:800,marginBottom:18}}>🔔 Notifications</div>
      {notifs.length===0?(
        <div className="card" style={{textAlign:"center",padding:"60px 0"}}>
          <div style={{fontSize:64}} className="float">🔕</div>
          <div style={{fontFamily:"'Baloo 2',cursive",fontSize:22,color:"#94A3B8",marginTop:12,fontWeight:800}}>All quiet here!</div>
          <div style={{fontSize:13,color:"#94A3B8",marginTop:6,fontWeight:600}}>Notifications from HOD approvals and edit requests will appear here.</div>
        </div>
      ):(
        <div style={{display:"flex",flexDirection:"column",gap:10}}>
          {notifs.map(n=>(
            <div key={n.id} style={{background:tb[n.type]||"#F8FAFF",border:`2px solid ${tbo[n.type]||"#BFDBFE"}`,borderRadius:16,padding:"15px 20px",display:"flex",gap:14,alignItems:"flex-start",boxShadow:`3px 3px 0 ${tbo[n.type]||"#BFDBFE"}`}}>
              <span style={{fontSize:24}}>{ti[n.type]||"📢"}</span>
              <div style={{flex:1}}>
                <div style={{fontWeight:700,fontSize:14,color:"#1E3A5F"}}>{n.msg}</div>
                <div style={{fontSize:11,color:"#94A3B8",marginTop:4,fontWeight:600}}>{n.ts}</div>
              </div>
              {!n.read&&<span style={{background:"#EF4444",borderRadius:"50%",width:10,height:10,display:"inline-block",marginTop:4,flexShrink:0}}/>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function AuditPage({auditLog}){
  const lc={info:"#0369A1",action:"#6366F1",success:"#065F46",warning:"#92400E",error:"#991B1B"};
  const lb={info:"#E0F2FE",action:"#EDE9FE",success:"#D1FAE5",warning:"#FEF3C7",error:"#FEE2E2"};
  return(
    <div className="card">
      <div style={{fontFamily:"'Baloo 2',cursive",fontSize:20,color:"#1D4ED8",fontWeight:800,marginBottom:16}}>📋 Immutable Audit Log ({auditLog.length} entries)</div>
      <table>
        <thead><tr><th>#</th><th>Timestamp</th><th>User</th><th>Action</th><th>Level</th></tr></thead>
        <tbody>
          {auditLog.map((e,i)=>(
            <tr key={e.id}>
              <td style={{color:"#CBD5E1"}}>{auditLog.length-i}</td>
              <td style={{fontSize:11,color:"#94A3B8",whiteSpace:"nowrap"}}>{e.ts}</td>
              <td style={{fontWeight:700,fontSize:12}}>{e.user}</td>
              <td style={{fontSize:12,color:"#475569"}}>{e.action}</td>
              <td><span style={{fontSize:10,fontWeight:800,color:lc[e.level],background:lb[e.level],padding:"3px 8px",borderRadius:8}}>● {e.level}</span></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   SLOT CONFIGURATOR — HOD & Admin set custom time slots,
   declare short breaks and lunch breaks
═══════════════════════════════════════════════════════════════════ */
function SlotConfigPage({slotConfig,setSlotConfig,user,addAudit,pushToast}){
  const [slots,setSlots]     = useState(slotConfig.map(s=>({...s})));
  const [adding,setAdding]   = useState(false);
  const [newSlot,setNewSlot] = useState({start:"",end:"",type:"class"});

  const typeColor={class:"#3B82F6", short_break:"#F59E0B", lunch_break:"#10B981"};
  const typeBg   ={class:"#DBEAFE", short_break:"#FEF3C7", lunch_break:"#D1FAE5"};
  const typeBorder={class:"#93C5FD",short_break:"#FCD34D",lunch_break:"#6EE7B7"};
  const typeLabel={class:"📖 Class Period", short_break:"☕ Short Break", lunch_break:"🍽 Lunch Break"};
  const typeIcon ={class:"📖",short_break:"☕",lunch_break:"🍽"};

  const update=(id,field,val)=>setSlots(p=>p.map(s=>s.id===id?{...s,[field]:val}:s));
  const remove=(id)=>setSlots(p=>p.filter(s=>s.id!==id));
  const moveUp  =(idx)=>{if(idx===0)return;const n=[...slots];[n[idx-1],n[idx]]=[n[idx],n[idx-1]];setSlots(n);};
  const moveDown=(idx)=>{if(idx===slots.length-1)return;const n=[...slots];[n[idx],n[idx+1]]=[n[idx+1],n[idx]];setSlots(n);};

  const addSlot=()=>{
    if(!newSlot.start||!newSlot.end){pushToast("Enter start and end time","error");return;}
    setSlots(p=>[...p,{...newSlot,id:Date.now()}]);
    setNewSlot({start:"",end:"",type:"class"});
    setAdding(false);
  };

  const save=()=>{
    if(slots.filter(s=>s.type==="class").length<2){pushToast("Need at least 2 class periods","error");return;}
    setSlotConfig(slots);
    addAudit(`Time slot configuration saved (${slots.length} slots)`,"success");
    pushToast("Time slots saved! Regenerate timetable to apply.");
  };

  const reset=()=>{
    setSlots(INIT_SLOT_CONFIG.map(s=>({...s})));
    pushToast("Reset to defaults.");
  };

  const classPeriods = slots.filter(s=>s.type==="class").length;
  const totalMin     = slots.reduce((acc,s)=>{
    const [sh,sm]=s.start.split(":").map(Number);
    const [eh,em]=s.end.split(":").map(Number);
    return acc+(eh*60+em-sh*60-sm);
  },0);

  return(
    <div>
      {/* Header */}
      <div style={{background:"linear-gradient(135deg,#1D4ED8,#3B82F6,#0EA5E9)",borderRadius:22,padding:"22px 28px",marginBottom:20,boxShadow:"6px 6px 0 #1E40AF",position:"relative",overflow:"hidden"}}>
        <div style={{position:"absolute",right:20,top:"50%",transform:"translateY(-50%)",fontSize:80,opacity:.1,pointerEvents:"none"}}>⏰</div>
        <div style={{fontFamily:"'Baloo 2',cursive",fontSize:24,color:"white",fontWeight:800,marginBottom:4}}>⏰ Time Slot Configurator</div>
        <div style={{color:"rgba(255,255,255,.82)",fontSize:13,fontWeight:700}}>
          Define class periods, short breaks and lunch break. Changes apply on next timetable generation.
        </div>
        <div style={{display:"flex",gap:10,marginTop:14,flexWrap:"wrap"}}>
          {[
            {label:`${classPeriods} class periods`,     bg:"rgba(255,255,255,.2)"},
            {label:`${slots.filter(s=>s.type==="short_break").length} short break(s)`, bg:"rgba(255,190,11,.25)"},
            {label:`${slots.filter(s=>s.type==="lunch_break").length} lunch break`,    bg:"rgba(16,185,129,.25)"},
            {label:`${Math.floor(totalMin/60)}h ${totalMin%60}m total day`, bg:"rgba(255,255,255,.15)"},
          ].map(({label,bg})=>(
            <span key={label} style={{background:bg,borderRadius:10,padding:"5px 14px",fontSize:12,color:"white",fontWeight:700,border:"1px solid rgba(255,255,255,.25)"}}>{label}</span>
          ))}
        </div>
      </div>

      <div style={{display:"grid",gridTemplateColumns:"1fr 320px",gap:20}}>
        {/* SLOT LIST */}
        <div className="card">
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}>
            <div style={{fontFamily:"'Baloo 2',cursive",fontSize:18,color:"#1D4ED8",fontWeight:800}}>Daily Schedule ({slots.length} entries)</div>
            <div style={{display:"flex",gap:8}}>
              <button className="btn btn-ghost btn-sm" onClick={reset}>↺ Reset</button>
              <button className="btn btn-success btn-sm" onClick={save}>💾 Save</button>
            </div>
          </div>

          <div style={{display:"flex",flexDirection:"column",gap:8}}>
            {slots.map((sl,idx)=>(
              <div key={sl.id} style={{background:typeBg[sl.type],border:`2px solid ${typeBorder[sl.type]}`,borderRadius:14,padding:"12px 14px",display:"flex",alignItems:"center",gap:12,boxShadow:`3px 3px 0 ${typeBorder[sl.type]}`}}>
                {/* order controls */}
                <div style={{display:"flex",flexDirection:"column",gap:2}}>
                  <button onClick={()=>moveUp(idx)}   style={{background:"none",border:`1.5px solid ${typeBorder[sl.type]}`,borderRadius:6,width:22,height:22,cursor:"pointer",fontSize:11,color:typeColor[sl.type],display:"flex",alignItems:"center",justifyContent:"center"}}>▲</button>
                  <button onClick={()=>moveDown(idx)} style={{background:"none",border:`1.5px solid ${typeBorder[sl.type]}`,borderRadius:6,width:22,height:22,cursor:"pointer",fontSize:11,color:typeColor[sl.type],display:"flex",alignItems:"center",justifyContent:"center"}}>▼</button>
                </div>

                <div style={{width:34,height:34,borderRadius:10,background:typeColor[sl.type],display:"flex",alignItems:"center",justifyContent:"center",fontSize:18,boxShadow:`2px 2px 0 ${typeColor[sl.type]}88`,flexShrink:0}}>
                  {typeIcon[sl.type]}
                </div>

                <div style={{flex:1}}>
                  <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:5}}>
                    <input type="time" value={sl.start} onChange={e=>update(sl.id,"start",e.target.value)}
                      style={{width:100,padding:"4px 8px",fontSize:13,fontWeight:700,background:"white",border:`2px solid ${typeBorder[sl.type]}`,color:typeColor[sl.type]}}/>
                    <span style={{fontWeight:800,color:typeColor[sl.type],fontSize:14}}>→</span>
                    <input type="time" value={sl.end} onChange={e=>update(sl.id,"end",e.target.value)}
                      style={{width:100,padding:"4px 8px",fontSize:13,fontWeight:700,background:"white",border:`2px solid ${typeBorder[sl.type]}`,color:typeColor[sl.type]}}/>
                  </div>
                  <select value={sl.type} onChange={e=>update(sl.id,"type",e.target.value)}
                    style={{width:"100%",padding:"4px 10px",fontSize:12,background:"white",border:`2px solid ${typeBorder[sl.type]}`,color:typeColor[sl.type],fontWeight:700}}>
                    <option value="class">📖 Class Period</option>
                    <option value="short_break">☕ Short Break</option>
                    <option value="lunch_break">🍽 Lunch Break</option>
                  </select>
                </div>

                <div style={{textAlign:"right",flexShrink:0}}>
                  <span className={`badge ${sl.type==="class"?"badge-info":sl.type==="short_break"?"badge-warning":"badge-success"}`} style={{fontSize:10,marginBottom:6,display:"block"}}>
                    {typeLabel[sl.type]}
                  </span>
                  <button className="btn btn-danger btn-sm" onClick={()=>remove(sl.id)}>🗑</button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ADD PANEL + PREVIEW */}
        <div style={{display:"flex",flexDirection:"column",gap:16}}>
          <div className="card">
            <div style={{fontFamily:"'Baloo 2',cursive",fontSize:16,color:"#1D4ED8",fontWeight:800,marginBottom:14}}>➕ Add Slot</div>
            {adding?(
              <div style={{display:"flex",flexDirection:"column",gap:10}}>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
                  <div><label style={{fontSize:10,color:"#64748B",fontWeight:700,display:"block",marginBottom:4}}>START</label><input type="time" value={newSlot.start} onChange={e=>setNewSlot(p=>({...p,start:e.target.value}))}/></div>
                  <div><label style={{fontSize:10,color:"#64748B",fontWeight:700,display:"block",marginBottom:4}}>END</label><input type="time" value={newSlot.end} onChange={e=>setNewSlot(p=>({...p,end:e.target.value}))}/></div>
                </div>
                <div><label style={{fontSize:10,color:"#64748B",fontWeight:700,display:"block",marginBottom:4}}>TYPE</label>
                  <select value={newSlot.type} onChange={e=>setNewSlot(p=>({...p,type:e.target.value}))}>
                    <option value="class">📖 Class Period</option>
                    <option value="short_break">☕ Short Break</option>
                    <option value="lunch_break">🍽 Lunch Break</option>
                  </select>
                </div>
                <div style={{display:"flex",gap:8}}>
                  <button className="btn btn-primary btn-sm" style={{flex:1}} onClick={addSlot}>Add</button>
                  <button className="btn btn-ghost btn-sm" onClick={()=>setAdding(false)}>Cancel</button>
                </div>
              </div>
            ):(
              <button className="btn btn-primary" style={{width:"100%"}} onClick={()=>setAdding(true)}>➕ Add New Slot</button>
            )}
          </div>

          {/* Day Preview */}
          <div className="card">
            <div style={{fontFamily:"'Baloo 2',cursive",fontSize:16,color:"#1D4ED8",fontWeight:800,marginBottom:14}}>📋 Day Preview</div>
            <div style={{display:"flex",flexDirection:"column",gap:5}}>
              {slots.map((sl,idx)=>{
                const [sh,sm]=sl.start.split(":").map(Number);
                const [eh,em]=sl.end.split(":").map(Number);
                const dur=eh*60+em-sh*60-sm;
                return(
                  <div key={sl.id} style={{display:"flex",alignItems:"center",gap:8}}>
                    <div style={{width:4,height:28,borderRadius:2,background:typeColor[sl.type],flexShrink:0}}/>
                    <div style={{flex:1}}>
                      <span style={{fontSize:11,fontWeight:800,color:typeColor[sl.type]}}>{sl.start} – {sl.end}</span>
                      <span style={{fontSize:10,color:"#94A3B8",marginLeft:6}}>{dur}min</span>
                    </div>
                    <span style={{fontSize:10,fontWeight:700,color:typeColor[sl.type]}}>{typeIcon[sl.type]}</span>
                  </div>
                );
              })}
            </div>
            <div style={{borderTop:"2px dashed #BFDBFE",marginTop:12,paddingTop:10}}>
              <div style={{display:"flex",justifyContent:"space-between",fontSize:12,fontWeight:700,color:"#64748B"}}>
                <span>Total class time:</span>
                <span style={{color:"#1D4ED8"}}>{Math.floor(slots.filter(s=>s.type==="class").reduce((a,s)=>{const [sh,sm]=s.start.split(":").map(Number);const [eh,em]=s.end.split(":").map(Number);return a+(eh*60+em-sh*60-sm);},0)/60)}h {slots.filter(s=>s.type==="class").reduce((a,s)=>{const [sh,sm]=s.start.split(":").map(Number);const [eh,em]=s.end.split(":").map(Number);return a+(eh*60+em-sh*60-sm);},0)%60}m</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   ADMIN PANEL — system-wide account management, HOD creation
═══════════════════════════════════════════════════════════════════ */
function AdminPanel({users,setUsers,depts,setDepts,user,addAudit,pushToast}){
  const AVATARS=["👩‍💼","👨‍💼","🎓","👩‍🎓","👨‍🎓","🧑‍💼","👩‍🏫","👨‍🏫","🧑‍🏫","🔬"];
  const DEPT_COLORS=["#3B82F6","#8B5CF6","#F59E0B","#10B981","#EF4444","#EC4899","#06B6D4","#0EA5E9","#6366F1","#14B8A6","#F97316","#84CC16"];
  const [activeTab,setActiveTab]=useState("accounts"); // "accounts" | "departments"
  const [form,setForm]=useState({name:"",username:"",password:"",role:"HOD",dept:depts[0]?.code||"CSE",avatar:"👩‍💼"});
  const [filter,setFilter]=useState("ALL");
  // department manager state
  const [deptForm,setDeptForm]=useState({code:"",name:"",color:"#3B82F6"});
  const [editDeptId,setEditDeptId]=useState(null);

  // ── account handlers ──────────────────────────────────────────
  const addAccount=()=>{
    if(!form.name||!form.username||!form.password)return pushToast("Fill all fields","error");
    if(users.find(u=>u.username===form.username))return pushToast("Email already exists","error");
    setUsers(p=>[...p,{...form,id:Date.now(),mustChangePass:true}]);
    addAudit(`Admin created account: ${form.name} (${form.role}, ${form.dept})`,"success");
    pushToast(`${form.name} created! They must change password on first login.`);
    setForm({name:"",username:"",password:"",role:"HOD",dept:depts[0]?.code||"",avatar:"👩‍💼"});
  };
  const removeAccount=(id)=>{
    const u=users.find(x=>x.id===id);
    if(u.role==="Admin")return pushToast("Cannot remove Admin account","error");
    setUsers(p=>p.filter(x=>x.id!==id));
    addAudit(`Admin removed account: ${u.name}`,"warning");
    pushToast(`${u.name} removed.`);
  };

  // ── department handlers ───────────────────────────────────────
  const addDept=()=>{
    if(!deptForm.code.trim()||!deptForm.name.trim())return pushToast("Fill code and name","error");
    const code=deptForm.code.trim().toUpperCase();
    if(depts.find(d=>d.code===code))return pushToast("Department code already exists","error");
    setDepts(p=>[...p,{...deptForm,code,id:Date.now()}]);
    addAudit(`Department added: ${code} — ${deptForm.name}`,"success");
    pushToast(`Department ${code} added!`);
    setDeptForm({code:"",name:"",color:"#3B82F6"});
  };
  const saveDept=()=>{
    if(!deptForm.code.trim()||!deptForm.name.trim())return pushToast("Fill code and name","error");
    const code=deptForm.code.trim().toUpperCase();
    setDepts(p=>p.map(d=>d.id===editDeptId?{...d,...deptForm,code}:d));
    // also update dept field in all users with old code
    const old=depts.find(d=>d.id===editDeptId)?.code;
    if(old&&old!==code) setUsers(p=>p.map(u=>u.dept===old?{...u,dept:code}:u));
    addAudit(`Department updated: ${code}`,"action");
    pushToast("Department updated!");
    setEditDeptId(null);
    setDeptForm({code:"",name:"",color:"#3B82F6"});
  };
  const removeDept=(id)=>{
    const d=depts.find(x=>x.id===id);
    if(users.find(u=>u.dept===d.code))return pushToast(`Cannot remove — users assigned to ${d.code}`,"error");
    setDepts(p=>p.filter(x=>x.id!==id));
    addAudit(`Department removed: ${d.code}`,"warning");
    pushToast(`${d.code} removed.`);
  };
  const startEditDept=(d)=>{setEditDeptId(d.id);setDeptForm({code:d.code,name:d.name,color:d.color});};
  const cancelEditDept=()=>{setEditDeptId(null);setDeptForm({code:"",name:"",color:"#3B82F6"});};

  const deptCodes=[...new Set(users.map(u=>u.dept))].sort();
  const filtered=filter==="ALL"?users:users.filter(u=>u.dept===filter);
  const roleColor={Admin:"#1E293B",HOD:"#1D4ED8",Coordinator:"#4338CA",Faculty:"#065F46",LabInstructor:"#5B21B6"};
  const roleBg   ={Admin:"#F1F5F9",HOD:"#DBEAFE",Coordinator:"#E0E7FF",Faculty:"#D1FAE5",LabInstructor:"#EDE9FE"};

  return(
    <div>
      {/* ── HERO ── */}
      <div style={{background:"linear-gradient(135deg,#0F172A,#1E293B,#334155)",borderRadius:22,padding:"22px 28px",marginBottom:20,boxShadow:"6px 6px 0 #0F172A",position:"relative",overflow:"hidden"}}>
        <div style={{position:"absolute",right:24,top:"50%",transform:"translateY(-50%)",fontSize:80,opacity:.1,pointerEvents:"none"}}>🛡️</div>
        <div style={{fontFamily:"'Baloo 2',cursive",fontSize:24,color:"white",fontWeight:800,marginBottom:4}}>🛡️ System Admin Panel</div>
        <div style={{color:"rgba(255,255,255,.7)",fontSize:13,fontWeight:700,marginBottom:14}}>Manage departments, HOD accounts and faculty across the entire college.</div>
        <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
          {[
            {label:`${users.length} accounts`,     color:"rgba(255,255,255,.15)"},
            {label:`${users.filter(u=>u.role==="HOD").length} HODs`, color:"rgba(59,130,246,.3)"},
            {label:`${users.filter(u=>u.role==="Faculty").length} Faculty`,color:"rgba(16,185,129,.3)"},
            {label:`${depts.length} departments`,  color:"rgba(139,92,246,.3)"},
          ].map(({label,color})=>(
            <span key={label} style={{background:color,borderRadius:10,padding:"5px 14px",fontSize:12,color:"white",fontWeight:700,border:"1px solid rgba(255,255,255,.15)"}}>{label}</span>
          ))}
        </div>
      </div>

      {/* ── TAB SWITCHER ── */}
      <div style={{display:"flex",gap:8,marginBottom:20}}>
        {[
          {id:"accounts",   icon:"👥", label:"Account Management"},
          {id:"departments",icon:"🏛",  label:"Department Registry"},
        ].map(t=>(
          <button key={t.id} className={`section-tab ${activeTab===t.id?"active":""}`} onClick={()=>setActiveTab(t.id)} style={{fontFamily:"'Quicksand',sans-serif"}}>
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      {/* ══ ACCOUNTS TAB ══════════════════════════════════════════ */}
      {activeTab==="accounts"&&(
        <div style={{display:"grid",gridTemplateColumns:"1fr 390px",gap:20}}>
          {/* list */}
          <div className="card">
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14,flexWrap:"wrap",gap:10}}>
              <div style={{fontFamily:"'Baloo 2',cursive",fontSize:18,color:"#1D4ED8",fontWeight:800}}>All Accounts ({filtered.length})</div>
              <div style={{display:"flex",gap:5,flexWrap:"wrap"}}>
                {["ALL",...deptCodes].map(d=>(
                  <button key={d} className={`section-tab ${filter===d?"active":""}`} onClick={()=>setFilter(d)} style={{padding:"4px 11px",fontSize:11}}>
                    {d==="ALL"?"🌐 All":d}
                  </button>
                ))}
              </div>
            </div>
            <div style={{display:"flex",flexDirection:"column",gap:8}}>
              {filtered.map(u=>(
                <div key={u.id} style={{display:"flex",alignItems:"center",gap:12,background:roleBg[u.role]||"#F8FBFF",borderRadius:14,padding:"12px 16px",border:`2px solid ${roleColor[u.role]}22`,boxShadow:`3px 3px 0 ${roleColor[u.role]}18`}}>
                  <div style={{width:42,height:42,borderRadius:12,background:roleColor[u.role],display:"flex",alignItems:"center",justifyContent:"center",fontSize:22,flexShrink:0}}>{u.avatar}</div>
                  <div style={{flex:1}}>
                    <div style={{fontWeight:800,fontSize:14,color:"#1E3A5F"}}>{u.name}{u.id===user.id&&<span style={{fontSize:10,color:"#3B82F6",marginLeft:6}}>YOU</span>}</div>
                    <div style={{fontSize:11,color:"#94A3B8"}}>{u.username}</div>
                    <div style={{display:"flex",gap:5,marginTop:4,flexWrap:"wrap"}}>
                      <span style={{fontSize:10,fontWeight:800,color:roleColor[u.role],background:"white",borderRadius:7,padding:"2px 8px",border:`1.5px solid ${roleColor[u.role]}44`}}>{u.role}</span>
                      <span className="badge badge-info" style={{fontSize:10}}>{u.dept}</span>
                      {u.mustChangePass&&<span className="badge badge-warning" style={{fontSize:10}}>🔐 Temp pass</span>}
                    </div>
                  </div>
                  {u.id!==user.id&&(
                    <button className="btn btn-danger btn-sm" onClick={()=>removeAccount(u.id)}>🗑</button>
                  )}
                </div>
              ))}
              {filtered.length===0&&(
                <div style={{textAlign:"center",padding:"28px 0",color:"#94A3B8",fontWeight:700}}>No accounts in this department yet.</div>
              )}
            </div>
          </div>

          {/* create account form */}
          <div className="card" style={{height:"fit-content"}}>
            <div style={{fontFamily:"'Baloo 2',cursive",fontSize:18,color:"#1D4ED8",fontWeight:800,marginBottom:14}}>➕ Create Account</div>
            <div style={{display:"flex",flexDirection:"column",gap:10}}>
              <div><label style={{fontSize:10,color:"#64748B",fontWeight:700,display:"block",marginBottom:6}}>AVATAR</label>
                <div style={{display:"flex",flexWrap:"wrap",gap:6}}>
                  {AVATARS.map(a=>(
                    <button key={a} onClick={()=>setForm(p=>({...p,avatar:a}))} style={{fontSize:22,background:form.avatar===a?"#DBEAFE":"#F8FBFF",border:`2px solid ${form.avatar===a?"#3B82F6":"#BFDBFE"}`,borderRadius:10,padding:"4px 8px",cursor:"pointer",boxShadow:form.avatar===a?"2px 2px 0 #93C5FD":"none"}}>{a}</button>
                  ))}
                </div>
              </div>
              <div><label style={{fontSize:10,color:"#64748B",fontWeight:700,display:"block",marginBottom:4}}>FULL NAME</label><input value={form.name} onChange={e=>setForm(p=>({...p,name:e.target.value}))} placeholder="Dr. Jane Doe"/></div>
              <div><label style={{fontSize:10,color:"#64748B",fontWeight:700,display:"block",marginBottom:4}}>EMAIL</label><input value={form.username} onChange={e=>setForm(p=>({...p,username:e.target.value}))} placeholder="jane@college.edu"/></div>
              <div><label style={{fontSize:10,color:"#64748B",fontWeight:700,display:"block",marginBottom:4}}>TEMP PASSWORD</label><input type="password" value={form.password} onChange={e=>setForm(p=>({...p,password:e.target.value}))}/></div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
                <div><label style={{fontSize:10,color:"#64748B",fontWeight:700,display:"block",marginBottom:4}}>ROLE</label>
                  <select value={form.role} onChange={e=>setForm(p=>({...p,role:e.target.value}))}>
                    <option value="HOD">HOD</option>
                    <option value="Coordinator">Coordinator</option>
                    <option value="Faculty">Faculty</option>
                    <option value="LabInstructor">Lab Instructor</option>
                  </select>
                </div>
                <div><label style={{fontSize:10,color:"#64748B",fontWeight:700,display:"block",marginBottom:4}}>DEPARTMENT</label>
                  <select value={form.dept} onChange={e=>setForm(p=>({...p,dept:e.target.value}))}>
                    {depts.map(d=><option key={d.id} value={d.code}>{d.code} — {d.name}</option>)}
                  </select>
                </div>
              </div>
              <div style={{background:"#EFF6FF",border:"2px solid #BFDBFE",borderRadius:12,padding:"10px 14px",fontSize:12,fontWeight:700,color:"#1D4ED8"}}>
                💡 New accounts must change password on first login.
              </div>
              <button className="btn btn-primary" onClick={addAccount} style={{marginTop:4}}>Create Account 🛡️</button>
            </div>
          </div>
        </div>
      )}

      {/* ══ DEPARTMENTS TAB ═══════════════════════════════════════ */}
      {activeTab==="departments"&&(
        <div style={{display:"grid",gridTemplateColumns:"1fr 370px",gap:20}}>
          {/* dept list */}
          <div className="card">
            <div style={{fontFamily:"'Baloo 2',cursive",fontSize:18,color:"#1D4ED8",fontWeight:800,marginBottom:16}}>
              🏛 Department Registry ({depts.length})
            </div>
            <div style={{display:"flex",flexDirection:"column",gap:10}}>
              {depts.map((d,i)=>{
                const usersInDept=users.filter(u=>u.dept===d.code);
                const isEditing=editDeptId===d.id;
                return(
                  <div key={d.id} style={{background:isEditing?`${d.color}10`:"#F8FBFF",border:`2px solid ${isEditing?d.color:"#E2E8F0"}`,borderRadius:16,padding:"14px 16px",boxShadow:isEditing?`3px 3px 0 ${d.color}44`:"none",transition:"all .2s"}}>
                    {isEditing?(
                      /* inline edit row */
                      <div style={{display:"flex",gap:10,alignItems:"flex-start",flexWrap:"wrap"}}>
                        <div style={{flex:"0 0 90px"}}>
                          <label style={{fontSize:10,color:"#64748B",fontWeight:700,display:"block",marginBottom:4}}>CODE</label>
                          <input value={deptForm.code} onChange={e=>setDeptForm(p=>({...p,code:e.target.value.toUpperCase()}))} style={{fontWeight:900,color:d.color,textTransform:"uppercase"}} maxLength={8}/>
                        </div>
                        <div style={{flex:1}}>
                          <label style={{fontSize:10,color:"#64748B",fontWeight:700,display:"block",marginBottom:4}}>FULL NAME</label>
                          <input value={deptForm.name} onChange={e=>setDeptForm(p=>({...p,name:e.target.value}))}/>
                        </div>
                        <div style={{flex:"0 0 70px"}}>
                          <label style={{fontSize:10,color:"#64748B",fontWeight:700,display:"block",marginBottom:4}}>COLOUR</label>
                          <input type="color" value={deptForm.color} onChange={e=>setDeptForm(p=>({...p,color:e.target.value}))} style={{height:40,padding:"2px 4px",cursor:"pointer"}}/>
                        </div>
                        <div style={{display:"flex",gap:6,alignSelf:"flex-end"}}>
                          <button className="btn btn-success btn-sm" onClick={saveDept}>💾</button>
                          <button className="btn btn-ghost btn-sm" onClick={cancelEditDept}>✕</button>
                        </div>
                      </div>
                    ):(
                      /* display row */
                      <div style={{display:"flex",alignItems:"center",gap:13}}>
                        <div style={{width:52,height:52,borderRadius:15,background:d.color,display:"flex",alignItems:"center",justifyContent:"center",fontFamily:"'Baloo 2',cursive",fontSize:16,color:"white",fontWeight:900,flexShrink:0,boxShadow:`3px 3px 0 ${d.color}88`}}>{d.code}</div>
                        <div style={{flex:1}}>
                          <div style={{fontWeight:800,fontSize:15,color:"#1E3A5F"}}>{d.name}</div>
                          <div style={{display:"flex",gap:6,marginTop:5,flexWrap:"wrap"}}>
                            <span style={{fontSize:10,fontWeight:800,color:d.color,background:`${d.color}15`,borderRadius:8,padding:"2px 8px",border:`1.5px solid ${d.color}44`}}>{d.code}</span>
                            <span className="badge badge-info" style={{fontSize:10}}>{usersInDept.length} member{usersInDept.length!==1?"s":""}</span>
                            {usersInDept.filter(u=>u.role==="HOD").map(u=>(
                              <span key={u.id} className="badge badge-hod" style={{fontSize:10}}>HOD: {u.name.split(" ").slice(-1)[0]}</span>
                            ))}
                          </div>
                        </div>
                        <div style={{display:"flex",gap:6,flexShrink:0}}>
                          <button className="btn btn-warn btn-sm" onClick={()=>startEditDept(d)}>✏️</button>
                          <button className="btn btn-danger btn-sm" onClick={()=>removeDept(d.id)} title={usersInDept.length>0?"Has members — cannot delete":""}>🗑</button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
              {depts.length===0&&(
                <div style={{textAlign:"center",padding:"30px 0",color:"#94A3B8",fontWeight:700}}>
                  <div style={{fontSize:48}} className="float">🏛</div>
                  <div style={{marginTop:10}}>No departments yet. Add one →</div>
                </div>
              )}
            </div>
          </div>

          {/* add dept form */}
          <div style={{display:"flex",flexDirection:"column",gap:16}}>
            <div className="card">
              <div style={{fontFamily:"'Baloo 2',cursive",fontSize:18,color:"#1D4ED8",fontWeight:800,marginBottom:14}}>➕ Add Department</div>
              <div style={{display:"flex",flexDirection:"column",gap:10}}>
                <div style={{display:"grid",gridTemplateColumns:"1fr 70px",gap:10}}>
                  <div>
                    <label style={{fontSize:10,color:"#64748B",fontWeight:700,display:"block",marginBottom:4}}>DEPT CODE *</label>
                    <input value={deptForm.code} onChange={e=>setDeptForm(p=>({...p,code:e.target.value.toUpperCase()}))} placeholder="CSE" maxLength={8} style={{fontWeight:900,textTransform:"uppercase"}}/>
                  </div>
                  <div>
                    <label style={{fontSize:10,color:"#64748B",fontWeight:700,display:"block",marginBottom:4}}>COLOUR</label>
                    <input type="color" value={deptForm.color} onChange={e=>setDeptForm(p=>({...p,color:e.target.value}))} style={{height:42,width:"100%",padding:"2px 4px",cursor:"pointer",borderRadius:10}}/>
                  </div>
                </div>
                <div>
                  <label style={{fontSize:10,color:"#64748B",fontWeight:700,display:"block",marginBottom:4}}>FULL NAME *</label>
                  <input value={deptForm.name} onChange={e=>setDeptForm(p=>({...p,name:e.target.value}))} placeholder="Computer Science & Engineering"/>
                </div>
                {/* live preview */}
                {(deptForm.code||deptForm.name)&&(
                  <div style={{background:`${deptForm.color}15`,border:`2px solid ${deptForm.color}44`,borderRadius:14,padding:"10px 14px",display:"flex",alignItems:"center",gap:12}}>
                    <div style={{width:44,height:44,borderRadius:12,background:deptForm.color,display:"flex",alignItems:"center",justifyContent:"center",fontFamily:"'Baloo 2',cursive",fontSize:14,color:"white",fontWeight:900}}>{deptForm.code||"???"}</div>
                    <div>
                      <div style={{fontWeight:900,fontSize:13,color:deptForm.color}}>{deptForm.code||"CODE"}</div>
                      <div style={{fontSize:11,color:"#475569",fontWeight:700}}>{deptForm.name||"Department name…"}</div>
                    </div>
                  </div>
                )}
                <button className="btn btn-primary" onClick={addDept} style={{marginTop:4}}>Add Department 🏛</button>
              </div>
            </div>

            {/* quick stats per dept */}
            <div className="card">
              <div style={{fontFamily:"'Baloo 2',cursive",fontSize:16,color:"#1D4ED8",fontWeight:800,marginBottom:12}}>📊 Dept. Headcount</div>
              {depts.map(d=>{
                const cnt=users.filter(u=>u.dept===d.code).length;
                const pct=Math.min(100,Math.round(cnt/Math.max(1,...depts.map(dd=>users.filter(u=>u.dept===dd.code).length))*100));
                return(
                  <div key={d.id} style={{marginBottom:10}}>
                    <div style={{display:"flex",justifyContent:"space-between",marginBottom:3}}>
                      <span style={{fontSize:12,fontWeight:800,color:d.color}}>{d.code}</span>
                      <span style={{fontSize:11,color:"#94A3B8",fontWeight:700}}>{cnt}</span>
                    </div>
                    <div className="progress-bar"><div className="progress-fill" style={{width:`${pct}%`,background:d.color}}/></div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   WORD DOCUMENT DOWNLOAD
   Generates a .docx-compatible HTML blob downloaded as a Word file.
   Uses Office Open XML (WordprocessingML) embedded in HTML so Word
   can open it natively — no npm packages required, works in browser.
   Called ONLY when timetable is published (published===true).
═══════════════════════════════════════════════════════════════════ */
function generateWordBlob(title, htmlBody) {
  const wordHtml = `
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:w="urn:schemas-microsoft-com:office:word"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta charset="utf-8"/>
  <title>${title}</title>
  <!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View><w:Zoom>100</w:Zoom></w:WordDocument></xml><![endif]-->
  <style>
    body { font-family: Calibri, sans-serif; font-size: 11pt; color: #1E3A5F; }
    h1   { font-size: 18pt; color: #1D4ED8; font-weight: bold; border-bottom: 2pt solid #BFDBFE; padding-bottom: 4pt; margin-bottom: 8pt; }
    h2   { font-size: 14pt; color: #3B82F6; font-weight: bold; margin-top: 14pt; margin-bottom: 6pt; }
    h3   { font-size: 12pt; color: #0EA5E9; font-weight: bold; margin-top: 10pt; margin-bottom: 4pt; }
    table { border-collapse: collapse; width: 100%; margin-bottom: 12pt; }
    th    { background-color: #1D4ED8; color: white; font-weight: bold; font-size: 10pt; padding: 5pt 7pt; border: 1pt solid #93C5FD; text-align: center; }
    td    { padding: 4pt 7pt; border: 1pt solid #BFDBFE; font-size: 10pt; vertical-align: middle; }
    tr:nth-child(even) td { background-color: #EFF6FF; }
    .break-short  { background-color: #FEF9C3; color: #92400E; text-align: center; font-style: italic; }
    .break-lunch  { background-color: #DCFCE7; color: #065F46; text-align: center; font-style: italic; }
    .day-header   { background-color: #1D4ED8; color: white; font-weight: bold; text-align: center; }
    .section-header { background-color: #DBEAFE; color: #1D4ED8; font-weight: bold; padding: 6pt; margin-bottom: 4pt; }
    .meta         { color: #64748B; font-size: 9pt; margin-bottom: 6pt; }
    .badge        { display: inline-block; background-color: #DBEAFE; color: #1D4ED8; padding: 1pt 5pt; border-radius: 4pt; font-size: 9pt; }
    p             { margin-bottom: 4pt; }
    .footer-note  { color: #94A3B8; font-size: 9pt; border-top: 1pt solid #BFDBFE; margin-top: 12pt; padding-top: 6pt; }
  </style>
</head>
<body>${htmlBody}</body>
</html>`;
  return new Blob([wordHtml], { type: "application/msword" });
}

function downloadWord(filename, blob) {
  const url = URL.createObjectURL(blob);
  const a   = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/* Build table HTML from slot config */
function buildTTHtml(tt, secId, sections, subjects, users, slotConfig, title) {
  const sec   = sections.find(s=>s.id===secId);
  const cfg   = (slotConfig&&slotConfig.length)?slotConfig:INIT_SLOT_CONFIG;
  const slots = cfg.map(c=>({ label:`${c.start}-${c.end}`, type:c.type, start:c.start, end:c.end }));

  // ── Collect all subjects taught in this section (from timetable cells) ──────
  const seenSubjIds = new Set();
  DAYS.forEach(day=>{
    slots.forEach(sl=>{
      const cell = tt[secId]?.[day]?.[sl.label];
      if(cell&&!cell.break&&cell.subj) seenSubjIds.add(cell.subj.id);
    });
  });
  // Build faculty list: one row per subject found in this section's cells
  const sectionSubjects = subjects.filter(s=>seenSubjIds.has(s.id));
  const facultyRows = sectionSubjects.map(sub=>{
    const primary  = users.find(u=>u.id===sub.faculty_id);
    const coFac1   = users.find(u=>u.id===sub.co_faculty_id);
    const coFac2   = users.find(u=>u.id===sub.co_faculty2_id);
    const labInstr = sub.type==="Lab"?users.find(u=>u.id===sub.lab_instructor_id):null;
    const names = [
      primary  ? `<strong>${primary.name}</strong><span style="font-size:8pt;color:#64748B"> (${primary.role})</span>` : "",
      coFac1   ? `${coFac1.name}<span style="font-size:8pt;color:#64748B"> (Co-Faculty)</span>` : "",
      coFac2   ? `${coFac2.name}<span style="font-size:8pt;color:#64748B"> (Co-Faculty)</span>` : "",
      labInstr ? `${labInstr.name}<span style="font-size:8pt;color:#6D28D9"> (Lab Instructor)</span>` : "",
    ].filter(Boolean).join("<br/>");
    const typeLabel = sub.type==="Lab"
      ? `<span style="background:#FEF3C7;color:#92400E;padding:2px 6px;border-radius:4px;font-size:8pt">🔬 Lab</span>`
      : `<span style="background:#DBEAFE;color:#1D4ED8;padding:2px 6px;border-radius:4px;font-size:8pt">📖 Theory</span>`;
    const electiveLabel = sub.isElective
      ? `<span style="background:#DCFCE7;color:#065F46;padding:2px 6px;border-radius:4px;font-size:8pt;margin-left:4px">⚡ Elective</span>`
      : "";
    return `<tr>
      <td><strong style="color:#1D4ED8">${sub.code}</strong></td>
      <td>${sub.name}</td>
      <td>${typeLabel}${electiveLabel}</td>
      <td style="font-size:9pt">${names}</td>
      <td style="text-align:center">${sub.credits}</td>
    </tr>`;
  }).join("");

  const headerRow = `<tr>
    <th style="width:70pt">Day</th>
    ${slots.map(s=>`<th class="${s.type!=="class"?(s.type==="short_break"?"break-short":"break-lunch"):""}" style="width:${s.type!=="class"?"45pt":"80pt"}">${s.type!=="class"?(s.type==="short_break"?"☕ Break":"🍽 Lunch"):s.start+"<br/>"+s.end}</th>`).join("")}
  </tr>`;

  const dayRows = DAYS.map(day=>`<tr>
    <td class="day-header">${day.slice(0,3)}</td>
    ${slots.map(sl=>{
      if(sl.type!=="class") return `<td class="${sl.type==="short_break"?"break-short":"break-lunch"}">${sl.type==="short_break"?"☕":"🍽"}</td>`;
      const cell = tt[secId]?.[day]?.[sl.label];
      if(!cell||cell.break) return `<td></td>`;
      const fac = users.find(u=>u.id===cell.subj?.faculty_id);
      return `<td style="text-align:center">
        <strong style="color:#1D4ED8">${cell.subj?.code||""}</strong><br/>
        <span style="font-size:9pt;color:#475569">${cell.subj?.name||""}</span><br/>
        <span style="font-size:8pt;color:#64748B">${fac?fac.name:""}</span><br/>
        <span style="font-size:8pt;color:#94A3B8">${cell.room?.code||""}${cell.lab?` 🔬 Pt${cell.labPart}`:""}</span>
      </td>`;
    }).join("")}
  </tr>`).join("");

  const facultySection = sectionSubjects.length > 0 ? `
<h2>Faculty Handling This Class</h2>
<table>
  <tr>
    <th style="width:70pt">Course Code</th>
    <th>Course Title</th>
    <th style="width:80pt">Type</th>
    <th>Faculty</th>
    <th style="width:40pt;text-align:center">Credits</th>
  </tr>
  ${facultyRows}
</table>` : "";

  return `<h1>${title}</h1>
<p class="meta">Section ${sec?.name} &nbsp;|&nbsp; Semester ${sec?.semester} &nbsp;|&nbsp; ${sec?.year} &nbsp;|&nbsp; ${sec?.dept}</p>
${facultySection}
<h2>Weekly Timetable</h2>
<table>${headerRow}${dayRows}</table>
<p class="footer-note">Generated by AcademAI &nbsp;|&nbsp; Academic Year 2024–25 &nbsp;|&nbsp; Published Timetable</p>`;
}

function buildFacultyHtml(tt, facId, sections, subjects, users, slotConfig) {
  const fac  = users.find(u=>u.id===facId);
  const cfg  = (slotConfig&&slotConfig.length)?slotConfig:INIT_SLOT_CONFIG;
  const slots = cfg.map(c=>({ label:`${c.start}-${c.end}`, type:c.type, start:c.start, end:c.end }));
  const mySubs = subjects.filter(s=>s.faculty_id===facId||s.co_faculty_id===facId||s.co_faculty2_id===facId);

  // Build personal grid: day -> slot -> {cell,sec} (first match wins for consolidated)
  const grid={};
  DAYS.forEach(d=>{ grid[d]={}; });
  sections.forEach(sec=>{
    DAYS.forEach(d=>{
      slots.forEach(sl=>{
        const cell=tt[sec.id]?.[d]?.[sl.label];
        if(cell&&!cell.break&&cell.subj?.faculty_id===facId&&(!cell.lab||cell.labPart===1)){
          if(!grid[d][sl.label]) grid[d][sl.label]=[];
          grid[d][sl.label].push({cell,sec});
        }
      });
    });
  });

  const headerRow = `<tr>
    <th style="width:70pt">Day</th>
    ${slots.map(s=>`<th style="width:${s.type!=="class"?"45pt":"80pt"}">${s.type!=="class"?(s.type==="short_break"?"☕":"🍽"):s.start+"<br/>"+s.end}</th>`).join("")}
  </tr>`;

  const dayRows = DAYS.map(day=>`<tr>
    <td class="day-header">${day.slice(0,3)}</td>
    ${slots.map(sl=>{
      if(sl.type!=="class") return `<td class="${sl.type==="short_break"?"break-short":"break-lunch"}">${sl.type==="short_break"?"☕":"🍽"}</td>`;
      const entries=grid[day]?.[sl.label]||[];
      if(!entries.length) return `<td></td>`;
      return `<td style="text-align:center">${entries.map(e=>`
        <div style="margin-bottom:3pt;border-bottom:1pt solid #E2E8F0;padding-bottom:2pt">
          <strong style="color:#1D4ED8">${e.cell.subj?.code}</strong>&nbsp;
          <span style="font-size:8pt">Sec ${e.sec.name}&middot;Sem ${e.sec.semester}</span><br/>
          <span style="font-size:8pt;color:#64748B">${e.cell.room?.code||""}${e.cell.lab?" 🔬":""}</span>
        </div>`).join("")}</td>`;
    }).join("")}
  </tr>`).join("");

  const subsList = mySubs.map(s=>`<tr><td>${s.code}</td><td>${s.name}</td><td>${s.type}</td><td>${s.credits}</td>${s.isElective?"<td>⚡ Elective</td>":"<td>—</td>"}</tr>`).join("");

  // Build workload table for download
  const allSessions=[];
  sections.forEach(sec=>{
    DAYS.forEach(d=>{
      slots.forEach(sl=>{
        const cell=tt[sec.id]?.[d]?.[sl.label];
        if(cell&&!cell.break&&cell.subj&&(cell.subj.faculty_id===facId||cell.subj.co_faculty_id===facId||cell.subj.co_faculty2_id===facId))
          allSessions.push({sec,day:d,slot:sl.label,cell});
      });
    });
  });
  const wRows=[];
  mySubs.forEach(sub=>{
    const subSess=allSessions.filter(s=>s.cell.subj.id===sub.id);
    const secMap={};
    subSess.forEach(({sec,cell})=>{
      if(!secMap[sec.id]) secMap[sec.id]={sec,count:0};
      secMap[sec.id].count+=(sub.type==="Lab"&&cell.lab&&cell.labPart===1)?2:(sub.type==="Lab"&&cell.lab)?0:1;
    });
    const handledSecs=Object.values(secMap).filter(x=>x.count>0);
    const uniqueSems=[...new Set(handledSecs.map(x=>x.sec.semester))];
    uniqueSems.forEach(sem=>{
      const semSecs=handledSecs.filter(x=>x.sec.semester===sem);
      const _hps=semSecs.length>0?semSecs[0].count:0;const _tot=semSecs.reduce((a,x)=>a+x.count,0);wRows.push({sem,code:sub.code,name:sub.name,secs:semSecs.map(x=>`Sec ${x.sec.name}`).join(", "),totalHours:_tot,hoursPerSec:_hps,numSecs:semSecs.length,credits:sub.credits,isElective:sub.isElective||false});
    });
  });
  const totalH=wRows.reduce((a,r)=>a+r.totalHours,0);
  const totalU=wRows.reduce((a,r)=>a+r.credits,0);
  const workloadTable=wRows.length===0?"":`
<h2>Teaching Workload</h2>
<table>
  <tr><th>Semester</th><th>Course Code</th><th>Course Title</th><th>Section(s)</th><th>Elective</th><th>No. of Hours / Week</th><th>No. of Units / Week</th></tr>
  ${wRows.map(r=>`<tr><td>Sem ${r.sem}</td><td><strong>${r.code}</strong></td><td>${r.name}</td><td>${r.secs}</td><td>${r.isElective?"⚡ Yes":"—"}</td><td style="text-align:center;font-weight:bold"><span style="color:#888;font-size:11px">${r.numSecs||1} × ${r.hoursPerSec||r.totalHours} = </span>${r.totalHours}</td><td style="text-align:center;font-weight:bold">${r.credits}</td></tr>`).join("")}
  <tr style="background:#DBEAFE"><td colspan="5" style="text-align:right;font-weight:bold;color:#1D4ED8">TOTAL</td><td style="text-align:center;font-weight:bold;color:#1D4ED8">${totalH}</td><td style="text-align:center;font-weight:bold;color:#1D4ED8">${totalU}</td></tr>
</table>`;

  return `<h1>Personal Timetable — ${fac?.name||"Faculty"}</h1>
<p class="meta">Role: ${fac?.role} &nbsp;|&nbsp; Dept: ${fac?.dept} &nbsp;|&nbsp; Academic Year 2024–25</p>
<h2>Subjects Handled</h2>
<table><tr><th>Code</th><th>Subject</th><th>Type</th><th>Credits</th><th>Elective</th></tr>${subsList}</table>
${workloadTable}
<h2>Weekly Schedule</h2>
<table>${headerRow}${dayRows}</table>
<p class="footer-note">Generated by AcademAI &nbsp;|&nbsp; Published Timetable</p>`;
}

function buildLabHtml(tt, labUserId, sections, subjects, users, slotConfig) {
  const labUser = users.find(u=>u.id===labUserId);
  const myLabSubs = subjects.filter(s=>s.type==="Lab"&&s.lab_instructor_id===labUserId);
  const cfg = (slotConfig&&slotConfig.length)?slotConfig:INIT_SLOT_CONFIG;
  const slots = cfg.map(c=>({ label:`${c.start}-${c.end}`, type:c.type, start:c.start, end:c.end }));

  const sessions=[];
  sections.forEach(sec=>{
    DAYS.forEach(d=>{
      slots.forEach(sl=>{
        const cell=tt[sec.id]?.[d]?.[sl.label];
        if(cell&&!cell.break&&cell.lab&&cell.labPart===1&&myLabSubs.some(s=>s.id===cell.subj?.id))
          sessions.push({sec,day:d,slot:sl.label,cell});
      });
    });
  });

  const rows = sessions.map(s=>`<tr>
    <td><strong style="color:#6366F1">${s.cell.subj?.code}</strong></td>
    <td>${s.cell.subj?.name}</td>
    <td>Sec ${s.sec.name}</td>
    <td>Sem ${s.sec.semester}</td>
    <td>${s.day}</td>
    <td>${s.slot}</td>
    <td>${s.cell.room?.code||""}</td>
    <td>2 hrs</td>
  </tr>`).join("");

  // Also build a grid per section
  const sectionGrids = sections.filter(sec=>sessions.some(s=>s.sec.id===sec.id)).map(sec=>{
    const headerRow = `<tr><th>Day</th>${slots.map(sl=>`<th>${sl.type!=="class"?(sl.type==="short_break"?"☕":"🍽"):sl.start}</th>`).join("")}</tr>`;
    const dayRows = DAYS.map(day=>`<tr>
      <td class="day-header">${day.slice(0,3)}</td>
      ${slots.map(sl=>{
        if(sl.type!=="class") return `<td class="${sl.type==="short_break"?"break-short":"break-lunch"}">${sl.type==="short_break"?"☕":"🍽"}</td>`;
        const cell=tt[sec.id]?.[day]?.[sl.label];
        const isMine=cell&&!cell.break&&cell.lab&&myLabSubs.some(s=>s.id===cell.subj?.id);
        if(isMine) return `<td style="background:#EDE9FE;text-align:center"><strong style="color:#6366F1">${cell.subj?.code}</strong><br/><span style="font-size:8pt">${cell.room?.code} 🔬 ${cell.labPart}/2</span></td>`;
        if(cell&&!cell.break) return `<td style="color:#CBD5E1;text-align:center;font-size:9pt">${cell.subj?.code}</td>`;
        return `<td></td>`;
      }).join("")}
    </tr>`).join("");
    return `<h3>Section ${sec.name} — Semester ${sec.semester}</h3><table>${headerRow}${dayRows}</table>`;
  }).join("");

  return `<h1>Lab Instructor Schedule — ${labUser?.name||"Lab Instructor"}</h1>
<p class="meta">Role: Lab Instructor &nbsp;|&nbsp; Dept: ${labUser?.dept} &nbsp;|&nbsp; Academic Year 2024–25</p>
<h2>Lab Session Summary</h2>
<table>
  <tr><th>Subject</th><th>Name</th><th>Section</th><th>Semester</th><th>Day</th><th>Slot</th><th>Room</th><th>Duration</th></tr>
  ${rows}
</table>
<h2>Lab Timetable by Section</h2>
${sectionGrids}
<p class="footer-note">🟣 Purple = your lab sessions &nbsp;|&nbsp; Grey = other classes &nbsp;|&nbsp; Generated by AcademAI</p>`;
}

/* Download button component — rendered in TimetablePage when published */
function DownloadTimetableBtn({tt,sections,subjects,users,slotConfig,published,user}) {
  const [open,setOpen] = useState(false);
  const [dlType,setDlType] = useState("section");
  const [selSec,setSelSec] = useState(sections[0]?.id);
  const [selFac,setSelFac] = useState(
    users.filter(u=>["Faculty","Coordinator","HOD","LabInstructor"].includes(u.role))[0]?.id
  );
  const [selLab,setSelLab] = useState(
    users.filter(u=>u.role==="LabInstructor")[0]?.id
  );

  if(!published||!tt) return null;

  const doDownload = () => {
    let html="", filename="";
    if(dlType==="section"){
      const sec=sections.find(s=>s.id===selSec);
      html=buildTTHtml(tt,selSec,sections,subjects,users,slotConfig,`Section ${sec?.name} Timetable`);
      filename=`Timetable_Sec${sec?.name}_Sem${sec?.semester}.doc`;
    } else if(dlType==="faculty"){
      const fac=users.find(u=>u.id===selFac);
      html=buildFacultyHtml(tt,selFac,sections,subjects,users,slotConfig);
      filename=`Timetable_${fac?.name?.replace(/\s+/g,"_")}.doc`;
    } else {
      const lab=users.find(u=>u.id===selLab);
      html=buildLabHtml(tt,selLab,sections,subjects,users,slotConfig);
      filename=`LabSchedule_${lab?.name?.replace(/\s+/g,"_")}.doc`;
    }
    downloadWord(filename, generateWordBlob(filename, html));
    setOpen(false);
  };

  const teachers = users.filter(u=>["Faculty","Coordinator","HOD"].includes(u.role));
  const labInstructors = users.filter(u=>u.role==="LabInstructor");

  return(
    <>
      <button className="btn btn-success btn-sm" onClick={()=>setOpen(true)}>
        📥 Download Word
      </button>
      {open&&(
        <div className="modal-overlay" onClick={e=>e.target===e.currentTarget&&setOpen(false)}>
          <div className="modal fade-in" style={{maxWidth:460}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:18}}>
              <div style={{fontFamily:"'Baloo 2',cursive",fontSize:20,color:"#1D4ED8",fontWeight:800}}>📥 Download Timetable</div>
              <button style={{background:"none",border:"none",fontSize:22,cursor:"pointer",color:"#94A3B8"}} onClick={()=>setOpen(false)}>✕</button>
            </div>
            <div style={{background:"#EFF6FF",border:"2px solid #BFDBFE",borderRadius:12,padding:"10px 14px",marginBottom:16,fontSize:12,fontWeight:700,color:"#1D4ED8"}}>
              ✅ Timetable is published — download as Word (.doc) file
            </div>
            <div style={{display:"flex",flexDirection:"column",gap:12}}>
              <div>
                <label style={{fontSize:11,color:"#64748B",fontWeight:700,display:"block",marginBottom:6,textTransform:"uppercase"}}>Download Type</label>
                <div style={{display:"flex",gap:8}}>
                  {[["section","📂 Section"],["faculty","👨‍🏫 Faculty"],["lab","🔬 Lab"]].map(([val,label])=>(
                    <button key={val} onClick={()=>setDlType(val)}
                      style={{flex:1,padding:"8px",borderRadius:10,border:`2px solid ${dlType===val?"#3B82F6":"#BFDBFE"}`,background:dlType===val?"#DBEAFE":"white",cursor:"pointer",fontFamily:"'Quicksand',sans-serif",fontWeight:700,fontSize:12,color:dlType===val?"#1D4ED8":"#64748B",boxShadow:dlType===val?"2px 2px 0 #93C5FD":"none"}}>
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {dlType==="section"&&(
                <div>
                  <label style={{fontSize:11,color:"#64748B",fontWeight:700,display:"block",marginBottom:5,textTransform:"uppercase"}}>Select Section</label>
                  <select value={selSec} onChange={e=>setSelSec(+e.target.value)}>
                    {sections.map(s=><option key={s.id} value={s.id}>Section {s.name} — Sem {s.semester}</option>)}
                  </select>
                </div>
              )}

              {dlType==="faculty"&&(
                <div>
                  <label style={{fontSize:11,color:"#64748B",fontWeight:700,display:"block",marginBottom:5,textTransform:"uppercase"}}>Select Faculty</label>
                  <select value={selFac} onChange={e=>setSelFac(+e.target.value)}>
                    {teachers.map(f=><option key={f.id} value={f.id}>{f.avatar} {f.name} ({f.role})</option>)}
                  </select>
                </div>
              )}

              {dlType==="lab"&&(
                <div>
                  <label style={{fontSize:11,color:"#64748B",fontWeight:700,display:"block",marginBottom:5,textTransform:"uppercase"}}>Select Lab Instructor</label>
                  <select value={selLab} onChange={e=>setSelLab(+e.target.value)}>
                    {labInstructors.length?labInstructors.map(l=><option key={l.id} value={l.id}>{l.avatar} {l.name}</option>):<option value="">No lab instructors</option>}
                  </select>
                </div>
              )}

              <div style={{display:"flex",gap:10,marginTop:4}}>
                <button className="btn btn-success" style={{flex:1}} onClick={doDownload}>
                  ⬇️ Download .doc
                </button>
                <button className="btn btn-ghost" onClick={()=>setOpen(false)}>Cancel</button>
              </div>
              <div style={{fontSize:11,color:"#94A3B8",fontWeight:600,textAlign:"center"}}>
                Opens in Microsoft Word, LibreOffice, or Google Docs
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
