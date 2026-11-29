import { BUSINESS } from '../config/business';
import { fadeUp, motion, Stagger, tap } from '../components/motion';

/**
 * Basic privacy notice for the booking form (India DPDP Act 2023).
 * TODO(client): have this reviewed and completed by the business / a legal advisor.
 */
export function PrivacyPage() {
  const contact = [BUSINESS.phone, BUSINESS.email].filter(Boolean).join(' · ');
  return (
    <div className="min-h-screen bg-[#F8F7F4] text-[#1C1A17]">
      <main className="mx-auto max-w-2xl px-5 py-14 sm:px-8">
        <motion.a href="/" {...tap({ color: "#7D5422" })} className="inline-block text-xs font-medium text-[#9A6B2F] underline underline-offset-4">
          ← Back to booking
        </motion.a>
        <h1 className="mt-6 font-serif text-4xl font-medium">Privacy Notice</h1>
        <p className="mt-2 text-xs text-[#5C564E]">{BUSINESS.name}</p>

        <Stagger immediate stagger={0.08} delay={0.1} className="mt-8 space-y-6 text-sm leading-relaxed text-[#5C564E]">
          <motion.section variants={fadeUp}>
            <h2 className="font-serif text-2xl font-medium text-[#1C1A17]">What we collect</h2>
            <p className="mt-2">
              When you book a visit we collect your name, mobile number, service address, pincode,
              any notes you add about your furniture, the services you choose and, if you record a
              payment, the UPI reference number.
            </p>
          </motion.section>
          <motion.section variants={fadeUp}>
            <h2 className="font-serif text-2xl font-medium text-[#1C1A17]">Why we use it</h2>
            <p className="mt-2">
              Only to schedule and carry out your visit, contact you about it (call, SMS or
              WhatsApp), confirm your payment and keep basic records. We do not sell your details or
              use them for unrelated marketing.
            </p>
          </motion.section>
          <motion.section variants={fadeUp}>
            <h2 className="font-serif text-2xl font-medium text-[#1C1A17]">Who can see it</h2>
            <p className="mt-2">
              Our booking staff and the specialist assigned to your visit. Your browser also keeps a
              private reference to your bookings on this device so you can manage them.
            </p>
          </motion.section>
          <motion.section variants={fadeUp}>
            <h2 className="font-serif text-2xl font-medium text-[#1C1A17]">Your choices</h2>
            <p className="mt-2">
              You can ask us to correct or delete your details at any time
              {contact ? (
                <>
                  {' '}
                  by contacting us at <span className="font-mono text-[#1C1A17]">{contact}</span>
                </>
              ) : null}
              .
            </p>
          </motion.section>
        </Stagger>
      </main>
    </div>
  );
}
