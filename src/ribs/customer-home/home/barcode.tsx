/** The customer's account number as a real Code 39 barcode, which the desk's scanner types into its search box. */
import { useMemo } from 'react';
import Svg, { Path } from 'react-native-svg';

// Nine elements per character (bar, space, bar, …): 1 is wide.
const codes: Record<string, string> = {
  0: '000110100', 1: '100100001', 2: '001100001', 3: '101100000', 4: '000110001', 5: '100110000', 6: '001110000', 7: '000100101',
  8: '100100100', 9: '001100100', A: '100001001', B: '001001001', C: '101001000', D: '000011001', E: '100011000', F: '001011000',
  G: '000001101', H: '100001100', I: '001001100', J: '000011100', K: '100000011', L: '001000011', M: '101000010', N: '000010011',
  O: '100010010', P: '001010010', Q: '000000111', R: '100000110', S: '001000110', T: '000010110', U: '110000001', V: '011000001',
  W: '111000000', X: '010010001', Y: '110010000', Z: '011010000', '-': '010000101', '.': '110000100', ' ': '011000100', $: '010101000', '/': '010100010', '+': '010001010', '%': '000101010', '*': '010010100',
};

/** Bars as one path, or null when the text has a character Code 39 can't hold. Letters scan as capitals; the desk's search ignores case. */
export function code39(text: string) {
  const value = text.trim().toUpperCase();
  if (!value || value.length > 14 || [...value].some(char => char === '*' || !codes[char])) return null;
  let x = 0;
  let path = '';
  for (const char of '*' + value + '*') {
    [...codes[char]!].forEach((wide, index) => {
      const width = wide === '1' ? 3 : 1;
      if (index % 2 === 0) path += `M${x} 0h${width}v1h-${width}z`;
      x += width;
    });
    x += 1;
  }
  return { path, width: x - 1 };
}

export function Barcode({ text, color, height }: { text: string; color: string; height: number }) {
  const bars = useMemo(() => code39(text), [text]);
  // Ten bar widths of white on each side: scanners need them to find the start and the end.
  return bars ? <Svg width="100%" height={height} viewBox={`-10 0 ${bars.width + 20} 1`} preserveAspectRatio="none">
    <Path d={bars.path} fill={color} />
  </Svg> : null;
}
