// 見せるページ（../index.html）の枠の中で、画面を動かすときの受け渡し。画面のファイルには、tools/share_live.py が読み込みの行を足す。
// 送るもの：ready＝絵と書体がそろって、見せてよくなった。go＝別の画面へのリンクが押された（移るのは、外のページがする）。
//          todo＝行き先の画面をまだ作っていないボタンが押された（知らせを出すのは、外のページがする）。
// 動きは、絵と書体がそろって見えるまで、始まりの形で止めておく。そろう前に始まると、通信の遅いスマホでは、勝ちの見せ場が、見える前に終わってしまう
const hold = document.createElement('style');
hold.textContent = '*, *::before, *::after { animation-play-state: paused !important }';
document.head.append(hold);
const TODO = [[/対戦履歴/, '対戦履歴'], [/ポイントのランキング|^ポイント$/, 'ポイントのランキング'], [/お題/, 'お題'], [/設定/, '設定'], [/カード/, 'カード']];
addEventListener('click', (e) => {
  const el = e.target.closest && e.target.closest('a[href], button');
  if (!el) return;
  if (el.localName === 'a') {
    e.preventDefault();
    const to = /([^/]+)\.dc\.html$/.exec(el.getAttribute('href'));
    if (to) return parent.postMessage({ trout: 'go', to: to[1] }, '*');
  }
  // 動きの付いているボタン（裏返す、など）は、そのまま。画面は React で動いているので、付いているかは、その控えで分かる
  if (el.hasAttribute('data-flip')) return;   // V の「裏返す」「表に戻す」。動きは、外側のカードに付いている
  const props = el[Object.keys(el).find((k) => k.startsWith('__reactProps'))];
  if (props && props.onClick) return;
  const label = (el.getAttribute('aria-label') || el.textContent || '').trim();
  if (/^レート/.test(label)) return; // ランキングの切り替えの、もう選ばれている方
  // 対戦の画面はまだないので、見せるページでだけ、結果（勝ち）へ飛ばす。ホーム → 勝ち → ホームと一周できるように
  if (/対戦(?!履歴)/.test(label)) return parent.postMessage({ trout: 'go', to: /([^/-]+)-[^/]*$/.exec(location.pathname)[1] + '-4-Win' }, '*');
  const hit = TODO.find(([word]) => word.test(label));
  parent.postMessage({ trout: 'todo', name: hit ? hit[1] : '' }, '*');
}, true); // 画面の側より先に見る（押すと作り替わるボタンがあり、あとからだと、動きが付いていたか分からない）
(function wait(tries) {
  // 部品（dc-import）は、あとから読み込まれて中に入る。中身の数が落ち着いて、部品を待っている所（.sc-placeholder）も、
  // 描く準備をしている所（data-ready="0"。R の池）も、なくなるまで待つ。数だけで見ると、遅い端末では、部品が届く前に「落ち着いた」ことになり、空の四角が見えた
  const n = document.querySelectorAll('#dc-root *').length;
  setTimeout(() => {
    const settled = n > 5 && n === document.querySelectorAll('#dc-root *').length && !document.querySelector('#dc-root .sc-placeholder, #dc-root [data-ready="0"]');
    if (!settled && tries > 0) return wait(tries - 1);
    const pics = [...document.images].map((i) => i.decode().catch(() => {}));
    const late = new Promise((r) => setTimeout(r, 4000));
    Promise.race([Promise.all([document.fonts.ready, ...pics]), late]).then(() => { parent.postMessage({ trout: 'ready' }, '*'); setTimeout(() => hold.remove(), 200); });   // 外のページが、写真から切り替えるのを待ってから動かす
  }, 120);
})(250);   // 30秒まで。それまでは、写真が見えている
