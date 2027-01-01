import { toBcp47 } from 'app/modules/i18n/languages';
import Document, {
    Head, Html, Main, NextScript,
} from 'next/document';
import React from 'react';

const THEME_COLOR = '#1b5fdb';

export default class MyDocument extends Document {
  render() {
    // Next.js does not set this for you. Hardcoding "en" told screen readers
    // that every Spanish and Haitian Creole page was English. The locale is
    // captured in getInitialProps below rather than read off __NEXT_DATA__,
    // which the lint config rejects for its dangling underscores.
    const { locale } = this.props;

    return (
      <Html lang={toBcp47(locale)}>
        <Head>
          {/* Browser chrome colour: dlite's Puente action-primary (blue-600).
              A literal because <meta> can't read a CSS custom property. */}
          <meta name="theme-color" content={THEME_COLOR} />
          {/* Source Code Pro (mono). Roboto, the brand typeface, is served by the app: dlite's fonts.css. */}
          <link rel="preconnect" href="https://fonts.googleapis.com" />
          <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
          <link
            href="https://fonts.googleapis.com/css2?family=Source+Code+Pro:wght@400;500;600&display=swap"
            rel="stylesheet"
          />
        </Head>
        <body>
          <Main />
          <NextScript />
        </body>
      </Html>
    );
  }
}

// `getInitialProps` belongs to `_document` (instead of `_app`),
// it's compatible with server-side generation (SSG).
MyDocument.getInitialProps = async (ctx) => {
  // Resolution order
  //
  // On the server:
  // 1. app.getInitialProps
  // 2. page.getInitialProps
  // 3. document.getInitialProps
  // 4. app.render
  // 5. page.render
  // 6. document.render
  //
  // On the server with error:
  // 1. document.getInitialProps
  // 2. app.render
  // 3. page.render
  // 4. document.render
  //
  // On the client
  // 1. app.getInitialProps
  // 2. page.getInitialProps
  // 3. app.render
  // 4. page.render

  const initialProps = await Document.getInitialProps(ctx);

  return {
    ...initialProps,
    // Surfaced as a plain prop so render() can set <Html lang>.
    locale: ctx.locale,
  };
};
