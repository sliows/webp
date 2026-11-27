// 프로필 점검 규칙을 모아 둔 파일입니다.
// GitHub에서 가져온 정보를 9가지 항목으로 채점해서 점수와 "고칠 점"을 만듭니다.
// 규칙을 바꾸거나 더하고 싶으면 이 파일만 고치면 됩니다.

const SETTINGS_URL = "https://github.com/settings/profile";
const RECENT_DAYS = 30; // "최근 활동"으로 인정하는 기간
const ENOUGH_REPOS = 3; // 저장소가 이만큼 있으면 만점

// 저장소 이름을 "a, b, c 외 2개" 모양으로 줄여서 보여 줍니다.
function listNames(repos) {
  const names = repos.slice(0, 4).map((repo) => repo.name).join(", ");
  return repos.length > 4 ? names + " 외 " + (repos.length - 4) + "개" : names;
}

// 점검 항목 하나를 만듭니다.
//   title: 항목 이름          max: 만점            score: 받은 점수
//   found: 지금 상태          tip: 고치는 방법     fixUrl: 고치러 갈 주소
//   examples: 그대로 복사해 쓸 수 있는 예시 문구 (없으면 생략)
function item(title, max, score, found, tip, fixUrl, examples) {
  return {
    title: title,
    max: max,
    score: score,
    found: found,
    tip: tip,
    fixUrl: fixUrl,
    examples: examples || [],
  };
}

// 비율로 점수를 주는 항목에 씁니다. 예: 저장소 4개 중 3개에 설명이 있으면 20점의 3/4 = 15점
function ratioScore(max, good, total) {
  return total === 0 ? 0 : Math.round((max * good) / total);
}

// profile: 프로필 정보, repos: 직접 만든 공개 저장소 전체 (github.js에서 정리한 모양)
function checkProfile(profile, repos) {
  const items = [];
  const total = repos.length;
  const firstRepoUrl = total > 0 ? repos[0].url : "https://github.com/new";

  // ----- 프로필 -----

  // 1) 이름 (10점)
  items.push(
    item(
      "이름을 적었다",
      10,
      profile.name ? 10 : 0,
      profile.name ? "이름: " + profile.name : "이름 칸이 비어 있습니다.",
      "프로필 설정의 Name 칸에 이름을 적습니다. 아이디만 있으면 누구인지 알기 어렵습니다.",
      SETTINGS_URL
    )
  );

  // 2) 한 줄 소개 (15점)
  items.push(
    item(
      "한 줄 소개를 적었다",
      15,
      profile.bio ? 15 : 0,
      profile.bio ? "소개가 있습니다." : "소개(Bio) 칸이 비어 있습니다.",
      "프로필 설정의 Bio 칸에 무엇을 공부하고 무엇에 관심 있는지 한두 문장으로 적습니다.",
      SETTINGS_URL,
      [
        "소프트웨어학과 2학년. 웹 개발을 공부하고 있습니다.",
        "HTML, CSS, JavaScript로 작은 서비스를 만들고 있습니다.",
        "문제를 끝까지 파고드는 것을 좋아하는 개발자 지망생입니다.",
      ]
    )
  );

  // 3) 연락 수단 (5점): 블로그 주소나 공개 이메일
  const hasContact = Boolean(profile.blog || profile.email);
  items.push(
    item(
      "연락처나 링크가 있다",
      5,
      hasContact ? 5 : 0,
      hasContact ? "블로그 주소 또는 이메일이 공개되어 있습니다." : "블로그 주소와 공개 이메일이 모두 없습니다.",
      "프로필 설정에서 블로그나 포트폴리오 주소, 또는 공개 이메일을 넣습니다. 연락할 방법이 생깁니다.",
      SETTINGS_URL
    )
  );

  // 4) 프로필 README (10점): 아이디와 똑같은 이름의 저장소를 만들면 그 README가 프로필 맨 위에 보입니다.
  const hasProfileReadme = repos.some((repo) => repo.name.toLowerCase() === profile.login.toLowerCase());
  items.push(
    item(
      "프로필 README가 있다",
      10,
      hasProfileReadme ? 10 : 0,
      hasProfileReadme ? "'" + profile.login + "' 저장소가 있습니다." : "'" + profile.login + "' 이름의 저장소가 없습니다.",
      "아이디와 똑같은 이름(" + profile.login + ")으로 공개 저장소를 만들고 README를 쓰면, 그 내용이 프로필 맨 위에 자기소개로 나옵니다.",
      "https://github.com/new",
      [
        "## 안녕하세요, " + (profile.name || profile.login) + "입니다\n\n" +
          "- 소프트웨어학과에서 공부하고 있습니다.\n" +
          "- 요즘 공부하는 것: HTML, CSS, JavaScript\n" +
          "- 만들어 본 것: (프로젝트 이름과 주소)\n" +
          "- 연락: (이메일 주소)",
      ]
    )
  );

  // ----- 저장소 -----

  // 5) 저장소 개수 (10점): 3개 이상이면 만점, 그보다 적으면 개수만큼
  items.push(
    item(
      "직접 만든 공개 저장소가 " + ENOUGH_REPOS + "개 이상이다",
      10,
      ratioScore(10, Math.min(total, ENOUGH_REPOS), ENOUGH_REPOS),
      "직접 만든 공개 저장소: " + total + "개",
      "수업 과제나 작은 연습 프로젝트도 저장소로 올려 둡니다. 보여 줄 것이 있어야 평가받을 수 있습니다.",
      "https://github.com/new"
    )
  );

  // 6) 저장소 설명 (20점): 설명이 있는 저장소의 비율
  const noDescription = repos.filter((repo) => !repo.description);
  items.push(
    item(
      "저장소마다 설명이 있다",
      20,
      ratioScore(20, total - noDescription.length, total),
      total === 0
        ? "저장소가 없어 확인할 수 없습니다."
        : noDescription.length === 0
          ? "모든 저장소에 설명이 있습니다."
          : "설명이 없는 저장소 " + noDescription.length + "개: " + listNames(noDescription),
      "저장소 페이지 오른쪽 About 옆 톱니바퀴를 눌러 Description에 한 문장을 적습니다. 목록에서 이름만 보고는 무엇인지 알 수 없습니다.",
      noDescription.length > 0 ? noDescription[0].url : firstRepoUrl,
      [
        "웹프로그래밍 수업 과제 모음 (HTML, CSS, JavaScript)",
        "할 일을 프로젝트별로 관리하는 웹 앱",
        "알고리즘 문제 풀이 기록",
      ]
    )
  );

  // 7) 주제 태그 (10점): 태그(topics)가 하나라도 붙은 저장소의 비율
  const noTopics = repos.filter((repo) => repo.topics.length === 0);
  items.push(
    item(
      "저장소에 주제 태그가 있다",
      10,
      ratioScore(10, total - noTopics.length, total),
      total === 0
        ? "저장소가 없어 확인할 수 없습니다."
        : noTopics.length === 0
          ? "모든 저장소에 태그가 있습니다."
          : "태그가 없는 저장소 " + noTopics.length + "개: " + listNames(noTopics),
      "About 옆 톱니바퀴의 Topics에 html, javascript 같은 태그를 붙입니다. 어떤 기술을 썼는지 한눈에 보입니다.",
      noTopics.length > 0 ? noTopics[0].url : firstRepoUrl,
      ["html", "css", "javascript", "portfolio"]
    )
  );

  // 8) 결과물 주소 (10점): 실제로 열리는 주소가 걸린 저장소가 하나라도 있는지
  const withDemo = repos.filter((repo) => repo.homepage || repo.hasPages);
  items.push(
    item(
      "실제로 열리는 결과물 주소가 있다",
      10,
      withDemo.length > 0 ? 10 : 0,
      withDemo.length > 0
        ? "결과물 주소가 있는 저장소: " + listNames(withDemo)
        : "결과물 주소(Website)나 GitHub Pages가 켜진 저장소가 없습니다.",
      "웹사이트라면 GitHub Pages를 켜고, About의 Website 칸에 주소를 넣습니다. 코드를 읽지 않아도 결과를 바로 볼 수 있습니다.",
      firstRepoUrl
    )
  );

  // ----- 활동 -----

  // 9) 최근 활동 (10점): 최근 30일 안에 코드를 올린 저장소가 있는지
  const newest = repos.map((repo) => repo.pushedAt).sort().pop(); // 가장 최근 날짜
  const daysAgo = newest ? Math.floor((Date.now() - new Date(newest).getTime()) / 86400000) : null;
  const isRecent = daysAgo !== null && daysAgo <= RECENT_DAYS;
  items.push(
    item(
      "최근 " + RECENT_DAYS + "일 안에 코드를 올렸다",
      10,
      isRecent ? 10 : 0,
      daysAgo === null
        ? "코드를 올린 기록이 없습니다."
        : daysAgo === 0
          ? "마지막으로 코드를 올린 날: 오늘"
          : "마지막으로 코드를 올린 날: " + daysAgo + "일 전",
      "작은 수정이라도 꾸준히 올립니다. 최근 기록이 있어야 지금도 하고 있다는 것이 보입니다.",
      firstRepoUrl
    )
  );

  // ----- 합계와 한 줄 평 -----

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
    grade = { title: "이제 시작하는 프로필입니다", text: "대부분 5분이면 고칠 수 있는 항목입니다. 위에서부터 해 보세요." };
  }

  return {
    score: score,
    grade: grade,
    todos: todos,
    dones: items.filter((one) => one.score === one.max),
    quickCount: quickCount, // 먼저 고칠 항목 수 (최대 3)
    quickScore: score + quickGain, // 그것만 고쳤을 때 점수
  };
}
