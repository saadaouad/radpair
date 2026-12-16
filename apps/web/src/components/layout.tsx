import { NavLink, Outlet } from 'react-router';

export const Layout = () => {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-white/10 bg-gray-950">
        <div className="mx-auto flex h-14 max-w-6xl items-center px-4 lg:px-6">
          <NavLink className="text-sm font-semibold tracking-[0.16em]" to="/">
            RADPAIR
          </NavLink>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6 lg:px-6 lg:py-8">
        <Outlet />
      </main>
    </div>
  );
};
