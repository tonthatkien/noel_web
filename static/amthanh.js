// ====================== CHỈNH ÂM THANH Ở ĐÂY ======================
// tu : bỏ qua thêm mấy giây, tính từ chỗ file bắt đầu có tiếng
// dai: phát bao nhiêu giây (0 = tới hết file)
// to : âm lượng, từ 0 đến 1
// tre: đợi mấy giây rồi mới phát
// vao: to dần trong mấy giây      ra: nhỏ dần trong mấy giây
// lap: true = lặp đi lặp lại đoạn đã chọn
const AM = {
  cho: {tu: 0, dai: 0,  to: .3, vao: 2, lap: true},               // nhạc màn hình nhập pass
  bam: {tu: 0, dai: .5, to: .3},                                    // bấm số
  sai: {tu: 0, dai: 1,  to: .3},                                  // sai pass
  buom:{tu: 0, dai: 1.5, to: .05, ra: .3},                    // bắt được bướm
  mo:  {tu: 0, dai: 2,  to: .4, ra: .5},                          // đúng pass
  nen: {tu: 0, dai: 0,  to: .35, tre: 1.2, vao: 2, lap: true},    // nhạc nền cây thông
  no:  {tu: 0, dai: 3,  to: .45, ra: 1},                           // mở quà
  anh: {tu: 0, dai: 0,  to: .5, tre: 2, vao: 3, lap: true}        // vòng ảnh
};
// ==================================================================

const ac = new (window.AudioContext || window.webkitAudioContext)();
const KHO = {}, DAU = {};

// nhiều file có khoảng lặng ở đầu: tìm giây bắt đầu có tiếng
function choCoTieng(buf) {
  const d = buf.getChannelData(0);
  let dinh = 0;
  for (const v of d) dinh = Math.max(dinh, Math.abs(v));
  const i = d.findIndex(v => Math.abs(v) > dinh * .1);
  return Math.max(0, i) / buf.sampleRate;
}
for (const ten in AM)
  fetch(`amthanh/${ten}.mp3`)
    .then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
    .then(b => ac.decodeAudioData(b))
    .then(buf => { KHO[ten] = buf; DAU[ten] = choCoTieng(buf); })
    .catch(() => console.log('Không tải được', ten));

function phat(ten) {
  ac.resume();
  const c = AM[ten], buf = KHO[ten];
  if (!buf) return;
  const src = ac.createBufferSource(), g = ac.createGain();
  src.buffer = buf;
  src.connect(g).connect(ac.destination);
  const tu = Math.max(0, Math.min(DAU[ten] + c.tu, buf.duration - .05));   // tu tính từ chỗ có tiếng
  const het = c.dai ? Math.min(tu + c.dai, buf.duration) : buf.duration;
  const luc = ac.currentTime + (c.tre || 0), vao = c.vao || .01;
  g.gain.value = 0;
  g.gain.setValueAtTime(0, luc);
  g.gain.linearRampToValueAtTime(c.to, luc + vao);
  if (c.lap) {
    src.loop = true; src.loopStart = tu; src.loopEnd = het;
    src.start(luc, tu);
  } else {
    const cuoi = luc + het - tu;
    if (c.ra) {
      g.gain.setValueAtTime(c.to, Math.max(luc + vao, cuoi - c.ra));
      g.gain.linearRampToValueAtTime(0, cuoi);
    }
    src.start(luc, tu, het - tu);
  }
  return {src, g};
}

function tat(am, giay) {             // nhỏ dần rồi dừng
  if (!am) return;
  const t = ac.currentTime, muc = am.g.gain.value;
  am.g.gain.cancelScheduledValues(t);
  am.g.gain.setValueAtTime(muc, t);
  am.g.gain.linearRampToValueAtTime(0, t + giay);
  am.src.stop(t + giay);
}

// ---- gắn âm thanh vào các thao tác có sẵn trong index.html ----
let nhacNen;
const bamCu = bam, moKhoaCu = moKhoa;

bam = k => {
  if (khoa.hidden || nhap.length === 4) return;
  bamCu(k);
  if (nhap !== PASS) phat(nhap.length === 4 ? 'sai' : 'bam');
};

// ---- chuyển cảnh: tối dần, đổi cảnh, rồi sáng lên ----
const MAN = document.createElement('div');
MAN.style.cssText = 'position:fixed;inset:0;z-index:10;background:#02080d;opacity:0;pointer-events:none';
document.body.append(MAN);
const mo_dan = (tu, den, ms) => MAN.animate([{opacity: tu}, {opacity: den}],
  {duration: ms, easing: 'ease-in-out', fill: 'forwards'}).finished;

// ---- ông già Noel bay chéo từ phải trên xuống, bay tới đâu trang hiện tới đó ----
const THOI_GIAN_BAY = 3500;        // mili giây, tăng lên thì bay chậm hơn
const XE_DAN = 0.5;                // xe đi trước đường hiện trang bao xa

const xeBay = new Image();
xeBay.src = 'xe.png';
xeBay.style.cssText = 'position:fixed;left:0;top:0;width:clamp(240px,40vw,540px);z-index:11;pointer-events:none;visibility:hidden';
document.body.append(xeBay);

function rac(x, y) {               // bụi sao rơi lại phía sau xe
  const d = document.createElement('div'), co = 4 + Math.random() * 7;
  d.style.cssText = `position:fixed;left:${x}px;top:${y}px;width:${co}px;height:${co}px;border-radius:50%;background:#ffe9a8;box-shadow:0 0 10px 3px #e4b95f;z-index:11;pointer-events:none`;
  document.body.append(d);
  d.animate([{opacity: 1}, {opacity: 0, transform: 'translateY(40px) scale(.2)'}], 900).onfinish = () => d.remove();
}

const bayVao = () => new Promise(xong => {
  const bd = performance.now();
  (function buoc(now) {
    const t = Math.min(1, Math.max(0, now - bd) / THOI_GIAN_BAY);
    const p = -.3 + 2.7 * t;                       // vị trí xe: 0 = góc phải trên, 2 = góc trái dưới
    const x = innerWidth * (1 - p/2), y = innerHeight * p/2;
    xeBay.style.visibility = 'visible';
    xeBay.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%) rotate(-22deg)`;
    for (let i = 0; i < 2; i++)
      rac(x + xeBay.width*.35 + Math.random()*40, y - xeBay.height*.2 + Math.random()*50);
    const mep = (p - XE_DAN) * 50;                 // phần trang đã hiện, tính theo %
    MAN.style.maskImage = MAN.style.webkitMaskImage =
      `linear-gradient(to bottom left, transparent ${mep - 8}%, #000 ${mep + 8}%)`;
    if (t < 1) return requestAnimationFrame(buoc);
    xeBay.style.visibility = 'hidden';
    xong();
  })(bd);
});

moKhoa = async () => {
  phat('mo');
  tat(nhacCho, 1);
  MAN.style.pointerEvents = 'auto';
  await mo_dan(0, 1, 700);                         // tối dần
  moKhoaCu();                                      // đổi cảnh khi đang tối
  batDau = performance.now() + 1200;               // cây mọc khi trang đã hé
  nhacNen = phat('nen');
  await bayVao();
  MAN.style.display = 'none';
};

document.getElementById('qua').addEventListener('click', () => {
  tat(nhacNen, 1.5);
  phat('no');
  phat('anh');
});

// bắt trúng bướm thì kêu (số bướm đã bắt tăng lên)
let daKeu = 0;
cv.addEventListener('pointerdown', () => {
  if (daBat > daKeu) { daKeu = daBat; phat('buom'); }
});

// trình duyệt chỉ cho phát tiếng sau khi người xem chạm hoặc gõ phím lần đầu
let nhacCho;
function batNhacCho() {
  if (!nhacCho && !khoa.hidden && nhap !== PASS) nhacCho = phat('cho');
}
addEventListener('pointerdown', batNhacCho);
addEventListener('keydown', batNhacCho);

const chao = document.createElement('div');
chao.textContent = '🎁 Chạm để mở quà';
chao.style.cssText = "position:fixed;inset:0;z-index:12;display:flex;align-items:center;justify-content:center;background:#071722;color:#f3cf78;font:600 34px 'Dancing Script',serif;cursor:pointer;transition:opacity .6s";
document.body.append(chao);

chao.onclick = () => {
  ac.resume();
  batNhacCho();
  chao.style.opacity = 0;
  chao.style.pointerEvents = 'none';
};