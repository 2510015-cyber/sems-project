import React from 'react';
import { Link, Outlet } from 'react-router-dom';
import { Shield, LayoutDashboard, FileText, Settings, User } from 'lucide-react';

const MainLayout: React.FC = () => {
  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <aside className="w-64 bg-primary text-primary-foreground flex flex-col">
        <div className="p-6 flex items-center gap-2 font-bold text-xl border-b border-gray-700">
          <Shield className="w-8 h-8 text-blue-400" />
          <span>SEMS</span>
        </div>
        
        <nav className="flex-1 p-4 space-y-2">
          <Link to="/" className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-800 transition-colors">
            <LayoutDashboard className="w-5 h-5" />
            <span>Dashboard</span>
          </Link>
          <Link to="/exams" className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-800 transition-colors">
            <FileText className="w-5 h-5" />
            <span>Exams</span>
          </Link>
          <Link to="/quizzes" className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-800 transition-colors">
            <FileText className="w-5 h-5" />
            <span>Quizzes</span>
          </Link>
          <Link to="/settings" className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-800 transition-colors">
            <Settings className="w-5 h-5" />
            <span>Settings</span>
          </Link>
        </nav>

        <div className="p-4 border-t border-gray-700">
          <Link to="/profile" className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-800 transition-colors">
            <User className="w-5 h-5" />
            <span>Profile</span>
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col">
        <header className="h-16 bg-white border-b px-8 flex items-center justify-between">
          <h1 className="text-lg font-semibold text-gray-800">Secure Examination Monitoring System</h1>
          <div className="flex items-center gap-4">
            <span className="text-sm text-green-500 font-medium flex items-center gap-1">
              <span className="w-2 h-2 bg-green-500 rounded-full"></span>
              System Online
            </span>
          </div>
        </header>
        
        <div className="p-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default MainLayout;
