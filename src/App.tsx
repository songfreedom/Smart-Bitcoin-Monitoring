import React, { useEffect, useState } from 'react';
import { Activity, Thermometer, Fan, AlertTriangle, RefreshCw, Server, Settings as SettingsIcon, LayoutDashboard } from 'lucide-react';
import Settings from './Settings';

interface Miner {
  ip: string;
  model: string;
  mac_address: string;
  status: 'online' | 'offline';
  last_seen: string;
  hashrate: number;
  temperature: number;
  fan_speed: number;
  hardware_errors: number;
}

export default function App() {
  const [miners, setMiners] = useState<Miner[]>([]);
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'settings'>('dashboard');

  const fetchMiners = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/miners');
      const data = await res.json();
      setMiners(data);
    } catch (error) {
      console.error('Failed to fetch miners:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleScan = async () => {
    try {
      setScanning(true);
      await fetch('/api/scan', { method: 'POST' });
      await fetchMiners();
    } catch (error) {
      console.error('Failed to scan:', error);
    } finally {
      setScanning(false);
    }
  };

  const handleUpdate = async () => {
    try {
      setLoading(true);
      await fetch('/api/update', { method: 'POST' });
      await fetchMiners();
    } catch (error) {
      console.error('Failed to update:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMiners();
    const interval = setInterval(fetchMiners, 30000); // Poll every 30s
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 p-8 font-sans">
      <div className="max-w-7xl mx-auto">
        <header className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-white flex items-center gap-3">
              <Server className="text-emerald-500" />
              Miner Dashboard
            </h1>
            <p className="text-zinc-400 mt-1">Real-time Bitcoin miner monitoring system</p>
          </div>
          <div className="flex bg-zinc-900 p-1 rounded-xl border border-zinc-800">
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors text-sm font-medium ${
                activeTab === 'dashboard' ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <LayoutDashboard size={16} />
              Dashboard
            </button>
            <button
              onClick={() => setActiveTab('settings')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors text-sm font-medium ${
                activeTab === 'settings' ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <SettingsIcon size={16} />
              Settings
            </button>
          </div>
        </header>

        {activeTab === 'dashboard' ? (
          <>
            <div className="flex justify-end mb-6 gap-4">
              <button
                onClick={handleUpdate}
                disabled={loading}
                className="flex items-center gap-2 px-4 py-2 bg-zinc-800 hover:bg-zinc-700 rounded-lg transition-colors disabled:opacity-50 text-sm font-medium"
              >
                <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
                Refresh Data
              </button>
              <button
                onClick={handleScan}
                disabled={scanning}
                className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg transition-colors disabled:opacity-50 text-sm font-medium"
              >
                <Activity size={16} />
                {scanning ? 'Scanning...' : 'Scan Network'}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
              <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl">
                <div className="text-zinc-400 text-sm font-medium mb-2">Total Miners</div>
                <div className="text-3xl font-semibold">{miners.length}</div>
              </div>
              <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl">
                <div className="text-zinc-400 text-sm font-medium mb-2">Online</div>
                <div className="text-3xl font-semibold text-emerald-500">
                  {miners.filter(m => m.status === 'online').length}
                </div>
              </div>
              <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl">
                <div className="text-zinc-400 text-sm font-medium mb-2">Total Hashrate</div>
                <div className="text-3xl font-semibold">
                  {miners.reduce((acc, m) => acc + (m.hashrate || 0), 0).toFixed(2)} TH/s
                </div>
              </div>
              <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl">
                <div className="text-zinc-400 text-sm font-medium mb-2">Critical Temp</div>
                <div className="text-3xl font-semibold text-red-500">
                  {miners.filter(m => m.temperature > 85).length}
                </div>
              </div>
            </div>

            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-zinc-950/50 border-b border-zinc-800 text-zinc-400 text-sm">
                    <th className="p-4 font-medium">IP Address</th>
                    <th className="p-4 font-medium">Model</th>
                    <th className="p-4 font-medium">Status</th>
                    <th className="p-4 font-medium">Hashrate</th>
                    <th className="p-4 font-medium">Temperature</th>
                    <th className="p-4 font-medium">Fan Speed</th>
                    <th className="p-4 font-medium">HW Errors</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/50">
                  {miners.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-zinc-500">
                        No miners found. Click "Scan Network" to find devices.
                      </td>
                    </tr>
                  ) : (
                    miners.map((miner) => (
                      <tr 
                        key={miner.ip} 
                        className={`hover:bg-zinc-800/50 transition-colors ${miner.temperature > 85 ? 'bg-red-950/20' : ''}`}
                      >
                        <td className="p-4 font-mono text-sm">{miner.ip}</td>
                        <td className="p-4">{miner.model}</td>
                        <td className="p-4">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            miner.status === 'online' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-red-500/10 text-red-500'
                          }`}>
                            {miner.status.toUpperCase()}
                          </span>
                        </td>
                        <td className="p-4 font-mono text-sm">{miner.hashrate ? `${miner.hashrate.toFixed(2)} TH/s` : '-'}</td>
                        <td className="p-4">
                          <div className="flex items-center gap-2">
                            <Thermometer size={16} className={miner.temperature > 85 ? 'text-red-500' : 'text-zinc-400'} />
                            <span className={`font-mono text-sm ${miner.temperature > 85 ? 'text-red-500 font-bold' : ''}`}>
                              {miner.temperature ? `${miner.temperature.toFixed(1)}°C` : '-'}
                            </span>
                          </div>
                        </td>
                        <td className="p-4">
                          <div className="flex items-center gap-2">
                            <Fan size={16} className="text-zinc-400" />
                            <span className="font-mono text-sm">{miner.fan_speed ? `${miner.fan_speed} RPM` : '-'}</span>
                          </div>
                        </td>
                        <td className="p-4">
                          <div className="flex items-center gap-2">
                            {miner.hardware_errors > 0 && <AlertTriangle size={16} className="text-amber-500" />}
                            <span className="font-mono text-sm">{miner.hardware_errors}</span>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <Settings />
        )}
      </div>
    </div>
  );
}

