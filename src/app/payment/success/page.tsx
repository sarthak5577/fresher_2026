'use client';

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  CheckCircle2, Download, QrCode, User, Building2,
  Hash, Calendar, ArrowLeft, Loader2, Info,
} from 'lucide-react';

interface SuccessData {
  studentName: string;
  department: string;
  collegeId: string;
  registrationId: string;
  paymentDate: string;
  ticketToken?: string;
}

function PaymentSuccessContent() {
  const searchParams = useSearchParams();
  const registrationId = searchParams.get('id') || '';
  const token = searchParams.get('token') || '';

  const [data, setData] = useState<SuccessData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!registrationId) {
      setError('Invalid page access.');
      setLoading(false);
      return;
    }

    async function fetchDetails() {
      try {
        const queryParams = new URLSearchParams({ id: registrationId });
        if (token) queryParams.set('token', token);

        const res = await fetch(`/api/registration-details?${queryParams.toString()}`);
        const json = await res.json();
        if (!res.ok) {
          setError(json.error || 'Failed to load registration details.');
        } else {
          setData(json);
        }
      } catch {
        setError('Failed to load. Please save your Registration ID.');
      } finally {
        setLoading(false);
      }
    }

    fetchDetails();
  }, [registrationId, token]);

  const downloadTicket = () => {
    const activeToken = token || data?.ticketToken || '';
    const url = `/api/ticket/${registrationId}?token=${activeToken}`;
    window.open(url, '_blank');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-purple-400 animate-spin mx-auto mb-4" />
          <p className="text-slate-400">Loading your ticket...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen hero-bg animated-gradient flex items-center justify-center py-12 px-4">
      <div className="max-w-xl w-full">

        {/* Success Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-green-500/20 border-2 border-green-500/40 mb-6 pulse-glow">
            <CheckCircle2 className="w-10 h-10 text-green-400" />
          </div>
          <h1 className="text-4xl font-black text-white mb-2">Registration Done! 🎉</h1>
          <p className="text-green-400 text-lg font-semibold">Your QR Entry Ticket is Ready</p>
          <p className="text-slate-400 mt-2 text-sm">
            Download your ticket below. Show the QR code at the event entry gate.
          </p>
        </div>

        {/* Error fallback */}
        {error && (
          <div className="glass rounded-2xl p-6 mb-6 border border-yellow-700/30 text-center">
            <p className="text-yellow-300 mb-2">{error}</p>
            <p className="text-white font-mono text-sm">Registration ID: <strong>{registrationId}</strong></p>
          </div>
        )}

        {data && (
          <div className="glass rounded-3xl overflow-hidden">
            {/* Green Banner */}
            <div className="bg-gradient-to-r from-green-600/30 to-teal-600/30 border-b border-green-700/30 px-8 py-5 flex items-center justify-between">
              <div>
                <div className="text-green-400 text-sm font-semibold uppercase tracking-wider">Status</div>
                <div className="text-white text-2xl font-black">Registered ✓</div>
              </div>
              <div className="bg-green-500 text-white text-xs font-bold px-4 py-2 rounded-full">
                ✓ CONFIRMED
              </div>
            </div>

            <div className="p-8">
              {/* Student Details */}
              <div className="grid gap-3 mb-8">
                {[
                  { icon: User, label: 'Student Name', value: data.studentName },
                  { icon: Building2, label: 'Department', value: data.department },
                  { icon: Hash, label: 'College ID / PRN', value: data.collegeId },
                  { icon: QrCode, label: 'Registration ID', value: data.registrationId },
                  { icon: Calendar, label: 'Registered On', value: data.paymentDate },
                ].map(({ icon: Icon, label, value }) => (
                  <div
                    key={label}
                    className="flex items-start gap-4 p-4 bg-purple-900/10 rounded-xl border border-purple-900/20"
                  >
                    <Icon className="w-5 h-5 text-purple-400 flex-shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <div className="text-slate-500 text-xs uppercase tracking-wider mb-0.5">{label}</div>
                      <div className="text-white font-semibold text-sm break-all">{value}</div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Download Ticket — Primary CTA */}
              <button
                onClick={downloadTicket}
                className="w-full flex items-center justify-center gap-3 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 text-white font-bold py-4 rounded-xl transition-all shadow-lg hover:shadow-green-500/25 cursor-pointer mb-4"
              >
                <QrCode className="w-5 h-5" />
                Download QR Entry Ticket
              </button>

              {/* How to save as PDF tip */}
              <div className="flex items-start gap-3 bg-blue-950/30 border border-blue-800/40 rounded-xl p-4 mb-6">
                <Info className="w-4 h-4 text-blue-400 flex-shrink-0 mt-0.5" />
                <p className="text-slate-400 text-sm">
                  <strong className="text-blue-300">Save as PDF:</strong>{' '}
                  After tapping Download, tap <strong className="text-white">🖨 Print / Save as PDF</strong> at the top to save to your phone.
                </p>
              </div>

              {/* Important Instructions */}
              <div className="bg-yellow-900/20 border border-yellow-700/30 rounded-xl p-4">
                <p className="text-yellow-300 text-sm font-semibold mb-2">📋 Important — Read Before Event Day</p>
                <ul className="text-slate-400 text-sm space-y-1.5 list-disc list-inside">
                  <li>Show your <strong className="text-white">QR code ticket</strong> at the venue entrance</li>
                  <li>Each QR code is valid for <strong className="text-white">one entry only</strong> — do not share</li>
                  <li>Bring your <strong className="text-white">College ID card</strong> for verification</li>
                  <li>Your Registration ID: <strong className="text-white font-mono">{data.registrationId}</strong></li>
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* Back to Home */}
        <div className="text-center mt-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-slate-400 hover:text-white transition-colors text-sm"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function RegistrationSuccessPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-12 h-12 text-purple-400 animate-spin" />
      </div>
    }>
      <PaymentSuccessContent />
    </Suspense>
  );
}
