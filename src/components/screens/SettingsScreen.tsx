'use client';

import { useApp } from '@/components/app/AppProvider';
import { ScreenFrame, Segmented } from '@/components/app/ScreenFrame';
import { DEFAULT_SETTINGS, type Settings } from '@/lib/storage';

function Slider({ label, value, onChange, disabled }: { label: string; value: number; onChange: (v: number) => void; disabled?: boolean }) {
  return (
    <label className="set-row">
      <span className="set-label">{label}</span>
      <input
        type="range"
        min={0}
        max={100}
        value={Math.round(value * 100)}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value) / 100)}
        aria-label={label}
        className="slider"
      />
      <span className="set-val num">{Math.round(value * 100)}</span>
    </label>
  );
}

export function SettingsScreen({ onBack }: { onBack: () => void }) {
  const { settings, updateSettings, storageAvailable, history, clearHistory } = useApp();
  const set = (p: Partial<Settings>) => updateSettings(p);
  return (
    <ScreenFrame title="Settings" subtitle={storageAvailable ? 'Saved on this device' : 'Storage unavailable — settings last for this session only'} onBack={onBack}>
      <div className="set-grid">
        <section className="panel set-card">
          <h2 className="display gold play-h">Sound</h2>
          <label className="set-row">
            <span className="set-label">Sound</span>
            <button className={['toggle', settings.muted ? '' : 'toggle-on'].join(' ')} role="switch" aria-checked={!settings.muted} onClick={() => set({ muted: !settings.muted })}>
              {settings.muted ? 'Off' : 'On'}
            </button>
          </label>
          <Slider label="Master" value={settings.masterVolume} onChange={(v) => set({ masterVolume: v })} disabled={settings.muted} />
          <Slider label="Music" value={settings.musicVolume} onChange={(v) => set({ musicVolume: v })} disabled={settings.muted} />
          <Slider label="Effects" value={settings.sfxVolume} onChange={(v) => set({ sfxVolume: v })} disabled={settings.muted} />
          <Slider label="Interface" value={settings.uiVolume} onChange={(v) => set({ uiVolume: v })} disabled={settings.muted} />
          <p className="set-note">Audio playback arrives in a later update; your levels are saved now.</p>
        </section>

        <section className="panel set-card">
          <h2 className="display gold play-h">Display</h2>
          <div className="set-row set-stack">
            <span className="set-label">Motion</span>
            <Segmented label="Motion" value={settings.motion} onChange={(v) => set({ motion: v })} options={[
              { value: 'system', label: 'Follow device' }, { value: 'reduced', label: 'Reduced' }, { value: 'full', label: 'Full' },
            ]} />
          </div>
          <div className="set-row set-stack">
            <span className="set-label">Effects quality</span>
            <Segmented label="Effects quality" value={settings.effects} onChange={(v) => set({ effects: v })} options={[
              { value: 'high', label: 'High' }, { value: 'medium', label: 'Medium' }, { value: 'low', label: 'Low' },
            ]} />
          </div>
          <div className="set-row set-stack">
            <span className="set-label">Text size</span>
            <Segmented label="Text size" value={settings.textScale} onChange={(v) => set({ textScale: v })} options={[
              { value: 1, label: 'Standard' }, { value: 1.15, label: 'Large' }, { value: 1.3, label: 'Largest' },
            ]} />
          </div>
        </section>

        <section className="panel set-card">
          <h2 className="display gold play-h">Gameplay</h2>
          <div className="set-row set-stack">
            <span className="set-label">Opponent pace</span>
            <Segmented label="Opponent pace" value={settings.aiPace} onChange={(v) => set({ aiPace: v })} options={[
              { value: 'fast', label: 'Fast' }, { value: 'normal', label: 'Normal' }, { value: 'slow', label: 'Slow' },
            ]} />
          </div>
          <label className="set-row">
            <span className="set-label">Auto-pass when I have no response</span>
            <button className={['toggle', settings.autoPass ? 'toggle-on' : ''].join(' ')} role="switch" aria-checked={settings.autoPass} onClick={() => set({ autoPass: !settings.autoPass })}>
              {settings.autoPass ? 'On' : 'Off'}
            </button>
          </label>
          <label className="set-row">
            <span className="set-label">Haptics (where supported)</span>
            <button className={['toggle', settings.haptics ? 'toggle-on' : ''].join(' ')} role="switch" aria-checked={settings.haptics} onClick={() => set({ haptics: !settings.haptics })}>
              {settings.haptics ? 'On' : 'Off'}
            </button>
          </label>
        </section>

        <section className="panel set-card">
          <h2 className="display gold play-h">Data</h2>
          <p className="set-note">{history.length} duel{history.length === 1 ? '' : 's'} recorded on this device.</p>
          <div className="set-actions">
            <button className="btn btn-ghost" onClick={clearHistory} disabled={!history.length}>Clear match history</button>
            <button className="btn btn-ghost" onClick={() => updateSettings({ ...DEFAULT_SETTINGS })}>Reset settings</button>
          </div>
        </section>
      </div>
    </ScreenFrame>
  );
}
