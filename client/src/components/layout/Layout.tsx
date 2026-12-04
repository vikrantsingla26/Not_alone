import React from 'react';
import { Navbar } from './Navbar.js';
import { BottomNav } from './BottomNav.js';
import { Footer } from './Footer.js';

export const Layout: React.FC<{ children: React.ReactNode; showFooter?: boolean }> = ({
  children,
  showFooter = true,
}) => {
  return (
    <div className="min-h-screen flex flex-col bg-[#F7F5EF] text-stone-text selection:bg-sage/40 selection:text-forest">
      <Navbar />
      <main className="flex-1 pb-20 md:pb-0">{children}</main>
      {showFooter && <Footer />}
      <BottomNav />
    </div>
  );
};

export default Layout;
