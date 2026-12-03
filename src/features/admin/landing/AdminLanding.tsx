/**
 * AdminLandingPage.tsx — features/landing
 *
 * Root component for the landing page editor.
 * Composes the two sections (Quote + Why Cards) using their
 * dedicated hooks. No business logic or API calls live here.
 *
 * Tree:
 *   AdminLandingPage
 *   ├── AdminHeader        (shared)
 *   ├── QuoteSection       ← driven by useQuote
 *   ├── WhyCardsSection    ← driven by useWhyCards
 *   └── AdminToast         (shared)
 */

import React from 'react';
import { motion } from 'framer-motion';


import { useToast } from '../dashboard/hooks/useToast';

import { useQuote }     from './hooks/useQuote';
import { useWhyCards }  from './hooks/useWhyCards';
import QuoteSection     from './components/QuoteSection';
import WhyCardsSection  from './components/WhyCardsSection';

import shared from '../shared/admin.module.css';
import AdminHeader from '../dashboard/components/AdminHeader';
import AdminToast from '../dashboard/components/AdminToast';

// Framer Motion animation preset — shared by both section cards
const sectionAnim = (delay: number) => ({
  initial:    { opacity: 0, y: 14 },
  animate:    { opacity: 1, y: 0  },
  transition: { delay, duration: 0.4, ease: [0.22, 1, 0.36, 1] as const },
});

const AdminLandingPage: React.FC = () => {
  const { toast, } = useToast();

  const quote    = useQuote();
  const whyCards = useWhyCards();

  return (
    <div className={shared.root}>

      <AdminHeader
        title="🖋 محتوى الصفحة الرئيسية"
        subtitle='تعديل الاقتباس وبطاقات "لماذا هذه المساحة؟"'
      />

      {/* Quote section — slight entrance delay */}
      <motion.div {...sectionAnim(0.05)}>
        <QuoteSection
          quoteText={quote.quoteText}
          quoteAuthor={quote.quoteAuthor}
          updatedAt={quote.quote?.updated_at}
          loading={quote.loading}
          saving={quote.saving}
          isDirty={quote.isDirty}
          onTextChange={quote.setQuoteText}
          onAuthorChange={quote.setQuoteAuthor}
          onSave={quote.save}
        />
      </motion.div>

      {/* Why cards section — slightly later entrance */}
      <motion.div {...sectionAnim(0.12)}>
        <WhyCardsSection
          cards={whyCards.cards}
          loading={whyCards.loading}
          deletingId={whyCards.deletingId}
          confirmId={whyCards.confirmId}
          showForm={whyCards.showForm}
          editCard={whyCards.editCard}
          formIcon={whyCards.formIcon}
          formTitle={whyCards.formTitle}
          formDesc={whyCards.formDesc}
          formOrder={whyCards.formOrder}
          formSaving={whyCards.formSaving}
          onSetConfirmId={whyCards.setConfirmId}
          onOpenAdd={whyCards.openAdd}
          onOpenEdit={whyCards.openEdit}
          onCloseForm={whyCards.closeForm}
          onDeleteCard={whyCards.deleteCard}
          onSaveCard={whyCards.saveCard}
          onFormIconChange={whyCards.setFormIcon}
          onFormTitleChange={whyCards.setFormTitle}
          onFormDescChange={whyCards.setFormDesc}
          onFormOrderChange={whyCards.setFormOrder}
        />
      </motion.div>

      <AdminToast toast={toast} />
    </div>
  );
};

export default AdminLandingPage;