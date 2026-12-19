import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { Trash2, ExternalLink, Loader2, Image as ImageIcon, Phone } from 'lucide-react';
import { adminApi } from '../../services/api';

export default function PhotoSubmissionsPage() {
  const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchPhotos = async () => {
    setLoading(true);
    try {
      const res = await adminApi.getPhotos();
      setPhotos(res.data.data || []);
    } catch {
      toast.error('Failed to load photo submissions');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPhotos();
  }, []);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this photo record?')) return;
    try {
      await adminApi.deletePhoto(id);
      toast.success('Deleted');
      fetchPhotos();
    } catch {
      toast.error('Failed to delete');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Photo Submissions</h1>
          <p className="text-sm text-slate-500">
            Photos uploaded by awardees via <code className="text-blue-600">/upload-photo</code> (stored on Cloudflare R2)
          </p>
        </div>
        <span className="px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold">
          Total: {photos.length}
        </span>
      </div>

      {photos.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-slate-100 text-slate-400">
          <ImageIcon className="w-10 h-10 mx-auto mb-2 opacity-50" />
          <p className="text-sm">No photos uploaded yet</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {photos.map((p) => (
            <div key={p._id} className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden flex flex-col">
              <div className="aspect-square bg-slate-100 relative">
                <img src={p.photoUrl} alt={p.name} className="w-full h-full object-cover" />
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between space-y-2">
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">{p.name}</h3>
                  {p.mobile && (
                    <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                      <Phone className="w-3 h-3" />
                      {p.mobile}
                    </p>
                  )}
                  <p className="text-[11px] text-slate-400 mt-1">
                    {new Date(p.createdAt).toLocaleString()}
                  </p>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                  <a
                    href={p.photoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-semibold text-blue-600 hover:underline inline-flex items-center gap-1"
                  >
                    <span>Open Photo</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                  <button
                    onClick={() => handleDelete(p._id)}
                    className="text-slate-400 hover:text-red-600 p-1 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
