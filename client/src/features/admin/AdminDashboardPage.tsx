import React, { useState } from 'react';
import {
  Shield,
  Users,
  Calendar,
  AlertTriangle,
  Search,
} from 'lucide-react';
import { Card } from '../../components/ui/Card.js';
import { Badge } from '../../components/ui/Badge.js';
import { Button } from '../../components/ui/Button.js';
import { Input } from '../../components/ui/Input.js';
import { Tabs } from '../../components/ui/Tabs.js';
import { Avatar } from '../../components/ui/Avatar.js';

export const AdminDashboardPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const [searchUser, setSearchUser] = useState('');

  const stats = [
    { label: 'Verified TIET Students', value: '428', icon: <Users className="w-5 h-5 text-forest" /> },
    { label: 'Campus Gatherings Held', value: '64', icon: <Calendar className="w-5 h-5 text-forest" /> },
    { label: 'Active Ambassadors', value: '8', icon: <Shield className="w-5 h-5 text-forest" /> },
    { label: 'Open Safety Reports', value: '1', icon: <AlertTriangle className="w-5 h-5 text-terracotta" /> },
  ];

  const demoUsers = [
    { id: '1', name: 'Aarav Sharma', email: 'asharma_be23@thapar.edu', role: 'ambassador', status: 'Active' },
    { id: '2', name: 'Meera Patel', email: 'mpatel_be24@thapar.edu', role: 'ambassador', status: 'Active' },
    { id: '3', name: 'Kabir Verma', email: 'kverma_be25@thapar.edu', role: 'student', status: 'Active' },
    { id: '4', name: 'Rohan Sharma', email: 'rohan_be24@thapar.edu', role: 'student', status: 'Active' },
  ];

  const demoReports = [
    {
      id: 'rep-1',
      reporter: 'Anonymous Peer',
      reportedUser: 'Student X',
      reason: 'Hostel solicitation outside public hours',
      status: 'Under Review',
      date: 'Today, 11:20 AM',
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      {/* Admin Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-stone-border">
        <div className="space-y-2">
          <Badge variant="forest">Campus Administration</Badge>
          <h1 className="text-3xl sm:text-5xl font-serif text-stone-text tracking-tight">
            Safety & Community Console
          </h1>
          <p className="text-xs sm:text-sm text-stone-muted">
            Manage TIET student accounts, campus ambassadors, events moderation, and safety reports.
          </p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {stats.map((s) => (
          <Card key={s.label} padding="md" className="space-y-2 border-stone-border bg-white shadow-soft">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-stone-muted">{s.label}</span>
              <div className="p-2 rounded-xl bg-cream border border-stone-border">
                {s.icon}
              </div>
            </div>
            <p className="text-3xl font-bold font-serif text-stone-text">{s.value}</p>
          </Card>
        ))}
      </div>

      {/* Tabs */}
      <Tabs
        tabs={[
          { id: 'overview', label: 'User Management' },
          { id: 'reports', label: 'Safety Reports (1)' },
          { id: 'ambassadors', label: 'Campus Ambassadors' },
        ]}
        activeTab={activeTab}
        onChange={setActiveTab}
      />

      {/* Tab 1: User Management */}
      {activeTab === 'overview' && (
        <Card padding="md" className="space-y-5 border-stone-border shadow-soft bg-white">
          <div className="flex flex-col sm:flex-row justify-between gap-4 items-center">
            <div className="w-full sm:w-72">
              <Input
                placeholder="Search students by name or email..."
                value={searchUser}
                onChange={(e) => setSearchUser(e.target.value)}
                leftIcon={<Search className="w-4 h-4" />}
              />
            </div>
            <span className="text-xs text-stone-muted font-medium">
              Showing verified students
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-stone-border text-stone-muted font-bold uppercase tracking-wider">
                  <th className="py-3 px-4">Student</th>
                  <th className="py-3 px-4">College Email</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Account Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-border/60">
                {demoUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-cream/40 transition-colors">
                    <td className="py-3.5 px-4 font-bold text-stone-text flex items-center gap-2.5">
                      <Avatar name={u.name} size="sm" />
                      <span>{u.name}</span>
                    </td>
                    <td className="py-3.5 px-4 text-stone-muted font-mono">{u.email}</td>
                    <td className="py-3.5 px-4">
                      <Badge variant={u.role === 'ambassador' ? 'terracotta' : 'neutral'} size="sm">
                        {u.role}
                      </Badge>
                    </td>
                    <td className="py-3.5 px-4">
                      <Badge variant="success" size="sm">{u.status}</Badge>
                    </td>
                    <td className="py-3.5 px-4 text-right space-x-2">
                      <Button size="sm" variant="outline">Inspect</Button>
                      <Button size="sm" variant="danger">Suspend</Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Tab 2: Reports */}
      {activeTab === 'reports' && (
        <Card padding="md" className="space-y-4 border-stone-border bg-white shadow-soft">
          <h3 className="text-base font-bold text-stone-text">Pending Safety Reports</h3>
          <div className="space-y-3">
            {demoReports.map((r) => (
              <div key={r.id} className="p-4 rounded-2xl border border-red-200 bg-[#FCF6F5] flex flex-col sm:flex-row justify-between gap-4 items-start sm:items-center">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge variant="danger" size="sm">{r.status}</Badge>
                    <span className="text-xs font-bold text-stone-text">{r.reportedUser}</span>
                  </div>
                  <p className="text-xs text-stone-muted">{r.reason}</p>
                  <span className="text-[11px] text-stone-muted block">{r.date}</span>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline">Dismiss</Button>
                  <Button size="sm" variant="danger">Suspend Student</Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Tab 3: Ambassadors */}
      {activeTab === 'ambassadors' && (
        <Card padding="md" className="space-y-4 border-stone-border bg-white shadow-soft">
          <div className="flex justify-between items-center">
            <h3 className="text-base font-bold text-stone-text">Campus Ambassadors</h3>
            <Button size="sm" variant="primary">Appoint Ambassador</Button>
          </div>
          <p className="text-xs text-stone-muted">
            Ambassadors are authorized students who create and moderate safe offline campus meetups.
          </p>
        </Card>
      )}
    </div>
  );
};

export default AdminDashboardPage;
