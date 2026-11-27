// 첫 화면(index.html)의 동작: 아이디를 확인하고 결과 페이지로 보냅니다.
// isValidUsername, cleanUsername 은 js/github.js 에 있습니다.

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
