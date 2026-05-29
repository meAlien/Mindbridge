import React from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceArea,
  ReferenceLine
} from 'recharts';

const MOCK_EVENTS = [
  { start: 'Oct 10', end: 'Oct 17', label: 'Mid-term Exams', color: '#fee2e2' },
  { start: 'Nov 05', end: 'Nov 12', label: 'Placement Week', color: '#fef3c7' },
  { start: 'Dec 01', end: 'Dec 15', label: 'Final Exams', color: '#fee2e2' }
];

const MOCK_DATA = [
  { date: 'Oct 01', stress: 30 },
  { date: 'Oct 05', stress: 35 },
  { date: 'Oct 10', stress: 65 },
  { date: 'Oct 13', stress: 85 },
  { date: 'Oct 17', stress: 70 },
  { date: 'Oct 25', stress: 40 },
  { date: 'Nov 01', stress: 45 },
  { date: 'Nov 05', stress: 75 },
  { date: 'Nov 08', stress: 90 },
  { date: 'Nov 12', stress: 60 },
  { date: 'Nov 20', stress: 35 },
  { date: 'Dec 01', stress: 80 },
  { date: 'Dec 08', stress: 95 },
  { date: 'Dec 15', stress: 50 },
  { date: 'Dec 20', stress: 30 },
];

export default function StressHeatmap({ data }) {
  const displayData = data && data.length > 0 ? data : MOCK_DATA;
  
  return (
    <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-xl font-bold text-gray-800 dark:text-white">Predictive Stress Analytics</h3>
          <p className="text-sm text-gray-500">Correlating academic events with student stress levels</p>
        </div>
        <div className="flex gap-2">
          <div className="flex items-center text-xs text-gray-500">
            <span className="w-3 h-3 bg-red-100 mr-1 rounded" /> Exams
          </div>
          <div className="flex items-center text-xs text-gray-500">
            <span className="w-3 h-3 bg-amber-100 mr-1 rounded" /> Placements
          </div>
        </div>
      </div>

      <div className="h-80 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={displayData}>
            <defs>
              <linearGradient id="stressColor" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#0D9488" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="#0D9488" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
            <XAxis 
              dataKey="date" 
              axisLine={false} 
              tickLine={false} 
              fontSize={12} 
              tick={{fill: '#94a3b8'}} 
            />
            <YAxis 
              axisLine={false} 
              tickLine={false} 
              fontSize={12} 
              tick={{fill: '#94a3b8'}}
              label={{ value: 'Stress Level (%)', angle: -90, position: 'insideLeft', style: { fill: '#94a3b8' } }}
            />
            <Tooltip 
              contentStyle={{ 
                borderRadius: '12px', 
                border: 'none', 
                boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)',
                backgroundColor: '#1f2937',
                color: '#fff'
              }} 
            />
            
            {MOCK_EVENTS.map((event, index) => (
              <ReferenceArea 
                key={index}
                x1={event.start} 
                x2={event.end} 
                fill={event.color} 
                fillOpacity={0.5}
                label={{ value: event.label, position: 'top', fill: '#991b1b', fontSize: 10, fontWeight: 'bold' }}
              />
            ))}

            <Area 
              type="monotone" 
              dataKey="stress" 
              stroke="#0D9488" 
              strokeWidth={3}
              fillOpacity={1} 
              fill="url(#stressColor)" 
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      
      <div className="mt-6 p-4 bg-teal-50 dark:bg-teal-900/20 rounded-xl border border-teal-100 dark:border-teal-800">
        <div className="flex items-center space-x-2 text-teal-700 dark:text-teal-300 mb-1">
          <span className="font-bold">Insight:</span>
          <p className="text-sm">Stress levels are predicted to spike by 40% next week due to the upcoming Final Exams.</p>
        </div>
        <p className="text-xs text-teal-600 dark:text-teal-400">Recommendation: Increase counsellor availability and schedule group meditation sessions.</p>
      </div>
    </div>
  );
}
