/** The twelve signs. On their own so a page can list them without the ephemeris. */

import { t } from '../i18n/text';

export const SIGNS = [
  t('白羊座', 'Aries'), t('金牛座', 'Taurus'), t('双子座', 'Gemini'), t('巨蟹座', 'Cancer'),
  t('狮子座', 'Leo'), t('处女座', 'Virgo'), t('天秤座', 'Libra'), t('天蝎座', 'Scorpio'),
  t('射手座', 'Sagittarius'), t('摩羯座', 'Capricorn'), t('水瓶座', 'Aquarius'), t('双鱼座', 'Pisces'),
] as const;

// U+FE0E after each glyph asks for the text form: iOS and Windows otherwise
// draw ♈–♓ as coloured emoji, which no chart wants.
export const SIGN_GLYPHS = ['♈︎', '♉︎', '♊︎', '♋︎', '♌︎', '♍︎', '♎︎', '♏︎', '♐︎', '♑︎', '♒︎', '♓︎'] as const;
