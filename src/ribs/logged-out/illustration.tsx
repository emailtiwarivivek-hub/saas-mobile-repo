import Svg, { Circle, G, Path, Rect } from 'react-native-svg';

function Gear({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return <G transform={`translate(${x} ${y}) scale(${scale})`} stroke="#96999a" fill="#202223">
    <Path d="m-3-12 6 0 1 3 3 2 3-1 3 5-2 3v3l2 3-3 5-4-1-2 1-1 4h-6l-1-4-3-1-3 1-3-5 2-3v-3l-2-3 3-5 3 1 3-2z" />
    <Circle cy="2" r="4" />
  </G>;
}
export function Illustration({ compact = false }: { compact?: boolean }) {
  return <Svg accessible={false} width="100%" height="100%" viewBox={compact ? "130 16 190 172" : "0 -65 400 328"} style={{ overflow: 'hidden' }}>
    <G strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {!compact && <G stroke="#575a5b" fill="none">
        <Path d="M26 144V-24q0-16 16-16h315q16 0 16 16v168" />
        <Path d="M24-23h351l8 19q-12 10-22 0-11 10-22 0-11 10-22 0-11 10-22 0-11 10-22 0-11 10-22 0-11 10-22 0-11 10-22 0-11 10-22 0-11 10-22 0-11 10-22 0-11 10-22 0-11 10-22 0-11 10-22 0-11 10-22 0-11 10-22 0-11 10-16 0z" fill="#202223"/>
        <Path d="M46 180v48h307v-48m-293 0v34h279v-34M23 239h355" />
        <Path d="M51 0v30m-12 9q12-20 24 0zm10 5h5" stroke="#aaaead"/>
      </G>}
      <Path d="M25 130C0 55 112 12 150 65S253 171 294 101 381 52 376 126" stroke="#717578" fill="none" strokeDasharray="2 7"/>
      <Gear x={110} y={46}/><Gear x={295} y={34} scale={0.7}/>
      <Path d="M16 167h368l-17 12H36z" fill="#343637" stroke="#b4b7b7"/><Path d="M40 180v12m317-12v12" stroke="#797c7c"/>
      <G transform="rotate(7 209 106)" stroke="#f3f3ee">
        <Rect x="166" y="30" width="77" height="132" rx="12" fill="#373a3b"/><Rect x="172" y="36" width="65" height="120" rx="8" fill="#17191a"/>
        <Path d="M191 40h26" stroke="#929699"/><Path d="M183 61h43v58l-6-4-5 4-6-4-5 4-6-4-5 4-5-4-5 4z" fill="#eeeee7"/>
        <Path d="M191 74h25m-25 9h18m-18 11h24" stroke="#575b5b"/><Circle cx="204" cy="138" r="7" fill="#94d7c5" stroke="none"/>
      </G>
      <G stroke="#deded9" fill="#444749"><Path d="M35 115h47l-6 43H42z"/><Path d="M31 115l3-8h49l4 8z" fill="#eeeeea"/><Path d="M39 128h41l-2 15H41z" fill="#96bea4"/></G>
      <G transform="rotate(-15 114 148)" fill="#343536" stroke="#e6e5e0"><Path d="M92 143h47v8H92z"/><Rect x="88" y="135" width="10" height="25" rx="3"/><Rect x="133" y="135" width="10" height="25" rx="3"/><Path d="M102 147h27" stroke="#efb591"/></G>
      <G stroke="#e0e2e2" fill="#36383d"><Path d="M268 84q0-18 15-18t14 18"/><Rect x="253" y="78" width="60" height="77" rx="17"/><Rect x="261" y="112" width="44" height="30" rx="7" fill="#798aa5"/><Path d="M267 121h30m-2 0v6"/></G>
      <G stroke="#e2ded9"><Path d="m302 124 31-12 35 11-30 14z" fill="#bcbcc2"/><Path d="m302 124 36 13v28l-36-14z" fill="#56575c"/><Path d="m338 137 30-14v28l-30 14z" fill="#35363a"/><Path d="m317 119 36 11v10" fill="none" stroke="#cabce7" strokeWidth="5"/></G>
    </G>
  </Svg>;
}
