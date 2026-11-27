// 첫 화면(index.html)의 동작: 아이디를 확인하고 결과 페이지로 보냅니다.
// isValidUsername, cleanUsername 은 js/github.js 에 있습니다.

// ---------- 짧은 주소 ----------
// 주소가 .../1125/?sliows 처럼 물음표 뒤에 아이디만 있으면 바로 결과 페이지로 보냅니다.
// 단축 주소 서비스(bit.ly 등)와 같은 원리입니다: 짧은 주소로 들어온 사람을 원래의 긴 주소로 "이동"시킵니다.
// 긴 주소: .../1125/profile.html?id=sliows   →   짧은 주소: .../1125/?sliows
const shortId = window.location.search.slice(1); // 맨 앞의 "?"를 뗀 나머지
if (isValidUsername(shortId)) {
  // replace: 뒤로 가기를 눌렀을 때 이 짧은 주소로 돌아와 또 이동하는 일이 없게 합니다.
  window.location.replace("profile.html?id=" + encodeURIComponent(shortId));
}

// ---------- 아이디 입력 폼 ----------
const form = document.getElementById("id-form");
const input = document.getElementById("gh-id");
const errorText = document.getElementById("gh-id-error");

function showError(message) {
  errorText.textContent = message;
  errorText.hidden = false;
  input.setAttribute("aria-invalid", "true");
  input.focus();
}

form.addEventListener("submit", function (event) {
  // 폼의 기본 동작(페이지 새로고침)을 막고 직접 처리합니다.
  event.preventDefault();

  const username = cleanUsername(input.value);

  if (!username) {
    showError("GitHub 아이디를 입력해 주세요.");
    return;
  }
  if (!isValidUsername(username)) {
    showError("아이디는 영문, 숫자, 하이픈(-)만 쓸 수 있습니다.");
    return;
  }

  // 결과 페이지로 이동합니다. 아이디는 주소 뒤에 ?id=아이디 모양으로 붙습니다.
  window.location.href = "profile.html?id=" + encodeURIComponent(username);
});

// ---------- 최근 점검 기록 ----------
// 결과 페이지(js/profile.js의 saveRecent)가 이 브라우저에 남겨 둔 기록을 바로가기로 보여 줍니다.

const recentSection = document.getElementById("recent");
const recentList = document.getElementById("recent-list");

function renderRecent() {
  let saved = [];
  try {
    saved = JSON.parse(localStorage.getItem("git-check-recent"));
  } catch (error) {
    saved = [];
  }
  if (!Array.isArray(saved)) saved = [];

  // 저장된 값도 그대로 믿지 않습니다. 아이디 규칙에 맞고 점수가 숫자인 것만 씁니다.
  const records = saved.filter(
    (one) => one && typeof one.login === "string" && isValidUsername(one.login) && typeof one.score === "number"
  );

  recentList.replaceChildren();
  for (const record of records) {
    const link = document.createElement("a");
    link.className = "recent-chip";
    link.href = "profile.html?id=" + encodeURIComponent(record.login);

    const name = document.createElement("span");
    name.className = "recent-name";
    name.textContent = record.login;

    const score = document.createElement("span");
    score.className = "recent-score";
    score.textContent = record.score + "점";

    link.append(name, score);
    recentList.append(link);
  }
  recentSection.hidden = records.length === 0;
}

document.getElementById("recent-clear").addEventListener("click", function () {
  try {
    localStorage.removeItem("git-check-recent");
  } catch (error) {
    // 지우지 못해도 화면에서는 숨깁니다.
  }
  recentSection.hidden = true;
});

renderRecent();

// ---------- 아래쪽 "내 프로필 점검하기" 버튼 ----------
// 맨 위 입력칸으로 올라가서 바로 입력할 수 있게 커서를 넣어 줍니다.
document.getElementById("cta-button").addEventListener("click", function (event) {
  event.preventDefault();
  input.scrollIntoView({ block: "center" });
  input.focus();
});
