import { Check, Code2, Moon, Palette, ShieldCheck, Sun, WifiOff } from 'lucide-react';

type Theme = 'light' | 'dark';

type SettingsPanelProps = {
  theme: Theme;
  onThemeChange: (theme: Theme) => void;
};

export function SettingsPanel({ theme, onThemeChange }: SettingsPanelProps) {
  return (
    <section className="settings-page">
      <div className="page-overline">PREFERENCES</div>
      <h1 className="settings-title">Settings</h1>
      <p className="settings-intro">Make Folio feel like your own workspace.</p>

      <div className="settings-group">
        <div className="settings-group-heading">
          <span className="settings-icon"><Palette size={17} /></span>
          <div><h2>Appearance</h2><p>Choose how Folio looks on this device.</p></div>
        </div>
        <div className="theme-choice-grid">
          <button className={'theme-choice light-choice' + (theme === 'light' ? ' selected' : '')} onClick={() => onThemeChange('light')}>
            <span className="theme-preview light-preview"><i /><i /><i /><b /></span>
            <span className="theme-choice-label"><Sun size={15} /> Light</span>
            {theme === 'light' && <Check size={16} className="theme-check" />}
          </button>
          <button className={'theme-choice dark-choice' + (theme === 'dark' ? ' selected' : '')} onClick={() => onThemeChange('dark')}>
            <span className="theme-preview dark-preview"><i /><i /><i /><b /></span>
            <span className="theme-choice-label"><Moon size={15} /> Dark</span>
            {theme === 'dark' && <Check size={16} className="theme-check" />}
          </button>
        </div>
      </div>

      <div className="settings-group">
        <div className="settings-group-heading">
          <span className="settings-icon"><Code2 size={17} /></span>
          <div><h2>Editor</h2><p>Writing tools currently enabled in the editor.</p></div>
        </div>
        <div className="settings-option-list">
          <div className="settings-option"><div><strong>Automatic indentation</strong><small>Indent new lines based on the current code structure.</small></div><span className="setting-status"><Check size={13} /> Enabled</span></div>
          <div className="settings-option"><div><strong>Bracket completion</strong><small>Close parentheses, square brackets and curly braces as you type.</small></div><span className="setting-status"><Check size={13} /> Enabled</span></div>
          <div className="settings-option"><div><strong>Live mathematics preview</strong><small>Render standard LaTeX as you edit an equation block.</small></div><span className="setting-status"><Check size={13} /> Enabled</span></div>
        </div>
      </div>

      <div className="settings-group settings-offline-card">
        <span className="settings-icon"><WifiOff size={17} /></span>
        <div><h2>Local-first foundations</h2><p>The editor and math-rendering assets are bundled with the app. Full workspace sync and durable offline storage will be connected to the Folio API as a separate implementation step.</p></div>
        <ShieldCheck size={20} className="offline-shield" />
      </div>

      <p className="settings-footnote">Preferences are stored in this browser for the current UI preview.</p>
    </section>
  );
}
