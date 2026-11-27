// GitHub에서 한 사람의 공개 정보를 가져와 화면에서 쓰기 좋게 정리하는 파일입니다.
// index.html과 profile.html이 둘 다 이 파일을 먼저 불러옵니다.
// (점수를 매기는 규칙은 js/check.js에 따로 있습니다.)

const API_URL = "https://api.github.com";

// 같은 사람의 결과를 10분 동안 브라우저에 저장해 두고 다시 씁니다.
// 로그인 없이 GitHub API를 부르면 한 시간에 부를 수 있는 횟수가 적어서(약 60번),
// 새로고침할 때마다 다시 부르면 금방 막히기 때문입니다.
const CACHE_MINUTES = 10;

// GitHub 아이디 규칙: 영문, 숫자, 하이픈(-)만. 1~39자. 하이픈으로 시작하거나 끝날 수 없음.
// 주소에 넣기 전에 이 규칙으로 걸러서 "../" 같은 이상한 값이 API 주소에 섞이지 않게 합니다.
const USERNAME_RULE = /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/;

function isValidUsername(value) {
  return USERNAME_RULE.test(value);
}

// "https://github.com/sliows" 나 "@sliows" 처럼 넣어도 아이디만 남깁니다.
function cleanUsername(value) {
  return String(value || "")
    .trim()
    .replace(/^https?:\/\/(www\.)?github\.com\//i, "")
    .replace(/^@/, "")
    .replace(/\/.*$/, "");
}

// ---------- 날짜를 "3일 전" 같은 말로 바꾸기 ----------

function timeAgo(isoDate) {
  // Intl.RelativeTimeFormat은 브라우저에 원래 들어 있는 기능입니다.
  const formatter = new Intl.RelativeTimeFormat("ko", { numeric: "auto" });
  const seconds = Math.round((new Date(isoDate).getTime() - Date.now()) / 1000);
  const abs = Math.abs(seconds);

  const HOUR = 3600;
  const DAY = 24 * HOUR;
  const MONTH = 30 * DAY;
  const YEAR = 365 * DAY;

  if (abs < HOUR) return formatter.format(Math.round(seconds / 60), "minute");
  if (abs < DAY) return formatter.format(Math.round(seconds / HOUR), "hour");
  if (abs < MONTH) return formatter.format(Math.round(seconds / DAY), "day");
  if (abs < YEAR) return formatter.format(Math.round(seconds / MONTH), "month");
  return formatter.format(Math.round(seconds / YEAR), "year");
}

// ---------- GitHub API 부르기 ----------

// 실패 이유를 담아서 던지는 오류입니다.
// reason: "not_found"(없는 아이디) | "rate_limited"(횟수 초과) | "network"(연결 실패)
function makeError(reason) {
  const error = new Error(reason);
  error.reason = reason;
  return error;
}

// ---------- 남은 조회 횟수 ----------
// GitHub는 응답마다 "앞으로 몇 번 더 부를 수 있는지"와 "언제 다시 채워지는지"를 헤더에 적어 보냅니다.
// 그 값을 기억해 두었다가 화면에 알려 줍니다. (읽지 못하는 브라우저에서는 그냥 표시하지 않습니다)
let rateInfo = null; // { remaining: 남은 횟수, resetAt: 다시 채워지는 시각(밀리초) }

function readRate(response) {
  const remaining = response.headers.get("x-ratelimit-remaining");
  const reset = response.headers.get("x-ratelimit-reset");
  if (remaining === null || reset === null) return;

  const info = { remaining: Number(remaining), resetAt: Number(reset) * 1000 };
  // 요청 세 개 중 가장 적게 남은 값이 지금의 실제 값입니다.
  if (!rateInfo || info.remaining < rateInfo.remaining) {
    rateInfo = info;
  }
}

async function callGitHub(path) {
  let response;
  try {
    response = await fetch(API_URL + path, {
      headers: { Accept: "application/vnd.github+json" },
    });
  } catch (error) {
    // 인터넷이 끊겼거나 GitHub에 연결하지 못한 경우
    throw makeError("network");
  }

  readRate(response);

  if (response.status === 404) {
    throw makeError("not_found");
  }
  // 횟수 제한에 걸리면 403 또는 429가 옵니다.
  if (response.status === 403 || response.status === 429) {
    throw makeError("rate_limited");
  }
  if (!response.ok) {
    throw makeError("network");
  }
  return response.json();
}

// ---------- 가져온 데이터를 화면용으로 정리 ----------

// 언어 색: 많이 쓴 순서대로 배정합니다. 색이 잘 구분되지 않는 사람도 알아볼 수 있게 밝기가 서로 다릅니다.
// 실제 색은 css/style.css의 --lang-1 ~ --lang-other에 있습니다. (밝은 화면과 어두운 화면에서 색이 다릅니다)
const LANGUAGE_COLORS = ["var(--lang-1)", "var(--lang-2)", "var(--lang-3)", "var(--lang-4)"];
const OTHER_COLOR = "var(--lang-other)";

// 저장소마다 "주 언어"가 하나씩 있습니다. 그 개수를 세어 비율(%)로 바꿉니다.
function summarizeLanguages(repos) {
  const counts = {};
  let total = 0;
  for (const repo of repos) {
    if (repo.language) {
      counts[repo.language] = (counts[repo.language] || 0) + 1;
      total += 1;
    }
  }
  if (total === 0) return [];

  // [이름, 개수] 묶음을 많은 순서로 정렬합니다.
  const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  const top = sorted.slice(0, LANGUAGE_COLORS.length);
  const rest = sorted.slice(LANGUAGE_COLORS.length);

  const shares = top.map(([name, count], index) => ({
    name: name,
    percent: Math.round((count / total) * 100),
    color: LANGUAGE_COLORS[index],
  }));

  // 5번째부터는 "기타"로 묶습니다.
  const restCount = rest.reduce((sum, [, count]) => sum + count, 0);
  if (restCount > 0) {
    shares.push({
      name: "기타",
      percent: Math.round((restCount / total) * 100),
      color: OTHER_COLOR,
    });
  }
  return shares;
}

// GitHub 활동 종류(영어 코드)를 읽기 쉬운 한국어 문장으로 바꿉니다.
function describeEvent(event) {
  switch (event.type) {
    case "PushEvent":
      return "코드를 올렸습니다";
    case "CreateEvent":
      return event.payload && event.payload.ref_type === "repository"
        ? "저장소를 만들었습니다"
        : "브랜치를 만들었습니다";
    case "PullRequestEvent":
      return "풀 리퀘스트를 다뤘습니다";
    case "IssuesEvent":
      return "이슈를 다뤘습니다";
    case "WatchEvent":
      return "별을 눌렀습니다";
    case "ForkEvent":
      return "저장소를 포크했습니다";
    case "ReleaseEvent":
      return "새 버전을 냈습니다";
    default:
      return "활동했습니다";
  }
}

// ---------- 브라우저에 잠깐 저장해 두기(캐시) ----------
// sessionStorage: 탭을 닫으면 지워지는 브라우저 저장 공간입니다.
// 사생활 보호 모드 등에서는 막혀 있을 수 있어서 try/catch로 감쌉니다. 실패해도 사이트는 그대로 동작합니다.

function readCache(username) {
  try {
    const saved = JSON.parse(sessionStorage.getItem("git-check:" + username.toLowerCase()));
    const ageMinutes = (Date.now() - saved.savedAt) / 60000;
    // 저장한 시각도 같이 돌려줍니다. 화면에서 "몇 분 전 결과"라고 알려 주는 데 씁니다.
    return ageMinutes < CACHE_MINUTES ? saved : null;
  } catch (error) {
    return null;
  }
}

// "다시 검사"를 누르면 저장해 둔 결과를 지우고 새로 가져옵니다.
function clearCache(username) {
  try {
    sessionStorage.removeItem("git-check:" + username.toLowerCase());
  } catch (error) {
    // 지우지 못해도 괜찮습니다.
  }
}

function writeCache(username, data) {
  try {
    sessionStorage.setItem(
      "git-check:" + username.toLowerCase(),
      JSON.stringify({ savedAt: Date.now(), data: data })
    );
  } catch (error) {
    // 저장에 실패해도 괜찮습니다.
  }
}

// ---------- 밖에서 부르는 함수 ----------
// 성공: { ok: true, data: {...}, savedAt, rate }   실패: { ok: false, reason: "...", resetAt }
//   savedAt: 저장해 둔 결과를 다시 쓴 경우 그 저장 시각 (새로 가져왔으면 null)
//   rate: 남은 조회 횟수 정보 (알 수 없으면 null)
//   resetAt: 횟수 제한에 걸렸을 때, 다시 조회할 수 있는 시각 (알 수 없으면 null)
// 실패도 "값"으로 돌려주기 때문에, 화면 쪽에서 이유에 맞는 안내문을 고르기 쉽습니다.

async function getPortfolio(username) {
  if (!isValidUsername(username)) {
    return { ok: false, reason: "invalid" };
  }

  const cached = readCache(username);
  if (cached) {
    return { ok: true, data: cached.data, savedAt: cached.savedAt, rate: null };
  }

  // 규칙을 통과한 값만 여기까지 오지만, 주소에 넣을 때는 한 번 더 안전한 모양으로 바꿉니다.
  const user = encodeURIComponent(username);

  try {
    // 세 요청은 서로 기다릴 필요가 없으므로 동시에 보냅니다.
    // 최근 활동(events)은 없어도 점검에는 지장이 없어서, 실패하면 빈 목록으로 넘어갑니다.
    const [rawUser, rawRepos, rawEvents] = await Promise.all([
      callGitHub("/users/" + user),
      callGitHub("/users/" + user + "/repos?per_page=100&sort=pushed"),
      callGitHub("/users/" + user + "/events/public?per_page=10").catch(() => []),
    ]);

    // 직접 만든 저장소만 대상으로 합니다. (남의 것을 복사해 온 "포크"는 제외)
    const ownRepos = rawRepos
      .filter((repo) => !repo.fork)
      .map((repo) => ({
        name: repo.name,
        description: repo.description,
        url: repo.html_url,
        language: repo.language,
        stars: repo.stargazers_count,
        pushedAt: repo.pushed_at,
        topics: repo.topics || [], // 주제 태그
        homepage: repo.homepage, // About의 Website 칸
        hasPages: Boolean(repo.has_pages), // GitHub Pages가 켜져 있는지
      }));

    // 대표 프로젝트: 별이 많은 순, 같으면 최근에 고친 순으로 6개
    const topRepos = ownRepos
      .slice()
      .sort((a, b) => b.stars - a.stars || b.pushedAt.localeCompare(a.pushedAt))
      .slice(0, 6);

    const data = {
      profile: {
        login: rawUser.login,
        name: rawUser.name,
        bio: rawUser.bio,
        avatarUrl: rawUser.avatar_url,
        githubUrl: rawUser.html_url,
        blog: rawUser.blog,
        email: rawUser.email,
        publicRepos: rawUser.public_repos,
        followers: rawUser.followers,
      },
      repos: ownRepos, // 점검에 쓰는 전체 목록
      topRepos: topRepos, // 화면에 보여 줄 6개
      totalStars: ownRepos.reduce((sum, repo) => sum + repo.stars, 0),
      languages: summarizeLanguages(ownRepos),
      activities: rawEvents.slice(0, 6).map((event) => ({
        text: describeEvent(event),
        repoName: event.repo.name,
        createdAt: event.created_at,
      })),
    };

    writeCache(username, data);
    return { ok: true, data: data, savedAt: null, rate: rateInfo };
  } catch (error) {
    return {
      ok: false,
      reason: error.reason || "network",
      resetAt: rateInfo ? rateInfo.resetAt : null,
    };
  }
}
