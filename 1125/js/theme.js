// 화면 밝기(밝게 / 어둡게) 전환을 맡는 파일입니다.
// 이 파일만 <head> 안에서 먼저 실행합니다. 화면이 그려지기 전에 색을 정해야
// 밝은 화면이 잠깐 번쩍였다가 어두워지는 일이 없습니다.
//
// 동작 방식: <html data-theme="dark"> 처럼 표시만 바꿔 주면,
// 실제 색은 css/style.css의 [data-theme="dark"] 부분이 바꿉니다.

// 1) 처음 색 정하기: 전에 고른 값이 있으면 그것을, 없으면 기기 설정(어두운 모드 여부)을 따릅니다.
let siteTheme = null;
try {
  siteTheme = localStorage.getItem("git-check-theme");
} catch (error) {
  // 저장 공간을 못 쓰는 브라우저에서는 기기 설정만 따릅니다.
}
if (siteTheme !== "dark" && siteTheme !== "light") {
  siteTheme = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}
document.documentElement.setAttribute("data-theme", siteTheme);

// 2) 전환 버튼: 페이지의 HTML을 다 읽은 뒤에(DOMContentLoaded) 버튼을 찾아 연결합니다.
document.addEventListener("DOMContentLoaded", function () {
  const button = document.getElementById("theme-toggle");
  if (!button) return;

  // 버튼에는 "누르면 바뀔 상태"를 적습니다.
  function updateLabel() {
    button.textContent = siteTheme === "dark" ? "밝게 보기" : "어둡게 보기";
  }
  updateLabel();

  button.addEventListener("click", function () {
    siteTheme = siteTheme === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", siteTheme);
    updateLabel();
    try {
      localStorage.setItem("git-check-theme", siteTheme);
    } catch (error) {
      // 저장하지 못하면 이번 방문에서만 적용됩니다.
    }
  });
});
