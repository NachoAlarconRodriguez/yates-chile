import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  X, 
  Download, 
  Loader2, 
  Calendar, 
  MapPin, 
  Check, 
  ArrowRight, 
  ArrowLeft, 
  Copy, 
  ShieldCheck,
  ShieldAlert,
  Compass,
  Lock,
  Clock,
  Sparkles,
  ExternalLink,
  FileText,
  User,
  Mail,
  Phone,
  Users,
  CheckCircle2
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { useExpeditions } from '../../hooks/useExpeditions';
import { leadService } from '../../services/leadService';
import { useLanguage } from '../../context/LanguageContext';
import { formatRut, formatPhone } from '../../lib/formatters';
import { emailService } from '../../services/emailService';
import { 
  DEFAULT_EXPEDITION_POLICIES, 
  getEmbeddablePdfUrl, 
  getDirectPdfUrl, 
  type PublicExpedition, 
  type ExpeditionPolicySection 
} from '../../services/expeditionService';
import { cmsService } from '../../services/cmsService';
import { waitlistService } from '../../services/waitlistService';

export const getExpeditionAvailableSpots = (exp?: PublicExpedition | null): number => {
  if (!exp) return 0;
  if (
    exp.spotsLeft === 'completo' ||
    exp.spotsLeft === 'bloqueado' ||
    exp.status === 'completed' ||
    exp.status === 'cancelled'
  ) {
    return 0;
  }
  if (exp.availableSlots !== undefined && exp.availableSlots !== null && String(exp.availableSlots).trim() !== '') {
    const parsedAvail = Number(exp.availableSlots);
    if (!isNaN(parsedAvail)) {
      return Math.max(0, parsedAvail);
    }
  }
  if (exp.spotsLeft !== undefined && exp.spotsLeft !== null && String(exp.spotsLeft).trim() !== '') {
    const parsedSpots = Number(exp.spotsLeft);
    if (!isNaN(parsedSpots)) {
      return Math.max(0, parsedSpots);
    }
  }
  const fallback = Number(exp.totalSlots);
  return !isNaN(fallback) && fallback > 0 ? fallback : (exp.vesselId === 'terranova' ? 8 : 6);
};

export const isExpeditionSoldOut = (exp?: PublicExpedition | null): boolean => {
  if (!exp) return false;
  return getExpeditionAvailableSpots(exp) <= 0;
};

interface ExpeditionBookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  expedition?: PublicExpedition | null;
  initialStep?: 0 | 1 | 2;
  initialPaxCount?: number;
  usdReferencePerPax?: number;
  onBookingCompleted?: () => void;
}

export interface PassengerData {
  fullName: string;
  docId: string;
  phone: string;
  email: string;
  notes: string;
}

const WhatsAppIcon: React.FC<{ className?: string }> = ({ className = "w-4 h-4" }) => (
  <svg 
    viewBox="0 0 24 24" 
    fill="currentColor" 
    className={className}
    aria-hidden="true"
  >
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.486.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
  </svg>
);

export const ExpeditionBookingModal: React.FC<ExpeditionBookingModalProps> = ({
  isOpen,
  onClose,
  expedition,
  initialStep,
  initialPaxCount,
  usdReferencePerPax,
  onBookingCompleted,
}) => {
  const { expeditions, createBooking } = useExpeditions();
  const { t } = useLanguage();

  // Active expeditions sorted chronologically by departure date (only those with available spots)
  const sortedExpeditions = useMemo(() => {
    return [...expeditions]
      .filter((e) => {
        const spots = getExpeditionAvailableSpots(e);
        return spots > 0 && e.status !== 'completed' && e.status !== 'cancelled';
      })
      .sort((a, b) => {
        const dateA = new Date(a.departureDate || a.startDate || '2099-01-01').getTime();
        const dateB = new Date(b.departureDate || b.startDate || '2099-01-01').getTime();
        return dateA - dateB;
      });
  }, [expeditions]);

  const [selectedExp, setSelectedExp] = useState<PublicExpedition | null>(expedition || null);
  
  // Wizard steps: 0 = Choose Exp (if needed), 1 = Number of Pax, 2 = Passenger Details, 3 = Summary & Bank Transfer
  const [step, setStep] = useState<number>(initialStep !== undefined ? initialStep : (expedition ? 1 : 0));
  
  const [paxCount, setPaxCount] = useState<number>(1);
  const [passengers, setPassengers] = useState<PassengerData[]>([
    { fullName: '', docId: '', phone: '', email: '', notes: '' },
  ]);
  const [activePaxTab, setActivePaxTab] = useState<number>(0);
  
  const [termsAccepted, setTermsAccepted] = useState<boolean>(false);
  const [showPoliciesModal, setShowPoliciesModal] = useState<boolean>(false);
  const [copiedBank, setCopiedBank] = useState<boolean>(false);
  
  const [bookingSubmitted, setBookingSubmitted] = useState<boolean>(false);
  const [bookingLoading, setBookingLoading] = useState<boolean>(false);
  const [createdBookingCode, setCreatedBookingCode] = useState<string>('');

  // Waitlist form state
  const [wlFullName, setWlFullName] = useState<string>('');
  const [wlPhone, setWlPhone] = useState<string>('');
  const [wlEmail, setWlEmail] = useState<string>('');
  const [wlPaxCount, setWlPaxCount] = useState<number>(1);
  const [wlLoading, setWlLoading] = useState<boolean>(false);
  const [wlSubmitted, setWlSubmitted] = useState<boolean>(false);
  const [wlError, setWlError] = useState<string>('');

  // Sync state ONLY when modal transitions from closed to open
  const prevIsOpenRef = useRef<boolean>(false);
  useEffect(() => {
    if (isOpen && !prevIsOpenRef.current) {
      setBookingSubmitted(false);
      setBookingLoading(false);
      setTermsAccepted(false);
      setCopiedBank(false);
      setWlFullName('');
      setWlPhone('');
      setWlEmail('');
      setWlPaxCount(initialPaxCount && initialPaxCount > 0 ? Math.min(6, initialPaxCount) : 1);
      setWlLoading(false);
      setWlSubmitted(false);
      setWlError('');
      const chosen = expedition || (sortedExpeditions.length > 0 ? sortedExpeditions[0] : null);
      setSelectedExp(chosen);
      setStep(initialStep !== undefined ? initialStep : (expedition ? 1 : 0));

      const chosenAvail = getExpeditionAvailableSpots(chosen);
      const chosenCap = chosen?.totalSlots || (chosen?.vesselId === 'terranova' ? 8 : 6);
      const safeMax = chosenAvail > 0 ? Math.min(chosenCap, chosenAvail) : 1;
      const desiredPax = initialPaxCount && initialPaxCount > 0 ? Math.min(safeMax, initialPaxCount) : 1;
      setPaxCount(desiredPax);
      setPassengers(
        Array.from({ length: desiredPax }, () => ({
          fullName: '',
          docId: '',
          phone: '',
          email: '',
          notes: '',
        }))
      );
      setActivePaxTab(0);
    }
    prevIsOpenRef.current = isOpen;
  }, [isOpen, expedition, initialStep, initialPaxCount]);

  // Handler for waitlist lead submission
  const handleWaitlistSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentActiveExp) return;

    if (!wlFullName.trim()) {
      setWlError('Por favor ingresa tu nombre y apellido.');
      return;
    }
    if (!wlPhone.trim() || wlPhone.replace(/\D/g, '').length < 8) {
      setWlError('Por favor ingresa un número de teléfono válido.');
      return;
    }
    if (!wlEmail.trim() || !wlEmail.includes('@') || !wlEmail.includes('.')) {
      setWlError('Por favor ingresa un correo electrónico válido.');
      return;
    }

    setWlLoading(true);
    setWlError('');

    try {
      const res = await waitlistService.createWaitlistEntry({
        departureId: currentActiveExp.id,
        departureName: currentActiveExp.name,
        departureDates: `${currentActiveExp.startDate} al ${currentActiveExp.endDate}`,
        vesselId: currentActiveExp.vesselId,
        vesselName: currentActiveExp.vesselId === 'terranova' ? 'Yate Terranova' : 'Velero Végvísir',
        fullName: wlFullName.trim(),
        phone: wlPhone.trim(),
        email: wlEmail.trim().toLowerCase(),
        paxCount: wlPaxCount,
        notes: 'Inscripción prioritaria para salida completa.'
      });

      if (res.success) {
        setWlSubmitted(true);
        onBookingCompleted?.();
        confetti({
          particleCount: 55,
          spread: 60,
          origin: { y: 0.6 }
        });

        // Trigger automated Brevo emails: Passenger priority confirmation & Concierge alert
        emailService.sendWaitlistEmails({
          waitlistId: res.data?.id,
          fullName: wlFullName.trim(),
          email: wlEmail.trim().toLowerCase(),
          phone: wlPhone.trim(),
          expeditionName: currentActiveExp.name,
          startDate: currentActiveExp.startDate,
          endDate: currentActiveExp.endDate,
          vesselName: currentActiveExp.vesselId === 'terranova' ? 'Yate Terranova' : 'Velero Végvísir',
          paxCount: wlPaxCount,
        }).catch((emailErr) => console.warn('Could not dispatch waitlist emails:', emailErr));
      } else {
        setWlError(res.error || 'Ocurrió un error al registrar tus datos. Por favor intenta nuevamente.');
      }
    } catch (err: any) {
      setWlError(err?.message || 'Error de conexión con el servidor.');
    } finally {
      setWlLoading(false);
    }
  };

  // Handle ESC key (close policies or close modal explicitly)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        if (showPoliciesModal) {
          setShowPoliciesModal(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, showPoliciesModal, onClose]);

  const currentActiveExp = selectedExp || (sortedExpeditions.length > 0 ? sortedExpeditions[0] : null);

  const effectivePolicies: ExpeditionPolicySection[] = useMemo(() => {
    const raw = (currentActiveExp as any)?.policies;
    if (Array.isArray(raw) && raw.length > 0) return raw;
    if (typeof raw === 'string' && raw.trim()) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch {}
    }
    return DEFAULT_EXPEDITION_POLICIES;
  }, [currentActiveExp]);

  const liveExpFromList = useMemo(() => {
    if (!currentActiveExp?.id) return null;
    return sortedExpeditions.find((e) => e.id === currentActiveExp.id) || null;
  }, [currentActiveExp?.id, sortedExpeditions]);

  const currentPolicyUrl = useMemo(() => {
    let url = (currentActiveExp as any)?.policyUrl || (currentActiveExp as any)?.policy_url || (liveExpFromList as any)?.policyUrl || (liveExpFromList as any)?.policy_url || '';
    if (!url && typeof window !== 'undefined' && currentActiveExp?.id) {
      try {
        const cached = localStorage.getItem('yates_public_expeditions_cache');
        if (cached) {
          const list = JSON.parse(cached);
          const found = list.find((item: any) => item.id === currentActiveExp.id);
          if (found && (found.policyUrl || found.policy_url)) {
            url = found.policyUrl || found.policy_url;
          }
        }
      } catch {}
      if (!url) {
        try {
          const stored = localStorage.getItem('yates_stored_departures');
          if (stored) {
            const list = JSON.parse(stored);
            const found = list.find((item: any) => item.id === currentActiveExp.id);
            if (found && (found.policyUrl || found.policy_url)) {
              url = found.policyUrl || found.policy_url;
            }
          }
        } catch {}
      }
    }
    if (!url) {
      const globalPolicies = cmsService.getGlobalPoliciesSync();
      url = globalPolicies.expeditions_policy_url || '';
    }
    return url;
  }, [currentActiveExp, liveExpFromList]);

  const embedPdfUrl = useMemo(() => getEmbeddablePdfUrl(currentPolicyUrl), [currentPolicyUrl]);
  const directPdfUrl = useMemo(() => getDirectPdfUrl(currentPolicyUrl), [currentPolicyUrl]);
  const hasPolicyPdf = Boolean(embedPdfUrl);

  const availableSpots = getExpeditionAvailableSpots(currentActiveExp);
  const isSoldOut = currentActiveExp ? availableSpots <= 0 : false;
  const isWaitlistAllowed = currentActiveExp ? (currentActiveExp.allowWaitlist !== false && (currentActiveExp as any).allow_waitlist !== false) : true;

  // Maximum allowed passengers for the vessel / expedition, capped strictly by remaining available spots
  const vesselCapacity = currentActiveExp?.totalSlots 
    ? currentActiveExp.totalSlots 
    : (currentActiveExp?.vesselId === 'terranova' ? 8 : 6);

  const maxPax = isSoldOut ? 0 : Math.min(vesselCapacity, availableSpots);

  const pricePerPax = currentActiveExp?.pricePerPaxClp || 1850000;
  const totalAmount = pricePerPax * paxCount;
  const depositAmount = Math.round(totalAmount * 0.5);
  const validUsdRef = usdReferencePerPax && usdReferencePerPax > 0 ? Math.round(usdReferencePerPax) : 0;
  const usdTotalAmount = validUsdRef > 0 ? validUsdRef * paxCount : 0;
  const usdDepositAmount = validUsdRef > 0 ? Math.round(usdTotalAmount * 0.5) : 0;

  const handleUpdatePaxCount = (newCount: number) => {
    if (maxPax <= 0) return;
    const count = Math.max(1, Math.min(maxPax, newCount));
    setPaxCount(count);
    setPassengers((prev) => {
      const updated = [...prev];
      while (updated.length < count) {
        updated.push({ fullName: '', docId: '', phone: '', email: '', notes: '' });
      }
      return updated.slice(0, count);
    });
    if (activePaxTab >= count) {
      setActivePaxTab(count - 1);
    }
  };

  // Ensure paxCount never exceeds remaining available spots
  useEffect(() => {
    if (maxPax > 0 && paxCount > maxPax) {
      handleUpdatePaxCount(maxPax);
    }
  }, [maxPax]);

  const handlePassengerChange = (index: number, field: keyof PassengerData, value: string) => {
    let formattedVal = value;
    if (field === 'docId') {
      formattedVal = formatRut(value);
    } else if (field === 'phone') {
      formattedVal = formatPhone(value);
    }

    setPassengers((prev) => {
      const updated = [...prev];
      updated[index] = {
        ...updated[index],
        [field]: formattedVal,
      };
      return updated;
    });
  };

  // Validation helper for individual passenger
  const isPassengerValid = (p: PassengerData | undefined, isLeader: boolean): boolean => {
    if (!p) return false;
    const hasName = p.fullName.trim().length >= 2;
    const hasDoc = p.docId.trim().length >= 3;
    if (isLeader) {
      const hasPhone = p.phone.trim().length >= 6;
      const hasEmail = p.email.trim().includes('@') && p.email.trim().length >= 5;
      return hasName && hasDoc && hasPhone && hasEmail;
    }
    return hasName && hasDoc;
  };

  const isCurrentPaxValid = isPassengerValid(passengers[activePaxTab], activePaxTab === 0);
  const isStep2Valid = passengers.every((p, idx) => isPassengerValid(p, idx === 0));

  const leaderPassenger = passengers[0] || { fullName: '', docId: '', phone: '', email: '', notes: '' };

  const handleCopyBankData = () => {
    const bankText = 
      `DATOS DE TRANSFERENCIA BANCARIA — YATES CHILE SpA\n` +
      `• Banco: Banco Santander\n` +
      `• Tipo de Cuenta: Cuenta Corriente\n` +
      `• Titular: Yates Chile SpA\n` +
      `• RUT: 77.892.340-K\n` +
      `• Nº de Cuenta: 78-29384-01\n` +
      `• Correo para Comprobante: evelyn@yateschile.com\n` +
      `• Asunto: Reserva ${currentActiveExp?.name || 'Expedicion'} - ${leaderPassenger.fullName || 'Pasajero'}\n` +
      `• Monto de Abono (50%): $${depositAmount.toLocaleString('es-CL')} CLP`;
    
    navigator.clipboard.writeText(bankText).then(() => {
      setCopiedBank(true);
      setTimeout(() => setCopiedBank(false), 3000);
    });
  };

  const handleFinalBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!termsAccepted || bookingLoading || !currentActiveExp || !isStep2Valid || isSoldOut || paxCount > maxPax) return;

    setBookingLoading(true);

    try {
      const generatedCode = `EXP-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
      setCreatedBookingCode(generatedCode);

      // 1. Create booking in Supabase / Expedition Service (decrements slots & saves to database & admin)
      const bookingRes = await createBooking({
        departureId: currentActiveExp.id,
        routeId: currentActiveExp.routeId,
        vesselId: currentActiveExp.vesselId,
        expeditionName: currentActiveExp.name,
        vesselName: currentActiveExp.vessel,
        departureDate: currentActiveExp.departureDate || currentActiveExp.startDate,
        returnDate: currentActiveExp.returnDate || currentActiveExp.endDate,
        guestName: leaderPassenger.fullName,
        guestEmail: leaderPassenger.email,
        guestPhone: leaderPassenger.phone,
        guestRutPassport: leaderPassenger.docId,
        bookingType: 'per_pax',
        paxCount: paxCount,
        totalAmount: totalAmount,
        dietaryMedicalNotes: passengers.map((p, idx) => `P${idx + 1} (${p.fullName}): ${p.notes || 'Ninguna'}`).join(' | '),
        passengers: passengers.map(p => ({
          fullName: p.fullName,
          docId: p.docId,
          emergencyContact: p.phone,
          medicalNotes: p.notes,
        })),
      });

      if (bookingRes?.bookingCode) {
        setCreatedBookingCode(bookingRes.bookingCode);
      }

      // 2. Register Lead in CRM
      leadService.createLead({
        fullName: leaderPassenger.fullName,
        email: leaderPassenger.email,
        phone: leaderPassenger.phone,
        origin: 'expedicion_interest',
        originDetails: `Reserva Web Wizard: ${currentActiveExp.name} (${paxCount} PAX)`,
        interestType: 'expediciones',
        estimatedPax: paxCount,
        tentativeDate: `${currentActiveExp.startDate} - ${currentActiveExp.endDate}`,
        notes: `RUT: ${leaderPassenger.docId}. Pasajeros: ${passengers.map(p => `${p.fullName} (${p.docId})`).join(', ')}. Base/Embarcación: ${currentActiveExp.vessel}. Total: $${totalAmount.toLocaleString('es-CL')} CLP.`,
        estimatedBudgetClp: totalAmount,
      }).catch(() => {});

      // 3. Save to localStorage
      try {
        const stored = localStorage.getItem('yates_bookings');
        const bookings = stored ? JSON.parse(stored) : [];
        const newBooking = {
          id: `res-${Date.now()}`,
          code: generatedCode,
          fullName: leaderPassenger.fullName,
          docId: leaderPassenger.docId,
          phone: leaderPassenger.phone,
          email: leaderPassenger.email,
          expeditionName: currentActiveExp.name,
          guestsCount: paxCount,
          passengers: passengers,
          totalAmount: totalAmount,
          depositAmount: depositAmount,
          dateCreated: new Date().toISOString().split('T')[0],
          status: 'pendiente_transferencia',
        };
        bookings.unshift(newBooking);
        localStorage.setItem('yates_bookings', JSON.stringify(bookings));
      } catch (_) {}

      // 4. Nautical Celebration Confetti (Maritime Blues, Ocean Foams, Gold Starboard Accents)
      try {
        confetti({
          particleCount: 110,
          spread: 85,
          origin: { y: 0.55 },
          colors: ['#0284C7', '#38BDF8', '#0EA5E9', '#FFFFFF', '#D4AF37', '#1E3A8A', '#059669'],
          ticks: 320,
          gravity: 0.85,
          scalar: 1.1,
        });
      } catch (_) {}

      // 5. Send Brevo Transactional Emails (Passenger confirmation & Concierge alert)
      emailService.sendExpeditionBookingEmails({
        bookingId: bookingRes?.bookingCode || generatedCode,
        fullName: leaderPassenger.fullName,
        email: leaderPassenger.email,
        phone: leaderPassenger.phone,
        documentId: leaderPassenger.docId,
        expeditionName: currentActiveExp.name,
        startDate: currentActiveExp.startDate,
        endDate: currentActiveExp.endDate,
        vesselName: currentActiveExp.vessel,
        paxCount: paxCount,
        amountClp: totalAmount,
      }).catch((emailErr) => console.warn('Could not dispatch booking emails via Brevo:', emailErr));

      setBookingSubmitted(true);
      onBookingCompleted?.();
    } catch (err) {
      console.error('Error processing booking:', err);
    } finally {
      setBookingLoading(false);
    }
  };

  const whatsappMessage = currentActiveExp
    ? encodeURIComponent(
        `Hola Yates Chile, he completado mi solicitud de reserva en la web:\n\n` +
        `• Código: ${createdBookingCode || 'EXP-2026'}\n` +
        `• Expedición: ${currentActiveExp.name}\n` +
        `• Fechas: ${currentActiveExp.startDate} al ${currentActiveExp.endDate}\n` +
        `• Embarcación / Base: ${currentActiveExp.vessel}\n` +
        `• Pasajeros (${paxCount}):\n` +
        passengers.map((p, idx) => `  ${idx + 1}. ${p.fullName} (Doc: ${p.docId})`).join('\n') + `\n\n` +
        `• Total: $${totalAmount.toLocaleString('es-CL')} CLP\n` +
        `• Abono 50%: $${depositAmount.toLocaleString('es-CL')} CLP\n` +
        `• Pasajero Contacto: ${leaderPassenger.fullName} (${leaderPassenger.phone})\n\n` +
        `Adjunto comprobante de transferencia bancaria para validación.`
      )
    : '';

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-[#060B14]/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-[fadeIn_0.25s_ease-out] cursor-pointer"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div 
        onClick={(e) => e.stopPropagation()}
        className={`bg-[#FCFDFE] rounded-3xl shadow-[0_25px_70px_rgba(0,0,0,0.5)] w-full relative text-slate-800 animate-[scaleIn_0.3s_cubic-bezier(0.16,1,0.3,1)] overflow-hidden transition-all border border-white/15 cursor-default ${
        step === 0 
          ? 'max-w-4xl max-h-[92vh] flex flex-col' 
          : 'max-w-4xl md:min-h-[580px] max-h-[92vh] flex flex-col md:flex-row'
      }`}>
        
        {/* Explicit Close Button (Always visible with high contrast) */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white transition cursor-pointer min-h-[38px] min-w-[38px] flex items-center justify-center focus:outline-none z-50 bg-slate-900/80 hover:bg-slate-900 backdrop-blur-md rounded-full shadow-md border border-white/15 hover:scale-105"
          aria-label={t('Cerrar ventana', 'Close window')}
          title={t('Cerrar', 'Close')}
        >
          <X className="w-4.5 h-4.5 text-white" />
        </button>

        {/* ----------------- STEP 0: SELECCIÓN DE EXPEDICIÓN ----------------- */}
        {step === 0 && !bookingSubmitted && (
          <div className="flex flex-col h-full max-h-[92vh]">
            <div className="p-6 sm:p-8 pb-4 border-b border-slate-100 bg-[#F8FAFC]">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-[10px] font-mono font-bold tracking-[0.2em] uppercase text-slate-700 bg-slate-200/60 px-2.5 py-0.5 rounded-md">
                  Paso 0 • Catálogo de Travesías
                </span>
                <span className="text-slate-300 text-xs">•</span>
                <span className="text-[11px] text-slate-500 font-light">
                  Ordenado por próximo zarpe
                </span>
              </div>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                Selecciona tu Próxima Expedición
              </h2>
              <p className="text-slate-500 text-xs sm:text-sm mt-1 max-w-xl font-light">
                Elige una salida confirmada para iniciar tu registro y coordinar tu reserva:
              </p>
            </div>

            {/* List of Expeditions */}
            <div className="p-4 sm:p-6 overflow-y-auto space-y-3 flex-1 max-h-[52vh]">
              {sortedExpeditions.map((exp, idx) => {
                const isSelected = selectedExp?.id === exp.id;
                const spots = getExpeditionAvailableSpots(exp);
                const isExpSoldOut = spots <= 0;
                const spotsText = isExpSoldOut ? 'Completo • Sin cupos' : spots === 1 ? '1 cupo disponible' : `${spots} cupos disponibles`;

                return (
                  <div
                    key={exp.id || `exp-step0-${idx}`}
                    onClick={() => setSelectedExp(exp)}
                    className={`relative p-4 rounded-2xl border transition-all cursor-pointer flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${
                      isSelected
                        ? 'border-slate-900 bg-slate-900/5 shadow-sm ring-1 ring-slate-900/20'
                        : 'border-slate-200/80 bg-white hover:border-slate-300 hover:bg-slate-50/60'
                    }`}
                  >
                    <div className="flex items-start sm:items-center gap-3.5 flex-1 min-w-0">
                      <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0 border border-slate-200 relative">
                        <img
                          src={exp.image}
                          alt={exp.name}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 to-transparent" />
                        <span className="absolute bottom-1 left-1.5 text-[9px] font-mono text-white font-bold">
                          0{idx + 1}
                        </span>
                      </div>

                      <div className="space-y-1 text-left flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[9px] font-mono uppercase tracking-wider text-slate-600 bg-slate-100 px-2 py-0.5 rounded font-semibold">
                            {exp.vessel}
                          </span>
                          <span className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded border ${
                            isExpSoldOut 
                              ? 'text-rose-800 bg-rose-50 border-rose-200/80' 
                              : 'text-emerald-800 bg-emerald-50 border-emerald-200/60'
                          }`}>
                            {spotsText}
                          </span>
                        </div>

                        <h3 className="font-serif font-bold text-base text-slate-900">
                          {exp.name}
                        </h3>

                        <div className="flex items-center gap-3 text-xs text-slate-500 font-medium flex-wrap">
                          <div className="flex items-center gap-1 font-mono text-[11px] text-slate-700">
                            <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>{exp.startDate} al {exp.endDate}</span>
                          </div>
                          <span className="text-slate-300">•</span>
                          <div className="flex items-center gap-1 text-[11px]">
                            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>{exp.location}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-end w-full sm:w-auto">
                      <div className={`px-4 py-2 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 ${
                        isSelected
                          ? 'bg-slate-950 text-white shadow-xs'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}>
                        {isSelected ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-white" />
                            <span>Seleccionada</span>
                          </>
                        ) : (
                          <span>Seleccionar</span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Step 0 Footer Action */}
            <div className="p-5 border-t border-slate-200/80 bg-[#F8FAFC] flex items-center justify-between gap-4 flex-wrap">
              <div className="text-left text-xs">
                <span className="text-slate-400 block font-mono text-[9px] uppercase tracking-widest font-bold">
                  Travesía Seleccionada
                </span>
                <span className="font-serif font-bold text-slate-900 text-sm">
                  {selectedExp ? selectedExp.name : 'Ninguna seleccionada'}
                </span>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (selectedExp) {
                    setStep(1);
                  }
                }}
                disabled={!selectedExp}
                className={`px-6 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center gap-2 transition cursor-pointer ${
                  selectedExp
                    ? 'bg-slate-950 hover:bg-slate-900 text-white shadow-sm'
                    : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                }`}
              >
                <span>Configurar Pasajeros</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* ----------------- STEPS 1, 2, 3 (LUXURY MINIMALIST SPLIT WIZARD) ----------------- */}
        {step >= 1 && !bookingSubmitted && currentActiveExp && (
          <>
            {/* Left Column: Dark Editorial Voyage Card */}
            <div className="relative w-full md:w-[36%] text-white p-6 sm:p-7 flex flex-col justify-between overflow-hidden min-h-[220px] md:min-h-full shrink-0 bg-[#080E1A]">
              <img
                src={currentActiveExp.image || '/travesia-robinson.jpg'}
                alt={currentActiveExp.name}
                className="absolute inset-0 w-full h-full object-cover opacity-35 filter saturate-75"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#080E1A] via-[#080E1A]/85 to-[#080E1A]/60" />

              {/* Top Details */}
              <div className="relative z-10 space-y-3.5">
                {/* Step Progress Line */}
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1">
                    <span className={`h-1 rounded-full transition-all duration-300 ${step >= 1 ? 'w-5 bg-white' : 'w-2 bg-white/20'}`} />
                    <span className={`h-1 rounded-full transition-all duration-300 ${step >= 2 && !isSoldOut ? 'w-5 bg-white' : 'w-2 bg-white/20'}`} />
                    <span className={`h-1 rounded-full transition-all duration-300 ${step >= 3 && !isSoldOut ? 'w-5 bg-white' : 'w-2 bg-white/20'}`} />
                  </div>
                  <span className="text-[9px] font-mono tracking-[0.2em] text-slate-300 uppercase font-semibold">
                    {isSoldOut ? 'ESTADO • COMPLETO' : `0${step} / 03`}
                  </span>
                </div>

                <div className="space-y-1 pt-1 text-left">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <span className="text-[9px] font-mono uppercase tracking-[0.2em] text-slate-400 font-bold block">
                      {currentActiveExp.vessel}
                    </span>
                    {isSoldOut ? (
                      <span className="inline-flex items-center gap-1 text-[9px] font-mono font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/40">
                        <Lock className="w-2.5 h-2.5" />
                        Salida Completa
                      </span>
                    ) : availableSpots === 1 ? (
                      <span className="inline-flex items-center gap-1 text-[9px] font-mono font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-500/25 text-amber-300 border border-amber-400/40 animate-pulse">
                        <Clock className="w-2.5 h-2.5" />
                        Último Cupo
                      </span>
                    ) : availableSpots <= 3 ? (
                      <span className="inline-flex items-center gap-1 text-[9px] font-mono font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-blue-500/25 text-blue-200 border border-blue-400/40">
                        <Clock className="w-2.5 h-2.5" />
                        {availableSpots} Cupos Libres
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[9px] font-mono font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                        {availableSpots} Cupos Libres
                      </span>
                    )}
                  </div>
                  <h4 className="font-serif font-bold text-xl sm:text-2xl text-white leading-snug tracking-tight">
                    {currentActiveExp.name}
                  </h4>
                  <p className="text-slate-400 font-mono text-[10px] tracking-wider uppercase">
                    {currentActiveExp.location}
                  </p>
                </div>

                {/* Itinerary Dates */}
                <div className="border-t border-white/10 pt-2.5 space-y-1 text-left">
                  <span className="text-slate-400 text-[8px] font-mono uppercase tracking-[0.2em] block font-bold">
                    Período de Navegación
                  </span>
                  <div className="flex items-center gap-1.5 text-xs text-slate-200 font-medium">
                    <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{currentActiveExp.startDate} al {currentActiveExp.endDate}</span>
                  </div>
                </div>
              </div>

              {/* Bottom Price Summary on Left Card */}
              <div className="relative z-10 space-y-2.5 pt-3 border-t border-white/10 text-left">
                {isSoldOut ? (
                  <div className="space-y-1 text-xs">
                    <div className="text-slate-300 font-mono text-[10px] uppercase tracking-wider">
                      Estado de Cupos
                    </div>
                    <div className="text-amber-300 font-bold text-sm flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                      <span>100% Plazas Ocupadas</span>
                    </div>
                    <p className="text-[10px] text-slate-400 font-light leading-relaxed">
                      {isWaitlistAllowed
                        ? 'Inscríbete en la lista de espera con nuestro Concierge para ser notificado si se abre un cupo.'
                        : 'Nómina consolidada y cerrada. Te invitamos a seleccionar otra fecha con cupos disponibles.'}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-0.5">
                    <div className="flex justify-between items-baseline text-xs">
                      <span className="text-slate-400 font-mono text-[10px] uppercase">
                        Total ({paxCount} {paxCount === 1 ? 'PAX' : 'PAX'}):
                      </span>
                      <span className="font-serif text-base font-bold text-white tracking-tight">
                        ${totalAmount.toLocaleString('es-CL')} <span className="text-[10px] font-mono font-normal text-slate-400">CLP</span>
                      </span>
                    </div>
                    {validUsdRef > 0 && (
                      <div className="flex justify-end text-[10px] text-amber-200/80 font-mono">
                        <span>Ref. US$ {usdTotalAmount.toLocaleString('es-CL')} USD</span>
                      </div>
                    )}
                    <div className="flex justify-between items-baseline text-[11px] text-slate-300 font-mono">
                      <span className="text-[9px] uppercase tracking-wider">Abono Reserva (50%):</span>
                      <span className="font-bold text-white">
                        ${depositAmount.toLocaleString('es-CL')} CLP
                        {validUsdRef > 0 && (
                          <span className="text-amber-200/80 font-normal ml-1">
                            (~US$ {usdDepositAmount.toLocaleString('es-CL')})
                          </span>
                        )}
                      </span>
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setStep(0)}
                  className="text-[9px] font-mono font-bold tracking-[0.15em] uppercase text-slate-400 hover:text-white transition flex items-center gap-1 pt-0.5 cursor-pointer"
                >
                  <ArrowLeft className="w-3 h-3" />
                  <span>Cambiar Travesía</span>
                </button>
              </div>
            </div>

            {/* Right Column: Clean Luxury Interactive Area */}
            <div className="w-full md:w-[64%] flex flex-col justify-between bg-[#FCFDFE] overflow-hidden min-h-0">
              
              {/* ================= SALIDA COMPLETA: LISTA DE ESPERA / OTRAS FECHAS ================= */}
              {isSoldOut ? (
                <div className="flex flex-col justify-between h-full min-h-0">
                  <div className="flex-1 overflow-y-auto p-6 sm:p-8 space-y-6 text-left">
                    <div className="space-y-2">
                      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold font-mono uppercase tracking-wider">
                        <Lock className="w-3.5 h-3.5 text-amber-700" />
                        <span>Salida 100% Completa</span>
                      </div>
                      <h3 className="font-serif font-bold text-2xl sm:text-3xl text-slate-900 tracking-tight">
                        Esta expedición no tiene cupos disponibles
                      </h3>
                      <p className="text-slate-600 text-xs sm:text-sm font-light leading-relaxed">
                        Todas las plazas para <span className="font-semibold text-slate-900">{currentActiveExp.name}</span> ({currentActiveExp.startDate} al {currentActiveExp.endDate}) se encuentran reservadas en su totalidad. Por motivos de confort náutico y seguridad marítima, no es posible admitir reservas directas para esta salida.
                      </p>
                    </div>

                    {/* Waitlist Box or Closed Notice */}
                    {isWaitlistAllowed ? (
                      <div className="bg-gradient-to-br from-slate-900 via-[#0B1528] to-slate-950 text-white rounded-2xl p-5 sm:p-6 border border-amber-500/30 space-y-4 shadow-xl relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-36 h-36 bg-amber-500/10 rounded-full blur-2xl pointer-events-none" />

                        <div className="flex items-start gap-3 relative z-10">
                          <div className="w-10 h-10 rounded-xl bg-amber-400/20 text-amber-300 border border-amber-400/40 flex items-center justify-center shrink-0 shadow-inner">
                            <Sparkles className="w-5 h-5 text-amber-300" />
                          </div>
                          <div className="space-y-1">
                            <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-amber-400/20 text-amber-300 text-[10px] font-mono uppercase tracking-wider font-semibold border border-amber-400/30">
                              Prioridad Exclusiva
                            </div>
                            <h4 className="font-serif font-bold text-base text-white">
                              Lista de Espera Prioritaria
                            </h4>
                            <p className="text-xs text-slate-300 font-light leading-relaxed">
                              Déjanos tus datos de contacto. Si un pasajero cancela o se habilita un cupo adicional, nuestro Concierge te contactará de inmediato con prioridad sobre el público general.
                            </p>
                          </div>
                        </div>

                        {wlSubmitted ? (
                          <div className="bg-amber-500/10 border border-amber-400/40 rounded-xl p-4 sm:p-5 space-y-3.5 relative z-10 animate-fadeIn">
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 flex items-center justify-center shrink-0">
                                <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                              </div>
                              <div>
                                <h5 className="font-serif font-bold text-sm text-amber-200">
                                  ¡Inscripción Exitosa en Lista de Espera!
                                </h5>
                                <p className="text-xs text-slate-300 font-light">
                                  Tus datos han quedado registrados en orden de prioridad.
                                </p>
                              </div>
                            </div>

                            <div className="p-3 bg-slate-950/70 rounded-lg border border-slate-800 text-xs text-slate-300 space-y-1">
                              <p><strong className="text-white">Pasajero:</strong> {wlFullName} ({wlPaxCount} {wlPaxCount > 1 ? 'cupos' : 'cupo'})</p>
                              <p><strong className="text-white">Expedición:</strong> {currentActiveExp.name}</p>
                              <p><strong className="text-white">Fechas:</strong> {currentActiveExp.startDate} al {currentActiveExp.endDate}</p>
                              <p><strong className="text-white">Contacto:</strong> {wlPhone} · {wlEmail}</p>
                            </div>

                            <div className="pt-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setWlSubmitted(false);
                                  setWlFullName('');
                                  setWlPhone('');
                                  setWlEmail('');
                                  setWlPaxCount(1);
                                  onClose();
                                }}
                                className="w-full bg-slate-800 hover:bg-slate-700 active:scale-[0.98] text-white font-semibold py-2.5 px-4 rounded-xl transition text-xs sm:text-sm flex items-center justify-center gap-2 border border-slate-700 hover:border-slate-600 shadow-sm cursor-pointer"
                              >
                                <span>{t('Cerrar', 'Close')}</span>
                              </button>
                            </div>
                          </div>
                        ) : (
                          <form onSubmit={handleWaitlistSubmit} className="space-y-3.5 pt-1 relative z-10">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              {/* Nombre y Apellido */}
                              <div className="space-y-1">
                                <label className="text-[11px] font-medium text-slate-200 flex items-center gap-1.5">
                                  <User className="w-3.5 h-3.5 text-amber-400" />
                                  <span>Nombre y Apellido *</span>
                                </label>
                                <input
                                  type="text"
                                  required
                                  value={wlFullName}
                                  onChange={(e) => setWlFullName(e.target.value)}
                                  placeholder="ej. Matías Vial"
                                  className="w-full bg-slate-950/70 border border-slate-700/80 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-amber-400 focus:border-amber-400 transition"
                                />
                              </div>

                              {/* Teléfono Móvil */}
                              <div className="space-y-1">
                                <label className="text-[11px] font-medium text-slate-200 flex items-center gap-1.5">
                                  <Phone className="w-3.5 h-3.5 text-amber-400" />
                                  <span>Teléfono de Contacto *</span>
                                </label>
                                <input
                                  type="tel"
                                  required
                                  value={wlPhone}
                                  onChange={(e) => setWlPhone(formatPhone(e.target.value))}
                                  placeholder="+56 9 1234 5678"
                                  className="w-full bg-slate-950/70 border border-slate-700/80 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-amber-400 focus:border-amber-400 transition"
                                />
                              </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                              {/* Correo Electrónico */}
                              <div className="sm:col-span-2 space-y-1">
                                <label className="text-[11px] font-medium text-slate-200 flex items-center gap-1.5">
                                  <Mail className="w-3.5 h-3.5 text-amber-400" />
                                  <span>Correo Electrónico *</span>
                                </label>
                                <input
                                  type="email"
                                  required
                                  value={wlEmail}
                                  onChange={(e) => setWlEmail(e.target.value)}
                                  placeholder="ej. contacto@ejemplo.com"
                                  className="w-full bg-slate-950/70 border border-slate-700/80 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-amber-400 focus:border-amber-400 transition"
                                />
                              </div>

                              {/* Cupos Solicitados */}
                              <div className="space-y-1">
                                <label className="text-[11px] font-medium text-slate-200 flex items-center gap-1.5">
                                  <Users className="w-3.5 h-3.5 text-amber-400" />
                                  <span>Cupos</span>
                                </label>
                                <select
                                  value={wlPaxCount}
                                  onChange={(e) => setWlPaxCount(Number(e.target.value))}
                                  className="w-full bg-slate-950/70 border border-slate-700/80 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:ring-1 focus:ring-amber-400 focus:border-amber-400 transition cursor-pointer"
                                >
                                  <option value={1} className="bg-slate-900 text-white">1 cupo</option>
                                  <option value={2} className="bg-slate-900 text-white">2 cupos</option>
                                  <option value={3} className="bg-slate-900 text-white">3 cupos</option>
                                  <option value={4} className="bg-slate-900 text-white">4 cupos</option>
                                  <option value={6} className="bg-slate-900 text-white">6 cupos (Grupo)</option>
                                </select>
                              </div>
                            </div>

                            {wlError && (
                              <div className="p-2.5 rounded-xl bg-red-950/70 border border-red-500/50 text-red-300 text-xs flex items-center gap-2">
                                <ShieldAlert className="w-4 h-4 shrink-0 text-red-400" />
                                <span>{wlError}</span>
                              </div>
                            )}

                            <button
                              type="submit"
                              disabled={wlLoading}
                              className="w-full bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-bold py-3.5 px-4 rounded-xl transition text-xs shadow-lg shadow-amber-500/20 flex items-center justify-center gap-2 cursor-pointer active:scale-98 disabled:opacity-50"
                            >
                              {wlLoading ? (
                                <>
                                  <Loader2 className="w-4 h-4 animate-spin text-slate-950" />
                                  <span>Inscribiendo en Lista de Espera...</span>
                                </>
                              ) : (
                                <>
                                  <Sparkles className="w-4 h-4 text-slate-950" />
                                  <span>Anotarme en Lista de Espera Prioritaria</span>
                                </>
                              )}
                            </button>

                            <p className="text-[10px] text-slate-400 text-center font-light">
                              Tus datos quedan guardados y serán gestionados con estricta confidencialidad náutica.
                            </p>
                          </form>
                        )}
                      </div>
                    ) : (
                      <div className="bg-[#0f172a] text-white rounded-2xl p-5 sm:p-6 border border-slate-800 space-y-4 shadow-md">
                        <div className="flex items-start gap-3">
                          <div className="w-10 h-10 rounded-xl bg-slate-800 text-slate-300 border border-slate-700 flex items-center justify-center shrink-0">
                            <ShieldAlert className="w-5 h-5 text-slate-300" />
                          </div>
                          <div className="space-y-1">
                            <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 text-[10px] font-mono uppercase tracking-wider font-semibold border border-slate-700">
                              Nómina de Zarpe Oficial Cerrada
                            </div>
                            <h4 className="font-serif font-bold text-base text-white">
                              No se admiten inscripciones en lista de espera
                            </h4>
                            <p className="text-xs text-slate-300 font-light leading-relaxed">
                              Esta salida ha completado su capacidad máxima autorizada y su lista de tripulantes y pasajeros se encuentra consolidada. Esta expedición no cuenta con lista de espera activa. Te invitamos cordialmente a seleccionar otra fecha con cupos abiertos en el calendario.
                            </p>
                          </div>
                        </div>

                        <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
                          <span>¿Consultas por zarpes especiales o chárter privado?</span>
                          <a
                            href="https://wa.me/56981312920?text=Hola%20Concierge%20Yates%20Chile,%20quisiera%20consultar%20por%20disponibilidad%20general%20y%20pr%C3%B3ximas%20expediciones."
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-amber-300 hover:text-amber-200 font-semibold underline underline-offset-2 transition"
                          >
                            Contactar Concierge
                          </a>
                        </div>
                      </div>
                    )}

                    {/* Alternate Departures Suggestion */}
                    <div className="space-y-3 pt-1">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold">
                          Otras Travesías Disponibles
                        </span>
                        <span className="text-xs text-slate-500 font-light">
                          {sortedExpeditions.length} salidas con cupos
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => setStep(0)}
                        className="w-full bg-white hover:bg-slate-50 border border-slate-300 text-slate-900 font-bold py-3.5 px-4 rounded-xl transition text-xs shadow-xs flex items-center justify-center gap-2 cursor-pointer hover:border-slate-400 active:scale-98"
                      >
                        <Calendar className="w-4 h-4 text-slate-700" />
                        <span>Explorar Calendario con Cupos Abiertos</span>
                        <ArrowRight className="w-3.5 h-3.5 text-slate-600" />
                      </button>
                    </div>
                  </div>

                  {/* Bottom Navigation */}
                  <div className="shrink-0 px-6 sm:px-8 py-4 border-t border-slate-100 bg-[#FCFDFE] flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setStep(0)}
                      className="text-[10px] uppercase font-mono tracking-wider font-bold text-slate-500 hover:text-slate-900 transition flex items-center gap-1.5 cursor-pointer py-1"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Ver Otras Travesías</span>
                    </button>

                    <button
                      type="button"
                      onClick={onClose}
                      className="text-xs font-semibold text-slate-600 hover:text-slate-900 transition cursor-pointer px-4 py-2"
                    >
                      Cerrar
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {/* ================= PASO 1: SELECCIÓN DE CANTIDAD DE PASAJEROS ================= */}
                  {step === 1 && (
                    <div className="flex flex-col justify-between h-full min-h-0">
                      <div className="flex-1 overflow-y-auto p-6 sm:p-8 space-y-6">
                        {/* Header */}
                        <div className="space-y-1.5 text-left">
                          <span className="text-[9px] font-mono tracking-[0.2em] text-slate-400 uppercase font-bold block">
                            Paso 01 • Tripulación
                          </span>
                          <h3 className="font-serif font-bold text-2xl sm:text-3xl text-slate-900 tracking-tight">
                            ¿Cuántos pasajeros viajarán?
                          </h3>
                          <p className="text-slate-500 text-xs sm:text-sm font-light">
                            Selecciona el número de personas para esta expedición ({currentActiveExp.name}).
                          </p>
                        </div>

                        {/* Minimalist Pax Selector */}
                        <div className="py-4 space-y-4">
                          {/* Availability Notice */}
                          {availableSpots === 1 ? (
                            <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl text-center max-w-sm mx-auto">
                              <span className="text-amber-900 text-xs font-semibold flex items-center justify-center gap-1.5">
                                <Clock className="w-3.5 h-3.5 text-amber-700 animate-pulse" />
                                ¡Último cupo disponible para esta fecha de zarpe! (Máx. 1 pasajero)
                              </span>
                            </div>
                          ) : availableSpots <= 3 ? (
                            <div className="p-2.5 bg-blue-50 border border-blue-200/80 rounded-xl text-center max-w-sm mx-auto">
                              <span className="text-blue-900 text-xs font-medium flex items-center justify-center gap-1.5">
                                <Clock className="w-3.5 h-3.5 text-blue-700" />
                                Salida con alta demanda: solo quedan {availableSpots} cupos disponibles
                              </span>
                            </div>
                          ) : null}

                          <div className="flex items-center justify-center gap-6 py-4 px-8 rounded-2xl bg-[#F8FAFC] border border-slate-200/80 max-w-xs mx-auto shadow-2xs">
                            <button
                              type="button"
                              onClick={() => handleUpdatePaxCount(paxCount - 1)}
                              disabled={paxCount <= 1}
                              className="w-11 h-11 rounded-full border border-slate-300 hover:border-slate-900 bg-white text-slate-900 disabled:opacity-20 flex items-center justify-center font-bold text-lg transition cursor-pointer shadow-xs active:scale-95"
                              aria-label="Disminuir pasajero"
                            >
                              -
                            </button>
                            
                            <div className="text-center min-w-[110px]">
                              <span className="font-serif text-4xl font-bold text-slate-900 tracking-tight">
                                {paxCount}
                              </span>
                              <span className="text-[11px] font-mono uppercase tracking-widest text-slate-400 block font-bold mt-0.5">
                                {paxCount === 1 ? 'Pasajero' : 'Pasajeros'}
                              </span>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleUpdatePaxCount(paxCount + 1)}
                              disabled={paxCount >= maxPax}
                              className="w-11 h-11 rounded-full border border-slate-300 hover:border-slate-900 bg-white text-slate-900 disabled:opacity-20 flex items-center justify-center font-bold text-lg transition cursor-pointer shadow-xs active:scale-95"
                              aria-label="Aumentar pasajero"
                            >
                              +
                            </button>
                          </div>

                          {paxCount >= maxPax && maxPax < vesselCapacity && (
                            <p className="text-center text-[11px] font-mono text-amber-700 font-medium">
                              Has alcanzado el límite máximo de cupos restantes para esta expedición ({maxPax} {maxPax === 1 ? 'cupo' : 'cupos'}).
                            </p>
                          )}

                          {/* Value Info Line */}
                          <div className="text-center text-xs text-slate-500 font-light pt-2">
                            Tarifa estándar por persona:{' '}
                            <span className="font-mono font-semibold text-slate-900">
                              ${pricePerPax.toLocaleString('es-CL')} CLP
                            </span>
                            {validUsdRef > 0 && (
                              <span className="ml-1.5 font-mono text-[11px] text-amber-700 font-medium">
                                (Ref. US$ {validUsdRef.toLocaleString('es-CL')} USD)
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Bottom Navigation */}
                      <div className="shrink-0 px-6 sm:px-8 py-4 border-t border-slate-100 bg-[#FCFDFE] flex items-center justify-between">
                        <button
                          type="button"
                          onClick={() => setStep(0)}
                          className="text-[10px] uppercase font-mono tracking-wider font-bold text-slate-400 hover:text-slate-900 transition flex items-center gap-1.5 cursor-pointer py-1"
                        >
                          <ArrowLeft className="w-3.5 h-3.5" />
                          <span>Volver</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setStep(2)}
                          disabled={paxCount > maxPax || maxPax <= 0}
                          className="bg-slate-950 hover:bg-slate-900 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed text-white text-xs font-bold uppercase tracking-wider px-6 py-3 rounded-xl transition shadow-sm flex items-center gap-2 cursor-pointer hover:scale-[1.01] active:scale-98"
                        >
                          <span>Ingresar Datos</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}

              {/* ================= PASO 2: DATOS PERSONALES DE CADA PASAJERO ================= */}
              {step === 2 && (
                <div className="flex flex-col justify-between h-full min-h-0">
                  <div className="flex-1 overflow-y-auto p-6 sm:p-8 space-y-4">
                    {/* Header */}
                    <div className="space-y-1 text-left">
                      <div className="flex items-center justify-between">
                        <span className="text-[9px] font-mono tracking-[0.2em] text-slate-400 uppercase font-bold block">
                          Paso 02 • Registro ({paxCount} {paxCount === 1 ? 'Tripulante' : 'Tripulantes'})
                        </span>
                        <span className="text-[10px] font-mono font-semibold text-slate-500">
                          {availableSpots} {availableSpots === 1 ? 'cupo disponible' : 'cupos disponibles'}
                        </span>
                      </div>
                      <h3 className="font-serif font-bold text-2xl sm:text-3xl text-slate-900 tracking-tight">
                        Datos Personales de los Pasajeros
                      </h3>
                      <p className="text-slate-500 text-xs font-light">
                        {paxCount > 1 
                          ? 'Completa los datos de cada uno de los miembros de la expedición.' 
                          : 'Completa los datos de contacto del pasajero titular.'}
                      </p>
                    </div>

                    {/* Numbered Passenger Circles (Shown when > 1 pax or as active badge) */}
                    {paxCount > 1 ? (
                      <div className="flex flex-col items-center justify-center gap-1.5 py-1">
                        <div className="flex items-center justify-center gap-2.5 flex-wrap">
                          {passengers.map((p, idx) => {
                            const isFilled = isPassengerValid(p, idx === 0);
                            const isActive = activePaxTab === idx;

                            return (
                              <button
                                key={idx}
                                type="button"
                                onClick={() => setActivePaxTab(idx)}
                                className={`w-8.5 h-8.5 rounded-full font-serif text-sm font-bold flex items-center justify-center transition-all cursor-pointer select-none relative ${
                                  isActive
                                    ? 'bg-slate-950 text-white shadow-md ring-2 ring-slate-900/15 scale-105'
                                    : isFilled
                                    ? 'bg-emerald-50 text-emerald-900 border border-emerald-300 hover:bg-emerald-100'
                                    : 'bg-[#F1F3F5] text-slate-600 hover:bg-slate-200 border border-slate-200'
                                }`}
                                title={idx === 0 ? 'Pasajero 1 (Titular)' : `Pasajero ${idx + 1}`}
                              >
                                <span>{idx + 1}</span>
                                {isFilled && !isActive && (
                                  <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-500 rounded-full border-2 border-white" />
                                )}
                              </button>
                            );
                          })}
                        </div>
                        <span className="text-[10px] font-mono tracking-wider uppercase text-slate-500 font-semibold">
                          {activePaxTab === 0 ? 'Pasajero 1 (Titular de Reserva)' : `Pasajero ${activePaxTab + 1}`}
                        </span>
                      </div>
                    ) : (
                      <div className="text-left pt-0.5">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-100 text-slate-700 font-mono text-[10px] font-bold uppercase tracking-wider">
                          Pasajero 1 • Titular
                        </span>
                      </div>
                    )}

                    {/* Form Fields for Active Passenger */}
                    <div className="space-y-3.5 pt-1 text-left animate-[fadeIn_0.15s_ease-out]">
                      <div>
                        <label className="text-[10px] font-mono tracking-[0.12em] text-slate-500 uppercase font-semibold block mb-1">
                          Nombre Completo <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          autoComplete="name"
                          placeholder="Ej. Roberto Silva"
                          value={passengers[activePaxTab].fullName}
                          onChange={(e) => handlePassengerChange(activePaxTab, 'fullName', e.target.value)}
                          className="w-full min-h-[44px] bg-[#F8FAFC] border border-slate-200/90 focus:border-slate-900 focus:bg-white focus:outline-none px-3.5 py-2.5 text-sm text-slate-900 rounded-xl placeholder-slate-400 transition-all shadow-2xs focus:ring-2 focus:ring-slate-900/5"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="text-[10px] font-mono tracking-[0.12em] text-slate-500 uppercase font-semibold block mb-1">
                            RUT / Pasaporte <span className="text-rose-500">*</span>
                          </label>
                          <input
                            type="text"
                            required
                            autoCapitalize="characters"
                            placeholder="Ej. 12.345.678-9"
                            value={passengers[activePaxTab].docId}
                            onChange={(e) => handlePassengerChange(activePaxTab, 'docId', e.target.value)}
                            className="w-full min-h-[44px] bg-[#F8FAFC] border border-slate-200/90 focus:border-slate-900 focus:bg-white focus:outline-none px-3.5 py-2.5 text-sm text-slate-900 rounded-xl placeholder-slate-400 transition-all shadow-2xs focus:ring-2 focus:ring-slate-900/5"
                          />
                        </div>

                        <div>
                          <label className="text-[10px] font-mono tracking-[0.12em] text-slate-500 uppercase font-semibold block mb-1">
                            WhatsApp / Teléfono {activePaxTab === 0 ? <span className="text-rose-500">*</span> : <span className="text-slate-400 font-normal lowercase">(opcional)</span>}
                          </label>
                          <input
                            type="tel"
                            inputMode="tel"
                            autoComplete="tel"
                            required={activePaxTab === 0}
                            placeholder="Ej. +56 9 1234 5678"
                            value={passengers[activePaxTab].phone}
                            onChange={(e) => handlePassengerChange(activePaxTab, 'phone', e.target.value)}
                            className="w-full min-h-[44px] bg-[#F8FAFC] border border-slate-200/90 focus:border-slate-900 focus:bg-white focus:outline-none px-3.5 py-2.5 text-sm text-slate-900 rounded-xl placeholder-slate-400 transition-all shadow-2xs focus:ring-2 focus:ring-slate-900/5"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="text-[10px] font-mono tracking-[0.12em] text-slate-500 uppercase font-semibold block mb-1">
                            Correo Electrónico {activePaxTab === 0 ? <span className="text-rose-500">*</span> : <span className="text-slate-400 font-normal lowercase">(opcional)</span>}
                          </label>
                          <input
                            type="email"
                            inputMode="email"
                            autoComplete="email"
                            required={activePaxTab === 0}
                            placeholder="ejemplo@correo.com"
                            value={passengers[activePaxTab].email}
                            onChange={(e) => handlePassengerChange(activePaxTab, 'email', e.target.value)}
                            className="w-full min-h-[44px] bg-[#F8FAFC] border border-slate-200/90 focus:border-slate-900 focus:bg-white focus:outline-none px-3.5 py-2.5 text-sm text-slate-900 rounded-xl placeholder-slate-400 transition-all shadow-2xs focus:ring-2 focus:ring-slate-900/5"
                          />
                        </div>

                        <div>
                          <label className="text-[10px] font-mono tracking-[0.12em] text-slate-500 uppercase font-semibold block mb-1">
                            Requerimientos <span className="text-slate-400 font-normal lowercase">(opcional)</span>
                          </label>
                          <input
                            type="text"
                            placeholder="Alergias o preferencias"
                            value={passengers[activePaxTab].notes}
                            onChange={(e) => handlePassengerChange(activePaxTab, 'notes', e.target.value)}
                            className="w-full min-h-[44px] bg-[#F8FAFC] border border-slate-200/90 focus:border-slate-900 focus:bg-white focus:outline-none px-3.5 py-2.5 text-sm text-slate-900 rounded-xl placeholder-slate-400 transition-all shadow-2xs focus:ring-2 focus:ring-slate-900/5"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Bottom Navigation (Always pinned with generous padding) */}
                  <div className="shrink-0 px-6 sm:px-8 py-4 border-t border-slate-100 bg-[#FCFDFE] flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="text-[10px] uppercase font-mono tracking-wider font-bold text-slate-400 hover:text-slate-900 transition flex items-center gap-1.5 cursor-pointer py-1"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Volver</span>
                    </button>

                    <div className="flex items-center gap-2">
                      {activePaxTab < paxCount - 1 ? (
                        <button
                          type="button"
                          onClick={() => setActivePaxTab(activePaxTab + 1)}
                          disabled={!isCurrentPaxValid}
                          className={`text-xs font-bold uppercase tracking-wider px-5 py-2.5 rounded-xl transition shadow-xs flex items-center gap-1.5 ${
                            isCurrentPaxValid
                              ? 'bg-slate-950 hover:bg-slate-900 text-white cursor-pointer hover:scale-[1.01] active:scale-98'
                              : 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none'
                          }`}
                        >
                          <span>Siguiente Pasajero ({activePaxTab + 2})</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setStep(3)}
                          disabled={!isStep2Valid || paxCount > maxPax || isSoldOut}
                          className={`text-xs font-bold uppercase tracking-wider px-6 py-2.5 rounded-xl transition shadow-sm flex items-center gap-2 ${
                            isStep2Valid && paxCount <= maxPax && !isSoldOut
                              ? 'bg-slate-950 hover:bg-slate-900 text-white cursor-pointer hover:scale-[1.01] active:scale-98'
                              : 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none'
                          }`}
                        >
                          <span>Revisar y Pagar</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* ================= PASO 3: RESUMEN, DATOS BANCARIOS Y POLÍTICAS ================= */}
              {step === 3 && (
                <form onSubmit={handleFinalBookingSubmit} className="flex flex-col justify-between h-full min-h-0">
                  <div className="flex-1 overflow-y-auto p-6 sm:p-8 space-y-4 text-left">
                    
                    {/* Header */}
                    <div className="space-y-1">
                      <span className="text-[9px] font-mono tracking-[0.2em] text-slate-400 uppercase font-bold block">
                        Paso 03 • Resumen & Transferencia
                      </span>
                      <h3 className="font-serif font-bold text-2xl sm:text-3xl text-slate-900 tracking-tight">
                        Confirmación de Reserva
                      </h3>
                    </div>

                    {/* Minimalist Financial Breakdown */}
                    <div className="bg-[#F8FAFC] p-4 rounded-2xl border border-slate-200/80 space-y-2 text-xs">
                      <div className="flex justify-between items-center text-slate-700">
                        <span className="font-medium">Total Expedición ({paxCount} {paxCount === 1 ? 'persona' : 'personas'}):</span>
                        <span className="font-mono font-bold text-slate-900 text-right">
                          ${totalAmount.toLocaleString('es-CL')} CLP
                          {validUsdRef > 0 && (
                            <span className="block text-[10px] font-normal text-amber-700">
                              Ref. US$ {usdTotalAmount.toLocaleString('es-CL')} USD
                            </span>
                          )}
                        </span>
                      </div>
                      <div className="flex justify-between items-center text-slate-900 pt-1.5 border-t border-slate-200/70 font-semibold">
                        <span className="text-xs">Abono Inicial Requerido (50% Pie):</span>
                        <span className="font-mono font-bold text-sm text-slate-950 text-right">
                          ${depositAmount.toLocaleString('es-CL')} CLP
                          {validUsdRef > 0 && (
                            <span className="block text-[10px] font-normal text-amber-700">
                              Ref. US$ {usdDepositAmount.toLocaleString('es-CL')} USD
                            </span>
                          )}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-500 font-medium">
                        * El cupo queda formalmente reservado al momento de realizar el abono del 50%. El 50% de saldo restante se cancela 60 días antes del zarpe.
                      </div>
                    </div>

                    {/* Luxury Minimalist Bank Card */}
                    <div className="bg-[#0B1528] text-white p-4 rounded-2xl border border-slate-800 space-y-2.5 shadow-sm">
                      <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                        <div className="flex items-center gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-sky-400 shadow-[0_0_6px_rgba(56,189,248,0.6)]" />
                          <span className="text-[10px] font-mono uppercase tracking-widest text-slate-300 font-bold">
                            Banco Santander • Cta. Corriente
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={handleCopyBankData}
                          className={`group relative inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-mono uppercase tracking-wider font-semibold transition-all duration-200 cursor-pointer select-none active:scale-95 ${
                            copiedBank
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-[0_0_12px_rgba(16,185,129,0.2)]'
                              : 'bg-white/[0.06] hover:bg-white/[0.12] text-slate-300 hover:text-white border border-white/10 hover:border-white/20'
                          }`}
                          title="Copiar todos los datos de transferencia bancaria"
                        >
                          {copiedBank ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-400" />
                              <span>Copiado</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3 text-slate-400 group-hover:text-slate-200 transition-colors" />
                              <span>Copiar</span>
                            </>
                          )}
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs font-mono">
                        <div>
                          <span className="text-[9px] text-slate-400 uppercase tracking-wider block">Titular / Razón Social:</span>
                          <span className="text-white font-medium">Yates Chile SpA</span>
                        </div>
                        <div>
                          <span className="text-[9px] text-slate-400 uppercase tracking-wider block">RUT Empresa:</span>
                          <span className="text-white font-medium">77.892.340-K</span>
                        </div>
                        <div>
                          <span className="text-[9px] text-slate-400 uppercase tracking-wider block">Nº de Cuenta:</span>
                          <span className="text-white font-bold">78-29384-01</span>
                        </div>
                        <div>
                          <span className="text-[9px] text-slate-400 uppercase tracking-wider block">Correo Comprobante:</span>
                          <span className="text-slate-200">evelyn@yateschile.com</span>
                        </div>
                      </div>
                    </div>

                    {/* Standard Minimalist Checkbox */}
                    <div className="pt-1">
                      <label className="flex items-center gap-2.5 cursor-pointer select-none text-slate-600 text-xs">
                        <input
                          type="checkbox"
                          checked={termsAccepted}
                          onChange={(e) => setTermsAccepted(e.target.checked)}
                          className="w-4 h-4 min-w-[16px] min-h-[16px] max-w-[16px] max-h-[16px] shrink-0 accent-[#0F172A] cursor-pointer rounded border border-slate-300 m-0"
                        />
                        <span className="text-xs text-slate-600 leading-snug">
                          Acepto los{' '}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              setShowPoliciesModal(true);
                            }}
                            className="text-slate-900 font-semibold underline hover:text-slate-950 cursor-pointer"
                          >
                            Términos y Políticas de las Expediciones
                          </button>
                          {' '}de Yates Chile.
                        </span>
                      </label>
                    </div>

                  </div>

                  {/* Step 3 Actions (Always pinned with generous padding) */}
                  <div className="shrink-0 px-6 sm:px-8 py-4 border-t border-slate-100 bg-[#FCFDFE] flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="text-[10px] uppercase font-mono tracking-wider font-bold text-slate-400 hover:text-slate-900 transition flex items-center gap-1.5 cursor-pointer py-1"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Volver</span>
                    </button>

                    <button
                      type="submit"
                      disabled={bookingLoading || !termsAccepted}
                      className={`text-xs font-bold uppercase tracking-wider px-6 py-3 rounded-xl transition shadow-sm flex items-center gap-2 ${
                        termsAccepted && !bookingLoading
                          ? 'bg-slate-950 hover:bg-slate-900 text-white cursor-pointer hover:scale-[1.01] active:scale-98'
                          : 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none'
                      }`}
                    >
                      {bookingLoading ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Procesando...</span>
                        </>
                      ) : (
                        <span>Confirmar Reserva ➔</span>
                      )}
                    </button>
                  </div>
                </form>
              )}

                </>
              )}

            </div>
          </>
        )}

        {/* ----------------- SUBMITTED SUCCESS VIEW (NAUTICAL THEME) ----------------- */}
        {bookingSubmitted && currentActiveExp && (
          <div className="p-8 sm:p-10 text-center space-y-5 flex-1 flex flex-col justify-center items-center select-none bg-[#080E1A] text-white min-h-[380px] md:min-h-[420px] relative overflow-hidden">
            
            {/* Nautical Radar Waves & Navigation Compass Animation */}
            <div className="relative w-22 h-22 flex items-center justify-center shrink-0 mb-1">
              {/* Outer Nautical Concentric Radar Rings */}
              <span className="absolute inset-0 rounded-full border border-sky-400/20 animate-ping opacity-60 pointer-events-none" />
              <span className="absolute -inset-3 rounded-full border border-sky-300/10 animate-pulse pointer-events-none" />
              
              {/* Central Compass Emblem with rotation */}
              <div className="w-16 h-16 rounded-full bg-slate-900/90 border border-sky-500/30 flex items-center justify-center shadow-[0_0_20px_rgba(2,132,199,0.25)]">
                <img
                  src="/vegvisir-emblem-white.png"
                  alt="Nautical Emblem"
                  className="w-9 h-9 object-contain filter drop-shadow-[0_0_10px_rgba(56,189,248,0.4)] animate-[spin_40s_linear_infinite]"
                />
              </div>
            </div>
            
            <div className="space-y-2 max-w-md">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.2em] text-sky-300 bg-sky-950/70 border border-sky-500/40 px-3 py-1 rounded-full font-bold">
                <Compass className="w-3 h-3 text-sky-300" />
                <span>Código: {createdBookingCode || 'EXP-2026'}</span>
              </span>
              <h4 className="font-serif text-2xl sm:text-3xl font-bold text-white tracking-tight">
                Solicitud de Reserva Registrada
              </h4>
              <p className="text-slate-300 text-xs sm:text-sm leading-relaxed font-light">
                Tu expedición para <strong className="font-semibold text-white">{currentActiveExp.name}</strong> ({paxCount} {paxCount === 1 ? 'pasajero' : 'pasajeros'}) ha sido procesada con éxito.
              </p>
              <p className="text-[11px] text-amber-300 font-medium leading-relaxed pt-1">
                Tu cupo quedará formalmente reservado al momento de realizar el abono del 50% ($<strong>{depositAmount.toLocaleString('es-CL')} CLP</strong>).
              </p>
              <p className="text-[10px] text-slate-400 font-light leading-relaxed">
                Envía el comprobante por WhatsApp o a <strong>evelyn@yateschile.com</strong> para validar tu abono.
              </p>
            </div>

            {/* Actions: WhatsApp CTA & Elegant Close Button Side-by-Side */}
            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3 w-full max-w-sm sm:max-w-md">
              {/* WhatsApp CTA */}
              <a
                href={`https://wa.me/56981312920?text=${whatsappMessage}`}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex-1 w-full sm:w-auto inline-flex items-center justify-center gap-2.5 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-white text-xs sm:text-sm font-semibold px-5 py-3 rounded-2xl shadow-lg shadow-emerald-950/50 hover:shadow-emerald-500/20 border border-emerald-400/20 transition-all duration-200 transform hover:-translate-y-0.5 active:translate-y-0 cursor-pointer"
              >
                <WhatsAppIcon className="w-4 h-4 text-white group-hover:scale-110 transition-transform duration-200" />
                <span>Enviar WhatsApp</span>
              </a>

              {/* Elegant Close / Return Button */}
              <button
                type="button"
                onClick={onClose}
                className="group flex-1 w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-white/[0.06] hover:bg-white/[0.12] text-slate-200 hover:text-white text-xs sm:text-sm font-medium border border-white/15 hover:border-white/30 backdrop-blur-md px-5 py-3 rounded-2xl shadow-sm transition-all duration-200 transform hover:-translate-y-0.5 active:translate-y-0 cursor-pointer"
              >
                <X className="w-4 h-4 text-slate-400 group-hover:text-white transition-colors" />
                <span>Volver al Sitio</span>
              </button>
            </div>

          </div>
        )}

      </div>

      {/* ================= MODAL DE POLÍTICAS DE EXPEDICIÓN ================= */}
      {showPoliciesModal && (
        <div 
          className="fixed inset-0 z-60 bg-[#060B14]/85 backdrop-blur-md flex items-center justify-center p-4 animate-[fadeIn_0.2s_ease-out]"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowPoliciesModal(false);
          }}
        >
          <div className={`bg-white rounded-3xl shadow-2xl ${hasPolicyPdf ? 'max-w-4xl w-full h-[88vh] max-h-[92vh]' : 'max-w-2xl w-full max-h-[85vh]'} flex flex-col relative text-slate-800 animate-[scaleIn_0.25s_ease-out] overflow-hidden border border-slate-200`}>
            {/* Header */}
            <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-[#F8FAFC]">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#0b192c] text-white flex items-center justify-center shrink-0 shadow-xs">
                  <ShieldCheck className="w-5 h-5 text-sky-400" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-serif font-bold text-base sm:text-lg text-slate-900 tracking-tight truncate">
                      Políticas y Condiciones de Expedición
                    </h3>
                    {hasPolicyPdf && (
                      <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                        <FileText className="w-3 h-3" />
                        <span>PDF Oficial</span>
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 truncate">
                    {currentActiveExp?.name || 'Términos y condiciones de navegación'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {hasPolicyPdf && (
                  <a
                    href={directPdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs inline-flex items-center gap-1.5 transition cursor-pointer"
                    title="Abrir PDF en pestaña nueva"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-slate-600" />
                    <span className="hidden sm:inline">Pantalla Completa</span>
                  </a>
                )}
                <button
                  onClick={() => setShowPoliciesModal(false)}
                  className="text-slate-400 hover:text-slate-950 p-2 rounded-full hover:bg-slate-200/60 transition cursor-pointer"
                  title="Cerrar"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Content */}
            {hasPolicyPdf ? (
              <div className="flex-1 w-full bg-slate-100/60 p-2 sm:p-4 overflow-hidden flex flex-col">
                <iframe
                  src={embedPdfUrl}
                  className="w-full h-full rounded-2xl border border-slate-200/80 bg-white shadow-xs"
                  title="Documento de Políticas y Condiciones en PDF"
                />
              </div>
            ) : (
              <div className="p-6 overflow-y-auto space-y-4 text-xs text-slate-600 text-left leading-relaxed">
                {effectivePolicies.map((section, idx) => {
                  const lines = section.content.split('\n').map(l => l.trim()).filter(Boolean);
                  const isBulletList = lines.some(l => l.startsWith('•') || l.startsWith('-') || l.startsWith('*'));
                  return (
                    <div key={section.id || idx} className="space-y-1">
                      <h4 className="font-bold text-slate-900 text-sm">
                        {section.title}
                      </h4>
                      {isBulletList ? (
                        <ul className="list-disc pl-5 space-y-1">
                          {lines.map((line, lIdx) => {
                            const clean = line.replace(/^[•\-\*]\s*/, '');
                            const colonIdx = clean.indexOf(':');
                            if (colonIdx > 0 && colonIdx < 60) {
                              const prefix = clean.substring(0, colonIdx + 1);
                              const rest = clean.substring(colonIdx + 1);
                              return (
                                <li key={lIdx}>
                                  <strong>{prefix}</strong>{rest}
                                </li>
                              );
                            }
                            return <li key={lIdx}>{clean}</li>;
                          })}
                        </ul>
                      ) : (
                        <p className="whitespace-pre-line leading-relaxed">
                          {section.content}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Footer */}
            <div className="p-4 border-t border-slate-100 bg-[#F8FAFC] flex items-center justify-between gap-3">
              {hasPolicyPdf ? (
                <a
                  href={directPdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-sky-700 hover:text-sky-900 font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Descargar Documento</span>
                </a>
              ) : (
                <div className="text-[11px] text-slate-400">
                  Condiciones estándar de expedición
                </div>
              )}
              <button
                type="button"
                onClick={() => {
                  setTermsAccepted(true);
                  setShowPoliciesModal(false);
                }}
                className="bg-slate-950 hover:bg-slate-900 text-white font-bold text-xs px-5 py-2.5 rounded-xl transition cursor-pointer shrink-0 shadow-sm"
              >
                Entendido y Aceptar Políticas
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
