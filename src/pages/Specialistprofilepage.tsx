
import React, { useCallback, useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@clerk/clerk-react";
import { apiFetch } from "../lib/api";

/* ─── Types ─── */
type SpecialistProfile = {
  user_id: string;
  available: boolean;
  bio: string | null;
  tags: string[];
  hourly_price: number | null;
};

type WhyCard = {
  id: string;
  icon: string;
  title: string;
  description: string;
  sort_order: number;
};

type SavePayload = {
  available: boolean;
  bio: string | null;
  tags: string[];
  hourly_price: number | null;
};

const SpecialistProfilePage: React.FC = () => {
  const { getToken } = useAuth();

  /* profile */
  const [loading,     setLoading]     = useState(true);
  const [saving,      setSaving]      = useState(false);
  const [toast,       setToast]       = useState<{ msg: string; ok: boolean } | null>(null);
  const [tagInput,    setTagInput]    = useState("");
  const [dirty,       setDirty]       = useState(false);
  const [available,   setAvailable]   = useState(true);
  const [bio,         setBio]         = useState("");
  const [tags,        setTags]        = useState<string[]>([]);
  const [hourlyPrice, setHourlyPrice] = useState<string>("");

  /* why-choose-us */
  const [cards,        setCards]        = useState<WhyCard[]>([]);
  const [cardsLoading, setCardsLoading] = useState(true);
  const [deletingId,   setDeletingId]   = useState<string | null>(null);
  const [confirmId,    setConfirmId]    = useState<string | null>(null);
  const [showForm,   setShowForm]   = useState(false);
  const [editCard,   setEditCard]   = useState<WhyCard | null>(null);
  const [formIcon,   setFormIcon]   = useState("");
  const [formTitle,  setFormTitle]  = useState("");
  const [formDesc,   setFormDesc]   = useState("");
  const [formOrder,  setFormOrder]  = useState("0");
  const [formSaving, setFormSaving] = useState(false);
  
  const loadProfile = useCallback(async () => {
    setLoading(true);
    try {
      const token   = await getToken().catch(() => null);
      const headers = token ? { Authorization: `Bearer ${token}` } : undefined;
      const res     = await apiFetch<{ specialist: SpecialistProfile }>(
        "/me/specialist-profile", { headers }
      );
      const s = res.specialist;
      setAvailable(s.available);
      setBio(s.bio ?? "");
      setTags(s.tags ?? []);
      setHourlyPrice(s.hourly_price != null ? String(s.hourly_price) : "");
    } catch {
      showToast("فشل تحميل الملف الشخصي", false);
    } finally {
      setLoading(false);
    }
  }, [getToken]);

  const loadCards = useCallback(async () => {
    setCardsLoading(true);
    try {
      const res = await apiFetch<{ items: WhyCard[] }>("/why-choose-us");
      setCards(res.items ?? []);
    } catch {
      showToast("فشل تحميل البطاقات", false);
    } finally {
      setCardsLoading(false);
    }
  }, []);

  useEffect(() => { loadProfile(); loadCards(); }, [loadProfile, loadCards]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const token = await getToken().catch(() => null);
      const payload: SavePayload = {
        available,
        bio: bio.trim() || null,
        tags,
        hourly_price: hourlyPrice !== "" ? Number(hourlyPrice) : null,
      };
      await apiFetch("/me/specialist-profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify(payload),
      });
      setDirty(false);
      showToast("تم الحفظ بنجاح ✓", true);
    } catch {
      showToast("فشل الحفظ، حاولي مجدداً", false);
    } finally {
      setSaving(false);
    }
  };

  const deleteCard = async (id: string) => {
    setDeletingId(id);
    try {
      const token = await getToken().catch(() => null);
      await apiFetch(`/why-choose-us/${id}`, {
        method: "DELETE",
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      setCards(prev => prev.filter(c => c.id !== id));
      showToast("تم الحذف بنجاح ✓", true);
    } catch {
      showToast("فشل الحذف", false);
    } finally {
      setDeletingId(null);
      setConfirmId(null);
    }
  };
  const addTag = () => {
      const t = tagInput.trim();
      if (!t || tags.includes(t)) return;
      setTags(prev => [...prev, t]);
      setTagInput("");
      setDirty(true);
    };
    const removeTag = (t: string) => { setTags(prev => prev.filter(x => x !== t)); setDirty(true); };
    const showToast = (msg: string, ok: boolean) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3200); };
    
    const openAdd = () => {
    setEditCard(null);
    setFormIcon(""); setFormTitle(""); setFormDesc(""); setFormOrder("0");
    setShowForm(true);
    };
    const openEdit = (card: WhyCard) => {
    setEditCard(card);
    setFormIcon(card.icon); setFormTitle(card.title);
    setFormDesc(card.description); setFormOrder(String(card.sort_order));
    setShowForm(true);
    };
    const closeForm = () => { setShowForm(false); setEditCard(null); };
    const saveCard = async () => {
    if (!formTitle.trim() || !formIcon.trim() || !formDesc.trim()) {
        showToast("يرجى ملء جميع الحقول", false);
        return;
    }
    setFormSaving(true);
    try {
        const token = await getToken().catch(() => null);
        const headers = {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        };
        const body = JSON.stringify({
        icon: formIcon.trim(),
        title: formTitle.trim(),
        description: formDesc.trim(),
        sort_order: Number(formOrder) || 0,
        });

        if (editCard) {
        // PATCH existing
        const res = await apiFetch<{ item: WhyCard }>(`/why-choose-us/${editCard.id}`, {
            method: "PATCH", headers, body,
        });
        setCards(prev => prev.map(c => c.id === editCard.id ? res.item : c));
        showToast("تم التعديل بنجاح ✓", true);
        } else {
        // POST new
        const res = await apiFetch<{ item: WhyCard }>("/why-choose-us", {
            method: "POST", headers, body,
        });
        setCards(prev => [...prev, res.item].sort((a, b) => a.sort_order - b.sort_order));
        showToast("تمت الإضافة بنجاح ✓", true);
        }
        closeForm();
    } catch {
        showToast("فشل الحفظ، حاولي مجدداً", false);
    } finally {
        setFormSaving(false);
    }
    };
    /* skeleton */
  if (loading) return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Noto+Naskh+Arabic:wght@400;600;700&display=swap');
        .spp-skel-root{direction:rtl;font-family:'Noto Naskh Arabic',serif;min-height:100dvh;background:#FFF7F2;padding:clamp(18px,4vw,40px) clamp(14px,3vw,24px);padding-top:clamp(80px,12vw,96px);padding-bottom:100px;box-sizing:border-box;max-width:700px;margin:0 auto}
        @media(max-width:860px){.spp-skel-root{padding-top:40px}}
        .spp-skel{border-radius:10px;background:linear-gradient(90deg,rgba(138,96,73,0.05) 25%,rgba(138,96,73,0.1) 50%,rgba(138,96,73,0.05) 75%);background-size:200% 100%;animation:spp-shim 1.4s infinite}
        @keyframes spp-shim{to{background-position:-200% 0}}
      `}</style>
      <div className="spp-skel-root">
        <div style={{background:"rgba(255,255,255,0.92)",borderRadius:22,border:"1px solid rgba(138,96,73,0.11)",overflow:"hidden",marginBottom:22,boxShadow:"0 2px 16px rgba(138,96,73,0.07)"}}>
          <div style={{height:54,background:"linear-gradient(135deg,rgba(138,96,73,0.15),rgba(184,144,136,0.1))"}}/>
          <div style={{padding:"16px 22px 20px",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
            <div style={{display:"flex",flexDirection:"column",gap:8}}>
              <div className="spp-skel" style={{width:80,height:10}}/>
              <div className="spp-skel" style={{width:200,height:28}}/>
              <div className="spp-skel" style={{width:240,height:14}}/>
            </div>
            <div className="spp-skel" style={{width:90,height:40,borderRadius:13}}/>
          </div>
        </div>
        {Array.from({length:4}).map((_,i)=>(
          <div key={i} style={{background:"rgba(255,255,255,0.92)",borderRadius:18,border:"1px solid rgba(138,96,73,0.08)",padding:"20px 22px",marginBottom:14,boxShadow:"0 2px 10px rgba(138,96,73,0.05)"}}>
            <div className="spp-skel" style={{width:90,height:10,marginBottom:14,animationDelay:`${i*0.08}s`}}/>
            <div className="spp-skel" style={{width:"100%",height:[28,110,60,52][i],borderRadius:13,animationDelay:`${i*0.1}s`}}/>
          </div>
        ))}
        <div className="spp-skel" style={{width:"100%",height:50,borderRadius:14,marginTop:8,marginBottom:32}}/>
        <div className="spp-skel" style={{width:180,height:18,marginBottom:14}}/>
        {Array.from({length:3}).map((_,i)=>(
          <div key={i} style={{background:"rgba(255,255,255,0.92)",borderRadius:16,border:"1px solid rgba(138,96,73,0.08)",padding:"14px 16px",marginBottom:10,display:"flex",alignItems:"center",gap:14}}>
            <div className="spp-skel" style={{width:44,height:44,borderRadius:12,flexShrink:0,animationDelay:`${i*0.08}s`}}/>
            <div style={{flex:1,display:"flex",flexDirection:"column",gap:7}}>
              <div className="spp-skel" style={{width:"40%",height:13,animationDelay:`${i*0.08}s`}}/>
              <div className="spp-skel" style={{width:"70%",height:10,animationDelay:`${i*0.12}s`}}/>
            </div>
            <div className="spp-skel" style={{width:60,height:30,borderRadius:10,flexShrink:0}}/>
          </div>
        ))}
      </div>
    </>
  );

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Noto+Naskh+Arabic:wght@400;600;700&display=swap');
        .spp-root{direction:rtl;font-family:'Noto Naskh Arabic',serif;min-height:100dvh;background:#FFF7F2;padding:clamp(18px,4vw,40px) clamp(14px,3vw,24px);padding-top:clamp(80px,12vw,96px);padding-bottom:max(env(safe-area-inset-bottom,0px),100px);max-width:700px;margin:0 auto;box-sizing:border-box}
        @media(max-width:860px){.spp-root{padding-top:40px}}
        .spp-header-card{background:rgba(255,255,255,0.92);border:1px solid rgba(138,96,73,0.11);border-radius:22px;overflow:hidden;box-shadow:0 2px 16px rgba(138,96,73,0.07);margin-bottom:22px}
        .spp-header-cover{height:54px;background:linear-gradient(135deg,#7e5646 0%,#B89088 55%,#FFF7F2 100%);position:relative}
        .spp-header-cover::before{content:'';position:absolute;inset:0;opacity:0.08;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='16' viewBox='0 0 20 16'%3E%3Cpath d='M10 8 C8 4 2 0 1 3 C0 6 6 8 10 8 C14 8 20 6 19 3 C18 0 12 4 10 8Z' fill='white' opacity='0.9'/%3E%3C/svg%3E");background-size:28px 28px}
        .spp-header-body{padding:16px 22px 20px;display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap}
        .spp-eyebrow{font-size:9px;font-weight:700;letter-spacing:0.15em;text-transform:uppercase;color:#B89088}
        .spp-title{font-family:'Amiri',serif;font-size:clamp(1.4rem,5vw,2rem);font-weight:700;color:#664f40;line-height:1.1}
        .spp-subtitle{font-size:0.82rem;color:#7e5646;margin-top:2px}
        .spp-back{display:inline-flex;align-items:center;gap:7px;padding:11px 20px;border-radius:13px;background:rgba(255,247,242,0.9);color:#7e5646;border:1.5px solid rgba(138,96,73,0.15);font-size:0.85rem;font-weight:700;cursor:pointer;font-family:'Noto Naskh Arabic',serif;transition:all 0.2s;white-space:nowrap;flex-shrink:0}
        .spp-back:hover{background:rgba(138,96,73,0.07);border-color:rgba(138,96,73,0.28)}
        .spp-card{background:rgba(255,255,255,0.92);border:1px solid rgba(138,96,73,0.08);border-radius:18px;padding:20px 22px;margin-bottom:14px;box-shadow:0 2px 10px rgba(138,96,73,0.05)}
        .spp-card-label{font-size:9px;font-weight:700;letter-spacing:0.18em;text-transform:uppercase;color:#B89088;margin-bottom:12px;display:flex;align-items:center;gap:6px}
        .spp-toggle-row{display:flex;align-items:center;justify-content:space-between;gap:16px}
        .spp-toggle-name{font-size:0.95rem;font-weight:700;color:#3D2218}
        .spp-toggle-sub{font-size:0.78rem;color:#B89088;margin-top:3px}
        .spp-toggle-track{width:52px;height:28px;border-radius:99px;border:none;cursor:pointer;position:relative;flex-shrink:0;transition:background 0.25s ease}
        .spp-toggle-track.on{background:linear-gradient(135deg,#7e5646,#B89088)}
        .spp-toggle-track.off{background:rgba(138,96,73,0.15)}
        .spp-toggle-thumb{position:absolute;top:3px;width:22px;height:22px;border-radius:50%;background:white;box-shadow:0 2px 6px rgba(0,0,0,0.15);transition:left 0.25s cubic-bezier(0.22,1,0.36,1)}
        .spp-toggle-track.on .spp-toggle-thumb{left:calc(100% - 25px)}
        .spp-toggle-track.off .spp-toggle-thumb{left:3px}
        .spp-avail-badge{display:inline-flex;align-items:center;gap:6px;padding:5px 12px;border-radius:100px;font-size:0.72rem;font-weight:700;margin-top:10px;border:1px solid;transition:all 0.25s}
        .spp-avail-badge.on{background:rgba(5,150,105,0.07);color:#059669;border-color:rgba(5,150,105,0.2)}
        .spp-avail-badge.off{background:rgba(138,96,73,0.07);color:#8C6A5D;border-color:rgba(138,96,73,0.15)}
        .spp-textarea{width:100%;padding:14px 16px;border-radius:13px;border:1.5px solid rgba(138,96,73,0.12);background:rgba(255,247,242,0.5);font-family:'Noto Naskh Arabic',serif;font-size:0.9rem;color:#3D2218;direction:rtl;outline:none;resize:vertical;min-height:110px;transition:all 0.2s;box-sizing:border-box;line-height:1.7}
        .spp-textarea:focus{border-color:rgba(140,106,93,0.45);background:white;box-shadow:0 0 0 3px rgba(138,96,73,0.07)}
        .spp-textarea::placeholder{color:#C4A898}
        .spp-input{width:100%;padding:13px 16px;border-radius:13px;border:1.5px solid rgba(138,96,73,0.12);background:rgba(255,247,242,0.5);font-family:'Noto Naskh Arabic',serif;font-size:0.9rem;color:#3D2218;direction:rtl;outline:none;transition:all 0.2s;box-sizing:border-box;-webkit-appearance:none}
        .spp-input:focus{border-color:rgba(140,106,93,0.45);background:white;box-shadow:0 0 0 3px rgba(138,96,73,0.07)}
        .spp-input::placeholder{color:#C4A898}
        .spp-price-row{display:flex;align-items:center;gap:10px}
        .spp-price-unit{font-size:0.82rem;font-weight:700;color:#8C6A5D;white-space:nowrap;flex-shrink:0;padding:13px 16px;border-radius:13px;background:rgba(138,96,73,0.06);border:1.5px solid rgba(138,96,73,0.1)}
        .spp-tag-row{display:flex;gap:8px;margin-bottom:12px}
        .spp-tag-add-btn{padding:12px 18px;border-radius:13px;background:rgba(138,96,73,0.08);border:1.5px solid rgba(138,96,73,0.15);color:#7e5646;font-weight:700;font-family:'Noto Naskh Arabic',serif;font-size:0.82rem;cursor:pointer;flex-shrink:0;transition:all 0.18s;white-space:nowrap}
        .spp-tag-add-btn:hover{background:rgba(138,96,73,0.14);border-color:rgba(138,96,73,0.28)}
        .spp-tags-wrap{display:flex;flex-wrap:wrap;gap:8px;min-height:36px}
        .spp-tag{display:inline-flex;align-items:center;gap:6px;padding:6px 13px;border-radius:100px;background:rgba(138,96,73,0.07);border:1px solid rgba(138,96,73,0.15);font-size:0.78rem;font-weight:700;color:#7e5646;transition:all 0.18s}
        .spp-tag:hover{background:rgba(138,96,73,0.13)}
        .spp-tag-x{background:none;border:none;cursor:pointer;color:#B89088;font-size:0.75rem;padding:0;line-height:1;transition:color 0.15s}
        .spp-tag-x:hover{color:#DC2626}
        .spp-tags-empty{font-size:0.78rem;color:#C4A898;padding:6px 0;font-style:italic}
        .spp-char{font-size:0.68rem;color:#C4A898;text-align:left;margin-top:5px}
        .spp-char.warn{color:#F59E0B}
        .spp-hint{font-size:0.72rem;color:#C4A898;margin-top:6px;padding-right:2px}
        .spp-save-btn{width:100%;padding:15px;border-radius:14px;background:linear-gradient(135deg,#7e5646,#B89088);color:white;border:none;font-family:'Noto Naskh Arabic',serif;font-size:0.95rem;font-weight:700;cursor:pointer;margin-top:8px;box-shadow:0 4px 16px rgba(138,96,73,0.25);transition:all 0.2s;display:flex;align-items:center;justify-content:center;gap:8px}
        .spp-save-btn:hover:not(:disabled){box-shadow:0 6px 22px rgba(138,96,73,0.35);transform:translateY(-1px)}
        .spp-save-btn:disabled{opacity:0.5;cursor:not-allowed;transform:none}
        .spp-spinner{width:16px;height:16px;border:2px solid rgba(255,255,255,0.35);border-top-color:white;border-radius:50%;animation:spp-spin 0.7s linear infinite}
        @keyframes spp-spin{to{transform:rotate(360deg)}}
        .spp-dirty-bar{display:flex;align-items:center;gap:8px;padding:10px 16px;border-radius:12px;background:rgba(245,158,11,0.07);border:1px solid rgba(245,158,11,0.2);font-size:0.78rem;color:#92400E;font-weight:600;margin-bottom:14px}
        .spp-divider{display:flex;align-items:center;gap:10px;margin:28px 0 16px}
        .spp-divider-line{flex:1;height:1px;background:rgba(138,96,73,0.1)}
        .spp-divider-label{font-family:'Amiri',serif;font-size:1rem;font-weight:700;color:#664f40;white-space:nowrap}
        .spp-why-row{background:rgba(255,255,255,0.92);border:1px solid rgba(138,96,73,0.08);border-radius:16px;padding:14px 16px;margin-bottom:10px;display:flex;align-items:center;gap:14px;box-shadow:0 2px 8px rgba(138,96,73,0.04);transition:border-color 0.2s}
        .spp-why-row:hover{border-color:rgba(138,96,73,0.18)}
        .spp-why-icon{width:44px;height:44px;border-radius:12px;background:rgba(138,96,73,0.06);border:1px solid rgba(138,96,73,0.1);display:flex;align-items:center;justify-content:center;font-size:1.3rem;flex-shrink:0}
        .spp-why-info{flex:1;min-width:0}
        .spp-why-title{font-weight:700;font-size:0.88rem;color:#3D2218}
        .spp-why-desc{font-size:0.75rem;color:#B89088;margin-top:2px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
        .spp-why-order{font-size:0.65rem;color:#D9B8AE;font-weight:700;margin-top:3px}
        .spp-btn-del{display:inline-flex;align-items:center;gap:5px;padding:7px 14px;border-radius:10px;background:rgba(239,68,68,0.07);color:#DC2626;border:1px solid rgba(239,68,68,0.15);font-size:0.75rem;font-weight:700;font-family:'Noto Naskh Arabic',serif;cursor:pointer;transition:all 0.18s;flex-shrink:0}
        .spp-btn-del:hover{background:rgba(239,68,68,0.13);border-color:rgba(239,68,68,0.28)}
        .spp-btn-del:disabled{opacity:0.5;cursor:not-allowed}
        .spp-btn-confirm{display:inline-flex;align-items:center;gap:5px;padding:7px 14px;border-radius:10px;background:#DC2626;color:white;border:none;font-size:0.75rem;font-weight:700;font-family:'Noto Naskh Arabic',serif;cursor:pointer;transition:all 0.18s;flex-shrink:0}
        .spp-btn-confirm:hover{background:#B91C1C}
        .spp-btn-cancel{display:inline-flex;align-items:center;gap:5px;padding:7px 12px;border-radius:10px;background:rgba(140,106,93,0.08);color:#8C6A5D;border:1px solid rgba(140,106,93,0.15);font-size:0.75rem;font-weight:700;font-family:'Noto Naskh Arabic',serif;cursor:pointer;flex-shrink:0}
        .spp-why-empty{padding:28px;text-align:center;color:#C4A898;font-size:0.82rem}
        .spp-toast{position:fixed;bottom:28px;left:50%;transform:translateX(-50%);padding:12px 24px;border-radius:100px;font-size:0.875rem;font-weight:700;font-family:'Noto Naskh Arabic',serif;box-shadow:0 8px 32px rgba(0,0,0,0.15);z-index:9999;white-space:nowrap}
        .spp-toast-ok{background:#3D2218;color:white}
        .spp-toast-err{background:#DC2626;color:white}
        .spp-skel{border-radius:10px;background:linear-gradient(90deg,rgba(138,96,73,0.05) 25%,rgba(138,96,73,0.1) 50%,rgba(138,96,73,0.05) 75%);background-size:200% 100%;animation:spp-shim 1.4s infinite}
        @keyframes spp-shim{to{background-position:-200% 0}}
        @media(max-width:600px){.spp-root{padding:20px 14px 80px}.spp-card{padding:16px}}
      `}</style>

      <div className="spp-root">

        {/* Header */}
        <div className="spp-header-card">
          <div className="spp-header-cover"/>
          <div className="spp-header-body">
            <div>
              <div className="spp-eyebrow">الملف الشخصي</div>
              <h1 className="spp-title">🧘‍♀️ بروفايل المختصة</h1>
              <p className="spp-subtitle">عدّلي بياناتك المهنية وإتاحتك للجلسات</p>
            </div>

          </div>
        </div>

        {/* Unsaved changes */}
        <AnimatePresence>
          {dirty && (
            <motion.div className="spp-dirty-bar"
              initial={{opacity:0,y:-8}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-8}}>
              <span>⚠️</span><span>لديكِ تغييرات غير محفوظة</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── 1. Availability ── */}
        <motion.div className="spp-card"
          initial={{opacity:0,y:14}} animate={{opacity:1,y:0}}
          transition={{delay:0.05,duration:0.4,ease:[0.22,1,0.36,1]}}>
          <div className="spp-toggle-row">
            <div>
              <div className="spp-toggle-name">قبول الجلسات الجديدة</div>
              <div className="spp-toggle-sub">
                {available ? "أنتِ متاحة حالياً لاستقبال طلبات الجلسات" : "أنتِ غير متاحة — لن تظهري للمستخدمات"}
              </div>
              <div className={`spp-avail-badge ${available ? "on" : "off"}`}>
                <span style={{width:6,height:6,borderRadius:"50%",background:"currentColor",display:"inline-block"}}/>
                {available ? "متاحة الآن" : "غير متاحة"}
              </div>
            </div>
            <button className={`spp-toggle-track ${available ? "on" : "off"}`}
              onClick={() => { setAvailable(v => !v); setDirty(true); }}
              aria-label="تبديل الإتاحة">
              <div className="spp-toggle-thumb"/>
            </button>
          </div>
        </motion.div>

        {/* ── 2. Bio ── */}
        <motion.div className="spp-card"
          initial={{opacity:0,y:14}} animate={{opacity:1,y:0}}
          transition={{delay:0.1,duration:0.4,ease:[0.22,1,0.36,1]}}>
          <div className="spp-card-label">✍️ نبذة تعريفية</div>
          <textarea className="spp-textarea"
            placeholder="اكتبي نبذة مختصرة عن تخصصك وأسلوبك في العمل..."
            value={bio} maxLength={600}
            onChange={e => { setBio(e.target.value); setDirty(true); }}/>
          <div className={`spp-char ${bio.length > 500 ? "warn" : ""}`}>{bio.length} / 600 حرف</div>
          <p className="spp-hint">تظهر للمستخدمات عند اختيار مختصة للجلسة</p>
        </motion.div>

        {/* ── 3. Tags ── */}
        <motion.div className="spp-card"
          initial={{opacity:0,y:14}} animate={{opacity:1,y:0}}
          transition={{delay:0.15,duration:0.4,ease:[0.22,1,0.36,1]}}>
          <div className="spp-card-label">🏷️ مجالات التخصص</div>
          <div className="spp-tag-row">
            <input className="spp-input"
              placeholder="مثال: قلق، علاقات، ثقة بالنفس..."
              value={tagInput}
              onChange={e => setTagInput(e.target.value)}
              onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addTag(); } }}/>
            <button className="spp-tag-add-btn" onClick={addTag}>+ إضافة</button>
          </div>
          <div className="spp-tags-wrap">
            <AnimatePresence>
              {tags.length === 0
                ? <span className="spp-tags-empty">لم تضيفي أي مجال بعد</span>
                : tags.map(t => (
                  <motion.span key={t} className="spp-tag"
                    initial={{opacity:0,scale:0.85}} animate={{opacity:1,scale:1}}
                    exit={{opacity:0,scale:0.75}} transition={{duration:0.2}}>
                    {t}
                    <button className="spp-tag-x" onClick={() => removeTag(t)}>×</button>
                  </motion.span>
                ))}
            </AnimatePresence>
          </div>
          <p className="spp-hint">اضغطي Enter أو زر الإضافة لإدراج كل مجال</p>
        </motion.div>

        {/* ── 4. Price ── */}
        <motion.div className="spp-card"
          initial={{opacity:0,y:14}} animate={{opacity:1,y:0}}
          transition={{delay:0.2,duration:0.4,ease:[0.22,1,0.36,1]}}>
          <div className="spp-card-label">💰 سعر الجلسة</div>
          <div className="spp-price-row">
            <input type="number" min={0} step="0.5" className="spp-input"
              placeholder="0.00" value={hourlyPrice}
              onChange={e => { setHourlyPrice(e.target.value); setDirty(true); }}
              style={{direction:"ltr",textAlign:"right"}}/>
            <span className="spp-price-unit">دينار / ساعة</span>
          </div>
          <p className="spp-hint">اتركي الحقل فارغاً إذا لم يكن السعر ثابتاً</p>
        </motion.div>

        {/* Save */}
        <motion.button className="spp-save-btn"
          onClick={handleSave} disabled={saving || !dirty}
          initial={{opacity:0,y:10}} animate={{opacity:1,y:0}}
          transition={{delay:0.25,duration:0.4}} whileTap={{scale:0.98}}>
          {saving
            ? <><div className="spp-spinner"/><span>جاري الحفظ...</span></>
            : <><span>💾</span><span>حفظ التغييرات</span></>}
        </motion.button>

        {/* ═══════════════════════════════════
            Why Choose Us section
        ═══════════════════════════════════ */}
        <div className="spp-divider">
          <div className="spp-divider-line"/>
          <span className="spp-divider-label">✦ لماذا تختارين "أنا"؟</span>
          <div className="spp-divider-line"/>
        </div>
 
        <p style={{fontSize:"0.78rem",color:"#B89088",marginBottom:16,marginTop:-8}}>
          هذه البطاقات تظهر للزوار في صفحة الاستشارة. يمكنكِ حذف أي بطاقة لا تريدينها.
        </p>
        <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 12 }}>
        <button
            style={{ display:"inline-flex", alignItems:"center", gap:7, padding:"10px 18px", borderRadius:13, background:"linear-gradient(135deg,#7e5646,#B89088)", color:"white", border:"none", fontFamily:"'Noto Naskh Arabic',serif", fontSize:"0.82rem", fontWeight:700, cursor:"pointer", boxShadow:"0 3px 12px rgba(138,96,73,0.22)" }}
            onClick={openAdd}>
            + إضافة بطاقة
        </button>
        </div>

        {cardsLoading ? (
          Array.from({length:3}).map((_,i) => (
            <div key={i} style={{background:"rgba(255,255,255,0.92)",borderRadius:16,border:"1px solid rgba(138,96,73,0.08)",padding:"14px 16px",marginBottom:10,display:"flex",alignItems:"center",gap:14,boxShadow:"0 2px 8px rgba(138,96,73,0.04)"}}>
              <div className="spp-skel" style={{width:44,height:44,borderRadius:12,flexShrink:0,animationDelay:`${i*0.08}s`}}/>
              <div style={{flex:1,display:"flex",flexDirection:"column",gap:7}}>
                <div className="spp-skel" style={{width:"40%",height:13,animationDelay:`${i*0.08}s`}}/>
                <div className="spp-skel" style={{width:"70%",height:10,animationDelay:`${i*0.12}s`}}/>
              </div>
              <div className="spp-skel" style={{width:60,height:30,borderRadius:10,flexShrink:0}}/>
            </div>
          ))
        ) : cards.length === 0 ? (
          <div className="spp-why-empty">لا توجد بطاقات حالياً</div>
        ) : (
          <AnimatePresence mode="popLayout">
            {cards.map((card, i) => (
              <motion.div key={card.id} className="spp-why-row"
                layout
                initial={{opacity:0,y:10}} animate={{opacity:1,y:0}}
                exit={{opacity:0,x:40}} transition={{delay:i*0.05,duration:0.3}}>

                <div className="spp-why-icon">{card.icon}</div>

                <div className="spp-why-info">
                  <div className="spp-why-title">{card.title}</div>
                  <div className="spp-why-desc">{card.description}</div>
                  <div className="spp-why-order">ترتيب: {card.sort_order}</div>
                </div>

                <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
                    {confirmId === card.id ? (
                        <>
                        <button className="spp-btn-confirm"
                            onClick={() => deleteCard(card.id)}
                            disabled={deletingId === card.id}>
                            {deletingId === card.id ? "..." : "🗑 نعم"}
                        </button>
                        <button className="spp-btn-cancel" onClick={() => setConfirmId(null)}>إلغاء</button>
                        </>
                    ) : (
                        <>
                        <button
                            style={{ display:"inline-flex", alignItems:"center", gap:5, padding:"7px 12px", borderRadius:10, background:"rgba(138,96,73,0.07)", color:"#7e5646", border:"1px solid rgba(138,96,73,0.15)", fontSize:"0.75rem", fontWeight:700, fontFamily:"'Noto Naskh Arabic',serif", cursor:"pointer", transition:"all 0.18s" }}
                            onClick={() => openEdit(card)}>
                            ✏️ تعديل
                        </button>
                        <button className="spp-btn-del"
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

      <AnimatePresence>
        {showForm && (
            <motion.div
            style={{ position:"fixed", inset:0, zIndex:100, background:"rgba(20,8,4,0.5)", backdropFilter:"blur(6px)", display:"flex", alignItems:"center", justifyContent:"center", padding:16 }}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={closeForm}>
            <motion.div
                style={{ width:"min(480px,calc(100vw - 32px))", background:"rgba(255,255,255,0.98)", borderRadius:22, padding:"24px", boxShadow:"0 20px 60px rgba(138,96,73,0.2)", direction:"rtl", boxSizing:"border-box" }}
                initial={{ opacity:0, y:24, scale:0.96 }}
                animate={{ opacity:1, y:0, scale:1 }}
                exit={{ opacity:0, y:16, scale:0.96 }}
                transition={{ duration:0.26, ease:[0.22,1,0.36,1] }}
                onClick={e => e.stopPropagation()}>

                {/* Modal header */}
                <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:20 }}>
                <span style={{ fontFamily:"'Amiri',serif", fontSize:"1.1rem", fontWeight:700, color:"#664f40" }}>
                    {editCard ? "✏️ تعديل البطاقة" : "✦ إضافة بطاقة جديدة"}
                </span>
                <button onClick={closeForm}
                    style={{ width:34, height:34, borderRadius:10, border:"1px solid rgba(138,96,73,0.14)", background:"rgba(255,247,242,0.9)", color:"#7e5646", cursor:"pointer", fontSize:"1.1rem", display:"flex", alignItems:"center", justifyContent:"center" }}>
                    ×
                </button>
                </div>

                {/* Fields */}
                <div style={{ display:"flex", flexDirection:"column", gap:12 }}>

                {/* Icon + order side by side */}
                <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10 }}>
                    <div>
                    <div className="spp-card-label">الأيقونة (إيموجي)</div>
                    <input className="spp-input" placeholder="🔒" value={formIcon}
                        onChange={e => setFormIcon(e.target.value)} style={{ textAlign:"center", fontSize:"1.3rem" }}/>
                    </div>
                    <div>
                    <div className="spp-card-label">الترتيب</div>
                    <input type="number" min={0} className="spp-input"
                        value={formOrder} onChange={e => setFormOrder(e.target.value)}
                        style={{ direction:"ltr", textAlign:"right" }}/>
                    </div>
                </div>

                {/* Title */}
                <div>
                    <div className="spp-card-label">العنوان *</div>
                    <input className="spp-input" placeholder="خصوصية تامة"
                    value={formTitle} onChange={e => setFormTitle(e.target.value)}/>
                </div>

                {/* Description */}
                <div>
                    <div className="spp-card-label">الوصف *</div>
                    <textarea className="spp-textarea" style={{ minHeight:80 }}
                    placeholder="تشفير كامل لكافة الاتصالات والبيانات."
                    value={formDesc} onChange={e => setFormDesc(e.target.value)}
                    maxLength={400}/>
                    <div className="spp-char">{formDesc.length} / 400</div>
                </div>
                </div>

                {/* Actions */}
                <div style={{ display:"flex", gap:10, marginTop:18 }}>
                <button className="spp-save-btn" style={{ margin:0, flex:1 }}
                    onClick={saveCard} disabled={formSaving}>
                    {formSaving
                    ? <><div className="spp-spinner"/><span>جاري الحفظ...</span></>
                    : <><span>💾</span><span>{editCard ? "حفظ التعديلات" : "إضافة البطاقة"}</span></>}
                </button>
                <button onClick={closeForm}
                    style={{ flex:1, padding:15, borderRadius:14, background:"rgba(138,96,73,0.07)", color:"#7e5646", border:"1.5px solid rgba(138,96,73,0.15)", fontFamily:"'Noto Naskh Arabic',serif", fontSize:"0.9rem", fontWeight:700, cursor:"pointer" }}>
                    إلغاء
                </button>
                </div>
            </motion.div>
            </motion.div>
        )}
        </AnimatePresence>
      </div>

      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div className={`spp-toast ${toast.ok ? "spp-toast-ok" : "spp-toast-err"}`}
            initial={{opacity:0,y:20,scale:0.95}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:10}}>
            {toast.msg}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default SpecialistProfilePage;