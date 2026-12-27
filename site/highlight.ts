export type Lang = 'html' | 'js' | 'css' | 'sh' | 'php';
export type Token = [kind: string, text: string];

const words =
  /\b(?:import|from|export|const|let|new|return|function|for|of|if|else|async|await|default|class|true|false|null)\b/;
const common = [
  ['comment', /<!--[\s\S]*?-->|\/\*[\s\S]*?\*\/|(?<![:'"])\/\/[^\n]*/],
  ['string', /'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`/],
] as const;
const rules: Record<Lang, readonly (readonly [string, RegExp])[]> = {
  html: [...common, ['tag', /<\/?[\w-]+|\/?>/], ['keyword', words], ['name', /[@:\w-]+(?==)/]],
  js: [
    ...common,
    ['tag', /<\/?[A-Za-z][\w-]*(?=[\s>/])|\/>/],
    ['keyword', words],
    ['name', /\b[\w$]+(?=\()/],
    ['number', /\b\d[\d.]*\b/],
  ],
  css: [
    ['comment', /\/\*[\s\S]*?\*\//],
    ['string', /'[^']*'/],
    ['name', /--[\w-]+|[\w-]+(?=:\s)/],
    ['number', /#[\da-f]{3,8}\b|\b\d[\d.]*(?:px|em|rem|%|s)?/],
  ],
  sh: [['keyword', /^\w+/m]],
  php: [...common, ['keyword', words], ['name', /\$\w+|\b\w+(?=\()/]],
};

/** A small highlighter, good enough for the snippets on this site. */
export function tokens(code: string, lang: Lang): Token[] {
  const set = rules[lang];
  const pattern = new RegExp(set.map(([, rule]) => `(${rule.source})`).join('|'), 'gm');
  const out: Token[] = [];
  let end = 0;
  for (const match of code.matchAll(pattern)) {
    if (match.index > end) out.push(['', code.slice(end, match.index)]);
    out.push([set[match.slice(1).findIndex((group) => group !== undefined)]![0], match[0]]);
    end = match.index + match[0].length;
  }
  out.push(['', code.slice(end)]);
  return out;
}
