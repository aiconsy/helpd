import {notFound} from 'next/navigation';
import {getRequestConfig} from 'next-intl/server';
import {hasLocale} from 'next-intl';
import {routing} from './routing';

// next-intl v4: the config module lives in `i18n/request.ts` and the locale is
// read from the `requestLocale` promise (the old top-level `locale` param was
// removed). The resolved locale must also be returned in the config object.
export default getRequestConfig(async ({requestLocale}) => {
  const requested = await requestLocale;

  // Preserve the original behaviour: reject an unknown locale rather than
  // silently coercing it. `next-intl` only calls this with a locale matched by
  // the proxy matcher, so a missing value means we are outside the `[locale]`
  // segment and there is nothing to render.
  if (!hasLocale(routing.locales, requested)) notFound();

  return {
    locale: requested,
    messages: (await import(`../messages/${requested}.json`)).default
  };
});
