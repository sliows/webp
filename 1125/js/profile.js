// 결과 페이지(profile.html)의 동작: 주소의 아이디를 읽고, GitHub 정보를 가져와 점검하고, 화면을 채웁니다.
// getPortfolio, cleanUsername, clearCache, timeAgo 는 js/github.js 에,
// checkProfile(점수 매기기)은 js/check.js 에, getDemoPortfolio(예시 계정)는 js/demo.js 에,
// saveCard(결과 카드 그림)는 js/card.js 에 있습니다.

// ---------- 작은 도우미 함수 ----------

// 요소를 하나 만듭니다. 글자는 항상 textContent로 넣습니다.
// innerHTML을 쓰지 않는 이유: 저장소 설명 같은 글은 남이 쓴 것이라,
// 그 안에 <script> 같은 코드가 들어 있으면 innerHTML은 그대로 실행해 버릴 수 있습니다.
// textContent는 무엇이 들어와도 "글자"로만 보여 줍니다.
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = text;
  return node;
}

// 링크 주소가 정말 GitHub 주소일 때만 씁니다. 아니면 빈 값을 돌려줍니다.
function safeUrl(url, mustStartWith) {
  return typeof url === "string" && url.startsWith(mustStartWith) ? url : "";
}

function show(id) {
  document.getElementById(id).hidden = false;
}

function hide(id) {
  document.getElementById(id).hidden = true;
}

// ---------- 오류 안내 ----------

const ERROR_MESSAGES = {
  invalid: {
    title: "아이디를 확인해 주세요",
    text: "GitHub 아이디는 영문, 숫자, 하이픈(-)만 쓸 수 있습니다.",
  },
  not_found: {
    title: "이 아이디를 찾지 못했습니다",
    text: "철자를 다시 확인해 주세요. GitHub에 실제로 있는 아이디만 볼 수 있습니다.",
  },
  rate_limited: {
    title: "잠시 후 다시 시도해 주세요",
    text: "GitHub가 한 시간에 허용하는 조회 횟수를 넘었습니다. 보통 한 시간 안에 풀립니다.",
  },
  network: {
    title: "정보를 가져오지 못했습니다",
    text: "인터넷 연결을 확인하고 새로고침해 주세요.",
  },
};

// resetAt: 조회 횟수가 다시 채워지는 시각(밀리초). 알 수 없으면 null
function showProblem(reason, resetAt) {
  const message = ERROR_MESSAGES[reason] || ERROR_MESSAGES.network;
  let text = message.text;

  // 횟수 제한에 걸렸고 풀리는 시각을 알면, 몇 분 남았는지 알려 줍니다.
  if (reason === "rate_limited" && resetAt) {
    const minutes = Math.max(1, Math.ceil((resetAt - Date.now()) / 60000));
    text = "GitHub가 한 시간에 허용하는 조회 횟수를 넘었습니다. 약 " + minutes + "분 뒤에 다시 조회할 수 있습니다.";
  }

  document.getElementById("problem-title").textContent = message.title;
  document.getElementById("problem-text").textContent = text;

  // 아이디 문제가 아니라 조회 자체가 안 될 때는, 예시 결과라도 볼 수 있게 버튼을 보여 줍니다.
  if (reason === "rate_limited" || reason === "network") {
    show("problem-demo");
  }
  hide("loading");
  show("problem");
}

// ---------- 화면 채우기 ----------

function renderProfile(profile, totalStars) {
  // 프로필 사진. 주소가 없거나 불러오지 못하면 이름 첫 글자를 동그라미 안에 보여 줍니다.
  const avatar = document.getElementById("avatar");
  const initial = document.getElementById("avatar-initial");
  initial.textContent = (profile.name || profile.login).slice(0, 1).toUpperCase();

  function useInitial() {
    avatar.hidden = true;
    initial.hidden = false;
  }

  const avatarUrl = safeUrl(profile.avatarUrl, "https://avatars.githubusercontent.com/");
  if (avatarUrl) {
    avatar.addEventListener("error", useInitial); // 사진을 불러오지 못했을 때
    avatar.src = avatarUrl;
  } else {
    useInitial();
  }

  // 이름을 안 적어 둔 사람은 아이디를 이름 자리에 보여 줍니다.
  document.getElementById("name").textContent = profile.name || profile.login;

  const loginLink = document.getElementById("login-link");
  loginLink.textContent = "@" + profile.login;
  loginLink.href = safeUrl(profile.githubUrl, "https://github.com/") || "https://github.com/";

  const bio = document.getElementById("bio");
  if (profile.bio) {
    bio.textContent = profile.bio;
    bio.hidden = false;
  }

  document.getElementById("stat-repos").textContent = profile.publicRepos;
  document.getElementById("stat-stars").textContent = totalStars;
  document.getElementById("stat-followers").textContent = profile.followers;
}

// 그대로 복사해 쓸 수 있는 예시 문구 상자를 만듭니다. 줄마다 "복사" 버튼이 붙습니다.
function renderExamples(examples) {
  const box = el("div", "examples");
  box.append(el("p", "examples-label", "예시 문구 (복사해서 고쳐 쓰세요)"));

  for (const text of examples) {
    const row = el("div", "example");
    const button = el("button", "btn btn-small", "복사");
    button.type = "button";
    button.setAttribute("aria-label", "예시 복사: " + text);

    button.addEventListener("click", async function () {
      try {
        await navigator.clipboard.writeText(text);
        button.textContent = "복사됨";
      } catch (error) {
        button.textContent = "직접 복사해 주세요";
      }
      setTimeout(function () {
        button.textContent = "복사";
      }, 2000);
    });

    row.append(el("span", "example-text", text), button);
    box.append(row);
  }
  return box;
}

// 고쳐야 할 저장소들의 바로가기 링크를 만듭니다. 너무 많으면 8개까지만 보여 주고 나머지는 개수로 적습니다.
function renderRepoLinks(repos) {
  const box = el("div", "repo-links");
  box.append(el("span", "repo-links-label", "바로가기"));

  for (const repo of repos.slice(0, 8)) {
    const link = el("a", "repo-link", repo.name);
    link.href = safeUrl(repo.url, "https://github.com/") || "https://github.com/";
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    box.append(link);
  }
  if (repos.length > 8) {
    box.append(el("span", "repo-links-label", "외 " + (repos.length - 8) + "개"));
  }
  return box;
}

// ---------- 점수판 ----------

// 원형 점수판의 원 둘레 길이. 반지름이 52이므로 2 × π × 52 입니다.
const RING_LENGTH = 2 * Math.PI * 52;

// 기기 설정에서 "움직임 줄이기"를 켠 사람에게는 숫자가 올라가는 효과 없이 바로 보여 줍니다.
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// 점수대 이름. 점수판과 글자 색을 점수대에 따라 바꾸는 데 씁니다. (색은 css/style.css의 data-level 부분)
function levelOf(score) {
  if (score >= 90) return "top";
  if (score >= 70) return "good";
  if (score >= 40) return "mid";
  return "low";
}

// 숫자가 지금 값에서 목표 값까지 0.6초 동안 차례로 올라가게(또는 내려가게) 합니다.
let numberTimer = null;
function animateNumber(node, to) {
  cancelAnimationFrame(numberTimer);
  const from = Number(node.textContent) || 0;
  if (reduceMotion || from === to) {
    node.textContent = to;
    return;
  }

  const startTime = performance.now();
  function step(now) {
    const progress = Math.min((now - startTime) / 600, 1); // 0에서 1까지
    node.textContent = Math.round(from + (to - from) * progress);
    if (progress < 1) {
      numberTimer = requestAnimationFrame(step); // 다음 화면 그릴 때 다시 부릅니다.
    }
  }
  numberTimer = requestAnimationFrame(step);
}

// 점수판 숫자와 원을 주어진 점수로 맞춥니다.
// 원은 "점선"으로 그리는데, 점선 한 칸의 길이를 원 둘레와 같게 하고
// 시작 위치를 밀어서(dashoffset) 점수만큼만 보이게 합니다. 0점이면 전부 밀리고 100점이면 전부 보입니다.
function setGauge(score) {
  const ring = document.getElementById("gauge-ring");
  ring.style.strokeDashoffset = RING_LENGTH * (1 - score / 100);
  ring.style.opacity = score === 0 ? 0 : 1; // 0점일 때 원 끝의 둥근 점이 남지 않게 숨깁니다.
  animateNumber(document.getElementById("score"), score);
  document.getElementById("result").setAttribute("data-level", levelOf(score));
}

// 영역별 작은 점수판(프로필 / 저장소 / 활동)의 숫자와 원을 맞춥니다.
// 작은 점수판 세 개는 profile.html에 미리 적어 두었고, 여기서는 값만 채웁니다.
// bonus: "고쳤다고 치고" 체크한 항목이 영역별로 더해 주는 점수. 예: { 프로필: 15 }
const MINI_RING_LENGTH = 2 * Math.PI * 26; // 작은 원의 둘레 (반지름 26)

function renderGroups(groups, bonus) {
  const box = document.getElementById("group-bars");

  groups.forEach(function (group, index) {
    const now = group.score + (bonus[group.name] || 0);
    const mini = box.children[index];
    mini.querySelector(".mini-number").textContent = now;
    mini.querySelector(".mini-max").textContent = "/ " + group.max;
    // 큰 점수판과 같은 방식: 원 둘레에서 비어 있어야 할 만큼 밀어 둡니다.
    const ring = mini.querySelector(".mini-ring");
    ring.style.strokeDashoffset = MINI_RING_LENGTH * (1 - now / group.max);
    ring.style.opacity = now === 0 ? 0 : 1; // 0점일 때 원 끝의 둥근 점이 남지 않게 숨깁니다.
  });
}

// ---------- 고쳤다고 치고 점수 보기 ----------
// 고칠 점의 체크 칸을 누르면, 그 항목을 고쳤을 때의 점수를 바로 계산해 점수판에 보여 줍니다.
// GitHub에 다시 묻지 않고 이미 계산해 둔 결과(report)만으로 더하기를 합니다.

let currentReport = null; // 지금 화면에 그려진 점검 결과
const checkedTodos = new Set(); // 체크한 고칠 점의 번호들

function updateSimulation() {
  const report = currentReport;
  let gain = 0; // 체크한 항목으로 더 받는 점수
  const bonus = {}; // 영역별로 더 받는 점수

  for (const index of checkedTodos) {
    const todo = report.todos[index];
    const lost = todo.max - todo.score;
    gain += lost;
    bonus[todo.group] = (bonus[todo.group] || 0) + lost;
  }

  setGauge(report.score + gain);
  renderGroups(report.groups, bonus);
  document.getElementById("score-kind").textContent = checkedTodos.size > 0 ? "고쳤을 때 예상 점수" : "프로필 점수";

  const summary = document.getElementById("todo-summary");
  if (checkedTodos.size > 0) {
    summary.textContent =
      "체크한 " + checkedTodos.size + "가지를 고치면 " + report.score + "점 → " + (report.score + gain) + "점이 됩니다.";
  } else {
    const what = report.quickCount === report.todos.length ? "아래 항목을 모두" : "위에서 " + report.quickCount + "가지만";
    summary.textContent =
      what + " 고치면 " + report.score + "점 → " + report.quickScore + "점이 됩니다.";
  }
}

// 점수판, 고칠 점, 잘한 점을 그립니다. report는 check.js의 checkProfile이 만든 결과입니다.
function renderCheck(report) {
  currentReport = report;

  document.getElementById("grade-title").textContent = report.grade.title;
  document.getElementById("grade-text").textContent = report.grade.text;

  // ----- 고칠 점 -----
  // 한 항목 = 한 줄. 왼쪽은 "고쳤다고 치기" 체크 칸, 오른쪽은 누르면 펼쳐지는 자세한 내용입니다.
  // <details>는 누르면 펼쳐지고 다시 누르면 접히는 HTML 기본 요소이고, <summary>가 항상 보이는 제목 줄입니다.
  const todoList = document.getElementById("todo-list");
  document.getElementById("todo-count").textContent = report.todos.length + "개";

  if (report.todos.length === 0) {
    todoList.append(el("p", "empty", "고칠 점이 없습니다. 모든 항목을 채웠습니다."));
    hide("todo-hint");
    hide("recheck-box");
  } else {
    show("todo-summary");
  }

  report.todos.forEach(function (todo, index) {
    const lost = todo.max - todo.score;
    const row = el("div", "todo");

    // 왼쪽: 체크 칸
    const label = el("label", "sim");
    const box = el("input");
    box.type = "checkbox";
    box.setAttribute("aria-label", todo.title + " 항목을 고쳤다고 치기 (+" + lost + "점)");
    box.addEventListener("change", function () {
      if (box.checked) {
        checkedTodos.add(index);
      } else {
        checkedTodos.delete(index);
      }
      row.classList.toggle("todo-checked", box.checked);
      updateSimulation();
    });
    label.append(box);

    // 오른쪽: 제목 줄 + 펼쳐지는 내용
    const detail = el("details", "todo-detail"); // 처음에는 모두 접혀 있습니다.

    // 제목 앞 모양 아이콘: 점수가 아예 없으면 세모, 일부만 받았으면 네모.
    // 색을 구분하기 어려운 사람도 모양으로 알 수 있습니다. (뜻은 제목 아래 줄에 글로도 나옵니다)
    const isNone = todo.score === 0;
    const title = el("h3", "todo-title");
    title.append(el("span", "state-icon " + (isNone ? "state-none" : "state-part")), todo.title);

    // 제목 아래 작은 줄: 어느 영역인지와 지금 상태
    const sub = el("span", "todo-sub");
    sub.append(
      el("span", "", todo.group),
      el("span", "", isNone ? "아직 없음" : "일부만 됨"),
      el("span", "points", "지금 " + todo.score + " / " + todo.max + "점"),
      el("span", "", "약 " + todo.minutes + "분")
    );
    const titleBox = el("div", "todo-title-box");
    titleBox.append(title, sub);

    const head = el("summary", "todo-head");
    // 오른쪽 꼬리표: 이 항목을 고치면 오르는 점수
    head.append(titleBox, el("span", "gain", "+" + lost + "점"));

    // 펼쳤을 때 나오는 내용: 지금 상태 → 왜 중요한지 → 고치는 순서 → 저장소 바로가기 → 예시 문구
    const body = el("div", "todo-body");
    body.append(el("p", "todo-found", todo.found), el("p", "todo-tip", todo.why));

    // 고치는 순서: 번호가 붙는 목록(<ol>)으로 만듭니다.
    const steps = el("ol", "steps");
    for (const step of todo.steps) {
      steps.append(el("li", "", step));
    }
    body.append(steps);

    // 고쳐야 할 저장소가 있으면 저장소마다 바로가기 링크를 만듭니다. 없으면 "GitHub에서 고치기" 링크 하나만 둡니다.
    if (todo.repos && todo.repos.length > 0) {
      body.append(renderRepoLinks(todo.repos));
    } else {
      const link = el("a", "todo-link", "GitHub에서 고치기");
      link.href = safeUrl(todo.fixUrl, "https://github.com/") || "https://github.com/";
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      body.append(link);
    }

    if (todo.examples && todo.examples.length > 0) {
      body.append(renderExamples(todo.examples));
    }

    detail.append(head, body);
    row.append(label, detail);
    todoList.append(row);
  });

  // ----- 잘한 점: 접어 둔 상자 안의 꼬리표 -----
  const doneList = document.getElementById("done-list");
  document.getElementById("done-count").textContent = report.dones.length + "개";

  if (report.dones.length === 0) {
    hide("done-fold"); // 보여 줄 것이 없으면 상자째 숨깁니다.
  }
  for (const done of report.dones) {
    const chip = el("li", "done-chip");
    chip.append(el("span", "done-mark", "✓"), el("span", "", done.title), el("span", "points", "+" + done.max));
    doneList.append(chip);
  }

  // 처음에는 아무것도 체크하지 않은 상태로 점수판을 그립니다.
  updateSimulation();
}

// ---------- 최근 점검 기록 ----------
// 점검한 아이디와 점수를 이 브라우저에 남겨 두면, 첫 화면에서 바로가기로 보여 줄 수 있습니다. (js/home.js)
// 최근 것부터 5개까지만 보관합니다.

function saveRecent(login, score) {
  try {
    let saved = JSON.parse(localStorage.getItem("git-check-recent"));
    if (!Array.isArray(saved)) saved = [];
    // 같은 아이디의 예전 기록은 빼고 맨 앞에 새로 넣습니다.
    const others = saved.filter((one) => one && String(one.login).toLowerCase() !== login.toLowerCase());
    const next = [{ login: login, score: score }].concat(others).slice(0, 5);
    localStorage.setItem("git-check-recent", JSON.stringify(next));
  } catch (error) {
    // 저장하지 못해도 점검 결과를 보는 데는 지장이 없습니다.
  }
}

// ---------- 지난 점수와 비교, 점수 기록 ----------
// localStorage: 브라우저를 껐다 켜도 남아 있는 저장 공간입니다.
// 아이디별로 점수가 바뀔 때마다 기록해 두고(최근 5번까지), 얼마나 올랐는지 보여 줍니다.
// (이 브라우저 안에만 저장되고 어디로도 보내지 않습니다)

function showScoreChange(login, score) {
  const key = "git-check-history:" + login.toLowerCase();
  try {
    let history = JSON.parse(localStorage.getItem(key));
    if (!Array.isArray(history)) history = [];
    history = history.filter((one) => typeof one === "number"); // 숫자가 아닌 값은 버립니다.

    const before = history.length > 0 ? history[history.length - 1] : null;

    // 지난 점검과 점수가 다를 때만 알려 주고, 기록에도 그때만 추가합니다.
    if (before !== null && before !== score) {
      const diff = score - before;
      const change = document.getElementById("score-change");
      change.textContent =
        "지난 점검보다 " + Math.abs(diff) + "점 " + (diff > 0 ? "올랐습니다" : "내려갔습니다") +
        " (" + before + "점 → " + score + "점)";
      change.hidden = false;
    }
    if (before !== score) {
      history = history.concat(score).slice(-5);
      localStorage.setItem(key, JSON.stringify(history));
    }

    // 기록이 3번 이상 쌓이면 흐름을 한 줄로 보여 줍니다. 예: 27 → 52 → 72
    if (history.length >= 3) {
      const line = document.getElementById("score-history");
      line.textContent = "점수 기록: " + history.join(" → ");
      line.hidden = false;
    }
  } catch (error) {
    // 저장 공간을 쓸 수 없는 브라우저에서는 비교 문구만 생략합니다.
  }
}

// ---------- 언제 가져온 결과인지, 조회를 몇 번 더 할 수 있는지 ----------

function showFetchInfo(result) {
  let text = "";

  if (result.savedAt) {
    // 10분 안에 본 결과를 다시 쓴 경우
    const minutes = Math.floor((Date.now() - result.savedAt) / 60000);
    text =
      (minutes < 1 ? "방금" : minutes + "분 전에") +
      " 가져와 저장해 둔 결과입니다. 프로필을 고쳤다면 '다시 검사'를 눌러 주세요.";
  } else if (result.rate) {
    // 한 번 점검에 요청을 3번 쓰므로, 남은 횟수를 3으로 나눈 만큼 더 점검할 수 있습니다.
    const checksLeft = Math.floor(result.rate.remaining / 3);
    text = "이 인터넷 연결에서 앞으로 약 " + checksLeft + "번 더 점검할 수 있습니다. (GitHub의 시간당 조회 제한)";
  }

  if (text) {
    document.getElementById("fetch-line").textContent = text;
    show("fetch-line");
  }
}

function renderRepos(repos, languages) {
  const grid = document.getElementById("repo-grid");

  if (repos.length === 0) {
    grid.replaceWith(el("p", "card empty", "아직 직접 만든 공개 저장소가 없습니다."));
    return;
  }

  // 언어 이름 → 색. 언어 비율 그래프와 같은 색을 씁니다.
  const colorOf = {};
  for (const language of languages) colorOf[language.name] = language.color;

  for (const repo of repos) {
    const card = el("article", "card repo-card");

    const title = el("h3", "repo-name");
    const link = el("a", "", repo.name);
    link.href = safeUrl(repo.url, "https://github.com/") || "https://github.com/";
    link.target = "_blank";
    link.rel = "noopener noreferrer"; // 새 탭으로 열린 페이지가 이 페이지를 건드리지 못하게 합니다.
    title.append(link);

    const desc = el("p", "repo-desc", repo.description || "설명이 아직 없습니다.");

    const meta = el("div", "repo-meta");
    if (repo.language) {
      const language = el("span");
      const dot = el("span", "dot");
      dot.style.background = colorOf[repo.language] || "var(--lang-other)";
      language.append(dot, repo.language);
      meta.append(language);
    }
    meta.append(el("span", "", "별 " + repo.stars + "개"));
    meta.append(el("span", "", timeAgo(repo.pushedAt) + " 수정"));

    card.append(title, desc, meta);
    grid.append(card);
  }
}

function renderLanguages(languages) {
  const card = document.getElementById("lang-card");

  if (languages.length === 0) {
    card.replaceWith(el("p", "card empty", "언어 정보가 아직 없습니다."));
    return;
  }

  // 위쪽 막대 그래프. 화면을 읽어 주는 프로그램을 위해 글로 된 설명도 붙입니다.
  const bar = el("div", "lang-bar");
  bar.setAttribute("role", "img");
  bar.setAttribute(
    "aria-label",
    "언어 비율: " + languages.map((l) => l.name + " " + l.percent + "%").join(", ")
  );
  for (const language of languages) {
    const part = el("div");
    // 비율만큼 가로 칸을 나눠 갖습니다. (예: 46, 31, 15, 8 → 46:31:15:8로 나뉨)
    part.style.flex = language.percent + " 1 0%";
    part.style.background = language.color;
    bar.append(part);
  }
  card.append(bar);

  // 아래쪽 목록
  for (const language of languages) {
    const row = el("div", "lang-row");
    const dot = el("span", "dot");
    dot.style.background = language.color;
    row.append(dot, el("span", "lang-name", language.name), el("span", "lang-percent", language.percent + "%"));
    card.append(row);
  }
}

function renderActivities(activities) {
  const card = document.getElementById("activity-card");

  if (activities.length === 0) {
    card.replaceWith(el("p", "card empty", "최근 공개 활동이 없습니다."));
    return;
  }

  for (const activity of activities) {
    const item = el("div", "activity");
    item.append(
      el("span", "activity-text", activity.text),
      el("span", "activity-meta", activity.repoName + " · " + timeAgo(activity.createdAt))
    );
    card.append(item);
  }
}

// ---------- 짧은 주소와 복사 버튼 ----------

// 복사할 주소. 처음에는 지금 주소 그대로이고, 점검에 성공하면 짧은 주소로 바뀝니다.
let shareUrl = window.location.href;

// 긴 주소(.../profile.html?id=sliows)를 짧은 주소(.../?sliows)로 바꿔서 화면에 보여 줍니다.
// 짧은 주소로 들어오면 js/home.js가 다시 이 결과 페이지로 보내 줍니다.
function showShortUrl(login) {
  // 내 컴퓨터에서 파일로 열었을 때(file:)는 짧은 주소가 동작하지 않으므로 그대로 둡니다.
  if (window.location.protocol === "file:") return;

  // new URL(".", 주소): 지금 주소에서 파일 이름을 떼고 폴더 주소만 남깁니다.
  shareUrl = new URL(".", window.location.href).href + "?" + encodeURIComponent(login);

  // 화면에는 https:// 를 떼고 보여 줍니다.
  document.getElementById("short-url").textContent = shareUrl.replace(/^https?:\/\//, "");
  show("share-line");
}

const copyButton = document.getElementById("copy-link");
copyButton.addEventListener("click", async function () {
  try {
    await navigator.clipboard.writeText(shareUrl);
    copyButton.textContent = "복사했습니다";
    setTimeout(function () {
      copyButton.textContent = "짧은 주소 복사";
    }, 2000);
  } catch (error) {
    // 복사가 막힌 브라우저에서는 주소창에서 직접 복사하도록 안내합니다.
    copyButton.textContent = "주소창에서 복사해 주세요";
  }
});

// ---------- 다시 검사 버튼 ----------
// GitHub에서 프로필을 고친 뒤 누르면, 저장해 둔 결과를 지우고 새로 가져와 점수를 다시 매깁니다.
// (GitHub 쪽 반영이 1분쯤 늦을 수 있습니다.)

// 주소가 profile.html?id=sliows 라면 "sliows"를 꺼냅니다.
const params = new URLSearchParams(window.location.search);
const username = cleanUsername(params.get("id"));

// 주소가 profile.html?demo=1 이면 GitHub에 묻지 않고 미리 넣어 둔 예시 계정을 보여 줍니다.
const isDemo = params.get("demo") === "1";

function recheck() {
  clearCache(username);
  window.location.reload();
}

// 다시 검사 버튼은 두 군데에 있습니다: 점수 상자 아래의 글자 버튼과, 고칠 점 목록 아래의 버튼.
document.getElementById("recheck").addEventListener("click", recheck);
document.getElementById("recheck-bottom").addEventListener("click", recheck);

// ---------- 시작 ----------

async function start() {
  if (isDemo) {
    document.title = "예시 결과 · 깃점검";
    show("demo-badge");
    hide("recheck"); // 예시 계정은 바뀌지 않으므로 다시 검사할 것이 없습니다.
    hide("recheck-box");
  } else if (username) {
    document.title = username + " 점검 결과 · 깃점검";
  }

  const result = isDemo ? { ok: true, data: getDemoPortfolio() } : await getPortfolio(username);
  if (!result.ok) {
    showProblem(result.reason, result.resetAt);
    return;
  }

  const data = result.data;
  renderProfile(data.profile, data.totalStars);
  const report = checkProfile(data.profile, data.repos);
  renderCheck(report);
  if (!isDemo) {
    showScoreChange(data.profile.login, report.score);
    showShortUrl(data.profile.login);
    saveRecent(data.profile.login, report.score);
    showFetchInfo(result);
  }

  // "결과 카드 저장" 버튼: 지금 결과를 그림 한 장으로 내려받습니다. (그림 그리기는 js/card.js)
  document.getElementById("save-card").addEventListener("click", function () {
    saveCard({
      name: data.profile.name || data.profile.login,
      login: data.profile.login,
      score: report.score,
      gradeTitle: report.grade.title,
      groups: report.groups,
      address: shareUrl.replace(/^https?:\/\//, "").replace(/^file:.*$/, "깃점검"),
      isDemo: isDemo,
    });
  });
  renderRepos(data.topRepos, data.languages);
  renderLanguages(data.languages);
  renderActivities(data.activities);

  hide("loading");
  show("content");
}

start();
