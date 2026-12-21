const $ = (id) => document.getElementById(id),
  stages = ["학생 호감도 높이기", "학생 상담", "학부모 상담"],
  empty = () => ({ log: [], review: false });
let idx = 0,
  plays = [empty(), empty()],
  sound = true,
  ctx;
const heart =
    '<svg viewBox="0 0 24 22"><path fill="#ff668e" stroke="#312242" stroke-width="1.6" d="M2 4h3V2h5v2h4V2h5v2h3v8h-3v3h-3v3h-3v2h-2v-2H8v-3H5v-3H2Z"/><path fill="white" d="M5 6h4v2H7v2H5Z"/></svg>',
  star =
    '<svg viewBox="0 0 24 24"><path d="M12 1.5l3.3 6.4 7.2 1-5.2 5.3 1.2 7.1-6.5-3.4-6.5 3.4 1.2-7.1-5.2-5.3 7.2-1Z" stroke="#2a2441" stroke-width="1.8" fill="#ffd15b"/><path d="M11 10l1-3" stroke="white" stroke-width="2"/></svg>',
  role =
    '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2"><circle cx="10" cy="6" r="3.5"/><path d="M3 18v-2q0-5 7-5t7 5v2Z"/></svg>';
function audioIcon() {
  $("sound").innerHTML =
    '<svg viewBox="0 0 24 24"><path d="M3 9h4l6-5v16l-6-5H3z"/><path d="' +
    (sound ? "M16 8q4 4 0 8M19 5q6 7 0 14" : "M17 9l5 6m0-6-5 6") +
    '"/></svg>';
  $("sound").setAttribute("aria-label", sound ? "효과음 끄기" : "효과음 켜기");
}
function tone(up = true) {
  if (!sound) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    ctx.resume();
    (up ? [523, 784] : [370, 294]).forEach((f, i) => {
      let a = ctx.createOscillator(),
        g = ctx.createGain(),
        t = ctx.currentTime + i * 0.09;
      a.type = "triangle";
      a.frequency.value = f;
      a.connect(g);
      g.connect(ctx.destination);
      g.gain.setValueAtTime(0.14, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      a.start(t);
      a.stop(t + 0.2);
    });
  } catch {
    sound = false;
    audioIcon();
  }
}
$("sound").onclick = () => {
  sound = !sound;
  audioIcon();
  if (sound) tone();
};
audioIcon();
const modal = (html) => {
  $("info").innerHTML = html;
  $("pop").showModal();
};
$("guide").setAttribute("aria-label", "코칭 노트");
$("guide").onclick = () =>
  modal(
    '<h2 id="popTitle">코칭 노트</h2><p>두 학생 중 한 명을 골라 여섯 번 답해 보세요. 학생 호감도와 학부모 신뢰도는 각각 50점에서 시작합니다. 두 점수의 상한은 100점이며, 모두 80점 이상이면 함께 실천할 약속이 완성됩니다.</p><h3>선생님　1~4번째 대화</h3><p>막힌 순간을 먼저 듣고 학생이 해 볼 작은 목표를 정하세요. 다음 수업에서 달라진 행동을 찾아 주세요.</p><h3>센터장　5~6번째 대화</h3><p>학습 기록을 바탕으로 변화를 설명하고, 집과 학원에서 할 일과 다음 확인일을 약속하세요.</p><h3>현장에서 확인할 지표</h3><div class="line"><b>학습 지속률</b>같은 과목의 월말 수강 유지 비율</div><div class="line"><b>학생 신뢰도</b>선생님이 내 어려움을 알아주는가?</div><div class="line"><b>개인 목표 달성률</b>약속한 목표 중 달성한 비율</div><div class="line"><b>학부모 만족도</b>상담에서 궁금증이 풀렸는가?</div><p style="font-size:14px;margin-top:15px">교육용 가상 사례입니다. 점수는 대화 연습을 위한 설정이며 실제 학생이나 직원의 평가에 쓰지 않습니다. 진행 기록은 이 페이지를 새로 열면 초기화됩니다. 연습 프로그램 개선을 위해 입력하신 센터명·이름과 선택 기록이 운영자에게 저장됩니다.</p>',
  );
$("reset").onclick = () => {
  modal(
    '<h2 id="popTitle">다시 시작할까요?</h2><p>' +
      cases[idx].name +
      '의 선택 기록과 점수만 초기화합니다.</p><button class="action" id="sure">처음부터 다시 하기</button>',
  );
  $("sure").onclick = () => {
    $("pop").close();
    reset();
  };
};
function reset() {
  if (plays[idx].log.length)
    Tracker.send("restart", { playId: Tracker.playId(idx), student: cases[idx].name, reached: plays[idx].log.length });
  Tracker.restart(idx);
  plays[idx] = empty();
  render(true);
}
function select(i) {
  idx = i;
  render(true);
}
function pick(n) {
  let s = plays[idx];
  if (s.review || s.log.length >= 6) return;
  let op = cases[idx].steps[s.log.length][3 + n];
  let a0 = points(s.log, 1),
    b0 = points(s.log, 2);
  s.log.push(op);
  s.review = true;
  let a1 = points(s.log, 1),
    b1 = points(s.log, 2);
  s.picks = (s.picks || []).slice(0, s.log.length - 1).concat(n + 1);
  Tracker.send("choice", {
    playId: Tracker.playId(idx),
    student: cases[idx].name,
    step: s.log.length,
    title: cases[idx].steps[s.log.length - 1][0],
    pick: n + 1,
    text: op[0],
    dA: a1 - a0,
    dB: b1 - b0,
    a: a1,
    b: b1,
  });
  tone(op[1] + op[2] > 0);
  render(true);
}
function next() {
  let s = plays[idx];
  if (s.review && s.log.length === 6) {
    let a = points(s.log, 1),
      b = points(s.log, 2);
    Tracker.send("complete", {
      playId: Tracker.playId(idx),
      student: cases[idx].name,
      a,
      b,
      result: a >= 80 && b >= 80 ? "약속 완성" : a >= 80 ? "학부모 신뢰 부족" : b >= 80 ? "학생 호감 부족" : "둘 다 부족",
      undos: s.undos || 0,
      picks: s.picks || [],
    });
  }
  plays[idx].review = false;
  render(true);
}
function undo() {
  plays[idx].undos = (plays[idx].undos || 0) + 1;
  Tracker.send("undo", { playId: Tracker.playId(idx), student: cases[idx].name, step: plays[idx].log.length });
  plays[idx].log.pop();
  plays[idx].review = false;
  render(true);
}
function points(log, k) {
  return log.reduce((a, b) => Math.max(0, Math.min(100, a + b[k])), 50);
}
function stats(a, b) {
  return (
    '<div class="stats">' +
    [a, b]
      .map(
        (v, i) =>
          '<div><div class="stat">' +
          (i ? star + "학부모 신뢰도" : heart + "학생 호감도") +
          "<strong>" +
          v +
          '</strong></div><div class="meter"><i style="width:' +
          v +
          "%;--fill:" +
          (i ? "#ffc649" : "#ff6e94") +
          '"></i></div></div>',
      )
      .join("") +
    "</div>"
  );
}
function left(who, txt, parent, a, b, end = false) {
  return (
    '<section class="left"><div class="scene" style="--x:' +
    (idx ? 100 : 0) +
    "%;--y:" +
    (parent ? 100 : 0) +
    '%"><div class="speech" aria-live="polite"><span class="label ' +
    (parent ? "parent" : "") +
    '">' +
    who +
    (parent ? "" : "<small>" + cases[idx].grade + "</small>") +
    "</span>“" +
    txt +
    "”</div></div>" +
    stats(a, b) +
    "</section>"
  );
}
function ending(c, s, a, b) {
  let ok = a >= 80 && b >= 80,
    student = a >= 80,
    parent = b >= 80;
  let title = ok
    ? "다음 수업이 기다려져요"
    : student
      ? "가정과의 약속이 남았어요"
      : parent
        ? "학생의 마음을 다시 들어요"
        : "다시 대화를 시작해요";
  let talk = student
    ? idx
      ? "이번엔 같은 유형을 혼자 풀어 볼게요."
      : "쌤, 다음엔 제가 먼저 식을 써 볼게요!"
    : idx
      ? "제가 세운 목표도 좀 들어 주시면 좋겠어요."
      : "혼자 풀 때 막히면 어떻게 해야 할지 아직 모르겠어요.";
  let notes = [
    student
      ? "학생이 다시 시도할 마음을 표현했어요."
      : idx
        ? "등급 이야기를 잠시 멈추고 학생이 원하는 변화가 무엇인지 물어보세요."
        : "집에서 혼자 풀 때 막히는 순간을 먼저 물어보세요.",
    parent
      ? "학부모가 다음 확인 기준을 이해했어요."
      : "풀이 기록을 한 가지 보여주고 다음에 연락할 날짜를 정하세요.",
  ];
  return (
    left(c.name, talk, false, a, b) +
    '<section class="right"><div class="sub"><span class="mark">' +
    star +
    ' 상담 결과</span><span class="progress">6 / 6</span></div><h2>' +
    title +
    '</h2><div class="recap">' +
    heart +
    "<span>" +
    notes[0] +
    '</span></div><div class="recap">' +
    star +
    "<span>" +
    notes[1] +
    '</span></div><div class="insight"><b>다음 수업에서 확인할 목표</b><p>' +
    c.goal +
    '</p></div><button class="secondary" style="margin-top:16px" id="history">내 선택 6개 돌아보기</button><div class="btns"><button class="secondary" id="again">다시 도전</button><button class="action" id="other">' +
    cases[1 - idx].grade +
    " " +
    cases[1 - idx].name +
    " 사례 보기</button></div></section>"
  );
}
function historyView() {
  modal(
    '<h2 id="popTitle">내 선택 돌아보기</h2>' +
      plays[idx].log
        .map(
          (o, n) =>
            "<h3>" +
            (n + 1) +
            ". " +
            cases[idx].steps[n][0] +
            "</h3><p>“" +
            o[0] +
            '”</p><div class="insight">' +
            delta([
              o[0],
              ...[1, 2].map(
                (k) => points(plays[idx].log.slice(0, n + 1), k) - points(plays[idx].log.slice(0, n), k),
              ),
            ]) +
            o[4] +
            "</div>",
        )
        .join(""),
  );
}
function delta(o) {
  return (
    "<div>" +
    [1, 2]
      .map((k) =>
        o[k]
          ? '<span class="delta ' +
            (o[k] < 0 ? "minus" : "") +
            '">' +
            (k === 1 ? "학생 호감도 " : "학부모 신뢰도 ") +
            (o[k] > 0 ? "+" : "") +
            o[k] +
            "</span>"
          : "",
      )
      .join("") +
    "</div>"
  );
}
function render(move = false) {
  let s = plays[idx],
    c = cases[idx],
    log = s.log,
    r = s.review,
    n = log.length - (r ? 1 : 0),
    par = n >= 4,
    a = points(log, 1),
    b = points(log, 2),
    o = log.at(-1);
  $("tabs").innerHTML = cases
    .map(
      (x, i) =>
        '<button data-case="' +
        i +
        '" aria-pressed="' +
        (idx === i) +
        '"><span class="avatar" style="--ax:' +
        (i ? 89 : 12) +
        '%"></span>' +
        x.grade +
        " " +
        x.name +
        (plays[i].log.length === 6 && !plays[i].review ? " ✓" : "") +
        "</button>",
    )
    .join("");
  $("stages").innerHTML = stages
    .map(
      (x, i) =>
        '<span class="stage ' +
        (n >= 2 * i + 2 ? "done" : n >= 2 * i ? "now" : "") +
        '"><b>' +
        (n >= 2 * i + 2 ? "✓" : i + 1) +
        "</b>" +
        x +
        "</span>",
    )
    .join("<i></i>");
  document.querySelectorAll("[data-case]").forEach((el) => (el.onclick = () => select(+el.dataset.case)));
  if (n === 6) {
    $("game").innerHTML = ending(c, s, a, b);
    $("history").onclick = historyView;
    $("again").onclick = reset;
    $("other").onclick = () => select(1 - idx);
  } else {
    let step = c.steps[n],
      talk = step[2],
      name = par ? c.parent : c.name;
    if (Array.isArray(talk)) talk = talk[o[par ? 2 : 1] >= 10 ? 0 : 1];
    let intro = step[1];
    if (n === 4)
      intro +=
        a >= 80
          ? " 선생님은 학생이 다시 시도할 의욕을 보였다고 전했습니다."
          : " 선생님은 학생에게 부담이 되는 부분을 더 확인해 보기로 했습니다.";
    const measured = r ? [o[0], a - points(log.slice(0, -1), 1), b - points(log.slice(0, -1), 2)] : null;
    let body = r
      ? '<h2>내가 건넨 말</h2><p class="answer">“' +
        o[0] +
        '”</p><div class="insight">' +
        delta(measured) +
        "<p>" +
        o[4] +
        '</p></div><div class="btns"><button class="secondary" id="undo">다시 선택</button><button class="action" id="next">' +
        ["다음 대화", "학생 상담 시작", "다음 대화", "학부모 상담 시작", "다음 대화", "상담 결과 보기"][n] +
        "</button></div>"
      : "<h2>" +
        step[0] +
        '</h2><p class="story">' +
        intro +
        '</p><div class="prompt">어떻게 답하시겠어요?</div><div class="choices">' +
        step
          .slice(3)
          .map(
            (v, i) =>
              '<button class="pick" data-pick="' +
              i +
              '"><span class="num">' +
              (i + 1) +
              "</span><span>" +
              v[0] +
              "</span></button>",
          )
          .join("") +
        "</div>";
    $("game").innerHTML =
      left(name, r ? o[3] : talk, par, a, b) +
      '<section class="right"><div class="sub"><span class="mark">' +
      role +
      (par ? "센터장" : "선생님") +
      ' 역할</span><span class="progress"><b>0' +
      (n + 1) +
      "</b> / 06</span></div>" +
      body +
      "</section>";
    if (r) {
      $("undo").onclick = undo;
      $("next").onclick = next;
    } else
      document.querySelectorAll("[data-pick]").forEach((el) => (el.onclick = () => pick(+el.dataset.pick)));
  }
  if (move) window.scrollTo(0, window.innerWidth <= 785 ? Math.max(0, $("game").offsetTop - 50) : 0);
}
document.addEventListener("keydown", (e) => {
  if (e.repeat || $("pop").open || e.ctrlKey || e.altKey || e.metaKey) return;
  if (/^[1-3]$/.test(e.key)) pick(+e.key - 1);
  if (e.key === "Enter" && plays[idx].review && e.target.tagName !== "BUTTON") {
    e.preventDefault();
    next();
  }
});
render();
function askProfile() {
  modal(
    '<h2 id="popTitle">시작하기 전에</h2><p>어느 센터에서 참여하시는지 알려 주세요.</p>' +
      '<label class="field">센터명<input id="pfCenter" required maxlength="40" placeholder="예: 와와 OO센터"></label>' +
      '<label class="field">이름 또는 닉네임<input id="pfPlayer" maxlength="20" placeholder="선택 입력"></label>' +
      '<p class="err" id="pfErr"></p><button class="action" id="pfGo">시작하기</button>',
  );
  $("pop").querySelector(".close").style.display = "none";
  $("pfCenter").focus();
  const go = () => {
    const c = $("pfCenter").value.trim();
    if (!c) return ($("pfErr").textContent = "센터명을 입력해 주세요.");
    Tracker.setProfile(c, $("pfPlayer").value.trim());
    $("pop").querySelector(".close").style.display = "";
    $("pop").onkeydown = $("pop").oncancel = null;
    $("pop").close();
  };
  $("pfGo").onclick = go;
  $("pop").onkeydown = (e) => {
    if (e.key === "Enter" && !e.isComposing && e.target.tagName === "INPUT") {
      e.preventDefault();
      go();
    }
  };
  $("pop").oncancel = (e) => {
    if (!Tracker.profile) e.preventDefault();
  };
}
if (!Tracker.profile) askProfile();
const track = $("track"),
  music = $("music");
track.volume = 0.65;
let musicStarted = false,
  muted = false;
function markMusic() {
  const active = !track.paused;
  music.textContent = active ? "♫ BGM 켬" : muted ? "♫ BGM 끔" : "♫ BGM 재생";
  music.setAttribute("aria-pressed", String(active));
  music.setAttribute("aria-label", active ? "배경음악 끄기" : "배경음악 켜기");
}
track.onplaying = track.onpause = markMusic;
function startMusic(explicit = false) {
  if (muted || !track.paused) return;
  musicStarted = true;
  track
    .play()
    .then(markMusic)
    .catch((err) => {
      musicStarted = false;
      markMusic();
      if (explicit && !muted && err.name !== "AbortError")
        modal(
          '<h2 id="popTitle">배경음악을 재생할 수 없어요</h2><p>브라우저에서 오디오 재생을 허용한 뒤 BGM 버튼을 한 번 더 눌러 주세요.</p>',
        );
    });
}
music.onclick = () => {
  if (!track.paused) {
    muted = true;
    track.pause();
    markMusic();
  } else {
    muted = false;
    startMusic(true);
  }
};
function tap() {
  if (!sound) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    ctx.resume();
    const osc = ctx.createOscillator(),
      amp = ctx.createGain(),
      t = ctx.currentTime;
    osc.type = "sine";
    osc.frequency.setValueAtTime(920, t);
    osc.frequency.exponentialRampToValueAtTime(540, t + 0.07);
    amp.gain.setValueAtTime(0.001, t);
    amp.gain.linearRampToValueAtTime(0.19, t + 0.004);
    amp.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.12);
  } catch {
    sound = false;
    audioIcon();
  }
}
document.addEventListener(
  "click",
  (event) => {
    const target = event.target.closest("button");
    if (!target) return;
    if (target !== music && !musicStarted && !muted) startMusic();
    if (!target.classList.contains("pick")) tap();
  },
  true,
);
document.addEventListener(
  "keydown",
  (event) => {
    if (event.repeat || $("pop").open) return;
    if ((/^[1-3]$/.test(event.key) || event.key === "Enter") && event.target.tagName !== "BUTTON") {
      if (!musicStarted && !muted) startMusic();
      if (event.key === "Enter" && plays[idx].review) tap();
    }
  },
  true,
);
