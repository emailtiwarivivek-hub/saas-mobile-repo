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
