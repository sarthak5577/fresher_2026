'use client';

import { useState } from 'react';
import { ChevronDown, HelpCircle } from 'lucide-react';

const faqs = [
  {
    q: 'Who can register for Freshers 2026?',
    a: 'All first-year students from any of the six departments at Jayawantrao Sawant College of Engineering can register.',
  },
  {
    q: 'How do I register?',
    a: 'Fill in the registration form with your name, department, College ID/PRN, mobile number, and email. After submitting, you will instantly receive your unique QR entry ticket.',
  },
  {
    q: 'How do I use the QR ticket at the event?',
    a: 'Show your QR ticket (downloaded on your phone or printed) at the entry gate. Our team will scan it. Each QR code is valid for one entry only.',
  },
  {
    q: 'What is the event date and venue?',
    a: 'The event date and venue are TBA (To Be Announced). They will be updated on this website once confirmed.',
  },
  {
    q: 'Can I register on behalf of someone else?',
    a: 'No. Each student must register with their own College ID/PRN. Each College ID can only have one valid registration.',
  },
  {
    q: 'Is there a deadline for registration?',
    a: 'Registration closes either when all seats are filled or when registration is officially closed by the organizers. Register early to avoid missing out!',
  },
  {
    q: 'What if I lose my QR ticket?',
    a: 'Use the Registration ID shown after registration to contact event coordinators. They can re-issue your ticket.',
  },
];

export default function FAQSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <section id="faqs" className="py-24 relative">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 bg-yellow-900/30 border border-yellow-700/30 px-4 py-2 rounded-full mb-6">
            <HelpCircle className="w-4 h-4 text-yellow-400" />
            <span className="text-yellow-300 text-sm font-medium">Frequently Asked Questions</span>
          </div>
          <h2 className="text-4xl sm:text-5xl font-black text-white mb-4">
            Got <span className="gradient-text">Questions?</span>
          </h2>
          <p className="text-slate-400">Everything you need to know about Freshers 2026.</p>
        </div>

        <div className="space-y-3">
          {faqs.map((faq, index) => (
            <div
              key={index}
              className="glass rounded-2xl overflow-hidden border border-purple-900/30 hover:border-purple-700/50 transition-colors"
            >
              <button
                onClick={() => setOpenIndex(openIndex === index ? null : index)}
                className="w-full flex items-center justify-between p-5 text-left"
              >
                <span className="text-white font-medium pr-4">{faq.q}</span>
                <ChevronDown
                  className={`w-5 h-5 text-purple-400 flex-shrink-0 transition-transform duration-200 ${
                    openIndex === index ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {openIndex === index && (
                <div className="px-5 pb-5">
                  <p className="text-slate-400 text-sm leading-relaxed border-t border-purple-900/30 pt-4">
                    {faq.a}
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
