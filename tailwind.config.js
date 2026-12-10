/** 顏色全部指向 CSS 變數，男生版／女生版在 src/index.css 的 :root[data-g] 切換 */
const tokens = ['bg', 'panel', 'panel2', 'line', 'ink', 'mute', 'acc', 'acct', 'onacc', 'figbg'];

export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: Object.fromEntries(tokens.map(k => [k, `rgb(var(--${k}) / <alpha-value>)`])),
      fontFamily: { d: ['"Barlow Condensed"', '"Noto Sans TC"', 'sans-serif'] },
    },
  },
  plugins: [],
};
