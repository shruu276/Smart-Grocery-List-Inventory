import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { ShieldCheck, ShoppingCart, BookOpen, Camera, LogOut, Package, Users, LayoutDashboard } from 'lucide-react';
import { api } from '../services/api';

export default function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const householdName = localStorage.getItem('activeHouseholdName') || 'My Household';

  const handleLogout = () => {
    api.logout();
    navigate('/login');
  };

  const navItems = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'Pantry', path: '/pantry', icon: Package },
    { name: 'Shopping List', path: '/list', icon: ShoppingCart },
    { name: 'Recipes', path: '/recipes', icon: BookOpen },
    { name: 'Smart Ingest', path: '/ingest', icon: Camera },
  ];

  return (
    <div className="w-full px-6 pt-6">
      <nav className="premium-glass max-w-7xl mx-auto rounded-3xl px-6 py-4 flex items-center justify-between shadow-2xl relative z-50">
        {/* Glow effect on border */}
        <div className="absolute inset-x-0 -bottom-px h-px bg-gradient-to-r from-transparent via-brand-primary/40 to-transparent" />

        {/* Brand logo */}
        <Link to="/dashboard" className="flex items-center gap-2 text-2xl font-extrabold tracking-tight bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400 bg-clip-text text-transparent hover:opacity-95 transition-opacity">
          <ShieldCheck className="w-8 h-8 text-brand-primary shrink-0" />
          <span>SmartGrocery</span>
        </Link>

        {/* Navigation links */}
        <div className="hidden lg:flex items-center gap-1.5 bg-slate-950/80 p-1.5 rounded-2xl border border-white/5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-300 ${
                  isActive
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 shadow-lg shadow-emerald-500/25'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-white/5'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </div>

        {/* Household context & user controls */}
        <div className="flex items-center gap-4">
          <div className="hidden sm:flex items-center gap-2.5 bg-slate-900/60 border border-white/5 px-4 py-2 rounded-2xl">
            <Users className="w-4 h-4 text-brand-secondary shrink-0" />
            <div className="text-left">
              <p className="text-[10px] text-slate-400 leading-none">ACTIVE SPACE</p>
              <p className="text-xs font-bold text-brand-secondary mt-0.5">{householdName}</p>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold text-brand-danger hover:text-rose-300 bg-brand-danger/5 hover:bg-brand-danger/15 transition-all border border-brand-danger/25"
            title="Log Out"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden md:inline">Logout</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
