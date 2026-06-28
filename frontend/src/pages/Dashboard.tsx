import React from 'react';

const Dashboard: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          { label: 'Active Exams', value: '12', color: 'bg-blue-500' },
          { label: 'Total Candidates', value: '1,240', color: 'bg-purple-500' },
          { label: 'Alerts (24h)', value: '5', color: 'bg-red-500' },
        ].map((stat) => (
          <div key={stat.label} className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
            <p className="text-sm text-gray-500 font-medium">{stat.label}</p>
            <p className="text-3xl font-bold mt-2">{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
        <h2 className="text-lg font-bold mb-4">System Foundation Status</h2>
        <div className="space-y-4">
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
            <span>API Connectivity</span>
            <span className="text-green-600 font-semibold">Ready</span>
          </div>
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
            <span>Database Connection</span>
            <span className="text-green-600 font-semibold">Ready</span>
          </div>
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
            <span>Monitoring Services</span>
            <span className="text-blue-600 font-semibold">Initialized</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
