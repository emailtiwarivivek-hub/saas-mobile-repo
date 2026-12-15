/** Filled icons, for the businesses whose design uses solid shapes (the courier). */
import Svg, { Circle, Path } from 'react-native-svg';

type IconProps = { size?: number; color?: string };

export function SolidHome({ size = 24, color }: IconProps) {
  return <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M10.4 2.800 3.800 7.700A2.500 2.500 0 0 0 2.800 9.700V18.500A3 3 0 0 0 5.800 21.500H18.200A3 3 0 0 0 21.200 18.500V9.700A2.500 2.500 0 0 0 20.200 7.700L13.600 2.800A2.700 2.700 0 0 0 10.400 2.800ZM9 16H15V17.800H9Z" fill={color} fillRule="evenodd" />
  </Svg>;
}
export function SolidBox({ size = 24, color }: IconProps) {
  return <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M12 1.800 20.700 6.400 12 11 3.300 6.400ZM2.500 8 11.200 12.600V22.200L2.500 17.600ZM21.500 8 12.800 12.600V22.200L21.500 17.600Z" fill={color} />
  </Svg>;
}
export function SolidUser({ size = 24, color }: IconProps) {
  return <Svg width={size} height={size} viewBox="0 0 24 24">
    <Circle cx={12} cy={7.500} r={4.700} fill={color} />
    <Path d="M3 21.500C3 16.800 7 14 12 14S21 16.800 21 21.500Z" fill={color} />
  </Svg>;
}
export function SolidTruck({ size = 24, color }: IconProps) {
  return <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M2.500 5H13.500A1 1 0 0 1 14.500 6V16.500H1.500V6A1 1 0 0 1 2.500 5ZM15.700 8.500H19.200L22.500 12.500V16.500H15.700Z" fill={color} />
    <Path d="M6 15.500A2.500 2.500 0 1 1 6 20.500 2.500 2.500 0 0 1 6 15.500ZM6 17.200A.8.8 0 1 0 6 18.800.8.8 0 0 0 6 17.200ZM17.800 15.500A2.500 2.500 0 1 1 17.800 20.500 2.500 2.500 0 0 1 17.800 15.500ZM17.800 17.200A.8.8 0 1 0 17.800 18.800.8.8 0 0 0 17.800 17.200Z" fill={color} fillRule="evenodd" />
  </Svg>;
}
export function SolidBell({ size = 24, color }: IconProps) {
  return <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M12 2.500A6.500 6.500 0 0 0 5.500 9V13.200L3.800 16.300A1 1 0 0 0 4.700 17.800H19.300A1 1 0 0 0 20.200 16.300L18.500 13.200V9A6.500 6.500 0 0 0 12 2.500ZM9.300 19.200H14.700A2.700 2.700 0 0 1 9.300 19.200Z" fill={color} />
  </Svg>;
}
export function SolidFood({ size = 24, color }: IconProps) {
  return <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M4 2.500H5.600V8H7V2.500H8.600V8H10V2.500H11.500V8.500A3.800 3.800 0 0 1 9 12V21.500H6.500V12A3.800 3.800 0 0 1 4 8.500ZM19.500 2.500V21.500H17V15H14.500V8C14.500 4.800 16.500 2.800 19.500 2.500Z" fill={color} />
  </Svg>;
}
export function SolidReceipt({ size = 24, color }: IconProps) {
  return <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M4.500 2 7 3.600 9.500 2 12 3.600 14.500 2 17 3.600 19.500 2V22L17 20.400 14.500 22 12 20.400 9.500 22 7 20.400 4.500 22ZM8 8V9.800H16V8ZM8 12.500V14.300H13.500V12.500Z" fill={color} fillRule="evenodd" />
  </Svg>;
}
export function SolidCalendar({ size = 24, color }: IconProps) {
  return <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M7 2H9V4H15V2H17V4H18.500A2.500 2.500 0 0 1 21 6.500V8.500H3V6.500A2.500 2.500 0 0 1 5.500 4H7ZM3 10.300H21V18.500A2.500 2.500 0 0 1 18.500 21H5.500A2.500 2.500 0 0 1 3 18.500ZM7 13V16H10V13Z" fill={color} fillRule="evenodd" />
  </Svg>;
}
export function SolidWallet({ size = 24, color }: IconProps) {
  return <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M5 3.500H17V5.500H5A1 1 0 0 0 5 7.500H19A2.500 2.500 0 0 1 21.500 10V18A2.500 2.500 0 0 1 19 20.500H5A2.500 2.500 0 0 1 2.500 18V6A2.500 2.500 0 0 1 5 3.500ZM17 12.400A1.600 1.600 0 1 0 17 15.600 1.600 1.600 0 0 0 17 12.400Z" fill={color} fillRule="evenodd" />
  </Svg>;
}
export function SolidDumbbell({ size = 24, color }: IconProps) {
  return <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M5.500 5H8A1 1 0 0 1 9 6V10.800H15V6A1 1 0 0 1 16 5H18.500A1 1 0 0 1 19.500 6V18A1 1 0 0 1 18.500 19H16A1 1 0 0 1 15 18V13.200H9V18A1 1 0 0 1 8 19H5.500A1 1 0 0 1 4.500 18V6A1 1 0 0 1 5.500 5ZM1.500 8.500H3.300V15.500H1.500ZM20.700 8.500H22.500V15.500H20.700Z" fill={color} />
  </Svg>;
}
export function SolidBook({ size = 24, color }: IconProps) {
  return <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M11.200 5.500C9 4 5.500 3.500 2.500 4V18.500C5.500 18 9 18.500 11.200 20ZM12.800 5.500C15 4 18.500 3.500 21.500 4V18.500C18.500 18 15 18.500 12.800 20Z" fill={color} />
  </Svg>;
}
export function SolidPill({ size = 24, color }: IconProps) {
  return <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M12.600 4.200A5.100 5.100 0 0 1 19.800 11.400L16.600 14.600 9.400 7.400ZM8.200 8.600 15.400 15.800 11.400 19.800A5.100 5.100 0 0 1 4.200 12.600Z" fill={color} />
  </Svg>;
}
export function SolidBed({ size = 24, color }: IconProps) {
  return <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M2 5H4V13H11V7.500H18.500A3.500 3.500 0 0 1 22 11V19H20V16H4V19H2ZM7.500 7.500A2.200 2.200 0 1 1 7.500 11.900 2.200 2.200 0 0 1 7.500 7.500Z" fill={color} />
  </Svg>;
}
export function SolidChat({ size = 24, color }: IconProps) {
  return <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M5 3H19A2.500 2.500 0 0 1 21.500 5.500V14.500A2.500 2.500 0 0 1 19 17H12L7 21.500V17H5A2.500 2.500 0 0 1 2.500 14.500V5.500A2.500 2.500 0 0 1 5 3ZM7 7.500V9.300H17V7.500ZM7 11V12.800H13.500V11Z" fill={color} fillRule="evenodd" />
  </Svg>;
}
