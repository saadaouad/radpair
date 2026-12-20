import type { ReactNode } from 'react';
import { createBrowserRouter, RouterProvider, useLocation } from 'react-router';

import { ErrorBoundary, NotFound, RouteError } from '@/components/error-boundary.tsx';
import { Layout } from '@/components/layout.tsx';
import { StudyPage } from '@/pages/study-page.tsx';
import { WorklistPage } from '@/pages/worklist-page.tsx';
import { ReactQueryProvider } from '@/providers/react-query.tsx';

const PageBoundary = ({ children }: { children: ReactNode }) => {
  const { pathname } = useLocation();
  return <ErrorBoundary resetKey={pathname}>{children}</ErrorBoundary>;
};

const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout />,
    errorElement: <RouteError />,
    children: [
      {
        index: true,
        element: (
          <PageBoundary>
            <WorklistPage />
          </PageBoundary>
        )
      },
      {
        path: 'studies/:id',
        element: (
          <PageBoundary>
            <StudyPage />
          </PageBoundary>
        )
      },
      { path: '*', element: <NotFound /> }
    ]
  }
]);

export const App = () => {
  return (
    <ReactQueryProvider>
      <RouterProvider router={router} />
    </ReactQueryProvider>
  );
};
