import { useState } from 'react';
import toast from 'react-hot-toast';
import { UploadCloud, User, Phone, CheckCircle2, Loader2, Image as ImageIcon } from 'lucide-react';
import { publicApi } from '../../services/api';

export default function PhotoUploadPage() {
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [uploading, setUploading] = useState(false);
  const [submittedData, setSubmittedData] = useState(null);

  const handleFileChange = (e) => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    setFile(selected);
    setPreview(URL.createObjectURL(selected));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return toast.error('Please enter your name');
    if (!file) return toast.error('Please select a photo');

    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('name', name.trim());
      fd.append('mobile', mobile.trim());
      fd.append('photo', file);

      const res = await publicApi.uploadPhoto(fd);
      setSubmittedData(res.data.data);
      toast.success('Photo uploaded successfully!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-slate-100 to-indigo-100 py-8 px-4 flex items-center justify-center">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-200/80">
        <div className="bg-gradient-to-r from-[#062056] to-[#1552b8] p-6 text-white text-center">
          <h1 className="text-xl font-bold">Awardee Photo Upload</h1>
          <p className="text-xs text-blue-100 mt-1">
            Upload your photo for the official event presentation
          </p>
        </div>

        <div className="p-6">
          {submittedData ? (
            <div className="text-center space-y-4 py-4">
              <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h2 className="text-lg font-bold text-slate-900">Thank You, {submittedData.name}!</h2>
              <p className="text-sm text-slate-500">Your photo has been uploaded successfully.</p>
              <img
                src={submittedData.photoUrl}
                alt={submittedData.name}
                className="w-40 h-40 object-cover rounded-2xl mx-auto border-2 border-blue-100 shadow-md"
              />
              <button
                onClick={() => {
                  setSubmittedData(null);
                  setName('');
                  setMobile('');
                  setFile(null);
                  setPreview('');
                }}
                className="text-sm text-blue-600 font-semibold hover:underline cursor-pointer"
              >
                Upload Another Photo
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1">
                  Full Name <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your full name"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1">
                  Mobile Number <span className="text-slate-400 text-xs">(Optional)</span>
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                  <input
                    type="tel"
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    placeholder="10-digit mobile number"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                  Select Photo (JPEG / PNG) <span className="text-red-500">*</span>
                </label>
                <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 hover:border-blue-500 rounded-2xl p-5 cursor-pointer bg-slate-50/50 transition">
                  {preview ? (
                    <img src={preview} alt="Preview" className="w-32 h-32 object-cover rounded-xl shadow-sm" />
                  ) : (
                    <>
                      <ImageIcon className="w-8 h-8 text-blue-500 mb-2" />
                      <span className="text-xs font-medium text-slate-600">Click to choose photo</span>
                    </>
                  )}
                  <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
                </label>
              </div>

              <button
                type="submit"
                disabled={uploading}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-xl shadow-md flex items-center justify-center gap-2 transition disabled:opacity-60 cursor-pointer"
              >
                {uploading ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    <UploadCloud className="w-5 h-5" />
                    <span>Upload Photo</span>
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
