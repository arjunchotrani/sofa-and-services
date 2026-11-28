import { Calendar, Check, Clock, ShieldCheck, UserCheck, Wallet } from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import {
  CLEANING_SPECIALISTS,
  formatINR,
  getUpcomingDates,
  PROPERTY_TIERS,
  SERVICE_ADDONS,
  SERVICES_CATALOG,
  TIME_SLOTS,
} from '../data/catalog';
import { BookingRecord, PaymentMethod } from '../types/booking';

interface BookingStudioProps {
  selectedServiceIds: string[];
  onToggleService: (serviceId: string) => void;
  existingBookings: BookingRecord[];
  onCreateBooking: (booking: BookingRecord) => void;
}

export function BookingStudio({
  selectedServiceIds,
  onToggleService,
  existingBookings,
  onCreateBooking,
}: BookingStudioProps) {
  const upcomingDates = useMemo(() => getUpcomingDates(10), []);

  const [propertyTierId, setPropertyTierId] = useState<string>('5-seater');
  const [selectedAddOnIds, setSelectedAddOnIds] = useState<string[]>([]);
  const [selectedDateIso, setSelectedDateIso] = useState<string>(upcomingDates[1]?.iso ?? upcomingDates[0].iso);
  const [selectedSlotId, setSelectedSlotId] = useState<string>('slot-1030');
  const [specialistSelection, setSpecialistSelection] = useState<string>('auto');

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [addressLine, setAddressLine] = useState('');
  const [cityPincode, setCityPincode] = useState('Surat — 395007');
  const [surfaceNotes, setSurfaceNotes] = useState('');

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('pay-to-pro');
  const [onlineUpiId, setOnlineUpiId] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const selectedServices = useMemo(
    () => SERVICES_CATALOG.filter((s) => selectedServiceIds.includes(s.id)),
    [selectedServiceIds]
  );

  const activeTier = useMemo(
    () => PROPERTY_TIERS.find((t) => t.id === propertyTierId) ?? PROPERTY_TIERS[1],
    [propertyTierId]
  );

  const selectedAddOns = useMemo(
    () => SERVICE_ADDONS.filter((a) => selectedAddOnIds.includes(a.id)),
    [selectedAddOnIds]
  );

  const activeDateObj = useMemo(
    () => upcomingDates.find((d) => d.iso === selectedDateIso) ?? upcomingDates[0],
    [upcomingDates, selectedDateIso]
  );

  const activeSlotObj = useMemo(
    () => TIME_SLOTS.find((s) => s.id === selectedSlotId) ?? TIME_SLOTS[0],
    [selectedSlotId]
  );

  // Resolve specialist (auto-assigns matched specialist based on primary service)
  const assignedSpecialist = useMemo(() => {
    if (specialistSelection !== 'auto') {
      return (
        CLEANING_SPECIALISTS.find((sp) => sp.id === specialistSelection) ??
        CLEANING_SPECIALISTS[0]
      );
    }
    const primary = selectedServices[0]?.id;
    if (primary === 'sofa-frame-spring-repair') return CLEANING_SPECIALISTS[1];
    if (primary === 'cushion-pillow-cleaning' || primary === 'sofa-foam-reupholstery') {
      return CLEANING_SPECIALISTS[2];
    }
    if (primary === 'leather-recliner-care') return CLEANING_SPECIALISTS[3];
    return CLEANING_SPECIALISTS[0];
  }, [specialistSelection, selectedServices]);

  // Compute remaining crew availability for each slot on the chosen date
  const getRemainingForSlot = (dateIso: string, slotId: string, baseCapacity: number) => {
    const taken = existingBookings.filter(
      (b) => b.status !== 'cancelled' && b.dateIso === dateIso && b.slotId === slotId
    ).length;
    return Math.max(0, baseCapacity - taken);
  };

  // Price calculation
  const servicesTotal = useMemo(() => {
    return selectedServices.reduce(
      (sum, item) => sum + Math.round((item.basePrice * activeTier.multiplier) / 10) * 10,
      0
    );
  }, [selectedServices, activeTier]);

  const addOnsTotal = useMemo(
    () => selectedAddOns.reduce((sum, item) => sum + item.price, 0),
    [selectedAddOns]
  );

  const grandTotal = servicesTotal + addOnsTotal;

  const toggleAddOn = (id: string) => {
    setSelectedAddOnIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (selectedServices.length === 0) {
      setFormError('Please select at least one cleaning service to reserve a slot.');
      return;
    }

    const remaining = getRemainingForSlot(
      selectedDateIso,
      selectedSlotId,
      activeSlotObj.baseCapacity
    );
    if (remaining <= 0) {
      setFormError('This time slot is fully booked. Please choose another available arrival window.');
      return;
    }

    if (customerName.trim().length < 2) {
      setFormError('Please enter your full name for the crew dispatch sheet.');
      return;
    }

    const digitsOnly = customerPhone.replace(/\D/g, '');
    if (digitsOnly.length < 10) {
      setFormError('Please enter a valid 10-digit mobile number for arrival updates.');
      return;
    }

    if (addressLine.trim().length < 6) {
      setFormError('Please provide your flat, bungalow, or studio address.');
      return;
    }

    if (paymentMethod === 'pay-online' && !onlineUpiId.trim().includes('@')) {
      setFormError('Please enter a valid UPI ID (for example: name@okaxis) or switch to Pay Directly to Specialist.');
      return;
    }

    const randomCode = Math.floor(1000 + Math.random() * 9000);
    const nowIso = new Date().toISOString();

    const newBooking: BookingRecord = {
      id: `ACS-26-${randomCode}`,
      createdAt: nowIso,
      serviceIds: selectedServices.map((s) => s.id),
      serviceNames: selectedServices.map((s) => s.name),
      propertyTierId: activeTier.id,
      propertyTierLabel: `${activeTier.label} (${activeTier.areaHint})`,
      addOnIds: selectedAddOns.map((a) => a.id),
      addOnNames: selectedAddOns.map((a) => a.name),
      dateIso: activeDateObj.iso,
      dateFormatted: activeDateObj.fullLabel,
      slotId: activeSlotObj.id,
      slotLabel: activeSlotObj.windowLabel,
      specialistId: assignedSpecialist.id,
      specialistName: assignedSpecialist.name,
      specialistCode: assignedSpecialist.employeeCode,
      specialistUpiId: assignedSpecialist.upiId,
      customerName: customerName.trim(),
      customerPhone: `+91 ${digitsOnly.slice(-10)}`,
      addressLine: addressLine.trim(),
      cityPincode: cityPincode.trim() || 'Surat, Gujarat',
      surfaceNotes: surfaceNotes.trim(),
      subtotal: grandTotal,
      tipAmount: 0,
      totalPaid: paymentMethod === 'pay-online' ? grandTotal : 0,
      paymentMethod,
      paymentStatus: paymentMethod === 'pay-online' ? 'paid-online' : 'due-to-pro',
      paymentReference:
        paymentMethod === 'pay-online'
          ? `UPI/${onlineUpiId.trim()}/${randomCode}`
          : undefined,
      paidAt: paymentMethod === 'pay-online' ? nowIso : undefined,
      status: 'confirmed',
    };

    onCreateBooking(newBooking);

    // Reset personal inputs slightly while keeping smooth UX
    setSurfaceNotes('');
    setOnlineUpiId('');
    setFormError(null);
  };

  return (
    <section id="book" className="border-b border-[#E5E0D8] bg-[#FFFFFF] py-16 lg:py-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-[#9A6B2F]">Sofa Slot Booking &amp; Direct Pay</p>
          <h2 className="mt-2 font-serif text-3xl font-medium tracking-tight text-[#1C1A17] sm:text-4xl">
            Pick your sofa treatment, lock a slot, and pay your technician directly.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#5C564E]">
            Combine sofa shampooing, cushion sanitization, and on-site spring or foam repairs in one
            visit. Choose “Pay Directly to Specialist” to book with ₹0 upfront and pay via Cash or
            UPI after inspecting your seating.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="mt-12 grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start"
        >
          {/* Left 7 Columns: Interactive 4-Step Configurator */}
          <div className="space-y-12 lg:col-span-7">
            {/* Step 01: Services & Property Tier */}
            <div className="border-t border-[#E5E0D8] pt-8">
              <div className="flex items-baseline justify-between gap-4">
                <h3 className="font-serif text-2xl font-medium text-[#1C1A17]">
                  <span className="mr-2 font-mono text-sm text-[#9A6B2F]">01.</span>
                  Select Sofa, Cushion &amp; Repair Services
                </h3>
                <span className="text-xs text-[#5C564E] tabular-nums">
                  {selectedServices.length} selected
                </span>
              </div>

              {/* Service Selector Grid */}
              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {SERVICES_CATALOG.map((service) => {
                  const isChecked = selectedServiceIds.includes(service.id);
                  const scaledPrice =
                    Math.round((service.basePrice * activeTier.multiplier) / 10) * 10;

                  return (
                    <button
                      key={service.id}
                      type="button"
                      onClick={() => onToggleService(service.id)}
                      aria-pressed={isChecked}
                      className={`flex items-start justify-between gap-3 border p-4 text-left transition-colors duration-150 ${
                        isChecked
                          ? 'border-[#9A6B2F] bg-[#F8F7F4]'
                          : 'border-[#E5E0D8] bg-[#FFFFFF] hover:border-[#1C1A17]/40'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#1C1A17]">{service.name}</p>
                        <p className="mt-0.5 text-xs text-[#5C564E]">
                          {service.durationLabel} <span aria-hidden="true">·</span> {service.crewSize}
                        </p>
                        <p className="mt-2 font-mono text-xs font-medium text-[#9A6B2F] tabular-nums">
                          {formatINR(scaledPrice)}
                        </p>
                      </div>

                      <span
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-xs border transition-colors ${
                          isChecked
                            ? 'border-[#9A6B2F] bg-[#9A6B2F] text-white'
                            : 'border-[#C9C2B6] bg-white'
                        }`}
                      >
                        {isChecked && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Sofa Seating Size Selector */}
              <div className="mt-7">
                <p className="text-xs font-semibold text-[#1C1A17]">Sofa / Seating Set Size</p>
                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {PROPERTY_TIERS.map((tier) => {
                    const active = propertyTierId === tier.id;
                    return (
                      <button
                        key={tier.id}
                        type="button"
                        onClick={() => setPropertyTierId(tier.id)}
                        aria-pressed={active}
                        className={`border px-3.5 py-3 text-left transition-colors duration-150 ${
                          active
                            ? 'border-[#1C1A17] bg-[#1C1A17] text-[#F8F7F4]'
                            : 'border-[#E5E0D8] bg-[#FFFFFF] text-[#1C1A17] hover:border-[#1C1A17]/50'
                        }`}
                      >
                        <span className="block text-xs font-semibold whitespace-nowrap">
                          {tier.label}
                        </span>
                        <span
                          className={`mt-1 block text-[11px] ${
                            active ? 'text-[#D6D0C6]' : 'text-[#5C564E]'
                          }`}
                        >
                          {tier.areaHint}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Optional Cushion & Fabric Add-Ons */}
              <div className="mt-7">
                <p className="text-xs font-semibold text-[#1C1A17]">
                  Optional Cushion &amp; Protection Add-Ons
                </p>
                <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {SERVICE_ADDONS.map((addon) => {
                    const checked = selectedAddOnIds.includes(addon.id);
                    return (
                      <button
                        key={addon.id}
                        type="button"
                        onClick={() => toggleAddOn(addon.id)}
                        aria-pressed={checked}
                        className={`flex items-start justify-between gap-3 border px-4 py-3 text-left transition-colors duration-150 ${
                          checked
                            ? 'border-[#9A6B2F] bg-[#F8F7F4]'
                            : 'border-[#E5E0D8] bg-[#FFFFFF] hover:border-[#1C1A17]/40'
                        }`}
                      >
                        <div>
                          <p className="text-xs font-semibold text-[#1C1A17]">{addon.name}</p>
                          <p className="mt-0.5 text-[11px] text-[#5C564E]">{addon.description}</p>
                        </div>
                        <span className="font-mono text-xs font-medium text-[#1C1A17] whitespace-nowrap shrink-0 tabular-nums">
                          +{formatINR(addon.price)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Step 02: Date & Time Slot Reservation */}
            <div className="border-t border-[#E5E0D8] pt-8">
              <div className="flex items-center justify-between gap-4">
                <h3 className="font-serif text-2xl font-medium text-[#1C1A17]">
                  <span className="mr-2 font-mono text-sm text-[#9A6B2F]">02.</span>
                  Reserve Date &amp; Arrival Slot
                </h3>
                <span className="inline-flex items-center gap-1.5 text-xs text-[#5C564E]">
                  <Calendar className="h-3.5 w-3.5 text-[#9A6B2F]" aria-hidden="true" />
                  <span>{activeDateObj.fullLabel}</span>
                </span>
              </div>

              {/* Date Strip */}
              <div className="mt-5 grid grid-cols-5 gap-2 sm:grid-cols-5 md:grid-cols-10">
                {upcomingDates.map((d) => {
                  const active = d.iso === selectedDateIso;
                  return (
                    <button
                      key={d.iso}
                      type="button"
                      onClick={() => setSelectedDateIso(d.iso)}
                      aria-pressed={active}
                      className={`flex flex-col items-center justify-center border py-2.5 px-1.5 transition-colors duration-150 ${
                        active
                          ? 'border-[#9A6B2F] bg-[#9A6B2F] text-white'
                          : 'border-[#E5E0D8] bg-[#FFFFFF] text-[#1C1A17] hover:border-[#1C1A17]'
                      }`}
                    >
                      <span
                        className={`text-[10px] font-medium ${
                          active ? 'text-[#F8F7F4]' : 'text-[#5C564E]'
                        }`}
                      >
                        {d.weekday}
                      </span>
                      <span className="mt-0.5 font-mono text-base font-medium tabular-nums">
                        {d.dayNum}
                      </span>
                      <span
                        className={`text-[10px] ${
                          active ? 'text-[#F8F7F4]' : 'text-[#5C564E]'
                        }`}
                      >
                        {d.monthShort}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Time Slots */}
              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
                {TIME_SLOTS.map((slot) => {
                  const remaining = getRemainingForSlot(
                    selectedDateIso,
                    slot.id,
                    slot.baseCapacity
                  );
                  const isFull = remaining === 0;
                  const isSelected = selectedSlotId === slot.id && !isFull;

                  return (
                    <button
                      key={slot.id}
                      type="button"
                      disabled={isFull}
                      onClick={() => setSelectedSlotId(slot.id)}
                      aria-pressed={isSelected}
                      className={`flex flex-col items-start border p-4 text-left transition-colors duration-150 ${
                        isFull
                          ? 'cursor-not-allowed border-[#E5E0D8] bg-[#F1EFEA] text-[#9A948A]'
                          : isSelected
                          ? 'border-[#1C1A17] bg-[#1C1A17] text-[#F8F7F4]'
                          : 'border-[#E5E0D8] bg-[#FFFFFF] text-[#1C1A17] hover:border-[#9A6B2F]'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-mono text-sm font-medium tabular-nums">
                          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{slot.timeLabel}</span>
                        </span>
                        <span
                          className={`text-[11px] tabular-nums ${
                            isFull
                              ? 'text-[#8C8479]'
                              : isSelected
                              ? 'text-[#C69C63]'
                              : 'text-[#5C564E]'
                          }`}
                        >
                          {isFull
                            ? 'Booked out'
                            : `${remaining} ${remaining === 1 ? 'crew' : 'crews'} open`}
                        </span>
                      </div>
                      <span
                        className={`mt-1 text-[11px] ${
                          isSelected ? 'text-[#D6D0C6]' : 'text-[#5C564E]'
                        }`}
                      >
                        {slot.windowLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 03: Choose Your Assigned Specialist ("Your Cleaning Pro") */}
            <div className="border-t border-[#E5E0D8] pt-8">
              <div className="flex items-center justify-between gap-4">
                <h3 className="font-serif text-2xl font-medium text-[#1C1A17]">
                  <span className="mr-2 font-mono text-sm text-[#9A6B2F]">03.</span>
                  Choose Your Sofa &amp; Repair Specialist
                </h3>
                <span className="inline-flex items-center gap-1.5 text-xs text-[#5C564E]">
                  <UserCheck className="h-3.5 w-3.5 text-[#9A6B2F]" aria-hidden="true" />
                  <span>Direct pay verified</span>
                </span>
              </div>
              <p className="mt-1.5 text-xs text-[#5C564E]">
                Know exactly who enters your home and which verified Amardeep specialist receives
                your direct payment.
              </p>

              <div className="mt-5 space-y-3">
                <button
                  type="button"
                  onClick={() => setSpecialistSelection('auto')}
                  aria-pressed={specialistSelection === 'auto'}
                  className={`flex w-full items-center justify-between border px-4 py-3.5 text-left transition-colors ${
                    specialistSelection === 'auto'
                      ? 'border-[#9A6B2F] bg-[#F8F7F4]'
                      : 'border-[#E5E0D8] bg-[#FFFFFF] hover:border-[#1C1A17]/40'
                  }`}
                >
                  <div>
                    <p className="text-sm font-semibold text-[#1C1A17]">
                      Auto-Assign Best Matched Lead Specialist
                    </p>
                    <p className="mt-0.5 text-xs text-[#5C564E]">
                      Currently matches{' '}
                      <span className="font-medium text-[#1C1A17]">
                        {assignedSpecialist.name}
                      </span>{' '}
                      ({assignedSpecialist.specialty})
                    </p>
                  </div>
                  <span className="text-xs font-medium text-[#9A6B2F] whitespace-nowrap shrink-0">
                    {specialistSelection === 'auto' ? 'Selected' : 'Choose'}
                  </span>
                </button>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {CLEANING_SPECIALISTS.map((pro) => {
                    const isPicked = specialistSelection === pro.id;
                    return (
                      <button
                        key={pro.id}
                        type="button"
                        onClick={() => setSpecialistSelection(pro.id)}
                        aria-pressed={isPicked}
                        className={`flex items-start gap-3.5 border p-4 text-left transition-colors duration-150 ${
                          isPicked
                            ? 'border-[#9A6B2F] bg-[#F8F7F4]'
                            : 'border-[#E5E0D8] bg-[#FFFFFF] hover:border-[#1C1A17]/40'
                        }`}
                      >
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center bg-[#1C1A17] font-serif text-base font-medium text-[#C69C63]">
                          {pro.initials}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline justify-between gap-2">
                            <p className="text-sm font-semibold text-[#1C1A17] truncate">
                              {pro.name}
                            </p>
                            <span className="font-mono text-xs text-[#9A6B2F] tabular-nums shrink-0">
                              {pro.rating}/5
                            </span>
                          </div>
                          <p className="text-xs text-[#5C564E]">{pro.role}</p>
                          <p className="mt-1.5 text-[11px] text-[#5C564E] tabular-nums">
                            {pro.experienceYears} yrs <span aria-hidden="true">·</span>{' '}
                            {pro.completedJobs} homes <span aria-hidden="true">·</span>{' '}
                            <span className="font-mono">{pro.employeeCode}</span>
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Step 04: Customer Address & Payment Mode */}
            <div className="border-t border-[#E5E0D8] pt-8">
              <h3 className="font-serif text-2xl font-medium text-[#1C1A17]">
                <span className="mr-2 font-mono text-sm text-[#9A6B2F]">04.</span>
                Service Address &amp; Payment Preference
              </h3>

              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="booking-name"
                    className="block text-xs font-medium text-[#1C1A17]"
                  >
                    Full Name
                  </label>
                  <input
                    id="booking-name"
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Rohan Patel"
                    className="mt-1.5 w-full border border-[#D8D2C8] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#1C1A17] placeholder:text-[#9A948A] focus:border-[#9A6B2F]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="booking-phone"
                    className="block text-xs font-medium text-[#1C1A17]"
                  >
                    Mobile Number (WhatsApp / SMS Updates)
                  </label>
                  <input
                    id="booking-phone"
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="10-digit mobile number"
                    className="mt-1.5 w-full border border-[#D8D2C8] bg-[#FFFFFF] px-3.5 py-2.5 font-mono text-sm text-[#1C1A17] placeholder:font-sans placeholder:text-[#9A948A] focus:border-[#9A6B2F]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="booking-address"
                    className="block text-xs font-medium text-[#1C1A17]"
                  >
                    Flat / Bungalow / Studio Address
                  </label>
                  <input
                    id="booking-address"
                    type="text"
                    required
                    value={addressLine}
                    onChange={(e) => setAddressLine(e.target.value)}
                    placeholder="e.g. A-804, Rajhans Residency, Canal Road, Vesu"
                    className="mt-1.5 w-full border border-[#D8D2C8] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#1C1A17] placeholder:text-[#9A948A] focus:border-[#9A6B2F]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="booking-city"
                    className="block text-xs font-medium text-[#1C1A17]"
                  >
                    City &amp; Pincode
                  </label>
                  <input
                    id="booking-city"
                    type="text"
                    value={cityPincode}
                    onChange={(e) => setCityPincode(e.target.value)}
                    placeholder="Surat — 395007"
                    className="mt-1.5 w-full border border-[#D8D2C8] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#1C1A17] placeholder:text-[#9A948A] focus:border-[#9A6B2F]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="booking-notes"
                    className="block text-xs font-medium text-[#1C1A17]"
                  >
                    Fabric &amp; Repair Notes (Optional)
                  </label>
                  <input
                    id="booking-notes"
                    type="text"
                    value={surfaceNotes}
                    onChange={(e) => setSurfaceNotes(e.target.value)}
                    placeholder="e.g. Cream boucle L-sofa, coffee stain, sagging left seat foam"
                    className="mt-1.5 w-full border border-[#D8D2C8] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#1C1A17] placeholder:text-[#9A948A] focus:border-[#9A6B2F]"
                  />
                </div>
              </div>

              {/* Payment Mode Toggle: Pay Directly to Specialist vs Online */}
              <div className="mt-8">
                <p className="text-xs font-semibold text-[#1C1A17]">Payment Method</p>
                <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('pay-to-pro')}
                    aria-pressed={paymentMethod === 'pay-to-pro'}
                    className={`border p-5 text-left transition-colors duration-150 ${
                      paymentMethod === 'pay-to-pro'
                        ? 'border-[#9A6B2F] bg-[#F8F7F4]'
                        : 'border-[#E5E0D8] bg-[#FFFFFF] hover:border-[#1C1A17]/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#1C1A17]">
                        <Wallet className="h-4 w-4 text-[#9A6B2F]" aria-hidden="true" />
                        <span>Pay Directly to Specialist</span>
                      </span>
                      <span className="font-mono text-xs text-[#9A6B2F]">₹0 Now</span>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-[#5C564E]">
                      Pay <strong className="font-medium text-[#1C1A17]">{assignedSpecialist.name}</strong>{' '}
                      directly via Cash or UPI QR after inspecting every room. You can also complete
                      direct UPI settlement inside My Bookings.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod('pay-online')}
                    aria-pressed={paymentMethod === 'pay-online'}
                    className={`border p-5 text-left transition-colors duration-150 ${
                      paymentMethod === 'pay-online'
                        ? 'border-[#9A6B2F] bg-[#F8F7F4]'
                        : 'border-[#E5E0D8] bg-[#FFFFFF] hover:border-[#1C1A17]/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#1C1A17]">
                        <ShieldCheck className="h-4 w-4 text-[#9A6B2F]" aria-hidden="true" />
                        <span>Pay Online Now (UPI)</span>
                      </span>
                      <span className="font-mono text-xs text-[#5C564E]">Instant Receipt</span>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-[#5C564E]">
                      Pre-pay digitally via UPI now for contactless handover and an immediate paid
                      digital invoice.
                    </p>
                  </button>
                </div>

                {paymentMethod === 'pay-online' && (
                  <div className="mt-4 border border-[#E5E0D8] bg-[#F8F7F4] p-4">
                    <label
                      htmlFor="online-upi-input"
                      className="block text-xs font-medium text-[#1C1A17]"
                    >
                      Your UPI ID for Instant Verification
                    </label>
                    <input
                      id="online-upi-input"
                      type="text"
                      value={onlineUpiId}
                      onChange={(e) => setOnlineUpiId(e.target.value)}
                      placeholder="e.g. rohan.patel@okhdfcbank"
                      className="mt-1.5 w-full border border-[#D8D2C8] bg-[#FFFFFF] px-3.5 py-2.5 font-mono text-sm text-[#1C1A17] placeholder:font-sans placeholder:text-[#9A948A] focus:border-[#9A6B2F]"
                    />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right 5 Columns: Sticky Contiguous Architectural Booking Summary */}
          <aside className="lg:sticky lg:top-24 lg:col-span-5">
            <div className="bg-[#1C1A17] p-6 text-[#F8F7F4] sm:p-8">
              <div className="flex items-baseline justify-between gap-4 border-b border-[#2E2A25] pb-5">
                <div>
                  <p className="text-xs text-[#C69C63]">Slot Summary</p>
                  <h3 className="mt-1 font-serif text-2xl font-medium text-[#F8F7F4]">
                    Amardeep Dispatch Sheet
                  </h3>
                </div>
                <span className="font-mono text-xs text-[#A8A095]">GST Included</span>
              </div>

              {/* Selected Services List */}
              <div className="mt-6 space-y-3 border-b border-[#2E2A25] pb-6">
                {selectedServices.length === 0 ? (
                  <p className="text-xs text-[#A8A095]">
                    Select one or more services on the left to compute your tariff.
                  </p>
                ) : (
                  selectedServices.map((s) => {
                    const price = Math.round((s.basePrice * activeTier.multiplier) / 10) * 10;
                    return (
                      <div key={s.id} className="flex items-baseline justify-between gap-4 text-sm">
                        <div>
                          <p className="font-medium text-[#F8F7F4]">{s.name}</p>
                          <p className="text-xs text-[#A8A095]">{activeTier.label}</p>
                        </div>
                        <span className="font-mono text-sm text-[#F8F7F4] tabular-nums shrink-0">
                          {formatINR(price)}
                        </span>
                      </div>
                    );
                  })
                )}

                {selectedAddOns.map((addon) => (
                  <div
                    key={addon.id}
                    className="flex items-baseline justify-between gap-4 text-xs text-[#D6D0C6]"
                  >
                    <span>+ {addon.name}</span>
                    <span className="font-mono tabular-nums shrink-0">
                      {formatINR(addon.price)}
                    </span>
                  </div>
                ))}
              </div>

              {/* Slot & Specialist Details */}
              <dl className="mt-6 space-y-3 border-b border-[#2E2A25] pb-6 text-xs">
                <div className="flex justify-between gap-4">
                  <dt className="text-[#A8A095]">Scheduled Date</dt>
                  <dd className="font-medium text-[#F8F7F4] text-right">
                    {activeDateObj.fullLabel}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[#A8A095]">Arrival Window</dt>
                  <dd className="font-mono text-[#F8F7F4] text-right tabular-nums">
                    {activeSlotObj.windowLabel}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[#A8A095]">Assigned Specialist</dt>
                  <dd className="text-right">
                    <span className="block font-medium text-[#F8F7F4]">
                      {assignedSpecialist.name}
                    </span>
                    <span className="font-mono text-[11px] text-[#C69C63]">
                      {assignedSpecialist.employeeCode} · {assignedSpecialist.upiId}
                    </span>
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[#A8A095]">Payment Mode</dt>
                  <dd className="font-medium text-[#F8F7F4] text-right">
                    {paymentMethod === 'pay-to-pro'
                      ? 'Pay Specialist on Completion'
                      : 'Online UPI Pre-Payment'}
                  </dd>
                </div>
              </dl>

              {/* Totals */}
              <div className="mt-6 space-y-2">
                <div className="flex items-baseline justify-between text-sm">
                  <span className="text-[#D6D0C6]">Total Service Tariff</span>
                  <span className="font-mono text-2xl font-medium text-[#F8F7F4] tabular-nums">
                    {formatINR(grandTotal)}
                  </span>
                </div>

                <div className="flex items-baseline justify-between text-xs text-[#C69C63]">
                  <span>
                    {paymentMethod === 'pay-to-pro'
                      ? 'Due Today to Lock Slot'
                      : 'Payable Now via UPI'}
                  </span>
                  <span className="font-mono text-sm font-medium tabular-nums">
                    {paymentMethod === 'pay-to-pro' ? '₹0' : formatINR(grandTotal)}
                  </span>
                </div>

                {paymentMethod === 'pay-to-pro' && (
                  <p className="pt-1 text-[11px] leading-relaxed text-[#A8A095]">
                    Pay {formatINR(grandTotal)} directly to {assignedSpecialist.name} (Cash or UPI)
                    only after inspecting the completed job.
                  </p>
                )}
              </div>

              {formError && (
                <div
                  role="alert"
                  className="mt-5 border border-[#C69C63]/60 bg-[#2B2722] px-4 py-3 text-xs text-[#F3D7AD]"
                >
                  {formError}
                </div>
              )}

              <button
                type="submit"
                className="mt-6 w-full rounded-sm bg-[#9A6B2F] px-6 py-4 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#B07C3A]"
              >
                {paymentMethod === 'pay-to-pro'
                  ? 'Confirm Slot — Pay Specialist Later'
                  : `Pay ${formatINR(grandTotal)} & Confirm Slot`}
              </button>

              <p className="mt-4 text-center text-[11px] text-[#8C8479]">
                Free rescheduling up to 2 hours before arrival · No cancellation fee
              </p>
            </div>
          </aside>
        </form>
      </div>
    </section>
  );
}
