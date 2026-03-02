import React, { useEffect, useState } from 'react';
import { Activity, Thermometer, Fan, AlertTriangle, RefreshCw, Server, Settings as SettingsIcon, LayoutDashboard, Play, Square, Trash2, X } from 'lucide-react';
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
  details?: {
    fans: number[];
    boards: { temp: number; chip_temp?: number }[];
  };
}

export default function App() {
  const [miners, setMiners] = useState<Miner[]>([]);
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [isMonitoring, setIsMonitoring] = useState(false);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'settings'>('dashboard');
  const [selectedMiner, setSelectedMiner] = useState<Miner | null>(null);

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

  const handleClear = async () => {
    if (!window.confirm('Are you sure you want to clear all miners? This will delete all devices and logs from the database.')) {
      return;
    }
    try {
      setClearing(true);
      await fetch('/api/miners/clear', { method: 'DELETE' });
      await fetchMiners();
    } catch (error) {
      console.error('Failed to clear miners:', error);
    } finally {
      setClearing(false);
    }
  };

  useEffect(() => {
    fetchMiners();

    let interval: NodeJS.Timeout;
    if (isMonitoring) {
      interval = setInterval(() => {
        handleUpdate();
      }, 30000); // Fetch new data every 30s when monitoring is ON
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isMonitoring]);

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
              className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors text-sm font-medium ${activeTab === 'dashboard' ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:text-zinc-200'
                }`}
            >
              <LayoutDashboard size={16} />
              Dashboard
            </button>
            <button
              onClick={() => setActiveTab('settings')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors text-sm font-medium ${activeTab === 'settings' ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:text-zinc-200'
                }`}
            >
              <SettingsIcon size={16} />
              Settings
            </button>
          </div>
        </header>

        {activeTab === 'dashboard' ? (
          <>
            <div className="flex flex-wrap justify-end mb-6 gap-4">
              <button
                onClick={() => setIsMonitoring(!isMonitoring)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors text-sm font-medium ${isMonitoring
                  ? 'bg-rose-500/10 text-rose-500 hover:bg-rose-500/20 border border-rose-500/50'
                  : 'bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20 border border-emerald-500/50'
                  }`}
              >
                {isMonitoring ? (
                  <>
                    <Square size={16} />
                    Stop Monitoring
                  </>
                ) : (
                  <>
                    <Play size={16} />
                    Start Monitoring
                  </>
                )}
              </button>

              <div className="w-px h-10 bg-zinc-800 mx-2 hidden sm:block"></div>

              <button
                onClick={handleUpdate}
                disabled={loading || isMonitoring}
                title={isMonitoring ? "Auto-updating is running" : "Manual Refresh"}
                className="flex items-center gap-2 px-4 py-2 bg-zinc-800 hover:bg-zinc-700 rounded-lg transition-colors disabled:opacity-50 text-sm font-medium"
              >
                <RefreshCw size={16} className={loading && !isMonitoring ? 'animate-spin' : ''} />
                Refresh Data
              </button>
              <button
                onClick={handleScan}
                disabled={scanning}
                className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg transition-colors disabled:opacity-50 text-sm font-medium"
              >
                <Activity size={16} />
                {scanning ? 'Scanning...' : 'Scan Network'}
              </button>
              <button
                onClick={handleClear}
                disabled={clearing || miners.length === 0}
                className="flex items-center gap-2 px-4 py-2 bg-red-600/80 hover:bg-red-500 text-white rounded-lg transition-colors disabled:opacity-50 text-sm font-medium"
              >
                <Trash2 size={16} />
                {clearing ? 'Clearing...' : 'Clear Miners'}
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
                        onClick={() => setSelectedMiner(miner)}
                        className={`hover:bg-zinc-800/50 transition-colors cursor-pointer ${miner.temperature > 85 ? 'bg-red-950/20' : ''}`}
                      >
                        <td className="p-4 font-mono text-sm">{miner.ip}</td>
                        <td className="p-4">{miner.model}</td>
                        <td className="p-4">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${miner.status === 'online' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-red-500/10 text-red-500'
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

      {selectedMiner && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 w-full max-w-md shadow-2xl relative animate-in fade-in zoom-in duration-200">
            <button
              onClick={() => setSelectedMiner(null)}
              className="absolute top-4 right-4 text-zinc-400 hover:text-white transition-colors"
            >
              <X size={20} />
            </button>
            <h2 className="text-xl font-bold mb-6 flex items-center gap-2 text-white">
              <Activity className="text-emerald-500" />
              Miner Details
            </h2>

            <div className="space-y-4">
              <div className="flex justify-between items-center border-b border-zinc-800/50 pb-3">
                <span className="text-zinc-400 text-sm">IP Address</span>
                <span className="font-mono text-white bg-zinc-800 px-2 py-1 rounded text-sm">{selectedMiner.ip}</span>
              </div>
              <div className="flex justify-between items-center border-b border-zinc-800/50 pb-3">
                <span className="text-zinc-400 text-sm">Model</span>
                <span className="text-white font-medium">{selectedMiner.model}</span>
              </div>
              <div className="flex justify-between items-center border-b border-zinc-800/50 pb-3">
                <span className="text-zinc-400 text-sm">MAC Address</span>
                <span className="font-mono text-white text-sm">{selectedMiner.mac_address || 'Unknown'}</span>
              </div>
              <div className="flex justify-between items-center border-b border-zinc-800/50 pb-3">
                <span className="text-zinc-400 text-sm">Status</span>
                <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${selectedMiner.status === 'online' ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20' : 'bg-red-500/10 text-red-500 border border-red-500/20'}`}>
                  {selectedMiner.status.toUpperCase()}
                </span>
              </div>
              <div className="flex justify-between items-center border-b border-zinc-800/50 pb-3">
                <span className="text-zinc-400 text-sm">Last Seen</span>
                <span className="text-white text-sm">{new Date(selectedMiner.last_seen).toLocaleString()}</span>
              </div>
              <div className="flex justify-between items-center border-b border-zinc-800/50 pb-3">
                <span className="text-zinc-400 text-sm">Hashrate</span>
                <span className="font-mono text-white">{selectedMiner.hashrate ? `${selectedMiner.hashrate.toFixed(2)} TH/s` : '-'}</span>
              </div>
              <div className="flex justify-between items-center border-b border-zinc-800/50 pb-3">
                <span className="text-zinc-400 text-sm">Avg Temperature</span>
                <div className="flex items-center gap-1.5">
                  <Thermometer size={14} className={selectedMiner.temperature > 85 ? 'text-red-500' : 'text-zinc-400'} />
                  <span className={`font-mono ${selectedMiner.temperature > 85 ? 'text-red-500 font-bold' : 'text-white'}`}>
                    {selectedMiner.temperature ? `${selectedMiner.temperature.toFixed(1)}°C` : '-'}
                  </span>
                </div>
              </div>

              {/* Extended Board Details */}
              {selectedMiner.details?.boards && selectedMiner.details.boards.length > 0 && (
                <div className="bg-zinc-950/50 rounded-lg p-3 border border-zinc-800/50 pb-3 space-y-2">
                  <div className="text-xs text-zinc-500 font-medium uppercase tracking-wider mb-2">Hashboards</div>
                  {selectedMiner.details.boards.map((board, idx) => (
                    <div key={idx} className="flex justify-between items-center text-sm">
                      <span className="text-zinc-400">Card {idx + 1}</span>
                      <div className="flex gap-3 font-mono">
                        <span className={board.temp > 85 ? 'text-red-400' : 'text-zinc-300'}>
                          Board: {board.temp}°C
                        </span>
                        {board.chip_temp !== undefined && (
                          <span className={board.chip_temp > 95 ? 'text-red-500 font-bold' : 'text-zinc-400'}>
                            Chip: {board.chip_temp}°C
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex justify-between items-center border-b border-zinc-800/50 pb-3 mt-2">
                <span className="text-zinc-400 text-sm">Avg Fan Speed</span>
                <div className="flex items-center gap-1.5">
                  <Fan size={14} className="text-zinc-400" />
                  <span className="font-mono text-white">{selectedMiner.fan_speed ? `${selectedMiner.fan_speed} RPM` : '-'}</span>
                </div>
              </div>

              {/* Extended Fan Details */}
              {selectedMiner.details?.fans && selectedMiner.details.fans.length > 0 && (
                <div className="bg-zinc-950/50 rounded-lg p-3 border border-zinc-800/50 space-y-2">
                  <div className="text-xs text-zinc-500 font-medium uppercase tracking-wider mb-2">Cooling Fans</div>
                  {selectedMiner.details.fans.map((fanSpeed, idx) => (
                    <div key={idx} className="flex justify-between items-center text-sm">
                      <span className="text-zinc-400">Fan {idx + 1}</span>
                      <span className="font-mono text-zinc-300">{fanSpeed} RPM</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex justify-between items-center pt-2">
                <span className="text-zinc-400 text-sm">HW Errors</span>
                <div className="flex items-center gap-1.5">
                  {selectedMiner.hardware_errors > 0 && <AlertTriangle size={14} className="text-amber-500" />}
                  <span className={`font-mono ${selectedMiner.hardware_errors > 0 ? 'text-amber-500 font-bold' : 'text-white'}`}>
                    {selectedMiner.hardware_errors}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-8 flex justify-end">
              <button
                onClick={() => setSelectedMiner(null)}
                className="px-5 py-2.5 bg-zinc-800 hover:bg-zinc-700 text-white rounded-xl transition-colors text-sm font-semibold w-full"
              >
                Close Details
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
