import React, { useState, useEffect } from 'react';
import { AlertCircle, Save, Loader } from 'lucide-react';
import { sebAPI, QuizSEBSettings } from '../api/seb';

interface SEBSettingsPanelProps {
  quizId: number;
  onSave?: (settings: QuizSEBSettings) => void;
  onError?: (error: string) => void;
}

export const SEBSettingsPanel: React.FC<SEBSettingsPanelProps> = ({
  quizId,
  onSave,
  onError,
}) => {
  const [settings, setSettings] = useState<QuizSEBSettings>({
    require_seb: false,
    seb_config_url: '',
    seb_allowed_versions: '',
    seb_require_integrity: true,
    seb_require_config_key: false,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // Load current settings
  useEffect(() => {
    const loadSettings = async () => {
      try {
        setLoading(true);
        const currentSettings = await sebAPI.getQuizSEBSettings(quizId);
        setSettings(currentSettings);
      } catch (err: any) {
        const errorMsg = err.response?.data?.detail || 'Failed to load SEB settings';
        setError(errorMsg);
        if (onError) onError(errorMsg);
      } finally {
        setLoading(false);
      }
    };

    loadSettings();
  }, [quizId, onError]);

  const handleSave = async () => {
    try {
      setSaving(true);
      setError(null);
      const updated = await sebAPI.updateQuizSEBSettings(quizId, settings);
      setSettings(updated);
      setSuccess(true);
      if (onSave) onSave(updated);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err: any) {
      const errorMsg = err.response?.data?.detail || 'Failed to save SEB settings';
      setError(errorMsg);
      if (onError) onError(errorMsg);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader className="h-6 w-6 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow p-6 space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Safe Exam Browser Settings
        </h3>
        <p className="text-sm text-gray-600 mb-6">
          Configure whether students must use Safe Exam Browser to take this exam.
        </p>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded p-4 flex gap-3">
          <AlertCircle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-red-900">Error</p>
            <p className="text-red-700 text-sm">{error}</p>
          </div>
        </div>
      )}

      {/* Success Alert */}
      {success && (
        <div className="bg-green-50 border border-green-200 rounded p-4">
          <p className="text-green-800 font-semibold">Settings saved successfully!</p>
        </div>
      )}

      {/* Require SEB Toggle */}
      <div className="border rounded-lg p-4">
        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={settings.require_seb}
            onChange={(e) =>
              setSettings({ ...settings, require_seb: e.target.checked })
            }
            className="w-4 h-4 rounded"
          />
          <div>
            <p className="font-semibold text-gray-900">Require Safe Exam Browser</p>
            <p className="text-sm text-gray-600">
              Students must use SEB to access this exam
            </p>
          </div>
        </label>
      </div>

      {/* SEB Configuration URL */}
      <div>
        <label className="block text-sm font-semibold text-gray-900 mb-2">
          SEB Configuration URL
        </label>
        <input
          type="url"
          value={settings.seb_config_url || ''}
          onChange={(e) =>
            setSettings({ ...settings, seb_config_url: e.target.value })
          }
          placeholder="https://example.com/seb-config.seb"
          className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          disabled={!settings.require_seb}
        />
        <p className="text-xs text-gray-600 mt-1">
          Optional: URL to download SEB configuration file
        </p>
      </div>

      {/* Allowed Versions */}
      <div>
        <label className="block text-sm font-semibold text-gray-900 mb-2">
          Allowed SEB Versions
        </label>
        <input
          type="text"
          value={settings.seb_allowed_versions || ''}
          onChange={(e) =>
            setSettings({ ...settings, seb_allowed_versions: e.target.value })
          }
          placeholder="e.g., 3.0.0, 3.1.0, 3.2.0"
          className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          disabled={!settings.require_seb}
        />
        <p className="text-xs text-gray-600 mt-1">
          Comma-separated list of allowed SEB versions (leave empty to allow all)
        </p>
      </div>

      {/* Require Integrity Check */}
      <div className="border rounded-lg p-4">
        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={settings.seb_require_integrity}
            onChange={(e) =>
              setSettings({ ...settings, seb_require_integrity: e.target.checked })
            }
            className="w-4 h-4 rounded"
            disabled={!settings.require_seb}
          />
          <div>
            <p className="font-semibold text-gray-900">Require SEB Integrity Check</p>
            <p className="text-sm text-gray-600">
              Verify that SEB browser is genuine and unmodified
            </p>
          </div>
        </label>
      </div>

      {/* Require Config Key */}
      <div className="border rounded-lg p-4">
        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={settings.seb_require_config_key}
            onChange={(e) =>
              setSettings({ ...settings, seb_require_config_key: e.target.checked })
            }
            className="w-4 h-4 rounded"
            disabled={!settings.require_seb}
          />
          <div>
            <p className="font-semibold text-gray-900">Require SEB Config Key</p>
            <p className="text-sm text-gray-600">
              Students must provide correct SEB configuration key
            </p>
          </div>
        </label>
      </div>

      {/* Info Box */}
      <div className="bg-blue-50 border border-blue-200 rounded p-4">
        <p className="text-sm text-blue-900">
          <span className="font-semibold">Note:</span> Safe Exam Browser is a free, open-source
          application that creates a secure testing environment. Students can download it from{' '}
          <a
            href="https://www.safeexambrowser.org/"
            target="_blank"
            rel="noopener noreferrer"
            className="underline text-blue-700 hover:text-blue-800"
          >
            safeexambrowser.org
          </a>
        </p>
      </div>

      {/* Save Button */}
      <div className="flex gap-3 justify-end pt-4 border-t">
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed font-semibold"
        >
          {saving ? (
            <>
              <Loader className="h-4 w-4 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save className="h-4 w-4" />
              Save Settings
            </>
          )}
        </button>
      </div>
    </div>
  );
};

export default SEBSettingsPanel;
