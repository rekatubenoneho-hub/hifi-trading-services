import React from 'react';
import { useAuth } from '../context/AuthContext';
import { Activity, Users, Building2, Briefcase, Bell } from 'lucide-react';

export default function Dashboard() {
  const { appUser } = useAuth();

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Dashboard Overview</h1>
          <p className="text-sm text-neutral-400 mt-1">Real-time dynamic metrics for HIFI Trading Services.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Organizations" value="0" icon={Building2} colorClass="text-purple-400 bg-purple-500/10" />
        <StatCard title="Active Contacts" value="0" icon={Users} colorClass="text-yellow-400 bg-yellow-500/10" />
        <StatCard title="Field Sessions" value="0" icon={Activity} colorClass="text-blue-400 bg-blue-500/10" />
        <StatCard title="Open Opportunities" value="0" icon={Briefcase} colorClass="text-orange-400 bg-orange-500/10" />
      </div>

      {/* Alert Bar */}
      <div className="bg-[#2A0E17] border border-[#5C1629] rounded-2xl p-4 md:p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-[#E11D48] flex items-center justify-center text-white shrink-0 shadow-lg shadow-rose-900/50">
            <Bell className="w-6 h-6" />
          </div>
          <div>
            <h4 className="text-white font-semibold text-lg flex items-center gap-3">
              Monthly Performance Tracking 
              <span className="bg-[#5C1629] text-xs px-2 py-0.5 rounded text-rose-200">2026-08</span>
            </h4>
            <p className="text-sm text-[#E11D48] mt-1">
              <span className="font-medium text-white">61 of 67 executives</span> have not yet submitted their monthly performance logs for 2026-08.
            </p>
          </div>
        </div>
        <button className="bg-[#E11D48] hover:bg-[#BE123C] text-white px-5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap shadow-lg shadow-rose-900/20">
          Review Logs & Send Reminders (61) {'>'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-[#15151A] rounded-2xl shadow-sm border border-[#2A2A35] p-6">
          <h2 className="text-lg font-semibold mb-4 text-white">Performance Trends</h2>
          <div className="text-sm text-gray-400 flex items-center justify-center h-64 border border-[#2A2A35] rounded-xl bg-[#0B0B0E]">
            Chart Area
          </div>
        </div>
        <div className="bg-[#15151A] rounded-2xl shadow-sm border border-[#2A2A35] p-6 flex flex-col">
          <h2 className="text-lg font-semibold mb-4 text-white">Recent Activity Log</h2>
          <div className="flex-1 overflow-y-auto space-y-4 pr-2">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex justify-between items-center pb-4 border-b border-[#2A2A35] last:border-0 last:pb-0">
                <div>
                  <div className="text-sm font-medium text-white">HIFI-ACT-00{i+1}</div>
                  <div className="text-xs text-gray-400 mt-1">2026-08-17 13:0{i}</div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-bold text-purple-400">LOGGED</div>
                  <div className="text-xs text-green-400 mt-1">Completed</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon: Icon, colorClass }: { title: string, value: string, icon: React.ElementType, colorClass: string }) {
  return (
    <div className="bg-[#15151A] p-6 rounded-2xl border border-[#2A2A35] flex flex-col sm:flex-row items-start sm:items-center gap-4">
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${colorClass}`}>
        <Icon className="w-6 h-6" />
      </div>
      <div>
        <h3 className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest mb-1">{title}</h3>
        <div className="text-2xl font-bold text-white">{value}</div>
      </div>
    </div>
  );
}
