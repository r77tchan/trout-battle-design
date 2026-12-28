// 見せるページ（../index.html と ../ui.html）の枠の中で、画面を動かすときの受け渡し。画面のファイルには、tools/share_live.py が読み込みの行を足す。
// 送るもの：ready＝絵と書体がそろって、見せてよくなった。go＝別の画面へのリンクが押された（移るのは、外のページがする）。
//          ready の clock＝時計のある画面（data-clock）。外のページが「早送り」ボタンを出す。
// 受け取るもの：fast＝「早送り」が押された。時計を速く進めるかは、画面の側が window.troutFast を見て決める（アプリの中には、早送りの物を置かない）。
//          play＝動きを始めてよい（H2 だけ。早めに読んだ画面の動きが、見える前に終わらないように、見えてから送られる）。
//          todo＝行き先の画面をまだ作っていないボタンが押された（知らせを出すのは、外のページがする。name＝何が開くか）。
// 動きは、絵と書体がそろって見えるまで、始まりの形で止めておく。そろう前に始まると、通信の遅いスマホでは、勝ちの見せ場が、見える前に終わってしまう
const hold = document.createElement('style');
hold.textContent = '*, *::before, *::after { animation-play-state: paused !important }';
document.head.append(hold);
// 開くときの姿（つまみ）は、?props= で渡される（../ui.html）
const asked = new URLSearchParams(location.search).get('props');
if (asked) addEventListener('load', () => __dcSetProps(__dcRootName(), JSON.parse(asked)));
// 刺繍（sew）、地の釣り要素（motif）、対戦を始めるボタンの色と絵（go・deco）は、部品（H2-Style・H2-Ground・H2-Go）が、いちばん外の html から読む。画面が部品に渡さなくても、どの画面にも効く
{ const look = JSON.parse(asked || '{}'); for (const key of ['sew', 'motif', 'go', 'deco']) if (typeof look[key] === 'string') document.documentElement.dataset[key] = look[key]; }
const fixed = /\/H2-/.test(location.pathname);   // 決まった形（H2）は、画面どうしがつながっているので、下の、案のための飛ばし方は使わない
const TODO = [[/対戦履歴/, '対戦履歴'], [/ポイントのランキング|^ポイント$/, 'ポイントのランキング'], [/お題/, 'お題'], [/設定/, '設定'], [/カード/, 'カード']];
const OUTSIDE = [[/Google Play|^更新する$/, 'Google Play が開く'], [/利用規約|プライバシーポリシー|特定商取引法|問い合わせ|前のカードに戻したい/, 'Web ページが開く']];   // H2 で、アプリの外が開くボタン（前のカードに戻したい＝問い合わせのページ）
addEventListener('click', (e) => {
  const el = e.target.closest && e.target.closest('a[href], button');
  if (!el) return;
  if (el.localName === 'a') {
    e.preventDefault();
    const to = /([^/]+)\.dc\.html(?:\?props=(.*))?$/.exec(el.getAttribute('href'));
    if (to) return parent.postMessage({ trout: 'go', to: to[1], props: to[2] ? decodeURIComponent(to[2]) : '' }, '*');
  }
  // 動きの付いているボタン（裏返す、など）は、そのまま。画面は React で動いているので、付いているかは、その控えで分かる
  if (el.hasAttribute('data-flip')) return;   // V の「裏返す」「表に戻す」。動きは、外側のカードに付いている
  const props = el[Object.keys(el).find((k) => k.startsWith('__reactProps'))];
  if (props && props.onClick) return;
  const label = (el.getAttribute('aria-label') || el.textContent || '').trim();
  if (fixed) return parent.postMessage({ trout: 'todo', name: OUTSIDE.find(([word]) => word.test(label))?.[1] ?? '' }, '*');
  if (/^レート/.test(label)) return; // ランキングの切り替えの、もう選ばれている方
  // 対戦の画面はまだないので、見せるページでだけ、結果（勝ち）へ飛ばす。ホーム → 勝ち → ホームと一周できるように
  if (/対戦(?!履歴)/.test(label)) return parent.postMessage({ trout: 'go', to: /([^/-]+)-[^/]*$/.exec(location.pathname)[1] + '-4-Win' }, '*');
  const hit = TODO.find(([word]) => word.test(label));
  parent.postMessage({ trout: 'todo', name: hit ? hit[1] : '' }, '*');
}, true); // 画面の側より先に見る（押すと作り替わるボタンがあり、あとからだと、動きが付いていたか分からない）
const play = () => setTimeout(() => hold.remove(), 200);   // 外のページが、写真から切り替えるのを待ってから動かす
addEventListener('message', (e) => { if (e.source !== parent) return; if (e.data?.trout === 'fast') window.troutFast = !!e.data.on; if (e.data?.trout === 'play') play(); });
(function wait(tries) {
  // 部品（dc-import）は、あとから読み込まれて中に入る。中身の数が落ち着いて、部品を待っている所（.sc-placeholder）も、
  // 描く準備をしている所（data-ready="0"。R の池）も、なくなるまで待つ。数だけで見ると、遅い端末では、部品が届く前に「落ち着いた」ことになり、空の四角が見えた
  const n = document.querySelectorAll('#dc-root *').length;
  setTimeout(() => {
    const settled = n > 5 && n === document.querySelectorAll('#dc-root *').length && !document.querySelector('#dc-root .sc-placeholder, #dc-root [data-ready="0"]');
    if (!settled && tries > 0) return wait(tries - 1);
    const pics = [...document.images].map((i) => i.decode().catch(() => {}));
    const late = new Promise((r) => setTimeout(r, 4000));
    Promise.race([Promise.all([document.fonts.ready, ...pics]), late]).then(() => { parent.postMessage({ trout: 'ready', clock: !!document.querySelector('[data-clock]') }, '*'); if (!fixed || parent === window) play(); });
  }, 120);
})(250);   // 30秒まで。それまでは、写真が見えている
