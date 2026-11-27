// 점검 결과를 그림 한 장(PNG)으로 만들어 내려받게 하는 파일입니다.
// <canvas>는 코드로 그림을 그리는 HTML 요소입니다. 사각형, 원, 글자를 좌표로 하나씩 그립니다.
// 그림은 브라우저 안에서만 만들어지고 어디로도 보내지 않습니다.

const CARD_WIDTH = 1200;
const CARD_HEIGHT = 630; // 메신저나 SNS 미리보기에 흔히 쓰는 크기

// 카드는 화면이 어두운 모드여도 항상 밝은 색으로 그립니다. (어디에 붙여도 잘 보이게)
const CARD_COLORS = {
  background: "#ffffff",
  ink: "#0d1117",
  muted: "#57606a",
  track: "#eef1f4",
  accent: "#2f5bea",
};

const CARD_FONT = '"IBM Plex Sans KR", system-ui, "Malgun Gothic", sans-serif';

// 글자가 정해진 너비를 넘으면 뒤를 자르고 "…"을 붙입니다.
function fitText(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let cut = text;
  while (cut.length > 1 && ctx.measureText(cut + "…").width > maxWidth) {
    cut = cut.slice(0, -1);
  }
  return cut + "…";
}

// 모서리가 둥근 사각형을 그립니다.
function roundedRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  if (ctx.roundRect) {
    ctx.roundRect(x, y, width, height, radius);
  } else {
    ctx.rect(x, y, width, height); // 아주 오래된 브라우저에서는 그냥 사각형
  }
  ctx.fill();
}

// info: { name, login, score, gradeTitle, groups: [{ name, score, max }], address, isDemo }
function drawCard(info) {
  const canvas = document.createElement("canvas");
  canvas.width = CARD_WIDTH;
  canvas.height = CARD_HEIGHT;
  const ctx = canvas.getContext("2d");
  const color = CARD_COLORS;

  // 바탕
  ctx.fillStyle = color.background;
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

  // ----- 왼쪽 위: 로고 -----
  ctx.fillStyle = color.accent;
  roundedRect(ctx, 72, 64, 48, 48, 12);
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(85, 89);
  ctx.lineTo(93, 97);
  ctx.lineTo(108, 79);
  ctx.stroke();

  ctx.fillStyle = color.ink;
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.font = "700 34px " + CARD_FONT;
  ctx.fillText("깃점검", 136, 90);

  // ----- 왼쪽: 이름, 아이디, 한 줄 평 -----
  ctx.textBaseline = "alphabetic";
  ctx.font = "700 60px " + CARD_FONT;
  ctx.fillText(fitText(ctx, info.name, 620), 72, 232);

  ctx.fillStyle = color.muted;
  ctx.font = "400 28px " + CARD_FONT;
  ctx.fillText(fitText(ctx, "@" + info.login + (info.isDemo ? " (예시 계정)" : ""), 620), 72, 278);

  ctx.fillStyle = color.ink;
  ctx.font = "600 34px " + CARD_FONT;
  ctx.fillText(fitText(ctx, info.gradeTitle, 620), 72, 350);

  // ----- 왼쪽 아래: 영역별 점수 막대 -----
  info.groups.forEach(function (group, index) {
    const y = 420 + index * 48;

    ctx.fillStyle = color.ink;
    ctx.font = "600 24px " + CARD_FONT;
    ctx.textAlign = "left";
    ctx.fillText(group.name, 72, y + 9);

    ctx.fillStyle = color.track;
    roundedRect(ctx, 160, y - 8, 380, 16, 8);
    ctx.fillStyle = color.ink;
    const filled = 380 * (group.score / group.max);
    if (filled > 0) roundedRect(ctx, 160, y - 8, Math.max(filled, 16), 16, 8);

    ctx.fillStyle = color.muted;
    ctx.font = "400 22px " + CARD_FONT;
    ctx.textAlign = "right";
    ctx.fillText(group.score + " / " + group.max, 660, y + 8);
  });

  // ----- 오른쪽: 원형 점수판 -----
  const centerX = 940;
  const centerY = 320;
  const radius = 150;

  ctx.lineWidth = 32;
  ctx.lineCap = "round";
  ctx.strokeStyle = color.track;
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
  ctx.stroke();

  if (info.score > 0) {
    // 12시 방향(-90도)에서 시작해 점수만큼 시계 방향으로 그립니다.
    const start = -Math.PI / 2;
    ctx.strokeStyle = color.accent;
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, start, start + Math.PI * 2 * (info.score / 100));
    ctx.stroke();
  }

  ctx.fillStyle = color.ink;
  ctx.textAlign = "center";
  ctx.font = "700 120px " + CARD_FONT;
  ctx.fillText(String(info.score), centerX, centerY + 30);
  ctx.fillStyle = color.muted;
  ctx.font = "400 26px " + CARD_FONT;
  ctx.fillText("/ 100점", centerX, centerY + 76);

  // ----- 맨 아래: 주소 -----
  ctx.textAlign = "left";
  ctx.font = "400 22px " + CARD_FONT;
  ctx.fillText(fitText(ctx, "GitHub 프로필 점검 · " + info.address, CARD_WIDTH - 144), 72, 582);

  return canvas;
}

// 카드를 그려서 PNG 파일로 내려받습니다.
async function saveCard(info) {
  // 글꼴을 다 불러온 뒤에 그려야 글자가 제 모양으로 나옵니다.
  try {
    await document.fonts.load('700 60px "IBM Plex Sans KR"');
  } catch (error) {
    // 글꼴을 못 불러와도 기본 글꼴로 그립니다.
  }

  const canvas = drawCard(info);

  // 그림을 파일 데이터(blob)로 바꾼 뒤, 보이지 않는 링크를 만들어 눌러서 내려받습니다.
  canvas.toBlob(function (blob) {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "gitcheck-" + info.login + ".png";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(function () {
      URL.revokeObjectURL(url); // 다 쓴 임시 주소는 치웁니다.
    }, 1000);
  }, "image/png");
}
