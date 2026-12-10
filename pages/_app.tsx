import type { AppContext, AppProps } from 'next/app';
import { useEffect } from 'react';
import { Provider } from 'react-redux';
import { getOrCreateStore, type RootState } from '@/lib/store';
import { initApp } from '@/lib/initApp';
import { startPageTracking } from '@/lib/tracking';
import Layout from '@/components/Layout';
import '@/styles/globals.css';

type Props = AppProps & { initialReduxState: RootState; userIp?: string; userAgent?: string };

export default function MyApp({ Component, pageProps, initialReduxState }: Props) {
  const store = getOrCreateStore(initialReduxState);
  useEffect(() => { startPageTracking(); }, []);
  return (
    <Provider store={store}>
      <Layout>
        <Component {...pageProps} />
      </Layout>
    </Provider>
  );
}

MyApp.getInitialProps = async ({ Component, ctx }: AppContext) => {
  const store = getOrCreateStore();
  (ctx as any).store = store;
  await initApp(store, ctx.req);

  const pageProps = Component.getInitialProps ? await Component.getInitialProps(ctx) : {};
  store.dispatch({ type: 'PUSH_HISTORY', payload: ctx.asPath });

  const userIp = (ctx.req?.headers['x-forwarded-for'] as string)?.split(',')[0] ?? ctx.req?.socket.remoteAddress;
  const userAgent = ctx.req?.headers['user-agent'];

  return { pageProps, initialReduxState: store.getState(), userIp, userAgent };
};
