// Unicode character mapping for LinkedIn text formatting

const NORMAL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';

const BOLD_SERIF_UPPER = '𝐀𝐁𝐂𝐃𝐄𝐅𝐆𝐇𝐈𝐉𝐊𝐋𝐌𝐍𝐎𝐏𝐐𝐑𝐒𝐓𝐔𝐕𝐖𝐗𝐘𝐙';
const BOLD_SERIF_LOWER = '𝐚𝐛𝐜𝐝𝐞𝐟𝐠𝐡𝐢𝐣𝐤𝐥𝐦𝐧𝐨𝐩𝐪𝐫𝐬𝐭𝐮𝐯𝐰𝐱𝐲𝐳';
const BOLD_SERIF_DIGITS = '𝟎𝟏𝟐𝟑𝟒𝟓𝟔𝟕𝟖𝟗';

const BOLD_SANS_UPPER = '𝗔𝗕𝗖𝗗𝗘𝗙𝗚𝗛𝗜𝗝𝗞𝗟𝗠𝗡𝗢𝗣𝗤𝗥𝗦𝗧𝗨𝗩𝗪𝗫𝗬𝗭';
const BOLD_SANS_LOWER = '𝗮𝗯𝗰𝗱𝗲𝗳𝗴𝗵𝗶𝗷𝗸𝗹𝗺𝗻𝗼𝗽𝗾𝗿𝘀𝘁𝘂𝘃𝘄𝘅𝘆𝘇';
const BOLD_SANS_DIGITS = '𝟬𝟭𝟮𝟯𝟰𝟱𝟲𝟳𝟴𝟵';

const ITALIC_SERIF_UPPER = '𝐴𝐵𝐶𝐷𝐸𝐹𝐺𝐻𝐼𝐽𝐾𝐿𝑀𝑁𝑂𝑃𝑄𝑅𝑆𝑇𝑈𝑉𝑊𝑋𝑌𝑍';
const ITALIC_SERIF_LOWER = '𝑎𝑏𝑐𝑑𝑒𝑓𝑔ℎ𝑖𝑗𝑘𝑙𝑚𝑛𝑜𝑝𝑞𝑟𝑠𝑡𝑢𝑣𝑤𝑥𝑦𝑧';

const ITALIC_SANS_UPPER = '𝘈𝘉𝘊𝘋𝘌𝘍𝘎𝘏𝘐𝘑𝘒𝘓𝘔𝘕𝘖𝘗𝘘𝘙𝘚𝘛𝘜𝘝𝘞𝘟𝘠𝘡';
const ITALIC_SANS_LOWER = '𝘢𝘣𝘤𝘥𝘦𝘧𝘨𝘩𝘪𝘫𝘬𝘭𝘮𝘯𝘰𝘱𝘲𝘳𝘴𝘵𝘶𝘷𝘸𝘹𝘺𝘻';

const BOLD_ITALIC_UPPER = '𝑨𝑩𝑪𝑫𝑬𝑭𝑮𝑯𝑰𝑱𝑲𝑳𝑴𝑵𝑶𝑷𝑸𝑹𝑺𝑻𝑼𝑽𝑾𝑿𝒀𝒁';
const BOLD_ITALIC_LOWER = '𝒂𝒃𝒄𝒅𝒆𝒇𝒈𝒉𝒊𝒋𝒌𝒍𝒎𝒏𝒐𝒑𝒒𝒓𝒔𝒕𝒖𝒗𝒘𝒙𝒚𝒛';

const BOLD_ITALIC_SANS_UPPER = '𝘼𝘽𝘾𝘿𝙀𝙁𝙂𝙃𝙄𝙅𝙆𝙇𝙈𝙉𝙊𝙋𝙌𝙍𝙎𝙏𝙐𝙑𝙒𝙓𝙔𝙕';
const BOLD_ITALIC_SANS_LOWER = '𝙖𝙗𝙘𝙙𝙚𝙛𝙜𝙝𝙞𝙟𝙠𝙡𝙢𝙣𝙤𝙥𝙦𝙧𝙨𝙩𝙪𝙫𝙬𝙭𝙮𝙯';

const SCRIPT_UPPER = '𝒜ℬ𝒞𝒟ℰℱ𝒢ℋℐ𝒥𝒦ℒℳ𝒩𝒪𝒫𝒬ℛ𝒮𝒯𝒰𝒱𝒲𝒳𝒴𝒵';
const SCRIPT_LOWER = '𝒶𝒷𝒸𝒹ℯ𝒻ℊ𝒽𝒾𝒿𝓀𝓁𝓂𝓃ℴ𝓅𝓆𝓇𝓈𝓉𝓊𝓋𝓌𝓍𝓎𝓏';

const DOUBLESTRUCK_UPPER = '𝔸𝔹ℂ𝔻𝔼𝔽𝔾ℍ𝕀𝕁𝕂𝕃𝕄ℕ𝕆ℙℚℝ𝕊𝕋𝕌𝕍𝕎𝕏𝕐ℤ';
const DOUBLESTRUCK_LOWER = '𝕒𝕓𝕔𝕕𝕖𝕗𝕘𝕙𝕚𝕛𝕜𝕝𝕞𝕟𝕠𝕡𝕢𝕣𝕤𝕥𝕦𝕧𝕨𝕩𝕪𝕫';
const DOUBLESTRUCK_DIGITS = '𝟘𝟙𝟚𝟛𝟜𝟝𝟞𝟟𝟠𝟡';

const FULLWIDTH_UPPER = 'ＡＢＣＤＥＦＧＨＩＪＫＬＭＮＯＰＱＲＳＴＵＶＷＸＹＺ';
const FULLWIDTH_LOWER = 'ａｂｃｄｅｆｇｈｉｊｋｌｍｎｏｐｑｒｓｔｕｖｗｘｙｚ';
const FULLWIDTH_DIGITS = '０１２３４５６７８９';

function splitUnicodeChars(str: string): string[] {
  return [...str];
}

function buildMap(upper: string, lower: string, digits?: string): Record<string, string> {
  const map: Record<string, string> = {};
  const u = splitUnicodeChars(upper);
  const l = splitUnicodeChars(lower);
  for (let i = 0; i < 26; i++) {
    map[String.fromCharCode(65 + i)] = u[i];
    map[String.fromCharCode(97 + i)] = l[i];
  }
  if (digits) {
    const d = splitUnicodeChars(digits);
    for (let i = 0; i < 10; i++) {
      map[String(i)] = d[i];
    }
  }
  return map;
}

function reverseMap(map: Record<string, string>): Record<string, string> {
  const rev: Record<string, string> = {};
  for (const [k, v] of Object.entries(map)) {
    rev[v] = k;
  }
  return rev;
}

function applyMap(text: string, map: Record<string, string>): string {
  return splitUnicodeChars(text).map(ch => map[ch] ?? ch).join('');
}

function isFullyMapped(text: string, revMap: Record<string, string>): boolean {
  const chars = splitUnicodeChars(text);
  const alphanumChars = chars.filter(ch => {
    // Check if it's in the reverse map (already formatted) or is a non-alphanumeric char
    return revMap[ch] !== undefined;
  });
  // If there are mapped chars, consider it formatted
  return alphanumChars.length > 0;
}

function removeDiacritics(text: string, combiningChar: string): string {
  return text.split(combiningChar).join('');
}

function hasDiacritics(text: string, combiningChar: string): boolean {
  return text.includes(combiningChar);
}

export function toggleMap(text: string, map: Record<string, string>): string {
  const rev = reverseMap(map);
  if (isFullyMapped(text, rev)) {
    return applyMap(text, rev);
  }
  return applyMap(text, map);
}

export function toggleDiacritics(text: string, combiningChar: string): string {
  if (hasDiacritics(text, combiningChar)) {
    return removeDiacritics(text, combiningChar);
  }
  return addDiacritics(text, combiningChar);
}

function addDiacritics(text: string, combiningChar: string): string {
  return splitUnicodeChars(text).map(ch => {
    if (/[a-zA-Z0-9]/.test(ch)) return ch + combiningChar;
    return ch;
  }).join('');
}

export interface FontStyle {
  name: string;
  convert: (text: string) => string;
}

const boldMap = buildMap(BOLD_SERIF_UPPER, BOLD_SERIF_LOWER, BOLD_SERIF_DIGITS);
const boldSansMap = buildMap(BOLD_SANS_UPPER, BOLD_SANS_LOWER, BOLD_SANS_DIGITS);
const italicMap = buildMap(ITALIC_SERIF_UPPER, ITALIC_SERIF_LOWER);
const italicSansMap = buildMap(ITALIC_SANS_UPPER, ITALIC_SANS_LOWER);
const boldItalicMap = buildMap(BOLD_ITALIC_UPPER, BOLD_ITALIC_LOWER);
const boldItalicSansMap = buildMap(BOLD_ITALIC_SANS_UPPER, BOLD_ITALIC_SANS_LOWER);
const scriptMap = buildMap(SCRIPT_UPPER, SCRIPT_LOWER);
const doublestruckMap = buildMap(DOUBLESTRUCK_UPPER, DOUBLESTRUCK_LOWER, DOUBLESTRUCK_DIGITS);
const fullwidthMap = buildMap(FULLWIDTH_UPPER, FULLWIDTH_LOWER, FULLWIDTH_DIGITS);

export { boldSansMap, italicSansMap, boldMap, italicMap, boldItalicMap, boldItalicSansMap, scriptMap, doublestruckMap, fullwidthMap };

export const fontStyles: FontStyle[] = [
  { name: 'Normal Text', convert: (t) => t },
  { name: 'Bold', convert: (t) => applyMap(t, boldMap) },
  { name: 'Bold Sans', convert: (t) => applyMap(t, boldSansMap) },
  { name: 'Italic', convert: (t) => applyMap(t, italicMap) },
  { name: 'Italic Sans', convert: (t) => applyMap(t, italicSansMap) },
  { name: 'Bold Italic', convert: (t) => applyMap(t, boldItalicMap) },
  { name: 'Bold Italic Sans', convert: (t) => applyMap(t, boldItalicSansMap) },
  { name: 'Underline', convert: (t) => addDiacritics(t, '\u0332') },
  { name: 'Strikethrough', convert: (t) => addDiacritics(t, '\u0336') },
  { name: 'Bold Underline', convert: (t) => addDiacritics(applyMap(t, boldSansMap), '\u0332') },
  { name: 'Bold Strikethrough', convert: (t) => addDiacritics(applyMap(t, boldSansMap), '\u0336') },
  { name: 'Script', convert: (t) => applyMap(t, scriptMap) },
  { name: 'Doublestruck', convert: (t) => applyMap(t, doublestruckMap) },
  { name: 'Fullwidth', convert: (t) => applyMap(t, fullwidthMap) },
  { name: 'Uppercase', convert: (t) => t.toUpperCase() },
  { name: 'Lowercase', convert: (t) => t.toLowerCase() },
];

function removeBulletPrefix(line: string): string {
  return line.replace(/^•\s*/, '');
}

function removeNumberedPrefix(line: string): string {
  return line.replace(/^\d+\.\s*/, '');
}

function removeChecklistPrefix(line: string): string {
  return line.replace(/^☑\s*/, '');
}

function isBulletList(text: string): boolean {
  const lines = text.split('\n').filter(l => l.trim());
  return lines.length > 0 && lines.every(l => l.trim().startsWith('•'));
}

function isNumberedList(text: string): boolean {
  const lines = text.split('\n').filter(l => l.trim());
  return lines.length > 0 && lines.every(l => /^\d+\.\s/.test(l.trim()));
}

function isChecklist(text: string): boolean {
  const lines = text.split('\n').filter(l => l.trim());
  return lines.length > 0 && lines.every(l => l.trim().startsWith('☑'));
}

export function toBulletList(text: string): string {
  if (isBulletList(text)) {
    return text.split('\n').filter(l => l.trim()).map(l => removeBulletPrefix(l.trim())).join('\n');
  }
  return text.split('\n').filter(l => l.trim()).map(l => `• ${l.trim()}`).join('\n');
}

export function toNumberedList(text: string): string {
  if (isNumberedList(text)) {
    return text.split('\n').filter(l => l.trim()).map(l => removeNumberedPrefix(l.trim())).join('\n');
  }
  return text.split('\n').filter(l => l.trim()).map((l, i) => `${i + 1}. ${l.trim()}`).join('\n');
}

export function toChecklist(text: string): string {
  if (isChecklist(text)) {
    return text.split('\n').filter(l => l.trim()).map(l => removeChecklistPrefix(l.trim())).join('\n');
  }
  return text.split('\n').filter(l => l.trim()).map(l => `☑ ${l.trim()}`).join('\n');
}
