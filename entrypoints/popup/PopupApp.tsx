import { useEffect, useState } from 'react';
import { appStore, type ExtensionSettings } from '../../client/store/app-store';
import { locale } from '../../client/ui/assets/locales/_index';

export function PopupApp() {
  const [settings, setSettings] = useState<ExtensionSettings | null>(null);

  useEffect(() => {
    void appStore.loadSettings().then(() => setSettings(appStore.getState().settings));
  }, []);

  async function update(patch: Partial<ExtensionSettings>) {
    await appStore.updateSettings(patch);
    setSettings(appStore.getState().settings);
  }

  if (!settings) return <main>{locale.popup.loading}</main>;

  return (
    <main>
      <div className="brand">{locale.popup.brand}</div>
      <h1>{locale.popup.title}</h1>

      <label className="toggle-row">
        <span>{locale.popup.enabled}</span>
        <input
          type="checkbox"
          checked={settings.enabled}
          onChange={(event) => void update({ enabled: event.target.checked })}
        />
      </label>

      <label>
        {locale.popup.backendUrl}
        <input
          className="url-input"
          value={settings.apiBaseUrl}
          onChange={(event) => setSettings({ ...settings, apiBaseUrl: event.target.value })}
          onBlur={() => void update({ apiBaseUrl: settings.apiBaseUrl })}
        />
      </label>

      <p>{locale.popup.steeringNotice}</p>
    </main>
  );
}
