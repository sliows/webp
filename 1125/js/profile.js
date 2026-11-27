// 결과 페이지(profile.html)의 동작: 주소의 아이디를 읽고, GitHub 정보를 가져와 점검하고, 화면을 채웁니다.
// getPortfolio, cleanUsername, clearCache, timeAgo 는 js/github.js 에,
// checkProfile(점수 매기기)은 js/check.js 에, getDemoPortfolio(예시 계정)는 js/demo.js 에 있습니다.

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

function showProblem(reason) {
  const message = ERROR_MESSAGES[reason] || ERROR_MESSAGES.network;
  document.getElementById("problem-title").textContent = message.title;
  document.getElementById("problem-text").textContent = message.text;
  hide("loading");
  show("problem");
}

// ---------- 화면 채우기 ----------

function renderProfile(profile, totalStars) {
  const avatar = document.getElementById("avatar");
  const avatarUrl = safeUrl(profile.avatarUrl, "https://avatars.githubusercontent.com/");
  if (avatarUrl) avatar.src = avatarUrl;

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
  box.append(el("p", "examples-label", "예시 (복사해서 고쳐 쓰세요)"));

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

// 점수, 한 줄 평, 고칠 점, 잘한 점을 그립니다. report는 check.js의 checkProfile이 만든 결과입니다.
function renderCheck(report) {
  document.getElementById("score").textContent = report.score;
  document.getElementById("grade-title").textContent = report.grade.title;
  document.getElementById("grade-text").textContent = report.grade.text;
  document.getElementById("score-fill").style.width = report.score + "%";
  document.getElementById("score-bar").setAttribute("aria-label", "100점 만점에 " + report.score + "점");

  // ----- 고칠 점 -----
  const todoList = document.getElementById("todo-list");
  document.getElementById("todo-count").textContent = report.todos.length + "개";

  if (report.todos.length === 0) {
    todoList.append(el("p", "card empty", "고칠 점이 없습니다. 모든 항목을 채웠습니다."));
  } else {
    // "이것만 고치면 몇 점" 안내
    const summary = document.getElementById("todo-summary");
    const what = report.quickCount === report.todos.length ? "아래 항목을 모두" : "위에서 " + report.quickCount + "가지만";
    summary.textContent = what + " 고치면 " + report.score + "점 → " + report.quickScore + "점이 됩니다.";
    summary.hidden = false;
  }

  for (const todo of report.todos) {
    const card = el("article", "card todo");

    const head = el("div", "todo-head");
    head.append(
      el("h3", "todo-title", todo.title),
      el("span", "points", todo.score + " / " + todo.max + "점")
    );

    const link = el("a", "todo-link", "GitHub에서 고치기");
    link.href = safeUrl(todo.fixUrl, "https://github.com/") || "https://github.com/";
    link.target = "_blank";
    link.rel = "noopener noreferrer";

    card.append(head, el("p", "todo-found", todo.found), el("p", "todo-tip", todo.tip));
    if (todo.examples.length > 0) {
      card.append(renderExamples(todo.examples));
    }
    card.append(link);
    todoList.append(card);
  }

  // ----- 잘한 점 -----
  const doneList = document.getElementById("done-list");
  document.getElementById("done-count").textContent = report.dones.length + "개";

  if (report.dones.length === 0) {
    doneList.replaceWith(el("p", "card empty", "아직 만점인 항목이 없습니다. 고칠 점부터 하나씩 채워 보세요."));
    return;
  }

  for (const done of report.dones) {
    const row = el("div", "done");
    row.append(
      el("span", "done-mark", "✓"),
      el("span", "done-title", done.title),
      el("span", "points", "+" + done.max)
    );
    doneList.append(row);
  }
}

// ---------- 지난 점수와 비교 ----------
// localStorage: 브라우저를 껐다 켜도 남아 있는 저장 공간입니다. 아이디별로 마지막 점수를 기억해 둡니다.
// (이 브라우저 안에만 저장되고 어디로도 보내지 않습니다)

function showScoreChange(login, score) {
  const key = "git-check-score:" + login.toLowerCase();
  try {
    const before = Number(localStorage.getItem(key));
    const hadBefore = localStorage.getItem(key) !== null;

    if (hadBefore && before !== score) {
      const diff = score - before;
      const change = document.getElementById("score-change");
      change.textContent =
        "지난 점검보다 " + Math.abs(diff) + "점 " + (diff > 0 ? "올랐습니다" : "내려갔습니다") +
        " (" + before + "점 → " + score + "점)";
      change.hidden = false;
    }
    localStorage.setItem(key, String(score));
  } catch (error) {
    // 저장 공간을 쓸 수 없는 브라우저에서는 비교 문구만 생략합니다.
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
      dot.style.background = colorOf[repo.language] || "#C4CBD3";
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

document.getElementById("recheck").addEventListener("click", function () {
  clearCache(username);
  window.location.reload();
});

// ---------- 시작 ----------

async function start() {
  if (isDemo) {
    document.title = "예시 결과 · 깃점검";
    show("demo-badge");
    hide("recheck"); // 예시 계정은 바뀌지 않으므로 다시 검사할 것이 없습니다.
  } else if (username) {
    document.title = username + " 점검 결과 · 깃점검";
  }

  const result = isDemo ? { ok: true, data: getDemoPortfolio() } : await getPortfolio(username);
  if (!result.ok) {
    showProblem(result.reason);
    return;
  }

  const data = result.data;
  renderProfile(data.profile, data.totalStars);
  const report = checkProfile(data.profile, data.repos);
  renderCheck(report);
  if (!isDemo) {
    showScoreChange(data.profile.login, report.score);
    showShortUrl(data.profile.login);
  }
  renderRepos(data.topRepos, data.languages);
  renderLanguages(data.languages);
  renderActivities(data.activities);

  hide("loading");
  show("content");
}

start();
