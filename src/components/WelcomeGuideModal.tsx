import React from 'react';
import { Banknote, Layers, PackagePlus, QrCode, X } from 'lucide-react';
import { getCopy } from '../data/defaultMenu';
import { Language } from '../types/pos';

interface WelcomeGuideModalProps {
  language: Language;
  onSetLanguage: (lang: Language) => void;
  onClose: () => void;
}

export const WelcomeGuideModal: React.FC<WelcomeGuideModalProps> = ({
  language,
  onSetLanguage,
  onClose,
}) => {
  const t = getCopy(language);

  const steps = [
    {
      icon: Banknote,
      title: t.welcomeStep1Title,
      desc: t.welcomeStep1Desc,
    },
    {
      icon: QrCode,
      title: t.welcomeStep2Title,
      desc: t.welcomeStep2Desc,
    },
    {
      icon: Layers,
      title: t.welcomeStep3Title,
      desc: t.welcomeStep3Desc,
    },
    {
      icon: PackagePlus,
      title: t.welcomeStep4Title,
      desc: t.welcomeStep4Desc,
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-[2px] p-0 sm:p-4">
      <div className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-2xl border border-[#E6E4DD] max-h-[92dvh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#EFECE6] flex items-start justify-between gap-3 shrink-0">
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-[#161615]">{t.welcomeTitle}</h2>
            <p className="text-xs sm:text-sm text-[#64635E] mt-0.5">{t.welcomeSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close guide"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#52514D] hover:bg-[#F8F7F4] shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Language Quick Switch inside Guide */}
        <div className="px-5 pt-3.5 pb-1 flex items-center justify-between gap-2 shrink-0">
          <span className="text-xs font-semibold text-[#64635E]">{t.languageLabel}</span>
          <div className="inline-flex p-0.5 rounded-lg bg-[#F8F7F4] border border-[#E6E4DD]">
            <button
              type="button"
              onClick={() => onSetLanguage('en')}
              className={`min-h-[34px] px-3 rounded-md text-xs font-bold transition-colors ${
                language === 'en' ? 'bg-[#161615] text-white' : 'text-[#52514D]'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => onSetLanguage('id')}
              className={`min-h-[34px] px-3 rounded-md text-xs font-bold transition-colors ${
                language === 'id' ? 'bg-[#161615] text-white' : 'text-[#52514D]'
              }`}
            >
              Bahasa Indonesia
            </button>
          </div>
        </div>

        {/* Core Workflows List */}
        <div className="px-5 py-3 overflow-y-auto flex-1 divide-y divide-[#F2EFE9]">
          {steps.map((step) => {
            const Icon = step.icon;
            return (
              <div key={step.title} className="py-3.5 flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-xl bg-teal-50 border border-teal-200 text-teal-800 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-4 h-4" aria-hidden="true" />
                </div>
                <div className="min-w-0 space-y-1">
                  <h3 className="text-sm font-bold text-[#161615] leading-snug">{step.title}</h3>
                  <p className="text-xs sm:text-[13px] text-[#52514D] leading-relaxed">
                    {step.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Primary Dismiss Action */}
        <div className="p-4 border-t border-[#EFECE6] bg-[#FAF9F6] shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[50px] rounded-xl bg-[#0F766E] hover:bg-[#0D655E] active:scale-[0.98] text-white font-bold text-sm sm:text-base transition-transform"
          >
            {t.welcomeStartBtn}
          </button>
        </div>
      </div>
    </div>
  );
};
