/** Our own drawings, one object per business, in the courier box's style: flat faces, no brand marks.
 *  They sit in the corner of a coloured card that cuts them off on the right and at the bottom. */
import type { ReactNode } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import type { Layout } from '../../../verticals';
import { ParcelArt } from './parcel-art';

function Burger() {
  return <>
    <Path d="M30 118H206V134Q206 150 190 150H46Q30 150 30 134Z" fill="#D9974A" />
    <Path d="M30 118H206V125H30Z" fill="#B97833" />
    <Path d="M24 100Q24 92 32 92H208V120H36Q24 120 24 108Z" fill="#5B3422" />
    <Path d="M24 106H208V120H36Q24 120 24 108Z" fill="#452616" />
    <Path d="M28 84H208V96H172L152 112 130 96H28Z" fill="#FFC93C" />
    <Path d="M130 96H172L152 112Z" fill="#EFB01F" />
    <Path d="M20 82Q26 72 38 74H208V88Q200 96 190 88T170 88 150 88 130 88 110 88 90 88 70 88 50 88 30 88Q20 90 20 82Z" fill="#7DB544" />
    <Path d="M36 66H208V76H36Q30 76 30 71T36 66Z" fill="#E2492F" />
    <Path d="M28 66Q28 14 112 10 196 8 208 60V68H32Q28 68 28 66Z" fill="#E5A555" />
    <Path d="M28 66Q28 60 30 54 60 62 110 61T208 54V68H32Q28 68 28 66Z" fill="#CB8739" />
    <Path d="M48 40Q62 22 92 18" stroke="#F3C687" strokeWidth={6} strokeLinecap="round" fill="none" />
    <G fill="#FFF1D6">
      <Ellipse cx={84} cy={34} rx={5} ry={3} rotation={-20} origin="84,34" />
      <Ellipse cx={112} cy={24} rx={5} ry={3} rotation={10} origin="112,24" />
      <Ellipse cx={120} cy={42} rx={5} ry={3} rotation={-12} origin="120,42" />
      <Ellipse cx={146} cy={30} rx={5} ry={3} rotation={24} origin="146,30" />
      <Ellipse cx={160} cy={46} rx={5} ry={3} rotation={-8} origin="160,46" />
      <Ellipse cx={180} cy={36} rx={5} ry={3} rotation={30} origin="180,36" />
      <Ellipse cx={66} cy={48} rx={5} ry={3} rotation={14} origin="66,48" />
    </G>
  </>;
}

function Suitcase() {
  return <>
    <Path d="M92 34V12Q92 4 100 4H150Q158 4 158 12V30" stroke="#2A2725" strokeWidth={8} fill="none" strokeLinejoin="round" />
    <Path d="M22 48 48 34V156L22 146Z" fill="#1F4448" />
    <Rect x={46} y={30} width={172} height={130} rx={14} fill="#2F6468" />
    <Path d="M46 44Q46 30 60 30H204Q218 30 218 44V50H46Z" fill="#3D787C" />
    <Path d="M72 30H88V160H72ZM168 30H184V160H168Z" fill="#C98F55" />
    <Path d="M72 30H77V160H72ZM168 30H173V160H168Z" fill="#AD7640" />
    <Rect x={68} y={62} width={24} height={18} rx={4} fill="#EBD9B4" />
    <Rect x={75} y={67} width={10} height={8} rx={2} fill="#8A6A3B" />
    <Rect x={164} y={62} width={24} height={18} rx={4} fill="#EBD9B4" />
    <Rect x={171} y={67} width={10} height={8} rx={2} fill="#8A6A3B" />
    {/* Luggage tag */}
    <Path d="M122 32 114 66" stroke="#2A2725" strokeWidth={2.500} />
    <Path d="M104 66 124 70 116 108 96 104Z" fill="#FBF7F1" />
    <Circle cx={114} cy={74} r={2.500} fill="#2A2725" />
    <Path d="M108 84 117 86M106 92 115 94" stroke="#BDB2A5" strokeWidth={2.500} strokeLinecap="round" />
    <Path d="M106 126H152M106 136H138" stroke="#234E52" strokeWidth={3} strokeLinecap="round" />
  </>;
}

function Dumbbell() {
  return <G rotation={-18} origin="110,90">
    <Path d="M76 78H170V98H76Z" fill="#B9BEC6" />
    <Path d="M76 78H170V84H76Z" fill="#E3E6EA" />
    <Path d="M92 78V98M100 78V98M108 78V98M116 78V98M124 78V98M132 78V98" stroke="#9AA0A9" strokeWidth={2} />
    <Rect x={2} y={74} width={18} height={28} rx={5} fill="#8D939C" />
    <Rect x={14} y={48} width={26} height={80} rx={9} fill="#2C2C2E" />
    <Rect x={14} y={48} width={9} height={80} rx={4.500} fill="#474749" />
    <Rect x={38} y={28} width={40} height={120} rx={12} fill="#1F1F21" />
    <Rect x={38} y={28} width={13} height={120} rx={6.500} fill="#3A3A3D" />
    <Path d="M58 48V128" stroke="#F9CD61" strokeWidth={5} strokeLinecap="round" />
    <Rect x={150} y={28} width={40} height={120} rx={12} fill="#1F1F21" />
    <Rect x={150} y={28} width={13} height={120} rx={6.500} fill="#3A3A3D" />
    <Path d="M170 48V128" stroke="#F9CD61" strokeWidth={5} strokeLinecap="round" />
    <Rect x={188} y={48} width={26} height={80} rx={9} fill="#2C2C2E" />
  </G>;
}

function Books() {
  return <G y={-10}>
    {/* Apple */}
    <Path d="M132 24C118 14 102 24 104 42 106 58 118 66 128 63 132 62 134 62 138 63 148 66 160 58 162 42 164 24 148 14 132 24Z" fill="#9CCB4F" />
    <Path d="M112 34Q114 26 122 26" stroke="#D3EBA0" strokeWidth={4} strokeLinecap="round" fill="none" />
    <Path d="M133 25Q132 14 138 7" stroke="#5B3422" strokeWidth={4} strokeLinecap="round" fill="none" />
    <Path d="M138 16Q148 4 162 9 154 20 138 16Z" fill="#4E8A34" />
    {/* Three books, spines to the front */}
    <Path d="M44 62H208V92H44Q32 92 32 77T44 62Z" fill="#3D8C86" />
    <Path d="M50 68H208V86H50Q42 86 42 77T50 68Z" fill="#FBF7F1" />
    <Path d="M52 74H208M52 80H208" stroke="#D8CFC2" strokeWidth={1.500} />
    <Path d="M18 92H208V122H18Z" fill="#23405C" />
    <Path d="M18 92H30V122H18ZM46 92H52V122H46Z" fill="#F9CD61" />
    <Path d="M74 107H142" stroke="#8FB0CE" strokeWidth={5} strokeLinecap="round" />
    <Path d="M42 122H208V154H42Q28 154 28 138T42 122Z" fill="#E2674F" />
    <Path d="M48 128H208V150H48Q38 150 38 139T48 128Z" fill="#FBF7F1" />
    <Path d="M50 134H208M50 140H208" stroke="#D8CFC2" strokeWidth={1.500} />
  </G>;
}

function Medicine() {
  return <>
    <Rect x={88} y={6} width={92} height={34} rx={8} fill="#FBF7F1" />
    <Path d="M100 12V34M112 12V34M124 12V34M136 12V34M148 12V34M160 12V34" stroke="#D3CCC2" strokeWidth={3} strokeLinecap="round" />
    <Path d="M94 40H174V50H94Z" fill="#C5671F" />
    <Path d="M80 66Q80 48 98 48H170Q188 48 188 66V160H80Z" fill="#E98A35" />
    <Path d="M80 66Q80 48 98 48H102Q94 54 94 66V160H80Z" fill="#F5AC64" />
    <Path d="M80 76H188V136H80Z" fill="#FBF7F1" />
    <Path d="M104 88H114V98H124V108H114V118H104V108H94V98H104Z" fill="#2E9E8C" />
    <Path d="M136 92H178M136 103H178M136 114H164" stroke="#BDB2A5" strokeWidth={3.500} strokeLinecap="round" />
    {/* Capsule */}
    <G rotation={-28} origin="46,118">
      <Rect x={12} y={104} width={68} height={28} rx={14} fill="#FBF7F1" />
      <Path d="M26 104H46V132H26A14 14 0 0 1 26 104Z" fill="#E2492F" />
      <Path d="M24 111H40" stroke="#F58A74" strokeWidth={4} strokeLinecap="round" />
    </G>
  </>;
}

const art: Partial<Record<Layout, () => ReactNode>> = { food: Burger, hotel: Suitcase, gym: Dumbbell, school: Books, hospital: Medicine };

export function BusinessArt({ layout, width }: { layout: Layout; width: number }) {
  if (layout === 'logistics') return <ParcelArt width={width} />;
  const Drawing = art[layout];
  return Drawing ? <View accessible={false} importantForAccessibility="no-hide-descendants" aria-hidden>
    <Svg width={width} height={width * 0.72} viewBox="0 0 200 144"><Drawing /></Svg>
  </View> : null;
}
