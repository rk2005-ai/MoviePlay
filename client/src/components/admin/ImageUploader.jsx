import { useState } from 'react';
import { Upload } from 'lucide-react';
import { mediaApi } from '../../api/mediaApi';
import { getApiErrorMessage } from '../../api/axios';

export function ImageUploader({ label, kind = 'poster', value, onChange }) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError('');
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Only JPEG, PNG, and WebP images are supported.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Image size must be 5 MB or smaller.');
      return;
    }

    setUploading(true);
    try {
      const res = await mediaApi.uploadImage(file, kind);
      onChange(res.url, res.publicId);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Image upload failed. You can still paste an image URL.'));
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-2">
      <label className="block text-xs font-medium text-zinc-300">{label}</label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          type="url"
          value={value || ''}
          onChange={(e) => onChange(e.target.value, '')}
          placeholder="https://... (or upload below)"
          className="flex-1 rounded-xl border border-zinc-700/80 bg-zinc-950 px-3 py-2 text-sm text-white placeholder-zinc-500 focus:border-rose-500 focus:outline-none"
        />
        <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-zinc-700 bg-zinc-800 px-3.5 py-2 text-xs font-semibold text-zinc-200 transition hover:bg-zinc-700">
          <Upload className="h-3.5 w-3.5" />
          {uploading ? 'Uploading...' : 'Upload'}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
            disabled={uploading}
            className="hidden"
          />
        </label>
      </div>
      {error && <p className="text-xs text-amber-400">{error}</p>}
    </div>
  );
}
