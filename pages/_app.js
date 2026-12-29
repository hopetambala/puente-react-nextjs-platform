/* eslint-disable import/no-extraneous-dependencies */ // TODO: upgrade to latest eslint tooling

/* dlite design tokens + app design system */
import 'app/impacto-design-system/_css/root.css'
import 'style-dictionary-dlite-tokens/web/puente/default/components.css'
import 'style-dictionary-dlite-tokens/web/puente/default/primitives.css'
import 'style-dictionary-dlite-tokens/web/puente/default/reset.css'
import 'style-dictionary-dlite-tokens/web/puente/default/semantics.css'
import 'style-dictionary-dlite-tokens/web/puente/default/utilities.css'
import 'style-dictionary-dlite-tokens/web/puente/default/variables.css'

import { ToastRegion } from 'app/impacto-design-system'
import { syncDocumentLanguage } from 'app/modules/i18n/languages'
import { parseUserValue } from 'app/modules/user'
import { isPublicPath } from 'app/modules/user/publicPaths'
import parseService from 'app/services/parse'
import { AppWrapper } from 'app/store'
import Head from 'next/head'
import { useRouter } from 'next/router'
import { appWithTranslation } from 'next-i18next'
import PropTypes from 'prop-types'
import { useEffect, useState } from 'react'

// Initialize Parse once at module load time (client-side only) so every
// component — including AppShell children that useEffect before parents — can
// safely call Parse APIs without hitting "Parse.initialize not called".
if (typeof window !== 'undefined') {
  parseService.initialize()
}

function App(props) {
  const { Component, pageProps } = props
  const router = useRouter()
  const [authorized, setAuthorized] = useState(false)

  const authCheck = (url) => {
    // redirect to login page if accessing a private page and not logged in
    const parseUser = parseUserValue()
    if (!parseUser && !isPublicPath(url)) {
      setAuthorized(false)
      router.push({
        pathname: '/account/login',
        query: { returnUrl: router.asPath },
      })
    } else {
      setAuthorized(true)
    }
  }

  useEffect(() => {
    // on initial load - run auth check
    authCheck(router.asPath)

    // on route change start - hide page content by setting authorized to false
    const hideContent = () => setAuthorized(false)
    router.events.on('routeChangeStart', hideContent)

    // on route change complete - run auth check, and re-assert <html lang>,
    // which Next resets to the raw routing locale ("spa") on a client-side
    // locale change, undoing the BCP 47 tag ("es") _document rendered.
    const onRouteDone = (url) => {
      authCheck(url)
      syncDocumentLanguage(document.documentElement.lang)
    }
    router.events.on('routeChangeComplete', onRouteDone)

    // unsubscribe from events in useEffect return function
    return () => {
      router.events.off('routeChangeStart', hideContent)
      router.events.off('routeChangeComplete', onRouteDone)
    }
  }, [])

  return (
    <>
      <Head>
        <title>Puente</title>
        <meta
          name="viewport"
          content="minimum-scale=1, initial-scale=1, width=device-width"
        />
      </Head>
      <AppWrapper>
        {/* dlite's reset.css (imported above) is the baseline; there is no
            Material-UI theme or CssBaseline any more. */}
        {authorized && (
          <>
            <Component {...pageProps} />
            <ToastRegion />
          </>
        )}
      </AppWrapper>
    </>
  )
}

export default appWithTranslation(App)

App.propTypes = {
  Component: PropTypes.elementType.isRequired,
  pageProps: PropTypes.object.isRequired, //eslint-disable-line
}
