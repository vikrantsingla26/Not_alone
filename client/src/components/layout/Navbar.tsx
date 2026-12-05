import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { LogOut, Shield, User as UserIcon, Menu, X, Compass, Calendar, Users, HeartHandshake, MapPin, MessageSquare, Mail } from 'lucide-react';
import { useAuthStore } from '../../store/authStore.js';
import { useNotificationStore } from '../../store/notificationStore.js';
import { Avatar } from '../ui/Avatar.js';
import { Button } from '../ui/Button.js';
import { api } from '../../lib/api.js';
import { NotificationBell } from './NotificationBell.js';

export const Navbar: React.FC = () => {
  const { user, logout } = useAuthStore();
  const { unreadMessages } = useNotificationStore();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Ignore network errors during logout
    } finally {
      logout();
      setDropdownOpen(false);
      setMobileMenuOpen(false);
      navigate('/login');
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full warm-nav border-b border-stone-border/80 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
        {/* Brand Wordmark */}
        <Link to="/" className="flex items-center gap-3 group">
          <div className="w-10 h-10 rounded-2xl bg-forest text-cream flex items-center justify-center font-serif text-2xl font-normal shadow-soft transition-transform group-hover:scale-105">
            N
          </div>
          <div className="flex flex-col">
            <span className="text-xl font-bold tracking-tight text-stone-text font-serif">
              NotAlone
            </span>
            <span className="text-[10px] font-semibold text-stone-muted -mt-1 tracking-wider uppercase">
              TIET Patiala
            </span>
          </div>
        </Link>

        {/* Desktop Nav Links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-stone-muted">
          <NavLink
            to="/discover"
            className={({ isActive }) =>
              `hover:text-forest transition-colors ${isActive ? 'text-forest font-semibold' : ''}`
            }
          >
            Discover
          </NavLink>
          <NavLink
            to="/nearby"
            className={({ isActive }) =>
              `hover:text-forest transition-colors ${isActive ? 'text-forest font-semibold' : ''}`
            }
          >
            Nearby
          </NavLink>
          {user && (
            <NavLink
              to="/messages"
              className={({ isActive }) =>
                `inline-flex items-center gap-1.5 hover:text-forest transition-colors ${
                  isActive ? 'text-forest font-semibold' : ''
                }`
              }
            >
              <MessageSquare className="w-4 h-4" />
              <span>Messages</span>
              {unreadMessages > 0 && (
                <span className="px-1.5 py-0.5 min-w-[18px] text-center rounded-full bg-terracotta text-white text-[10px] font-bold leading-none">
                  {unreadMessages > 99 ? '99+' : unreadMessages}
                </span>
              )}
            </NavLink>
          )}
          <NavLink
            to="/events"
            className={({ isActive }) =>
              `hover:text-forest transition-colors ${isActive ? 'text-forest font-semibold' : ''}`
            }
          >
            Events
          </NavLink>
          <NavLink
            to="/communities"
            className={({ isActive }) =>
              `hover:text-forest transition-colors ${isActive ? 'text-forest font-semibold' : ''}`
            }
          >
            Communities
          </NavLink>
          <NavLink
            to="/about"
            className={({ isActive }) =>
              `hover:text-forest transition-colors ${isActive ? 'text-forest font-semibold' : ''}`
            }
          >
            About
          </NavLink>
          <NavLink
            to="/contact"
            className={({ isActive }) =>
              `hover:text-forest transition-colors ${isActive ? 'text-forest font-semibold' : ''}`
            }
          >
            Contact
          </NavLink>
          {user?.role === 'admin' && (
            <NavLink
              to="/admin"
              className={({ isActive }) =>
                `inline-flex items-center gap-1 hover:text-forest transition-colors ${
                  isActive ? 'text-forest font-semibold' : 'text-terracotta'
                }`
              }
            >
              <Shield className="w-3.5 h-3.5" />
              Admin
            </NavLink>
          )}
        </nav>

        {/* Right side controls */}
        <div className="hidden md:flex items-center gap-3">
          {user ? (
            <>
              <NotificationBell />
              <div className="relative">
              <button
                onClick={() => setDropdownOpen(!dropdownOpen)}
                className="flex items-center gap-2.5 p-1 rounded-full hover:ring-2 hover:ring-forest/30 transition-all"
              >
                <Avatar
                  name={user.name}
                  src={user.profileImage?.url}
                  size="md"
                />
                <span className="text-xs font-semibold text-stone-text pr-1">
                  {user.name.split(' ')[0]}
                </span>
              </button>

              {dropdownOpen && (
                <div className="absolute right-0 mt-2 w-60 bg-white rounded-2xl shadow-card border border-stone-border py-2 z-50">
                  <div className="px-4 py-2.5 border-b border-stone-border/60">
                    <p className="text-xs font-bold text-stone-text truncate">
                      {user.name}
                    </p>
                    <p className="text-[11px] text-stone-muted truncate">
                      {user.email}
                    </p>
                  </div>

                  <Link
                    to="/dashboard"
                    onClick={() => setDropdownOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-xs font-medium text-stone-text hover:bg-cream transition-colors"
                  >
                    <UserIcon className="w-4 h-4 text-stone-muted" />
                    Dashboard
                  </Link>

                  <Link
                    to="/nearby"
                    onClick={() => setDropdownOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-xs font-medium text-stone-text hover:bg-cream transition-colors"
                  >
                    <MapPin className="w-4 h-4 text-stone-muted" />
                    Nearby Hostel Peers
                  </Link>

                  <Link
                    to="/messages"
                    onClick={() => setDropdownOpen(false)}
                    className="flex items-center justify-between px-4 py-2.5 text-xs font-medium text-stone-text hover:bg-cream transition-colors"
                  >
                    <span className="flex items-center gap-2.5">
                      <MessageSquare className="w-4 h-4 text-stone-muted" />
                      Messages
                    </span>
                    {unreadMessages > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-terracotta text-white text-[10px] font-bold leading-none">
                        {unreadMessages > 99 ? '99+' : unreadMessages}
                      </span>
                    )}
                  </Link>

                  <Link
                    to="/events"
                    onClick={() => setDropdownOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-xs font-medium text-stone-text hover:bg-cream transition-colors"
                  >
                    <Calendar className="w-4 h-4 text-stone-muted" />
                    Events
                  </Link>

                  <Link
                    to="/communities"
                    onClick={() => setDropdownOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-xs font-medium text-stone-text hover:bg-cream transition-colors"
                  >
                    <Users className="w-4 h-4 text-stone-muted" />
                    Communities
                  </Link>

                  <Link
                    to="/contact"
                    onClick={() => setDropdownOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-xs font-medium text-stone-text hover:bg-cream transition-colors"
                  >
                    <Mail className="w-4 h-4 text-stone-muted" />
                    Contact / Bugs
                  </Link>

                  {user.role === 'admin' && (
                    <Link
                      to="/admin"
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-xs font-medium text-forest hover:bg-sage-light transition-colors"
                    >
                      <Shield className="w-4 h-4" />
                      Admin
                    </Link>
                  )}

                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 text-xs font-medium text-red-600 hover:bg-red-50 transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                    Sign Out
                  </button>
                </div>
              )}
              </div>
            </>
          ) : (
            <div className="flex items-center gap-3">
              <Link to="/login">
                <Button variant="ghost" size="sm">
                  Login
                </Button>
              </Link>
              <Link to="/login">
                <Button size="sm" variant="primary">
                  Join the community
                </Button>
              </Link>
            </div>
          )}
        </div>

        {/* Mobile menu button */}
        <div className="md:hidden flex items-center gap-1.5">
          {user && <NotificationBell />}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle navigation"
            className="p-2 rounded-xl text-stone-text hover:bg-stone-light/60 transition-colors"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-stone-border bg-white px-4 py-6 space-y-4 shadow-card">
          <nav className="flex flex-col space-y-3 text-sm font-medium text-stone-text">
            <Link
              to="/discover"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-3 py-2 px-3 rounded-xl hover:bg-cream"
            >
              <Compass className="w-4 h-4 text-forest" />
              Discover
            </Link>
            <Link
              to="/nearby"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-3 py-2 px-3 rounded-xl hover:bg-cream"
            >
              <MapPin className="w-4 h-4 text-forest" />
              Nearby
            </Link>
            {user && (
              <Link
                to="/messages"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-between py-2 px-3 rounded-xl hover:bg-cream"
              >
                <span className="flex items-center gap-3">
                  <MessageSquare className="w-4 h-4 text-forest" />
                  Messages
                </span>
                {unreadMessages > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-terracotta text-white text-[10px] font-bold leading-none">
                    {unreadMessages > 99 ? '99+' : unreadMessages}
                  </span>
                )}
              </Link>
            )}
            <Link
              to="/events"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-3 py-2 px-3 rounded-xl hover:bg-cream"
            >
              <Calendar className="w-4 h-4 text-forest" />
              Events
            </Link>
            <Link
              to="/communities"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-3 py-2 px-3 rounded-xl hover:bg-cream"
            >
              <Users className="w-4 h-4 text-forest" />
              Communities
            </Link>
            <Link
              to="/about"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-3 py-2 px-3 rounded-xl hover:bg-cream"
            >
              <HeartHandshake className="w-4 h-4 text-forest" />
              About
            </Link>
            <Link
              to="/contact"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-3 py-2 px-3 rounded-xl hover:bg-cream"
            >
              <Mail className="w-4 h-4 text-forest" />
              Contact / Report Bug
            </Link>
            {user?.role === 'admin' && (
              <Link
                to="/admin"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-3 py-2 px-3 rounded-xl hover:bg-sage-light text-forest font-semibold"
              >
                <Shield className="w-4 h-4 text-forest" />
                Admin
              </Link>
            )}
          </nav>

          <div className="pt-4 border-t border-stone-border">
            {user ? (
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <Avatar name={user.name} src={user.profileImage?.url} size="sm" />
                  <div>
                    <p className="text-xs font-bold text-stone-text">{user.name}</p>
                    <p className="text-[10px] text-stone-muted">{user.email}</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Link to="/dashboard" onClick={() => setMobileMenuOpen(false)} className="flex-1">
                    <Button variant="outline" size="sm" className="w-full">Dashboard</Button>
                  </Link>
                  <Button variant="danger" size="sm" onClick={handleLogout}>Logout</Button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                <Link to="/login" onClick={() => setMobileMenuOpen(false)}>
                  <Button variant="outline" size="sm" className="w-full">Login</Button>
                </Link>
                <Link to="/login" onClick={() => setMobileMenuOpen(false)}>
                  <Button variant="primary" size="sm" className="w-full">Join the community</Button>
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
