import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Building2, X, Eye, EyeOff, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';

interface InstitutionRegisterModalProps {
  onClose: () => void;
  onRegister: (
    email: string,
    password: string,
    name: string,
    type: string,
    address: string,
    phone: string
  ) => Promise<boolean>;
  onSuccess?: () => void;
}

export const InstitutionRegisterModal: React.FC<InstitutionRegisterModalProps> = ({
  onClose,
  onRegister,
  onSuccess
}) => {
  const [name, setName] = useState('');
  const [type, setType] = useState('school');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !password.trim() || !address.trim()) {
      alert('Mohon lengkapi Nama Institusi, Email, Password, dan Alamat!');
      return;
    }

    setSubmitting(true);
    try {
      const ok = await onRegister(
        email.trim(),
        password,
        name.trim(),
        type,
        address.trim(),
        phone.trim()
      );
      if (ok) {
        setIsSuccess(true);
        if (onSuccess) onSuccess();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    'w-full bg-stone-800/80 text-white px-4 py-3 rounded-2xl outline-none focus:ring-2 focus:ring-blue-500 border border-stone-700/80 placeholder:text-stone-500 text-sm transition-all';

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/75 backdrop-blur-md z-[120] flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0, y: 15 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.95, opacity: 0, y: 15 }}
        className="bg-stone-900 border border-stone-800 rounded-[32px] p-6 sm:p-8 w-full max-w-lg shadow-2xl relative my-8"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute right-5 top-5 p-2 bg-stone-800/80 hover:bg-stone-700 text-stone-400 hover:text-white rounded-xl transition-all"
        >
          <X size={18} />
        </button>

        {isSuccess ? (
          <div className="text-center py-6">
            <div className="w-16 h-16 bg-blue-500/10 text-blue-400 border border-blue-500/30 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 size={32} />
            </div>
            <h3 className="text-xl font-display font-black text-white mb-2">
              Pendaftaran Berhasil!
            </h3>
            <p className="text-sm text-stone-400 leading-relaxed max-w-sm mx-auto mb-6">
              Pengajuan institusi <span className="text-blue-400 font-semibold">{name}</span> telah
              diterima dan akan diverifikasi oleh Super Admin. Setelah disetujui, Anda dapat langsung login.
            </p>
            <button
              onClick={onClose}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3.5 px-6 rounded-2xl transition-all shadow-lg shadow-blue-900/30"
            >
              Kembali
            </button>
          </div>
        ) : (
          <div>
            <div className="flex items-center gap-3 mb-5">
              <div className="w-11 h-11 bg-blue-500/10 text-blue-400 border border-blue-500/20 rounded-2xl flex items-center justify-center">
                <Building2 size={22} />
              </div>
              <div>
                <h3 className="text-lg font-display font-black text-white">Daftar Institusi Baru</h3>
                <p className="text-xs text-stone-400">Integrasikan sekolah atau instansi Anda ke NeuroCycle</p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5 max-h-[65vh] overflow-y-auto pr-1">
              <div>
                <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest mb-1 block">
                  Nama Institusi / Sekolah *
                </label>
                <input
                  type="text"
                  placeholder="Contoh: SMKN 2 Surakarta"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={inputClass}
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest mb-1 block">
                    Tipe Institusi *
                  </label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value)}
                    className={inputClass}
                  >
                    <option value="school">Sekolah (Adiwiyata)</option>
                    <option value="company">Perusahaan</option>
                    <option value="government">Instansi Pemerintah</option>
                    <option value="community">Komunitas / RW</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest mb-1 block">
                    No. Telepon / WhatsApp
                  </label>
                  <input
                    type="tel"
                    placeholder="Contoh: 08123456789"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest mb-1 block">
                  Email Institusi (Untuk Login) *
                </label>
                <input
                  type="email"
                  placeholder="admin@institusi.ac.id"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={inputClass}
                  required
                />
              </div>

              <div>
                <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest mb-1 block">
                  Alamat Lengkap Institusi *
                </label>
                <textarea
                  placeholder="Jl. Slamet Riyadi No. ..., Surakarta"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  rows={2}
                  className={`${inputClass} resize-none`}
                  required
                />
              </div>

              <div>
                <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest mb-1 block">
                  Password Akun *
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Buat password login"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={`${inputClass} pr-11`}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-stone-500 hover:text-stone-300"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-3 flex items-start gap-2.5">
                <AlertCircle size={16} className="text-amber-400 shrink-0 mt-0.5" />
                <p className="text-[11px] text-amber-300/90 leading-relaxed">
                  Pengajuan akun akan diverifikasi Super Admin untuk memastikan keaslian institusi sebelum dapat digunakan.
                </p>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold py-3.5 rounded-2xl shadow-lg shadow-blue-900/30 flex items-center justify-center gap-2 active:scale-98 transition-all mt-4"
              >
                {submitting ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    <span>Mendaftarkan Institusi...</span>
                  </>
                ) : (
                  <span>Ajukan Pendaftaran Institusi</span>
                )}
              </button>
            </form>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
};

export default InstitutionRegisterModal;
