import { useColorScheme } from 'react-native';

import { dark, light, type Tokens } from './tokens';

/** The active token set, following the phone's light or dark setting. */
export function useTheme(): Tokens {
  return useColorScheme() === 'dark' ? dark : light;
}
