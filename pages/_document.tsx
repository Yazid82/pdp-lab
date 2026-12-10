import { Html, Head, Main, NextScript } from 'next/document';
export default function Document() {
  return (
    <Html lang="fr">
      <Head>
        <link rel="icon" href="data:," />
        <script dangerouslySetInnerHTML={{ __html: 'window.dataLayer = window.dataLayer || [];' }} />
      </Head>
      <body>
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}
