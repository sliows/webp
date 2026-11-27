// 프로필 점검 규칙을 모아 둔 파일입니다.
// GitHub에서 가져온 정보를 10가지 항목으로 채점해서 점수와 "고칠 점"을 만듭니다.
// 규칙을 바꾸거나 더하고 싶으면 이 파일만 고치면 됩니다.
// (배점을 바꾸면 index.html의 "무엇을 점검하나요" 표도 같이 고쳐야 합니다)

const SETTINGS_URL = "https://github.com/settings/profile";
const NEW_REPO_URL = "https://github.com/new";
const RECENT_DAYS = 30; // "최근 활동"으로 인정하는 기간
const ENOUGH_REPOS = 3; // 저장소가 이만큼 있으면 만점

// 프로필 설정 화면으로 가는 길. 여러 항목이 같이 씁니다.
const OPEN_SETTINGS = "GitHub 오른쪽 위의 프로필 사진을 누르고 Settings로 들어갑니다.";
const SAVE_PROFILE = "맨 아래 Update profile 버튼을 누릅니다.";
const OPEN_ABOUT = "저장소 페이지 오른쪽 About 옆의 톱니바퀴를 누릅니다.";

// 비율로 점수를 주는 항목에 씁니다. 예: 저장소 4개 중 3개에 설명이 있으면 20점의 3/4 = 15점
function ratioScore(max, good, total) {
  return total === 0 ? 0 : Math.round((max * good) / total);
}

// 무엇을 만든 것인지 알 수 없는 저장소 이름인지 확인합니다. 예: asd, test, untitled, a, 1234
const VAGUE_NAMES = [
  "test", "tests", "testing", "asd", "asdf", "asdasd", "qwe", "qwer", "qwerty", "abc", "abcd",
  "untitled", "new", "new-repo", "repo", "repository", "project", "my-project", "sample",
  "example", "temp", "tmp", "hello", "hello-world", "demo", "foo", "bar",
];

function isVagueName(name) {
  const lower = name.toLowerCase();
  if (lower.length <= 2) return true; // 한두 글자
  if (/^\d+$/.test(lower)) return true; // 숫자만
  if (/^(.)\1+$/.test(lower)) return true; // 같은 글자만 반복 (aaa, 111)
  if (/^(test|temp|tmp|new|repo|project|untitled)[-_]?\d*$/.test(lower)) return true; // test1, repo-2
  return VAGUE_NAMES.includes(lower);
}

// profile: 프로필 정보, repos: 직접 만든 공개 저장소 전체 (github.js에서 정리한 모양)
//
// 점검 항목 하나는 아래 모양의 묶음입니다.
//   group    어느 영역인지 ("프로필" | "저장소" | "활동")
//   title    항목 이름
//   max      만점            score  받은 점수
//   found    지금 상태 (한 줄)
//   why      왜 중요한지 (한 줄)
//   steps    고치는 순서 (위에서부터 따라 하면 됨)
//   minutes  고치는 데 걸리는 대략의 시간(분)
//   fixUrl   고치러 갈 주소
//   repos    고쳐야 할 저장소 목록 (있을 때만). 화면에서 저장소마다 바로가기 링크가 됩니다.
//   examples 그대로 복사해 쓸 수 있는 예시 문구 (있을 때만)
function checkProfile(profile, repos) {
  const items = [];
  const total = repos.length;
  const firstRepoUrl = total > 0 ? repos[0].url : NEW_REPO_URL;

  // ================= 프로필 (40점) =================

  // 1) 이름 (10점)
  items.push({
    group: "프로필",
    title: "이름을 적었다",
    max: 10,
    score: profile.name ? 10 : 0,
    found: profile.name ? "이름: " + profile.name : "이름 칸이 비어 있습니다.",
    why: "아이디만 있으면 누구인지 알기 어렵습니다.",
    steps: [OPEN_SETTINGS, "Name 칸에 이름을 적습니다.", SAVE_PROFILE],
    minutes: 1,
    fixUrl: SETTINGS_URL,
  });

  // 2) 한 줄 소개 (15점)
  items.push({
    group: "프로필",
    title: "한 줄 소개를 적었다",
    max: 15,
    score: profile.bio ? 15 : 0,
    found: profile.bio ? "소개가 있습니다." : "소개(Bio) 칸이 비어 있습니다.",
    why: "처음 보는 사람이 가장 먼저 읽는 한 줄입니다.",
    steps: [
      OPEN_SETTINGS,
      "Bio 칸에 무엇을 공부하고 무엇에 관심 있는지 한두 문장으로 적습니다.",
      SAVE_PROFILE,
    ],
    minutes: 1,
    fixUrl: SETTINGS_URL,
    examples: [
      "소프트웨어학과 2학년. 웹 개발을 공부하고 있습니다.",
      "HTML, CSS, JavaScript로 작은 서비스를 만들고 있습니다.",
      "문제를 끝까지 파고드는 것을 좋아하는 개발자 지망생입니다.",
    ],
  });

  // 3) 연락 수단 (5점): 블로그 주소나 공개 이메일
  const hasContact = Boolean(profile.blog || profile.email);
  items.push({
    group: "프로필",
    title: "연락처나 링크가 있다",
    max: 5,
    score: hasContact ? 5 : 0,
    found: hasContact ? "블로그 주소 또는 이메일이 공개되어 있습니다." : "블로그 주소와 공개 이메일이 모두 없습니다.",
    why: "관심이 생긴 사람이 연락하거나 더 살펴볼 곳이 필요합니다.",
    steps: [
      OPEN_SETTINGS,
      "URL 칸에 블로그나 포트폴리오 주소를 넣거나, Public email에서 공개할 이메일을 고릅니다.",
      SAVE_PROFILE,
    ],
    minutes: 2,
    fixUrl: SETTINGS_URL,
  });

  // 4) 프로필 README (10점): 아이디와 똑같은 이름의 저장소를 만들면 그 README가 프로필 맨 위에 보입니다.
  const hasProfileReadme = repos.some((repo) => repo.name.toLowerCase() === profile.login.toLowerCase());
  items.push({
    group: "프로필",
    title: "프로필 README가 있다",
    max: 10,
    score: hasProfileReadme ? 10 : 0,
    found: hasProfileReadme
      ? "'" + profile.login + "' 저장소가 있습니다."
      : "'" + profile.login + "' 이름의 저장소가 없습니다.",
    why: "프로필 맨 위에 자기소개가 크게 나옵니다.",
    steps: [
      "GitHub 오른쪽 위의 + 버튼에서 New repository를 누릅니다.",
      "저장소 이름을 내 아이디(" + profile.login + ")와 똑같이 적습니다.",
      "Public을 고르고 Add a README file에 체크한 뒤 만듭니다.",
      "만들어진 README를 고쳐 자기소개를 적습니다.",
    ],
    minutes: 5,
    fixUrl: NEW_REPO_URL,
    examples: [
      "## 안녕하세요, " + (profile.name || profile.login) + "입니다\n\n" +
        "- 소프트웨어학과에서 공부하고 있습니다.\n" +
        "- 요즘 공부하는 것: HTML, CSS, JavaScript\n" +
        "- 만들어 본 것: (프로젝트 이름과 주소)\n" +
        "- 연락: (이메일 주소)",
    ],
  });

  // ================= 저장소 (50점) =================

  // 5) 저장소 개수 (10점): 3개 이상이면 만점, 그보다 적으면 개수만큼
  items.push({
    group: "저장소",
    title: "직접 만든 공개 저장소가 " + ENOUGH_REPOS + "개 이상이다",
    max: 10,
    score: ratioScore(10, Math.min(total, ENOUGH_REPOS), ENOUGH_REPOS),
    found: "직접 만든 공개 저장소: " + total + "개",
    why: "보여 줄 것이 있어야 평가받을 수 있습니다.",
    steps: [
      "수업 과제나 연습 프로젝트 중에서 올릴 것을 고릅니다.",
      "GitHub 오른쪽 위의 + 버튼에서 New repository를 눌러 공개 저장소를 만듭니다.",
      "Add file → Upload files로 파일을 올립니다.",
    ],
    minutes: 10,
    fixUrl: NEW_REPO_URL,
  });

  // 6) 저장소 설명 (20점): 설명이 있는 저장소의 비율
  const noDescription = repos.filter((repo) => !repo.description);
  items.push({
    group: "저장소",
    title: "저장소마다 설명이 있다",
    max: 20,
    score: ratioScore(20, total - noDescription.length, total),
    found:
      total === 0
        ? "저장소가 없어 확인할 수 없습니다."
        : noDescription.length === 0
          ? "모든 저장소에 설명이 있습니다."
          : "설명이 없는 저장소가 " + noDescription.length + "개 있습니다.",
    why: "저장소 목록에서는 이름과 설명만 보입니다. 설명이 없으면 무엇인지 알 수 없습니다.",
    steps: [
      "아래 바로가기에서 저장소를 하나씩 엽니다.",
      OPEN_ABOUT,
      "Description에 무엇을 만든 것인지 한 문장으로 적고 Save changes를 누릅니다.",
    ],
    minutes: 2,
    fixUrl: noDescription.length > 0 ? noDescription[0].url : firstRepoUrl,
    repos: noDescription,
    examples: [
      "웹프로그래밍 수업 과제 모음 (HTML, CSS, JavaScript)",
      "할 일을 프로젝트별로 관리하는 웹 앱",
      "알고리즘 문제 풀이 기록",
    ],
  });

  // 7) 주제 태그 (5점): 태그(topics)가 하나라도 붙은 저장소의 비율
  const noTopics = repos.filter((repo) => repo.topics.length === 0);
  items.push({
    group: "저장소",
    title: "저장소에 주제 태그가 있다",
    max: 5,
    score: ratioScore(5, total - noTopics.length, total),
    found:
      total === 0
        ? "저장소가 없어 확인할 수 없습니다."
        : noTopics.length === 0
          ? "모든 저장소에 태그가 있습니다."
          : "태그가 없는 저장소가 " + noTopics.length + "개 있습니다.",
    why: "어떤 기술을 썼는지 한눈에 보입니다.",
    steps: [
      "아래 바로가기에서 저장소를 하나씩 엽니다.",
      OPEN_ABOUT,
      "Topics에 html, javascript처럼 쓴 기술을 적고 Save changes를 누릅니다.",
    ],
    minutes: 2,
    fixUrl: noTopics.length > 0 ? noTopics[0].url : firstRepoUrl,
    repos: noTopics,
    examples: ["html", "css", "javascript", "portfolio"],
  });

  // 8) 저장소 이름 (5점): 이름만 보고 무엇인지 알 수 있는 저장소의 비율
  const vagueNames = repos.filter((repo) => isVagueName(repo.name));
  items.push({
    group: "저장소",
    title: "저장소 이름만 봐도 무엇인지 알 수 있다",
    max: 5,
    score: ratioScore(5, total - vagueNames.length, total),
    found:
      total === 0
        ? "저장소가 없어 확인할 수 없습니다."
        : vagueNames.length === 0
          ? "모든 저장소 이름이 내용을 알려 줍니다."
          : "무엇인지 알기 어려운 이름이 " + vagueNames.length + "개 있습니다.",
    why: "asd, test 같은 이름은 무엇을 만든 것인지 알려 주지 못합니다.",
    steps: [
      "아래 바로가기에서 저장소를 엽니다.",
      "저장소 위쪽의 Settings 탭을 누릅니다.",
      "Repository name을 내용이 드러나는 이름으로 바꾸고 Rename을 누릅니다.",
      "주의: 이름을 바꾸면 저장소 주소도 함께 바뀝니다. 다른 곳에 적어 둔 주소가 있으면 같이 고칩니다.",
    ],
    minutes: 2,
    fixUrl: vagueNames.length > 0 ? vagueNames[0].url : firstRepoUrl,
    repos: vagueNames,
    examples: ["todo-app", "web-class-homework", "algorithm-practice"],
  });

  // 9) 결과물 주소 (10점): 실제로 열리는 주소가 걸린 저장소가 하나라도 있는지
  const withDemo = repos.filter((repo) => repo.homepage || repo.hasPages);
  items.push({
    group: "저장소",
    title: "실제로 열리는 결과물 주소가 있다",
    max: 10,
    score: withDemo.length > 0 ? 10 : 0,
    found:
      withDemo.length > 0
        ? "결과물 주소가 있는 저장소: " + withDemo.slice(0, 4).map((repo) => repo.name).join(", ")
        : "결과물 주소(Website)나 GitHub Pages가 켜진 저장소가 없습니다.",
    why: "코드를 읽지 않아도 결과를 바로 볼 수 있습니다.",
    steps: [
      "웹사이트라면 저장소의 Settings → Pages에서 GitHub Pages를 켭니다.",
      OPEN_ABOUT,
      "Website 칸에 결과물 주소를 넣고 Save changes를 누릅니다.",
    ],
    minutes: 5,
    fixUrl: firstRepoUrl,
  });

  // ================= 활동 (10점) =================

  // 10) 최근 활동 (10점): 최근 30일 안에 코드를 올린 저장소가 있는지
  const newest = repos.map((repo) => repo.pushedAt).sort().pop(); // 가장 최근 날짜
  const daysAgo = newest ? Math.floor((Date.now() - new Date(newest).getTime()) / 86400000) : null;
  const isRecent = daysAgo !== null && daysAgo <= RECENT_DAYS;
  items.push({
    group: "활동",
    title: "최근 " + RECENT_DAYS + "일 안에 코드를 올렸다",
    max: 10,
    score: isRecent ? 10 : 0,
    found:
      daysAgo === null
        ? "코드를 올린 기록이 없습니다."
        : daysAgo === 0
          ? "마지막으로 코드를 올린 날: 오늘"
          : "마지막으로 코드를 올린 날: " + daysAgo + "일 전",
    why: "최근 기록이 있어야 지금도 하고 있다는 것이 보입니다.",
    steps: ["하던 프로젝트를 조금이라도 고칩니다.", "고친 내용을 GitHub에 올립니다(커밋, 푸시)."],
    minutes: 10,
    fixUrl: firstRepoUrl,
  });

  // ================= 합계와 한 줄 평 =================

  const score = items.reduce((sum, one) => sum + one.score, 0);

  // 고칠 점: 잃은 점수가 큰 것부터 보여 줍니다.
  const todos = items
    .filter((one) => one.score < one.max)
    .sort((a, b) => (b.max - b.score) - (a.max - a.score));

  // 위에서 3개만 고쳤을 때의 예상 점수. "얼마나 오르는지"가 보여야 고칠 마음이 생깁니다.
  const quickCount = Math.min(3, todos.length);
  const quickGain = todos.slice(0, quickCount).reduce((sum, one) => sum + (one.max - one.score), 0);

  let grade;
  if (score >= 90) {
    grade = { title: "바로 보여 줘도 좋은 프로필입니다", text: "이력서에 주소를 그대로 적어도 됩니다." };
  } else if (score >= 70) {
    grade = { title: "조금만 다듬으면 됩니다", text: "아래 고칠 점 몇 가지만 채우면 충분합니다." };
  } else if (score >= 40) {
    grade = { title: "채울 곳이 꽤 남아 있습니다", text: "점수가 큰 항목부터 하나씩 고쳐 보세요." };
  } else {
    grade = { title: "이제 시작하는 프로필입니다", text: "대부분 몇 분이면 고칠 수 있는 항목입니다. 위에서부터 해 보세요." };
  }

  // 영역별 점수: 어느 쪽이 약한지 한눈에 보이게 합니다. 예: { name: "프로필", score: 10, max: 40 }
  const groups = ["프로필", "저장소", "활동"].map((name) => {
    const mine = items.filter((one) => one.group === name);
    return {
      name: name,
      score: mine.reduce((sum, one) => sum + one.score, 0),
      max: mine.reduce((sum, one) => sum + one.max, 0),
    };
  });

  return {
    score: score,
    grade: grade,
    groups: groups,
    todos: todos,
    dones: items.filter((one) => one.score === one.max),
    quickCount: quickCount, // 먼저 고칠 항목 수 (최대 3)
    quickScore: score + quickGain, // 그것만 고쳤을 때 점수
  };
}
