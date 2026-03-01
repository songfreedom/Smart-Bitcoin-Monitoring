import React, { useState, useEffect } from 'react';
import { Save, AlertCircle, Send, Mail } from 'lucide-react';

export default function Settings() {
  const [settings, setSettings] = useState({
    scan_ip_range_start: '',
    scan_ip_range_end: '',
    alert_interval_minutes: 5,
    temp_threshold: 85,
    enable_telegram: false,
    telegram_bot_token: '',
    telegram_chat_id: '',
    enable_email: false,
    smtp_host: '',
    smtp_port: 587,
    smtp_user: '',
    smtp_pass: '',
    email_to: ''
  });
  const [saving, setSaving] = useState(false);
  const [testingTelegram, setTestingTelegram] = useState(false);
  const [testingEmail, setTestingEmail] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    fetch('/api/settings')
      .then(res => res.json())
      .then(data => {
        setSettings({
          scan_ip_range_start: data.scan_ip_range_start || '',
          scan_ip_range_end: data.scan_ip_range_end || '',
          alert_interval_minutes: data.alert_interval_minutes || 5,
          temp_threshold: data.temp_threshold || 85,
          enable_telegram: Boolean(data.enable_telegram),
          telegram_bot_token: data.telegram_bot_token || '',
          telegram_chat_id: data.telegram_chat_id || '',
          enable_email: Boolean(data.enable_email),
          smtp_host: data.smtp_host || '',
          smtp_port: data.smtp_port || 587,
          smtp_user: data.smtp_user || '',
          smtp_pass: data.smtp_pass || '',
          email_to: data.email_to || ''
        });
      })
      .catch(err => console.error('Failed to load settings:', err));
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    setSettings(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : type === 'number' ? Number(value) : value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings)
      });
      if (res.ok) {
        setMessage('Settings saved successfully!');
      } else {
        setMessage('Failed to save settings.');
      }
    } catch (error) {
      console.error('Error saving settings:', error);
      setMessage('Error saving settings.');
    } finally {
      setSaving(false);
      setTimeout(() => setMessage(''), 3000);
    }
  };

  const handleTestTelegram = async () => {
    setTestingTelegram(true);
    setMessage('');
    try {
      const res = await fetch('/api/test-telegram', { method: 'POST' });
      const data = await res.json();
      if (res.ok) {
        setMessage('✅ ' + data.message);
      } else {
        setMessage('❌ ' + (data.error || 'Failed to send Telegram test'));
      }
    } catch (error) {
      setMessage('❌ Error testing Telegram');
    } finally {
      setTestingTelegram(false);
      setTimeout(() => setMessage(''), 5000);
    }
  };

  const handleTestEmail = async () => {
    setTestingEmail(true);
    setMessage('');
    try {
      const res = await fetch('/api/test-email', { method: 'POST' });
      const data = await res.json();
      if (res.ok) {
        setMessage('✅ ' + data.message);
      } else {
        setMessage('❌ ' + (data.error || 'Failed to send Email test'));
      }
    } catch (error) {
      setMessage('❌ Error testing Email');
    } finally {
      setTestingEmail(false);
      setTimeout(() => setMessage(''), 5000);
    }
  };

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
      <h2 className="text-xl font-semibold mb-6">System Settings</h2>
      
      <form onSubmit={handleSubmit} className="space-y-8">
        {/* General Settings */}
        <div>
          <h3 className="text-lg font-medium text-zinc-300 mb-4 border-b border-zinc-800 pb-2">General & Scanning</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-zinc-400 mb-1">IP Range Start</label>
              <input
                type="text"
                name="scan_ip_range_start"
                value={settings.scan_ip_range_start}
                onChange={handleChange}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-2 text-zinc-100 focus:outline-none focus:border-emerald-500"
                placeholder="192.168.1.1"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-400 mb-1">IP Range End</label>
              <input
                type="text"
                name="scan_ip_range_end"
                value={settings.scan_ip_range_end}
                onChange={handleChange}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-2 text-zinc-100 focus:outline-none focus:border-emerald-500"
                placeholder="192.168.1.254"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-400 mb-1">Temperature Threshold (°C)</label>
              <input
                type="number"
                name="temp_threshold"
                value={settings.temp_threshold}
                onChange={handleChange}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-2 text-zinc-100 focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-400 mb-1">Alert Interval (Minutes)</label>
              <input
                type="number"
                name="alert_interval_minutes"
                value={settings.alert_interval_minutes}
                onChange={handleChange}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-2 text-zinc-100 focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>
        </div>

        {/* Telegram Settings */}
        <div>
          <div className="flex items-center justify-between border-b border-zinc-800 pb-2 mb-4">
            <h3 className="text-lg font-medium text-zinc-300">Telegram Alerts</h3>
            <label className="flex items-center cursor-pointer">
              <div className="relative">
                <input 
                  type="checkbox" 
                  name="enable_telegram"
                  checked={settings.enable_telegram}
                  onChange={handleChange}
                  className="sr-only" 
                />
                <div className={`block w-10 h-6 rounded-full transition-colors ${settings.enable_telegram ? 'bg-emerald-500' : 'bg-zinc-700'}`}></div>
                <div className={`dot absolute left-1 top-1 bg-white w-4 h-4 rounded-full transition-transform ${settings.enable_telegram ? 'transform translate-x-4' : ''}`}></div>
              </div>
              <span className="ml-3 text-sm font-medium text-zinc-400">Enable</span>
            </label>
          </div>
          
          <div className={`grid grid-cols-1 md:grid-cols-2 gap-6 transition-opacity ${!settings.enable_telegram ? 'opacity-50 pointer-events-none' : ''}`}>
            <div>
              <label className="block text-sm font-medium text-zinc-400 mb-1">Bot Token</label>
              <input
                type="password"
                name="telegram_bot_token"
                value={settings.telegram_bot_token}
                onChange={handleChange}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-2 text-zinc-100 focus:outline-none focus:border-emerald-500"
                placeholder="123456789:ABCdefGHIjklMNOpqrSTUvwxYZ"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-400 mb-1">Chat ID</label>
              <input
                type="text"
                name="telegram_chat_id"
                value={settings.telegram_chat_id}
                onChange={handleChange}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-2 text-zinc-100 focus:outline-none focus:border-emerald-500"
                placeholder="-1001234567890"
              />
            </div>
            <div className="md:col-span-2">
              <button
                type="button"
                onClick={handleTestTelegram}
                disabled={testingTelegram || !settings.enable_telegram}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600/20 text-blue-400 hover:bg-blue-600/30 rounded-lg transition-colors disabled:opacity-50 text-sm"
              >
                <Send size={16} />
                {testingTelegram ? 'Sending...' : 'Test Telegram Alert'}
              </button>
            </div>
          </div>
        </div>

        {/* Email Settings */}
        <div>
          <div className="flex items-center justify-between border-b border-zinc-800 pb-2 mb-4">
            <h3 className="text-lg font-medium text-zinc-300">Email Alerts (SMTP)</h3>
            <label className="flex items-center cursor-pointer">
              <div className="relative">
                <input 
                  type="checkbox" 
                  name="enable_email"
                  checked={settings.enable_email}
                  onChange={handleChange}
                  className="sr-only" 
                />
                <div className={`block w-10 h-6 rounded-full transition-colors ${settings.enable_email ? 'bg-emerald-500' : 'bg-zinc-700'}`}></div>
                <div className={`dot absolute left-1 top-1 bg-white w-4 h-4 rounded-full transition-transform ${settings.enable_email ? 'transform translate-x-4' : ''}`}></div>
              </div>
              <span className="ml-3 text-sm font-medium text-zinc-400">Enable</span>
            </label>
          </div>

          <div className={`grid grid-cols-1 md:grid-cols-2 gap-6 transition-opacity ${!settings.enable_email ? 'opacity-50 pointer-events-none' : ''}`}>
            <div>
              <label className="block text-sm font-medium text-zinc-400 mb-1">SMTP Host</label>
              <input
                type="text"
                name="smtp_host"
                value={settings.smtp_host}
                onChange={handleChange}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-2 text-zinc-100 focus:outline-none focus:border-emerald-500"
                placeholder="smtp.gmail.com"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-400 mb-1">SMTP Port</label>
              <input
                type="number"
                name="smtp_port"
                value={settings.smtp_port}
                onChange={handleChange}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-2 text-zinc-100 focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-400 mb-1">SMTP User (Email)</label>
              <input
                type="text"
                name="smtp_user"
                value={settings.smtp_user}
                onChange={handleChange}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-2 text-zinc-100 focus:outline-none focus:border-emerald-500"
                placeholder="your_email@gmail.com"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-400 mb-1">SMTP Password (App Password)</label>
              <input
                type="password"
                name="smtp_pass"
                value={settings.smtp_pass}
                onChange={handleChange}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-2 text-zinc-100 focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-zinc-400 mb-1">Recipient Email</label>
              <input
                type="email"
                name="email_to"
                value={settings.email_to}
                onChange={handleChange}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-2 text-zinc-100 focus:outline-none focus:border-emerald-500"
                placeholder="alert_recipient@example.com"
              />
            </div>
            <div className="md:col-span-2">
              <button
                type="button"
                onClick={handleTestEmail}
                disabled={testingEmail || !settings.enable_email}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600/20 text-blue-400 hover:bg-blue-600/30 rounded-lg transition-colors disabled:opacity-50 text-sm"
              >
                <Mail size={16} />
                {testingEmail ? 'Sending...' : 'Test Email Alert'}
              </button>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between pt-4 border-t border-zinc-800">
          <div className="text-sm font-medium">
            {message && (
              <span className={message.includes('✅') || message.includes('success') ? 'text-emerald-500' : 'text-red-500'}>
                {message}
              </span>
            )}
          </div>
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 px-6 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg transition-colors disabled:opacity-50"
          >
            <Save size={18} />
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </form>
    </div>
  );
}
