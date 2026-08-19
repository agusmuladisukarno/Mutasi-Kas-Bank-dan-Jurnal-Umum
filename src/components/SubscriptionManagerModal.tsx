import React, { useState, useEffect } from 'react';
import {
  Voucher,
  UserSubscription,
  SubscriptionInvoice,
  getVouchers,
  createVouchers,
  deleteVoucher,
  getUserSubscriptions,
  updateUserSubscriptionDate,
  getInvoices,
  createInvoice,
  markInvoicePaid,
  deleteInvoice,
  getEditorEmails,
  saveEditorEmails,
  DEVELOPER_EMAIL,
  claimVoucherCode,
} from '../utils/billingStorage';
import {
  Ticket,
  Receipt,
  Users,
  ShieldCheck,
  X,
  Plus,
  Trash2,
  Copy,
  CheckCircle2,
  Calendar,
  DollarSign,
  Printer,
  Sparkles,
  Search,
  UserPlus,
  RefreshCw,
  Send,
} from 'lucide-react';
import { InvoicePrintModal } from './InvoicePrintModal';
import { IndonesianNumericInput } from './common/IndonesianNumericInput';

interface SubscriptionManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUserEmail?: string;
  onRefreshData?: () => void;
}

export const SubscriptionManagerModal: React.FC<SubscriptionManagerModalProps> = ({
  isOpen,
  onClose,
  currentUserEmail,
  onRefreshData,
}) => {
  const [activeTab, setActiveTab] = useState<'vouchers' | 'invoices' | 'users' | 'editors'>('vouchers');

  // State
  const [vouchers, setVouchers] = useState<Voucher[]>([]);
  const [subscriptions, setSubscriptions] = useState<UserSubscription[]>([]);
  const [invoices, setInvoices] = useState<SubscriptionInvoice[]>([]);
  const [editors, setEditors] = useState<string[]>([]);

  // Search/Filters
  const [voucherSearch, setVoucherSearch] = useState('');
  const [userSearch, setUserSearch] = useState('');
  const [invoiceSearch, setInvoiceSearch] = useState('');

  // Voucher Creation Form State
  const [vcrMonths, setVcrMonths] = useState<number>(1);
  const [vcrCount, setVcrCount] = useState<number>(1);
  const [vcrDesc, setVcrDesc] = useState<string>('Voucher Langganan Bulanan');
  const [vcrExpDays, setVcrExpDays] = useState<number>(30);

  // Invoice Creation Form State
  const [invUserEmail, setInvUserEmail] = useState<string>('');
  const [invUserName, setInvUserName] = useState<string>('');
  const [invMonths, setInvMonths] = useState<number>(1);
  const [invAmountPerMonth, setInvAmountPerMonth] = useState<number>(50000);
  const [invDueDateDays, setInvDueDateDays] = useState<number>(7);
  const [invNotes, setInvNotes] = useState<string>('Tagihan Langganan Aplikasi Pembukuan Kas');

  // User Manual Extension Form
  const [extUserEmail, setExtUserEmail] = useState<string>('');
  const [extDate, setExtDate] = useState<string>('');
  const [extPlan, setExtPlan] = useState<string>('Paket Berlangganan Aktif');

  // New Editor Form
  const [newEditorEmail, setNewEditorEmail] = useState<string>('');

  // Selected Invoice to Print
  const [selectedPrintInvoice, setSelectedPrintInvoice] = useState<SubscriptionInvoice | null>(null);

  // Toast Notification inside Modal
  const [localToast, setLocalToast] = useState<string | null>(null);

  const reloadAll = () => {
    setVouchers(getVouchers());
    setSubscriptions(getUserSubscriptions());
    setInvoices(getInvoices());
    setEditors(getEditorEmails());
    if (onRefreshData) onRefreshData();
  };

  useEffect(() => {
    if (isOpen) {
      reloadAll();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const showToast = (msg: string) => {
    setLocalToast(msg);
    setTimeout(() => setLocalToast(null), 3500);
  };

  // --- Handlers ---
  const handleGenerateVouchers = (e: React.FormEvent) => {
    e.preventDefault();
    if (vcrMonths < 1 || vcrCount < 1) return;

    const newCreated = createVouchers({
      count: vcrCount,
      months: vcrMonths,
      description: vcrDesc,
      expiresAtDays: vcrExpDays,
      createdByEmail: currentUserEmail || DEVELOPER_EMAIL,
    });

    showToast(`Berhasil membuat ${newCreated.length} kode voucher baru (${vcrMonths} Bulan).`);
    reloadAll();
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    showToast(`Kode '${code}' tersalin ke clipboard.`);
  };

  const handleDeleteVoucher = (id: string, code: string) => {
    if (window.confirm(`Hapus voucher ${code}?`)) {
      deleteVoucher(id);
      showToast(`Voucher ${code} berhasil dihapus.`);
      reloadAll();
    }
  };

  const handleCreateInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!invUserEmail.trim()) {
      alert('Email pengguna wajib diisi!');
      return;
    }

    const totalAmount = invMonths * invAmountPerMonth;
    const inv = createInvoice({
      userEmail: invUserEmail.trim().toLowerCase(),
      userName: invUserName.trim() || invUserEmail.trim(),
      periodMonths: invMonths,
      amount: totalAmount,
      dueDateDays: invDueDateDays,
      notes: invNotes,
    });

    showToast(`Tagihan No. ${inv.id} sebesar Rp ${totalAmount.toLocaleString('id-ID')} berhasil dibuat.`);
    setInvUserEmail('');
    setInvUserName('');
    reloadAll();
  };

  const handleMarkPaid = (inv: SubscriptionInvoice) => {
    if (window.confirm(`Tandai Tagihan ${inv.id} sebagai LUNAS? Masa aktif ${inv.userEmail} akan otomatis diperpanjang ${inv.periodMonths} bulan.`)) {
      markInvoicePaid(inv.id);
      showToast(`Tagihan ${inv.id} telah LUNAS & masa aktif ${inv.userEmail} diperpanjang.`);
      reloadAll();
    }
  };

  const handleDeleteInv = (id: string) => {
    if (window.confirm(`Hapus tagihan ${id}?`)) {
      deleteInvoice(id);
      showToast(`Tagihan ${id} telah dihapus.`);
      reloadAll();
    }
  };

  const handleManualExtendUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!extUserEmail || !extDate) {
      alert('Silakan pilih pengguna dan tanggal baru masa aktif.');
      return;
    }

    updateUserSubscriptionDate(extUserEmail, extDate, extPlan);
    showToast(`Masa aktif ${extUserEmail} berhasil diperbarui ke ${new Date(extDate).toLocaleDateString('id-ID')}.`);
    setExtUserEmail('');
    setExtDate('');
    reloadAll();
  };

  const handleAddEditor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEditorEmail.trim()) return;

    const lower = newEditorEmail.trim().toLowerCase();
    const updated = [...editors, lower];
    saveEditorEmails(updated);
    showToast(`Akun Editor '${lower}' berhasil ditambahkan.`);
    setNewEditorEmail('');
    reloadAll();
  };

  const handleRemoveEditor = (emailToRemove: string) => {
    if (emailToRemove.toLowerCase() === DEVELOPER_EMAIL.toLowerCase()) {
      alert('Akun Pengembang Utama tidak dapat dihapus!');
      return;
    }
    if (window.confirm(`Hapus hak akses editor dari ${emailToRemove}?`)) {
      const updated = editors.filter(e => e.toLowerCase() !== emailToRemove.toLowerCase());
      saveEditorEmails(updated);
      showToast(`Akses Editor ${emailToRemove} telah dicabut.`);
      reloadAll();
    }
  };

  // Filtered lists
  const filteredVouchers = vouchers.filter(v =>
    v.code.toLowerCase().includes(voucherSearch.toLowerCase()) ||
    v.description.toLowerCase().includes(voucherSearch.toLowerCase()) ||
    (v.claimedByEmail && v.claimedByEmail.toLowerCase().includes(voucherSearch.toLowerCase()))
  );

  const filteredInvoices = invoices.filter(i =>
    i.id.toLowerCase().includes(invoiceSearch.toLowerCase()) ||
    i.userEmail.toLowerCase().includes(invoiceSearch.toLowerCase()) ||
    (i.userName && i.userName.toLowerCase().includes(invoiceSearch.toLowerCase()))
  );

  const filteredUsers = subscriptions.filter(u =>
    u.userEmail.toLowerCase().includes(userSearch.toLowerCase()) ||
    (u.userName && u.userName.toLowerCase().includes(userSearch.toLowerCase()))
  );

  return (
    <>
      <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
        <div className="bg-slate-900 border border-slate-800 text-white rounded-2xl shadow-2xl max-w-5xl w-full flex flex-col max-h-[90vh] overflow-hidden">
          {/* Top Header Bar */}
          <div className="bg-slate-950 px-6 py-4 border-b border-slate-800 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-red-600/20 text-red-500 rounded-xl border border-red-500/30">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-bold text-white tracking-tight">
                    Kelola Tagihan, Voucher & Akses Pengembang
                  </h2>
                  <span className="px-2 py-0.5 text-[10px] font-bold bg-red-600 text-white rounded-full uppercase">
                    Khusus Developer & Editor
                  </span>
                </div>
                <p className="text-xs text-slate-400">
                  Sistem Pembuat Kode Aktivasi, Penagihan Langganan Bulanan, & Pengaturan Akses Editor
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Toast Notice inside modal */}
          {localToast && (
            <div className="bg-emerald-600 text-white px-4 py-2 text-xs font-semibold flex items-center justify-between animate-in fade-in">
              <span>{localToast}</span>
              <X className="w-4 h-4 cursor-pointer" onClick={() => setLocalToast(null)} />
            </div>
          )}

          {/* Navigation Tabs */}
          <div className="bg-slate-950/60 border-b border-slate-800 px-6 flex flex-wrap gap-2 pt-2 shrink-0">
            <button
              onClick={() => setActiveTab('vouchers')}
              className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-t-xl transition-all cursor-pointer ${
                activeTab === 'vouchers'
                  ? 'bg-slate-900 text-red-400 border-t-2 border-red-500'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900/50'
              }`}
            >
              <Ticket className="w-4 h-4" />
              <span>Kelola Voucher ({vouchers.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('invoices')}
              className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-t-xl transition-all cursor-pointer ${
                activeTab === 'invoices'
                  ? 'bg-slate-900 text-blue-400 border-t-2 border-blue-500'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900/50'
              }`}
            >
              <Receipt className="w-4 h-4" />
              <span>Tagihan / Invoice ({invoices.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('users')}
              className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-t-xl transition-all cursor-pointer ${
                activeTab === 'users'
                  ? 'bg-slate-900 text-emerald-400 border-t-2 border-emerald-500'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900/50'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>Daftar Pengguna ({subscriptions.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('editors')}
              className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-t-xl transition-all cursor-pointer ${
                activeTab === 'editors'
                  ? 'bg-slate-900 text-amber-400 border-t-2 border-amber-500'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900/50'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Akses Editor ({editors.length})</span>
            </button>
          </div>

          {/* Main Tab Content */}
          <div className="p-6 overflow-y-auto flex-1 space-y-6">
            {/* TAB 1: KELOLA VOUCHER */}
            {activeTab === 'vouchers' && (
              <div className="space-y-6">
                {/* Voucher Generator Form Card */}
                <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800 space-y-4">
                  <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
                    <Sparkles className="w-5 h-5 text-red-500" />
                    <h3 className="font-bold text-sm text-white">Buat Kode Voucher Baru</h3>
                  </div>

                  <form onSubmit={handleGenerateVouchers} className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div>
                      <label className="block text-xs text-slate-400 font-semibold mb-1">Durasi Voucher</label>
                      <select
                        value={vcrMonths}
                        onChange={(e) => setVcrMonths(Number(e.target.value))}
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-red-500"
                      >
                        <option value={1}>1 Bulan</option>
                        <option value={2}>2 Bulan</option>
                        <option value={3}>3 Bulan (Paket Triwulan)</option>
                        <option value={6}>6 Bulan (Paket Semester)</option>
                        <option value={12}>12 Bulan (1 Tahun Full)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs text-slate-400 font-semibold mb-1">Jumlah Voucher (Kuantitas)</label>
                      <input
                        type="number"
                        min={1}
                        max={50}
                        value={vcrCount}
                        onChange={(e) => setVcrCount(Number(e.target.value))}
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-red-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-slate-400 font-semibold mb-1">Masa Berlaku Klaim (Hari)</label>
                      <input
                        type="number"
                        min={0}
                        value={vcrExpDays}
                        onChange={(e) => setVcrExpDays(Number(e.target.value))}
                        placeholder="30 (Hari)"
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-red-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-slate-400 font-semibold mb-1">Catatan / Deskripsi</label>
                      <input
                        type="text"
                        value={vcrDesc}
                        onChange={(e) => setVcrDesc(e.target.value)}
                        placeholder="Promo Pengguna Baru"
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-red-500"
                      />
                    </div>

                    <div className="md:col-span-4 flex justify-end pt-2">
                      <button
                        type="submit"
                        className="flex items-center gap-2 px-5 py-2.5 bg-red-600 hover:bg-red-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-red-950/50 transition-all cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Generate {vcrCount} Kode Voucher ({vcrMonths} Bulan)</span>
                      </button>
                    </div>
                  </form>
                </div>

                {/* Vouchers Table */}
                <div className="space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <h3 className="font-bold text-sm text-white flex items-center gap-2">
                      <Ticket className="w-4 h-4 text-red-400" />
                      <span>Daftar Kode Voucher Aktivasi</span>
                    </h3>

                    <div className="relative">
                      <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                      <input
                        type="text"
                        placeholder="Cari kode atau email..."
                        value={voucherSearch}
                        onChange={(e) => setVoucherSearch(e.target.value)}
                        className="pl-9 pr-3 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-red-500 w-full sm:w-60"
                      />
                    </div>
                  </div>

                  <div className="bg-slate-950 rounded-2xl border border-slate-800 overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-900 text-slate-400 font-bold uppercase border-b border-slate-800">
                          <tr>
                            <th className="py-3 px-4">Kode Voucher</th>
                            <th className="py-3 px-4">Durasi</th>
                            <th className="py-3 px-4">Deskripsi</th>
                            <th className="py-3 px-4 text-center">Status Klaim</th>
                            <th className="py-3 px-4 text-right">Aksi</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/60">
                          {filteredVouchers.length === 0 ? (
                            <tr>
                              <td colSpan={5} className="py-8 text-center text-slate-500">
                                Belum ada kode voucher. Silakan buat menggunakan formulir di atas.
                              </td>
                            </tr>
                          ) : (
                            filteredVouchers.map((v) => (
                              <tr key={v.id} className="hover:bg-slate-900/40 transition-colors">
                                <td className="py-3 px-4">
                                  <div className="flex items-center gap-2">
                                    <span className="font-mono font-bold text-red-400 text-sm bg-slate-900 px-2.5 py-1 rounded-lg border border-slate-800">
                                      {v.code}
                                    </span>
                                    <button
                                      onClick={() => handleCopyCode(v.code)}
                                      title="Salin Kode"
                                      className="p-1 text-slate-400 hover:text-white rounded hover:bg-slate-800 transition-colors cursor-pointer"
                                    >
                                      <Copy className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </td>
                                <td className="py-3 px-4 font-bold text-white">
                                  {v.months} Bulan
                                </td>
                                <td className="py-3 px-4 text-slate-300">
                                  {v.description}
                                  {v.expiresAt && (
                                    <span className="block text-[10px] text-slate-500 mt-0.5">
                                      Masa Klaim s/d: {new Date(v.expiresAt).toLocaleDateString('id-ID')}
                                    </span>
                                  )}
                                </td>
                                <td className="py-3 px-4 text-center">
                                  {v.isClaimed ? (
                                    <span className="inline-flex flex-col items-center">
                                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold">
                                        Sudah Diklaim
                                      </span>
                                      <span className="text-[10px] text-slate-400 mt-0.5">
                                        oleh {v.claimedByEmail}
                                      </span>
                                    </span>
                                  ) : (
                                    <span className="px-2.5 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/30 text-[10px] font-bold">
                                      Tersedia / Belum Dipakai
                                    </span>
                                  )}
                                </td>
                                <td className="py-3 px-4 text-right">
                                  <button
                                    onClick={() => handleDeleteVoucher(v.id, v.code)}
                                    className="p-1.5 text-slate-500 hover:text-red-400 rounded-lg hover:bg-slate-900 transition-colors cursor-pointer"
                                    title="Hapus Voucher"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: TAGIHAN / INVOICE */}
            {activeTab === 'invoices' && (
              <div className="space-y-6">
                {/* Create Invoice Form Card */}
                <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800 space-y-4">
                  <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
                    <Receipt className="w-5 h-5 text-blue-400" />
                    <h3 className="font-bold text-sm text-white">Buat Tagihan / Invoice Bulanan Baru</h3>
                  </div>

                  <form onSubmit={handleCreateInvoice} className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs text-slate-400 font-semibold mb-1">Email Pengguna (Pelanggan)</label>
                      <input
                        type="email"
                        required
                        value={invUserEmail}
                        onChange={(e) => setInvUserEmail(e.target.value)}
                        placeholder="pelanggan@gmail.com"
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-slate-400 font-semibold mb-1">Nama Perusahaan / Pelanggan</label>
                      <input
                        type="text"
                        value={invUserName}
                        onChange={(e) => setInvUserName(e.target.value)}
                        placeholder="PT Usaha Bersama"
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-slate-400 font-semibold mb-1">Jumlah Bulan Langganan</label>
                      <select
                        value={invMonths}
                        onChange={(e) => setInvMonths(Number(e.target.value))}
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                      >
                        <option value={1}>1 Bulan</option>
                        <option value={3}>3 Bulan</option>
                        <option value={6}>6 Bulan</option>
                        <option value={12}>12 Bulan</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs text-slate-400 font-semibold mb-1">Harga Tarik Per Bulan (Rp)</label>
                      <IndonesianNumericInput
                        prefix="Rp"
                        value={invAmountPerMonth}
                        onChange={(val) => setInvAmountPerMonth(val)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl pr-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-slate-400 font-semibold mb-1">Masa Jatuh Tempo (Hari)</label>
                      <input
                        type="number"
                        value={invDueDateDays}
                        onChange={(e) => setInvDueDateDays(Number(e.target.value))}
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-slate-400 font-semibold mb-1">Catatan Tagihan</label>
                      <input
                        type="text"
                        value={invNotes}
                        onChange={(e) => setInvNotes(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                      />
                    </div>

                    <div className="md:col-span-3 flex justify-between items-center pt-2 border-t border-slate-800/80">
                      <div className="text-xs text-slate-400">
                        Total Tagihan: <span className="font-bold text-white text-sm">Rp {(invMonths * invAmountPerMonth).toLocaleString('id-ID')}</span>
                      </div>

                      <button
                        type="submit"
                        className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-blue-950/50 transition-all cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Terbitkan Tagihan Baru</span>
                      </button>
                    </div>
                  </form>
                </div>

                {/* Invoices List Table */}
                <div className="space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <h3 className="font-bold text-sm text-white flex items-center gap-2">
                      <Receipt className="w-4 h-4 text-blue-400" />
                      <span>Daftar Tagihan & Status Pembayaran</span>
                    </h3>

                    <div className="relative">
                      <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                      <input
                        type="text"
                        placeholder="Cari no invoice / email..."
                        value={invoiceSearch}
                        onChange={(e) => setInvoiceSearch(e.target.value)}
                        className="pl-9 pr-3 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-blue-500 w-full sm:w-60"
                      />
                    </div>
                  </div>

                  <div className="bg-slate-950 rounded-2xl border border-slate-800 overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-900 text-slate-400 font-bold uppercase border-b border-slate-800">
                          <tr>
                            <th className="py-3 px-4">No. Invoice</th>
                            <th className="py-3 px-4">Pelanggan</th>
                            <th className="py-3 px-4">Durasi & Nominal</th>
                            <th className="py-3 px-4 text-center">Jatuh Tempo</th>
                            <th className="py-3 px-4 text-center">Status</th>
                            <th className="py-3 px-4 text-right">Aksi</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/60">
                          {filteredInvoices.length === 0 ? (
                            <tr>
                              <td colSpan={6} className="py-8 text-center text-slate-500">
                                Belum ada daftar tagihan/invoice.
                              </td>
                            </tr>
                          ) : (
                            filteredInvoices.map((inv) => (
                              <tr key={inv.id} className="hover:bg-slate-900/40 transition-colors">
                                <td className="py-3 px-4 font-mono font-bold text-white">
                                  {inv.id}
                                </td>
                                <td className="py-3 px-4">
                                  <span className="font-bold text-white block">{inv.userName || inv.userEmail}</span>
                                  <span className="text-[10px] text-slate-400 block font-mono">{inv.userEmail}</span>
                                </td>
                                <td className="py-3 px-4">
                                  <span className="font-black text-emerald-400 block">
                                    Rp {inv.amount.toLocaleString('id-ID')}
                                  </span>
                                  <span className="text-[10px] text-slate-400 block">
                                    {inv.periodMonths} Bulan Langganan
                                  </span>
                                </td>
                                <td className="py-3 px-4 text-center text-slate-300">
                                  {new Date(inv.dueDate).toLocaleDateString('id-ID')}
                                </td>
                                <td className="py-3 px-4 text-center">
                                  {inv.status === 'PAID' ? (
                                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold">
                                      LUNAS
                                    </span>
                                  ) : (
                                    <span className="px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/30 text-[10px] font-bold">
                                      BELUM LUNAS
                                    </span>
                                  )}
                                </td>
                                <td className="py-3 px-4 text-right">
                                  <div className="flex items-center justify-end gap-1.5">
                                    {inv.status !== 'PAID' && (
                                      <button
                                        onClick={() => handleMarkPaid(inv)}
                                        title="Tandai Lunas"
                                        className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-[11px] font-bold transition-colors cursor-pointer"
                                      >
                                        Tandai Lunas
                                      </button>
                                    )}

                                    <button
                                      onClick={() => setSelectedPrintInvoice(inv)}
                                      title="Cetak Invoice"
                                      className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg transition-colors cursor-pointer"
                                    >
                                      <Printer className="w-3.5 h-3.5" />
                                    </button>

                                    <button
                                      onClick={() => handleDeleteInv(inv.id)}
                                      title="Hapus Tagihan"
                                      className="p-1.5 text-slate-500 hover:text-red-400 rounded-lg hover:bg-slate-900 transition-colors cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: DAFTAR PENGGUNA */}
            {activeTab === 'users' && (
              <div className="space-y-6">
                {/* Manual Extension Form */}
                <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800 space-y-4">
                  <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
                    <Calendar className="w-5 h-5 text-emerald-400" />
                    <h3 className="font-bold text-sm text-white">Perpanjang / Edit Masa Aktif Pengguna Manual</h3>
                  </div>

                  <form onSubmit={handleManualExtendUser} className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs text-slate-400 font-semibold mb-1">Pilih Pengguna</label>
                      <select
                        value={extUserEmail}
                        onChange={(e) => setExtUserEmail(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                      >
                        <option value="">-- Pilih Email Pengguna --</option>
                        {subscriptions.map((s) => (
                          <option key={s.userEmail} value={s.userEmail}>
                            {s.userEmail} ({s.userName || 'Tanpa Nama'})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs text-slate-400 font-semibold mb-1">Tanggal Akhir Masa Aktif Baru</label>
                      <input
                        type="date"
                        value={extDate}
                        onChange={(e) => setExtDate(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                      />
                    </div>

                    <div className="flex items-end">
                      <button
                        type="submit"
                        className="w-full flex items-center justify-center gap-2 px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-lg transition-all cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Simpan Perpanjangan</span>
                      </button>
                    </div>
                  </form>
                </div>

                {/* Users List Table */}
                <div className="space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <h3 className="font-bold text-sm text-white flex items-center gap-2">
                      <Users className="w-4 h-4 text-emerald-400" />
                      <span>Daftar Status Langganan Pengguna App</span>
                    </h3>

                    <div className="relative">
                      <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                      <input
                        type="text"
                        placeholder="Cari email pengguna..."
                        value={userSearch}
                        onChange={(e) => setUserSearch(e.target.value)}
                        className="pl-9 pr-3 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500 w-full sm:w-60"
                      />
                    </div>
                  </div>

                  <div className="bg-slate-950 rounded-2xl border border-slate-800 overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-900 text-slate-400 font-bold uppercase border-b border-slate-800">
                          <tr>
                            <th className="py-3 px-4">Pengguna</th>
                            <th className="py-3 px-4">Paket / Layanan</th>
                            <th className="py-3 px-4 text-center">Aktif s/d</th>
                            <th className="py-3 px-4 text-center">Status</th>
                            <th className="py-3 px-4 text-right">Aksi Cepat</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/60">
                          {filteredUsers.length === 0 ? (
                            <tr>
                              <td colSpan={5} className="py-8 text-center text-slate-500">
                                Belum ada data pengguna terdaftar.
                              </td>
                            </tr>
                          ) : (
                            filteredUsers.map((u) => {
                              const today = new Date().toISOString().split('T')[0];
                              const isActive = u.activeUntil >= today;

                              return (
                                <tr key={u.userEmail} className="hover:bg-slate-900/40 transition-colors">
                                  <td className="py-3 px-4">
                                    <span className="font-bold text-white block">{u.userName || u.userEmail}</span>
                                    <span className="text-[10px] text-slate-400 block font-mono">{u.userEmail}</span>
                                  </td>
                                  <td className="py-3 px-4 text-slate-300">
                                    {u.planName || 'Langganan Standar'}
                                  </td>
                                  <td className="py-3 px-4 text-center font-bold text-white">
                                    {new Date(u.activeUntil).toLocaleDateString('id-ID', {
                                      day: 'numeric',
                                      month: 'long',
                                      year: 'numeric',
                                    })}
                                  </td>
                                  <td className="py-3 px-4 text-center">
                                    {isActive ? (
                                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold">
                                        BERLANGGANAN AKTIF
                                      </span>
                                    ) : (
                                      <span className="px-2.5 py-0.5 rounded-full bg-red-500/10 text-red-400 border border-red-500/30 text-[10px] font-bold">
                                        KADALUARSA
                                      </span>
                                    )}
                                  </td>
                                  <td className="py-3 px-4 text-right">
                                    <button
                                      onClick={() => {
                                        setExtUserEmail(u.userEmail);
                                        // default +1 month
                                        const d = new Date(u.activeUntil > today ? u.activeUntil : today);
                                        d.setMonth(d.getMonth() + 1);
                                        setExtDate(d.toISOString().split('T')[0]);
                                      }}
                                      className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold rounded-lg transition-colors cursor-pointer"
                                    >
                                      +1 Bulan
                                    </button>
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: AKSES EDITOR */}
            {activeTab === 'editors' && (
              <div className="space-y-6">
                <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800 space-y-4">
                  <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
                    <UserPlus className="w-5 h-5 text-amber-400" />
                    <h3 className="font-bold text-sm text-white">Tambah Akun Editor Baru</h3>
                  </div>

                  <p className="text-xs text-slate-400">
                    Akun yang ditambahkan sebagai Editor berhak membuka menu ini untuk menerbitkan voucher, mengelola tagihan, dan mengelola daftar pengguna aplikasi.
                  </p>

                  <form onSubmit={handleAddEditor} className="flex gap-3">
                    <input
                      type="email"
                      required
                      value={newEditorEmail}
                      onChange={(e) => setNewEditorEmail(e.target.value)}
                      placeholder="email.editor@gmail.com"
                      className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                    />

                    <button
                      type="submit"
                      className="flex items-center gap-2 px-5 py-2 bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs rounded-xl shadow-lg transition-all cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Tambah Editor</span>
                    </button>
                  </form>
                </div>

                <div className="bg-slate-950 rounded-2xl border border-slate-800 p-5 space-y-3">
                  <h3 className="font-bold text-sm text-white flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-amber-400" />
                    <span>Daftar Akun Pengembang & Editor Terverifikasi</span>
                  </h3>

                  <div className="divide-y divide-slate-800">
                    {editors.map((email) => {
                      const isMaster = email.toLowerCase() === DEVELOPER_EMAIL.toLowerCase();

                      return (
                        <div key={email} className="py-3 flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className={`p-2 rounded-xl ${isMaster ? 'bg-red-500/20 text-red-400' : 'bg-amber-500/20 text-amber-400'}`}>
                              <ShieldCheck className="w-4 h-4" />
                            </div>
                            <div>
                              <span className="font-bold text-sm text-white block">{email}</span>
                              <span className="text-[10px] text-slate-400 block">
                                {isMaster ? 'Pengembang Utama (Master Admin)' : 'Editor Aplikasi Terotorisasi'}
                              </span>
                            </div>
                          </div>

                          {!isMaster && (
                            <button
                              onClick={() => handleRemoveEditor(email)}
                              className="p-1.5 text-slate-500 hover:text-red-400 rounded-lg hover:bg-slate-900 transition-colors cursor-pointer"
                              title="Hapus Akses Editor"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Printable Invoice Modal */}
      <InvoicePrintModal
        invoice={selectedPrintInvoice}
        onClose={() => setSelectedPrintInvoice(null)}
      />
    </>
  );
};
