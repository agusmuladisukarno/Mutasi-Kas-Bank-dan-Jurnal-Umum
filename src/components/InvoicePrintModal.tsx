import React from 'react';
import { SubscriptionInvoice } from '../utils/billingStorage';
import { X, Printer, CheckCircle2, AlertCircle, Building2 } from 'lucide-react';

interface InvoicePrintModalProps {
  invoice: SubscriptionInvoice | null;
  onClose: () => void;
}

export const InvoicePrintModal: React.FC<InvoicePrintModalProps> = ({ invoice, onClose }) => {
  if (!invoice) return null;

  const handlePrint = () => {
    window.print();
  };

  const formattedAmount = new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(invoice.amount);

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full text-slate-800 overflow-hidden my-8 print:shadow-none print:m-0 print:max-w-none print:w-full print:rounded-none">
        {/* Header Action Bar - Hidden in print */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between print:hidden">
          <div className="flex items-center gap-2">
            <Building2 className="w-5 h-5 text-red-500" />
            <span className="font-bold text-sm">Cetak Tagihan / Invoice Langganan</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-lg transition-all cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Cetak / Save PDF</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Document Sheet */}
        <div className="p-8 sm:p-10 space-y-6 bg-white print:p-8" id="printable-invoice">
          {/* Document Kop Surat */}
          <div className="flex flex-col sm:flex-row justify-between items-start border-b-2 border-slate-900 pb-6 gap-4">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <div className="w-8 h-8 bg-slate-950 rounded-lg flex items-center justify-center p-1">
                  <img src="/app-logo.svg" alt="Logo" className="w-full h-full object-contain" />
                </div>
                <h1 className="text-xl font-black text-slate-900 tracking-tight">
                  Mutasi Kas Bank & Jurnal Umum
                </h1>
              </div>
              <p className="text-xs text-slate-500">
                Layanan Sistem Pembukuan & Akuntansi Berpasangan
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                Email Pengembang: <span className="font-semibold text-slate-700">srimuladi.agus@gmail.com</span>
              </p>
            </div>

            <div className="text-left sm:text-right">
              <span className="text-2xl font-black tracking-wider text-red-700 block uppercase">
                INVOICE
              </span>
              <p className="text-sm font-bold text-slate-800 mt-1">
                No. {invoice.id}
              </p>
              <div className="mt-2">
                {invoice.status === 'PAID' ? (
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-black uppercase border border-emerald-300">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    LUNAS
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-black uppercase border border-amber-300">
                    <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                    BELUM DIBAYAR
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Bill To & Date Metadata */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 bg-slate-50 p-4 rounded-xl border border-slate-200">
            <div>
              <span className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider block mb-1">
                DITAGIHKAN KEPADA (PELANGGAN):
              </span>
              <p className="font-bold text-slate-900 text-sm">
                {invoice.userName || invoice.userEmail}
              </p>
              <p className="text-xs text-slate-600 font-mono mt-0.5">
                {invoice.userEmail}
              </p>
            </div>

            <div className="space-y-1 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Tanggal Tagihan:</span>
                <span className="font-semibold text-slate-800">
                  {new Date(invoice.issueDate).toLocaleDateString('id-ID', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Jatuh Tempo:</span>
                <span className="font-bold text-red-600">
                  {new Date(invoice.dueDate).toLocaleDateString('id-ID', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })}
                </span>
              </div>
              {invoice.paidDate && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Tanggal Pelunasan:</span>
                  <span className="font-semibold text-emerald-700">
                    {new Date(invoice.paidDate).toLocaleDateString('id-ID', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Itemized Table */}
          <div className="overflow-hidden border border-slate-200 rounded-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 text-slate-700 font-bold uppercase border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Deskripsi Layanan</th>
                  <th className="py-3 px-4 text-center">Durasi</th>
                  <th className="py-3 px-4 text-right">Total Tagihan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="py-4 px-4 font-semibold text-slate-800">
                    {invoice.notes || `Langganan Aplikasi Pembukuan Kas & Akuntansi`}
                    <span className="block text-[11px] font-normal text-slate-500 mt-0.5">
                      Akses Penuh Multi-Database, Ekspor PDF/Excel & Laporan Keuangan
                    </span>
                  </td>
                  <td className="py-4 px-4 text-center font-bold text-slate-700">
                    {invoice.periodMonths} Bulan
                  </td>
                  <td className="py-4 px-4 text-right font-black text-slate-900 text-sm">
                    {formattedAmount}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Payment Method / Instructions */}
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-xs space-y-2">
            <h4 className="font-bold text-blue-900 uppercase tracking-wide">
              Instruksi Pembayaran & Konfirmasi
            </h4>
            <p className="text-slate-700">
              Silakan lakukan pembayaran langganan melalui Transfer Bank atau QRIS berikut:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 font-mono text-[11px]">
              <div className="bg-white p-2.5 rounded-lg border border-blue-200">
                <span className="text-slate-400 block text-[9px] uppercase font-bold">REKENING BANK</span>
                <span className="font-bold text-slate-900">BCA: 1234-5678-90</span>
                <span className="text-slate-500 block">a.n. Srimuladi Agus</span>
              </div>
              <div className="bg-white p-2.5 rounded-lg border border-blue-200">
                <span className="text-slate-400 block text-[9px] uppercase font-bold">KONFIRMASI BUKTI TRANSFER</span>
                <span className="font-bold text-blue-800">srimuladi.agus@gmail.com</span>
                <span className="text-slate-500 block">Atau lampirkan Kode Voucher</span>
              </div>
            </div>
          </div>

          {/* Signatures / Footer */}
          <div className="pt-6 border-t border-slate-200 flex justify-between items-end text-xs text-slate-500">
            <div>
              <p className="font-bold text-slate-700">Mutasi Kas Bank & Jurnal Umum</p>
              <p>Sistem Terintegrasi Firebase Cloud</p>
            </div>
            <div className="text-right">
              <p className="mb-8 text-slate-400">Pengembang / Admin</p>
              <p className="font-bold text-slate-800 underline">Srimuladi Agus</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
