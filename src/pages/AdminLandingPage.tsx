import React, { useCallback, useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@clerk/clerk-react";
import { apiFetch } from "../lib/api";

/* ─── Types ─── */
type Quote = { id: number; quote_text: string; author: string; updated_at: string };
type WhyCard = { id: string; icon: string; title: string; description: string; sort_order: number };

/* ══════════════════════════════════════════════════════════════
   PAGE
══════════════════════════════════════════════════════════════ */
const AdminLandingPage: React.FC = () => {
  const { getToken } = useAuth();

  /* ── Quote state ── */
  const [quote,        setQuote]        = useState<Quote | null>(null);
  const [quoteText,    setQuoteText]    = useState("");
  const [quoteAuthor,  setQuoteAuthor]  = useState("");
  const [quoteSaving,  setQuoteSaving]  = useState(false);
  const [quoteDirty,   setQuoteDirty]   = useState(false);

  /* ── Why cards state ── */
  const [cards,        setCards]        = useState<WhyCard[]>([]);
  const [deletingId,   setDeletingId]   = useState<string | null>(null);
  const [confirmId,    setConfirmId]    = useState<string | null>(null);

  /* ── Form (shared add/edit) ── */
  const [showForm,    setShowForm]    = useState(false);
  const [editCard,    setEditCard]    = useState<WhyCard | null>(null);
  const [formIcon,    setFormIcon]    = useState("");
  const [formTitle,   setFormTitle]   = useState("");
  const [formDesc,    setFormDesc]    = useState("");
  const [formOrder,   setFormOrder]   = useState("0");
  const [formSaving,  setFormSaving]  = useState(false);

  /* ── Loading ── */
  const [loadingQuote, setLoadingQuote] = useState(true);
  const [loadingCards, setLoadingCards] = useState(true);

  /* ── Toast ── */
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const showToast = (msg: string, ok: boolean) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3200);
  };

  /* ══ Loaders ══ */
  const loadQuote = useCallback(async () => {
    setLoadingQuote(true);
    try {
      const res = await apiFetch<{ quote: Quote }>("/landing/quote");
      setQuote(res.quote);
      setQuoteText(res.quote.quote_text);
      setQuoteAuthor(res.quote.author);
    } catch { showToast("فشل تحميل الاقتباس", false); }
    finally { setLoadingQuote(false); }
  }, []);

  const loadCards = useCallback(async () => {
    setLoadingCards(true);
    try {
      const res = await apiFetch<{ items: WhyCard[] }>("/landing/why");
      setCards(res.items ?? []);
    } catch { showToast("فشل تحميل البطاقات", false); }
    finally { setLoadingCards(false); }
  }, []);

  useEffect(() => { loadQuote(); loadCards(); }, [loadQuote, loadCards]);

  /* ══ Quote save ══ */
  const saveQuote = async () => {
    if (!quoteText.trim()) { showToast("الاقتباس لا يمكن أن يكون فارغاً", false); return; }
    setQuoteSaving(true);
    try {
      const token = await getToken().catch(() => null);
      const res = await apiFetch<{ quote: Quote }>("/landing/quote", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ quote_text: quoteText, author: quoteAuthor }),
      });
      setQuote(res.quote);
      setQuoteDirty(false);
      showToast("تم حفظ الاقتباس ✓", true);
    } catch { showToast("فشل الحفظ", false); }
    finally { setQuoteSaving(false); }
  };

  /* ══ Card form helpers ══ */
  const openAdd = () => {
    setEditCard(null);
    setFormIcon(""); setFormTitle(""); setFormDesc(""); setFormOrder(String(cards.length + 1));
    setShowForm(true);
  };
  const openEdit = (c: WhyCard) => {
    setEditCard(c);
    setFormIcon(c.icon); setFormTitle(c.title); setFormDesc(c.description); setFormOrder(String(c.sort_order));
    setShowForm(true);
  };
  const closeForm = () => { setShowForm(false); setEditCard(null); };

  const saveCard = async () => {
    if (!formIcon.trim() || !formTitle.trim() || !formDesc.trim()) {
      showToast("يرجى ملء جميع الحقول", false); return;
    }
    setFormSaving(true);
    try {
      const token = await getToken().catch(() => null);
      const headers = {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      };
      const body = JSON.stringify({
        icon: formIcon.trim(), title: formTitle.trim(),
        description: formDesc.trim(), sort_order: Number(formOrder) || 0,
      });

      if (editCard) {
        const res = await apiFetch<{ item: WhyCard }>(`/landing/why/${editCard.id}`, {
          method: "PATCH", headers, body,
        });
        setCards(prev => prev.map(c => c.id === editCard.id ? res.item : c)
          .sort((a, b) => a.sort_order - b.sort_order));
        showToast("تم التعديل بنجاح ✓", true);
      } else {
        const res = await apiFetch<{ item: WhyCard }>("/landing/why", {
          method: "POST", headers, body,
        });
        setCards(prev => [...prev, res.item].sort((a, b) => a.sort_order - b.sort_order));
        showToast("تمت الإضافة بنجاح ✓", true);
      }
      closeForm();
    } catch { showToast("فشل الحفظ، حاولي مجدداً", false); }
    finally { setFormSaving(false); }
  };

  const deleteCard = async (id: string) => {
    setDeletingId(id);
    try {
      const token = await getToken().catch(() => null);
      await apiFetch(`/landing/why/${id}`, {
        method: "DELETE",
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      setCards(prev => prev.filter(c => c.id !== id));
      showToast("تم الحذف ✓", true);
    } catch { showToast("فشل الحذف", false); }
    finally { setDeletingId(null); setConfirmId(null); }
  };

  /* ══ RENDER ══ */
  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Noto+Naskh+Arabic:wght@400;600;700&display=swap');

        .alp-root{direction:rtl;font-family:'Noto Naskh Arabic',serif;min-height:100dvh;background:#FFF7F2;padding:clamp(18px,4vw,40px) clamp(14px,3vw,24px);padding-top:clamp(80px,12vw,96px);padding-bottom:max(env(safe-area-inset-bottom,0px),100px);max-width:860px;margin:0 auto;box-sizing:border-box}
        @media(max-width:860px){.alp-root{padding-top:40px}}

        /* header */
        .alp-header-card{background:rgba(255,255,255,0.92);border:1px solid rgba(138,96,73,0.11);border-radius:22px;overflow:hidden;box-shadow:0 2px 16px rgba(138,96,73,0.07);margin-bottom:22px}
        .alp-header-cover{height:54px;background:linear-gradient(135deg,#7e5646 0%,#B89088 55%,#FFF7F2 100%);position:relative}
        .alp-header-cover::before{content:'';position:absolute;inset:0;opacity:0.08;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='16' viewBox='0 0 20 16'%3E%3Cpath d='M10 8 C8 4 2 0 1 3 C0 6 6 8 10 8 C14 8 20 6 19 3 C18 0 12 4 10 8Z' fill='white' opacity='0.9'/%3E%3C/svg%3E");background-size:28px 28px}
        .alp-header-body{padding:16px 22px 20px;display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap}
        .alp-eyebrow{font-size:9px;font-weight:700;letter-spacing:0.15em;text-transform:uppercase;color:#B89088}
        .alp-title{font-family:'Amiri',serif;font-size:clamp(1.4rem,5vw,2rem);font-weight:700;color:#664f40;line-height:1.1}
        .alp-subtitle{font-size:0.82rem;color:#7e5646;margin-top:2px}
        .alp-back{display:inline-flex;align-items:center;gap:7px;padding:11px 20px;border-radius:13px;background:rgba(255,247,242,0.9);color:#7e5646;border:1.5px solid rgba(138,96,73,0.15);font-size:0.85rem;font-weight:700;cursor:pointer;font-family:'Noto Naskh Arabic',serif;transition:all 0.2s;white-space:nowrap;flex-shrink:0}
        .alp-back:hover{background:rgba(138,96,73,0.07);border-color:rgba(138,96,73,0.28)}

        /* section card */
        .alp-section{background:rgba(255,255,255,0.92);border:1px solid rgba(138,96,73,0.08);border-radius:20px;padding:22px 24px;margin-bottom:18px;box-shadow:0 2px 12px rgba(138,96,73,0.05)}
        .alp-section-title{font-family:'Amiri',serif;font-size:1.05rem;font-weight:700;color:#664f40;margin-bottom:6px;display:flex;align-items:center;gap:8px}
        .alp-section-sub{font-size:0.78rem;color:#B89088;margin-bottom:18px}
        .alp-label{font-size:9px;font-weight:700;letter-spacing:0.18em;text-transform:uppercase;color:#B89088;margin-bottom:8px;display:block}

        /* inputs */
        .alp-textarea{width:100%;padding:14px 16px;border-radius:13px;border:1.5px solid rgba(138,96,73,0.12);background:rgba(255,247,242,0.5);font-family:'Amiri',serif;font-size:1.05rem;color:#3D2218;direction:rtl;outline:none;resize:vertical;min-height:100px;transition:all 0.2s;box-sizing:border-box;line-height:1.8}
        .alp-textarea:focus{border-color:rgba(140,106,93,0.45);background:white;box-shadow:0 0 0 3px rgba(138,96,73,0.07)}
        .alp-textarea::placeholder{color:#C4A898}
        .alp-input{width:100%;padding:12px 16px;border-radius:13px;border:1.5px solid rgba(138,96,73,0.12);background:rgba(255,247,242,0.5);font-family:'Noto Naskh Arabic',serif;font-size:0.88rem;color:#3D2218;direction:rtl;outline:none;transition:all 0.2s;box-sizing:border-box;-webkit-appearance:none}
        .alp-input:focus{border-color:rgba(140,106,93,0.45);background:white;box-shadow:0 0 0 3px rgba(138,96,73,0.07)}
        .alp-input::placeholder{color:#C4A898}
        .alp-char{font-size:0.68rem;color:#C4A898;text-align:left;margin-top:5px}
        .alp-char.warn{color:#F59E0B}

        /* quote preview */
        .alp-quote-preview{position:relative;margin-top:18px;padding:24px 28px;border-radius:18px;background:rgba(255,247,242,0.7);border:1px solid rgba(138,96,73,0.1);text-align:center;overflow:hidden}
        .alp-quote-mark{font-family:'Amiri',serif;font-size:5rem;color:rgba(138,96,73,0.08);line-height:1;position:absolute;top:-10px;right:12px;user-select:none}
        .alp-quote-mark-end{font-family:'Amiri',serif;font-size:5rem;color:rgba(138,96,73,0.08);line-height:1;position:absolute;bottom:-22px;left:12px;user-select:none}
        .alp-quote-text{font-family:'Amiri',serif;font-size:1.1rem;color:#664f40;line-height:1.9;position:relative;z-index:1}
        .alp-quote-author{font-size:0.75rem;color:#B89088;margin-top:14px;letter-spacing:0.12em}
        .alp-quote-divider{width:60px;height:1px;background:rgba(138,96,73,0.2);margin:10px auto 0}

        /* save button */
        .alp-save-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:12px 28px;border-radius:13px;background:linear-gradient(135deg,#7e5646,#B89088);color:white;border:none;font-family:'Noto Naskh Arabic',serif;font-size:0.88rem;font-weight:700;cursor:pointer;box-shadow:0 3px 12px rgba(138,96,73,0.22);transition:all 0.2s;margin-top:16px}
        .alp-save-btn:hover:not(:disabled){box-shadow:0 5px 18px rgba(138,96,73,0.32);transform:translateY(-1px)}
        .alp-save-btn:disabled{opacity:0.5;cursor:not-allowed;transform:none}
        .alp-save-btn.full{width:100%}
        .alp-spinner{width:15px;height:15px;border:2px solid rgba(255,255,255,0.35);border-top-color:white;border-radius:50%;animation:alp-spin 0.7s linear infinite}
        @keyframes alp-spin{to{transform:rotate(360deg)}}

        /* dirty bar */
        .alp-dirty{display:flex;align-items:center;gap:8px;padding:9px 14px;border-radius:11px;background:rgba(245,158,11,0.07);border:1px solid rgba(245,158,11,0.2);font-size:0.75rem;color:#92400E;font-weight:600;margin-bottom:14px}

        /* why card row */
        .alp-why-row{display:flex;align-items:center;gap:14px;padding:14px 16px;border-radius:16px;background:rgba(255,247,242,0.5);border:1px solid rgba(138,96,73,0.08);margin-bottom:10px;transition:border-color 0.2s}
        .alp-why-row:hover{border-color:rgba(138,96,73,0.2)}
        .alp-why-icon-box{width:52px;height:52px;border-radius:14px;background:rgba(138,96,73,0.07);border:1px solid rgba(138,96,73,0.1);display:flex;align-items:center;justify-content:center;font-size:1.5rem;flex-shrink:0}
        .alp-why-info{flex:1;min-width:0}
        .alp-why-title{font-weight:700;font-size:0.9rem;color:#3D2218}
        .alp-why-desc{font-size:0.75rem;color:#B89088;margin-top:3px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
        .alp-why-order{display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:6px;background:rgba(138,96,73,0.07);font-size:0.65rem;font-weight:700;color:#8C6A5D;margin-top:5px}

        /* action buttons */
        .alp-btn-edit{display:inline-flex;align-items:center;gap:5px;padding:7px 13px;border-radius:10px;background:rgba(138,96,73,0.07);color:#7e5646;border:1px solid rgba(138,96,73,0.15);font-size:0.75rem;font-weight:700;font-family:'Noto Naskh Arabic',serif;cursor:pointer;transition:all 0.18s;flex-shrink:0}
        .alp-btn-edit:hover{background:rgba(138,96,73,0.14)}
        .alp-btn-del{display:inline-flex;align-items:center;gap:5px;padding:7px 13px;border-radius:10px;background:rgba(239,68,68,0.07);color:#DC2626;border:1px solid rgba(239,68,68,0.15);font-size:0.75rem;font-weight:700;font-family:'Noto Naskh Arabic',serif;cursor:pointer;transition:all 0.18s;flex-shrink:0}
        .alp-btn-del:hover{background:rgba(239,68,68,0.13)}
        .alp-btn-del:disabled,.alp-btn-edit:disabled{opacity:0.5;cursor:not-allowed}
        .alp-btn-confirm{display:inline-flex;align-items:center;gap:5px;padding:7px 13px;border-radius:10px;background:#DC2626;color:white;border:none;font-size:0.75rem;font-weight:700;font-family:'Noto Naskh Arabic',serif;cursor:pointer;flex-shrink:0}
        .alp-btn-confirm:hover{background:#B91C1C}
        .alp-btn-cancel{display:inline-flex;align-items:center;gap:5px;padding:7px 11px;border-radius:10px;background:rgba(140,106,93,0.08);color:#8C6A5D;border:1px solid rgba(140,106,93,0.15);font-size:0.75rem;font-weight:700;font-family:'Noto Naskh Arabic',serif;cursor:pointer;flex-shrink:0}

        /* add button */
        .alp-add-btn{display:inline-flex;align-items:center;gap:7px;padding:10px 18px;border-radius:13px;background:linear-gradient(135deg,#7e5646,#B89088);color:white;border:none;font-family:'Noto Naskh Arabic',serif;font-size:0.82rem;font-weight:700;cursor:pointer;box-shadow:0 3px 12px rgba(138,96,73,0.22);transition:all 0.2s}
        .alp-add-btn:hover{box-shadow:0 5px 18px rgba(138,96,73,0.32);transform:translateY(-1px)}

        /* why empty */
        .alp-why-empty{padding:32px;text-align:center;color:#C4A898;font-size:0.82rem}

        /* modal */
        .alp-modal-backdrop{position:fixed;inset:0;z-index:100;background:rgba(20,8,4,0.5);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:16px}
        @media(max-width:640px){.alp-modal-backdrop{align-items:flex-end;padding:0}}
        .alp-modal{width:min(520px,calc(100vw - 32px));max-height:calc(100dvh - 40px);overflow-y:auto;background:rgba(255,255,255,0.98);border:1px solid rgba(138,96,73,0.12);border-radius:22px;padding:24px;box-shadow:0 20px 60px rgba(138,96,73,0.18);direction:rtl;box-sizing:border-box}
        @media(max-width:640px){.alp-modal{width:100vw;max-height:92dvh;border-radius:22px 22px 0 0}}
        .alp-modal-header{display:flex;align-items:center;justify-content:space-between;margin-bottom:20px}
        .alp-modal-title{font-family:'Amiri',serif;font-size:1.1rem;font-weight:700;color:#664f40;display:flex;align-items:center;gap:8px}
        .alp-modal-close{width:34px;height:34px;border-radius:10px;border:1px solid rgba(138,96,73,0.14);background:rgba(255,247,242,0.9);color:#7e5646;cursor:pointer;font-size:1.1rem;display:flex;align-items:center;justify-content:center}

        /* skeleton */
        .alp-skel{border-radius:10px;background:linear-gradient(90deg,rgba(138,96,73,0.05) 25%,rgba(138,96,73,0.1) 50%,rgba(138,96,73,0.05) 75%);background-size:200% 100%;animation:alp-shim 1.4s infinite}
        @keyframes alp-shim{to{background-position:-200% 0}}

        /* toast */
        .alp-toast{position:fixed;bottom:28px;left:50%;transform:translateX(-50%);padding:12px 24px;border-radius:100px;font-size:0.875rem;font-weight:700;font-family:'Noto Naskh Arabic',serif;box-shadow:0 8px 32px rgba(0,0,0,0.15);z-index:9999;white-space:nowrap}
        .alp-toast-ok{background:#3D2218;color:white}
        .alp-toast-err{background:#DC2626;color:white}

        @media(max-width:600px){.alp-root{padding:20px 14px 80px}.alp-section{padding:16px}}
      `}</style>

      <div className="alp-root">

        {/* ── Header ── */}
        <div className="alp-header-card">
          <div className="alp-header-cover"/>
          <div className="alp-header-body">
            <div>
              <div className="alp-eyebrow">لوحة الإدارة</div>
              <h1 className="alp-title">🖋 محتوى الصفحة الرئيسية</h1>
              <p className="alp-subtitle">تعديل الاقتباس وبطاقات "لماذا أنا؟"</p>
            </div>
           
          </div>
        </div>

        {/* ══════════════════════════════════
            SECTION 1 — Hero Quote
        ══════════════════════════════════ */}
        <motion.div className="alp-section"
          initial={{opacity:0,y:14}} animate={{opacity:1,y:0}}
          transition={{delay:0.05,duration:0.4,ease:[0.22,1,0.36,1]}}>

          <div className="alp-section-title">
            <span>❝</span> الاقتباس الرئيسي
          </div>
          <p className="alp-section-sub">يظهر في البطاقة الكبيرة أعلى الصفحة الرئيسية</p>

          <AnimatePresence>
            {quoteDirty && (
              <motion.div className="alp-dirty"
                initial={{opacity:0,y:-6}} animate={{opacity:1,y:0}} exit={{opacity:0}}>
                ⚠️ لديكِ تغييرات غير محفوظة
              </motion.div>
            )}
          </AnimatePresence>

          {loadingQuote ? (
            <div style={{display:"flex",flexDirection:"column",gap:10}}>
              <div className="alp-skel" style={{width:"100%",height:100,borderRadius:13}}/>
              <div className="alp-skel" style={{width:"40%",height:44,borderRadius:13}}/>
            </div>
          ) : (
            <>
              <label className="alp-label">نص الاقتباس *</label>
              <textarea className="alp-textarea"
                placeholder="أجمل رحلة هي التي تخوضينها للداخل..."
                value={quoteText} maxLength={500}
                onChange={e => { setQuoteText(e.target.value); setQuoteDirty(true); }}/>
              <div className={`alp-char ${quoteText.length > 420 ? "warn" : ""}`}>
                {quoteText.length} / 500
              </div>

              <div style={{marginTop:14}}>
                <label className="alp-label">التوقيع / المصدر</label>
                <input className="alp-input" placeholder="أنا" value={quoteAuthor}
                  onChange={e => { setQuoteAuthor(e.target.value); setQuoteDirty(true); }}/>
              </div>

              {/* Live preview */}
              <div className="alp-quote-preview">
                <span className="alp-quote-mark">"</span>
                <p className="alp-quote-text">{quoteText || "نص الاقتباس سيظهر هنا..."}</p>
                <div className="alp-quote-divider"/>
                <p className="alp-quote-author">{quoteAuthor || "أنا"}</p>
                <span className="alp-quote-mark-end">"</span>
              </div>

              <div style={{display:"flex",justifyContent:"flex-end"}}>
                <button className="alp-save-btn" onClick={saveQuote}
                  disabled={quoteSaving || !quoteDirty}>
                  {quoteSaving
                    ? <><div className="alp-spinner"/><span>جاري الحفظ...</span></>
                    : <><span>💾</span><span>حفظ الاقتباس</span></>}
                </button>
              </div>

              {quote && (
                <p style={{fontSize:"0.68rem",color:"#D9B8AE",marginTop:10,textAlign:"left"}}>
                  آخر تعديل: {new Date(quote.updated_at).toLocaleString("ar-SA")}
                </p>
              )}
            </>
          )}
        </motion.div>

        {/* ══════════════════════════════════
            SECTION 2 — Why Cards
        ══════════════════════════════════ */}
        <motion.div className="alp-section"
          initial={{opacity:0,y:14}} animate={{opacity:1,y:0}}
          transition={{delay:0.12,duration:0.4,ease:[0.22,1,0.36,1]}}>

          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:4,flexWrap:"wrap",gap:10}}>
            <div>
              <div className="alp-section-title"><span>✦</span> بطاقات "لماذا أنا؟"</div>
              <p className="alp-section-sub" style={{marginBottom:0}}>
                البطاقات التي تظهر في قسم الأسباب بالصفحة الرئيسية
              </p>
            </div>
            <button className="alp-add-btn" onClick={openAdd}>+ إضافة بطاقة</button>
          </div>

          <div style={{marginTop:16}}>
            {loadingCards ? (
              Array.from({length:3}).map((_,i) => (
                <div key={i} style={{display:"flex",alignItems:"center",gap:14,padding:"14px 16px",borderRadius:16,background:"rgba(255,247,242,0.5)",border:"1px solid rgba(138,96,73,0.08)",marginBottom:10}}>
                  <div className="alp-skel" style={{width:52,height:52,borderRadius:14,flexShrink:0,animationDelay:`${i*0.08}s`}}/>
                  <div style={{flex:1,display:"flex",flexDirection:"column",gap:8}}>
                    <div className="alp-skel" style={{width:"40%",height:14,animationDelay:`${i*0.08}s`}}/>
                    <div className="alp-skel" style={{width:"70%",height:11,animationDelay:`${i*0.12}s`}}/>
                  </div>
                  <div style={{display:"flex",gap:6}}>
                    <div className="alp-skel" style={{width:64,height:32,borderRadius:10}}/>
                    <div className="alp-skel" style={{width:56,height:32,borderRadius:10}}/>
                  </div>
                </div>
              ))
            ) : cards.length === 0 ? (
              <div className="alp-why-empty">لا توجد بطاقات — أضيفي أول بطاقة!</div>
            ) : (
              <AnimatePresence mode="popLayout">
                {cards.map((card, i) => (
                  <motion.div key={card.id} className="alp-why-row"
                    layout
                    initial={{opacity:0,y:10}} animate={{opacity:1,y:0}}
                    exit={{opacity:0,x:50}} transition={{delay:i*0.04,duration:0.28}}>

                    <div className="alp-why-icon-box">{card.icon}</div>

                    <div className="alp-why-info">
                      <div className="alp-why-title">{card.title}</div>
                      <div className="alp-why-desc">{card.description}</div>
                      <div className="alp-why-order">{card.sort_order}</div>
                    </div>

                    <div style={{display:"flex",gap:6,flexShrink:0,flexWrap:"wrap",justifyContent:"flex-end"}}>
                      {confirmId === card.id ? (
                        <>
                          <button className="alp-btn-confirm"
                            onClick={() => deleteCard(card.id)}
                            disabled={deletingId === card.id}>
                            {deletingId === card.id ? "..." : "🗑 نعم"}
                          </button>
                          <button className="alp-btn-cancel" onClick={() => setConfirmId(null)}>
                            إلغاء
                          </button>
                        </>
                      ) : (
                        <>
                          <button className="alp-btn-edit" onClick={() => openEdit(card)}>
                            ✏️ تعديل
                          </button>
                          <button className="alp-btn-del"
                            onClick={() => setConfirmId(card.id)}
                            disabled={!!deletingId}>
                            🗑 حذف
                          </button>
                        </>
                      )}
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            )}
          </div>
        </motion.div>

      </div>{/* /alp-root */}

      {/* ══ Add / Edit modal ══ */}
      <AnimatePresence>
        {showForm && (
          <motion.div className="alp-modal-backdrop"
            initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}
            onClick={closeForm}>
            <motion.div className="alp-modal"
              initial={{opacity:0,y:28,scale:0.96}}
              animate={{opacity:1,y:0,scale:1}}
              exit={{opacity:0,y:20,scale:0.96}}
              transition={{duration:0.26,ease:[0.22,1,0.36,1]}}
              onClick={e => e.stopPropagation()}>

              <div className="alp-modal-header">
                <span className="alp-modal-title">
                  {editCard ? "✏️ تعديل البطاقة" : "✦ إضافة بطاقة جديدة"}
                </span>
                <button className="alp-modal-close" onClick={closeForm}>×</button>
              </div>

              <div style={{display:"flex",flexDirection:"column",gap:14}}>

                {/* Icon + sort_order */}
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
                  <div>
                    <label className="alp-label">الأيقونة (إيموجي) *</label>
                    <input className="alp-input" placeholder="🌿"
                      value={formIcon} onChange={e => setFormIcon(e.target.value)}
                      style={{textAlign:"center",fontSize:"1.4rem"}}/>
                  </div>
                  <div>
                    <label className="alp-label">الترتيب</label>
                    <input type="number" min={0} className="alp-input"
                      value={formOrder} onChange={e => setFormOrder(e.target.value)}
                      style={{direction:"ltr",textAlign:"right"}}/>
                  </div>
                </div>

                {/* Preview of icon */}
                {formIcon && (
                  <div style={{display:"flex",justifyContent:"center"}}>
                    <div style={{width:72,height:72,borderRadius:"50%",background:"rgba(138,96,73,0.08)",border:"1px solid rgba(138,96,73,0.12)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:"2rem"}}>
                      {formIcon}
                    </div>
                  </div>
                )}

                {/* Title */}
                <div>
                  <label className="alp-label">العنوان *</label>
                  <input className="alp-input" placeholder="هدوء نفسي"
                    value={formTitle} onChange={e => setFormTitle(e.target.value)}
                    maxLength={120}/>
                </div>

                {/* Description */}
                <div>
                  <label className="alp-label">الوصف *</label>
                  <textarea className="alp-textarea" style={{minHeight:80,fontFamily:"'Noto Naskh Arabic',serif",fontSize:"0.88rem"}}
                    placeholder="محتوى مخصص لتهدئة العقل وتخفيف ضغوطات الحياة اليومية."
                    value={formDesc} onChange={e => setFormDesc(e.target.value)}
                    maxLength={400}/>
                  <div className="alp-char">{formDesc.length} / 400</div>
                </div>

                {/* Live mini preview */}
                {(formIcon || formTitle || formDesc) && (
                  <div style={{padding:"16px",borderRadius:14,background:"rgba(255,247,242,0.8)",border:"1px solid rgba(138,96,73,0.1)",textAlign:"center"}}>
                    <p style={{fontSize:"0.6rem",color:"#D9B8AE",fontWeight:700,letterSpacing:"0.12em",textTransform:"uppercase",marginBottom:8}}>معاينة</p>
                    {formIcon && <div style={{fontSize:"1.8rem",marginBottom:8}}>{formIcon}</div>}
                    {formTitle && <div style={{fontFamily:"'Amiri',serif",fontSize:"1rem",fontWeight:700,color:"#3D2218",marginBottom:4}}>{formTitle}</div>}
                    {formDesc && <div style={{fontSize:"0.78rem",color:"#B89088",lineHeight:1.6}}>{formDesc}</div>}
                  </div>
                )}
              </div>

              {/* Actions */}
              <div style={{display:"flex",gap:10,marginTop:18}}>
                <button className="alp-save-btn full" style={{margin:0,flex:1}}
                  onClick={saveCard} disabled={formSaving}>
                  {formSaving
                    ? <><div className="alp-spinner"/><span>جاري الحفظ...</span></>
                    : <><span>💾</span><span>{editCard ? "حفظ التعديلات" : "إضافة البطاقة"}</span></>}
                </button>
                <button onClick={closeForm}
                  style={{flex:1,padding:"12px",borderRadius:13,background:"rgba(138,96,73,0.07)",color:"#7e5646",border:"1.5px solid rgba(138,96,73,0.15)",fontFamily:"'Noto Naskh Arabic',serif",fontSize:"0.88rem",fontWeight:700,cursor:"pointer"}}>
                  إلغاء
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Toast ── */}
      <AnimatePresence>
        {toast && (
          <motion.div className={`alp-toast ${toast.ok ? "alp-toast-ok" : "alp-toast-err"}`}
            initial={{opacity:0,y:20,scale:0.95}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:10}}>
            {toast.msg}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default AdminLandingPage;