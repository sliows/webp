// "예시 결과 보기"에 쓰는 가상 계정입니다. 실제 사람이 아닙니다.
// GitHub에 요청하지 않기 때문에 인터넷이 느리거나 조회 횟수가 막혀도 항상 열립니다.
// 모양은 github.js의 getPortfolio가 돌려주는 data와 똑같이 맞췄습니다.

function getDemoPortfolio() {
  // 오늘 기준 며칠 전 날짜를 만듭니다. 언제 열어도 "3일 전"처럼 자연스럽게 보입니다.
  function daysAgo(days) {
    return new Date(Date.now() - days * 86400000).toISOString();
  }

  // 가상 계정이라 링크는 모두 GitHub 첫 화면으로 보냅니다. (실제 다른 사람 계정으로 가지 않게)
  const HOME = "https://github.com/";

  const repos = [
    {
      name: "todo-app",
      description: "할 일을 프로젝트별로 관리하는 웹 앱",
      url: HOME,
      language: "JavaScript",
      stars: 5,
      pushedAt: daysAgo(3),
      topics: ["javascript", "todo"],
      homepage: "https://example.com",
      hasPages: true,
    },
    {
      name: "weather-bot",
      description: "매일 아침 날씨를 알려 주는 자동화 봇",
      url: HOME,
      language: "Python",
      stars: 2,
      pushedAt: daysAgo(12),
      topics: [],
      homepage: null,
      hasPages: false,
    },
    {
      name: "algorithm-study",
      description: "알고리즘 문제 풀이 정리",
      url: HOME,
      language: "Java",
      stars: 1,
      pushedAt: daysAgo(20),
      topics: [],
      homepage: null,
      hasPages: false,
    },
    {
      name: "web-class",
      description: null,
      url: HOME,
      language: "HTML",
      stars: 0,
      pushedAt: daysAgo(45),
      topics: [],
      homepage: null,
      hasPages: false,
    },
  ];

  return {
    profile: {
      login: "hong-gildong",
      name: "홍길동",
      bio: "소프트웨어학과 2학년. 웹 개발과 자동화 도구 만들기를 좋아합니다.",
      avatarUrl: "",
      githubUrl: HOME,
      blog: "",
      email: null,
      publicRepos: repos.length,
      followers: 3,
    },
    repos: repos,
    topRepos: repos,
    totalStars: repos.reduce((sum, repo) => sum + repo.stars, 0),
    languages: summarizeLanguages(repos),
    activities: [
      { text: "코드를 올렸습니다", repoName: "hong-gildong/todo-app", createdAt: daysAgo(3) },
      { text: "저장소를 만들었습니다", repoName: "hong-gildong/weather-bot", createdAt: daysAgo(12) },
      { text: "코드를 올렸습니다", repoName: "hong-gildong/algorithm-study", createdAt: daysAgo(20) },
    ],
  };
}
