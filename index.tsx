
import React, { useState, useMemo, useEffect } from 'react';
import ReactDOM from 'react-dom/client';
import { CreditCard, Transaction, SpendingCategory } from './types';
import { storage } from './utils/storage';
import { Button } from './components/Button';
import { Stats } from './components/Stats';
import { AIAdvisor } from './components/AIAdvisor';
import { CardForm } from './components/CardForm';
import { SpendingForm } from './components/SpendingForm';
import { PaymentForm } from './components/PaymentForm';
import { HistoryModal } from './components/HistoryModal';

const App = () => {
  const [privacyMode, setPrivacyMode] = useState(false);
  const [cards, setCards] = useState<CreditCard[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  
  // Modals state
  const [activeModal, setActiveModal] = useState<'card' | 'spend' | 'pay' | 'history' | null>(null);
  const [selectedCard, setSelectedCard] = useState<CreditCard | null>(null);
  const [editingCard, setEditingCard] = useState<CreditCard | null>(null);

  useEffect(() => {
    setCards(storage.loadCards());
    setTransactions(storage.loadTransactions());
  }, []);

  useEffect(() => {
    storage.saveCards(cards);
    storage.saveTransactions(transactions);
  }, [cards, transactions]);

  const stats = useMemo(() => {
    const totalLimit = cards.reduce((a, b) => a + b.totalLimit, 0);
    const totalUsed = cards.reduce((a, b) => a + b.usedAmount, 0);
    return { totalLimit, totalUsed, totalRemaining: totalLimit - totalUsed };
  }, [cards]);

  const handleCardSubmit = (data: any) => {
    if (editingCard) {
      setCards(cards.map(c => c.id === editingCard.id ? { ...data, id: c.id } : c));
    } else {
      setCards([...cards, { ...data, id: crypto.randomUUID() }]);
    }
    setActiveModal(null);
    setEditingCard(null);
  };

  const deleteCard = (id: string) => {
    if (confirm('Bu kartı ve tüm verilerini silmek istediğinize emin misiniz?')) {
      setCards(cards.filter(c => c.id !== id));
      setTransactions(transactions.filter(t => t.cardId !== id));
    }
  };

  const formatCurrency = (val: number) => privacyMode ? '••••••' : new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format(val);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans selection:bg-emerald-100">
      {/* Top Navbar */}
      <nav className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-slate-200 px-6 py-4">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-slate-900 rounded-xl flex items-center justify-center shadow-lg shadow-slate-200">
              <span className="text-white font-black">F</span>
            </div>
            <div>
              <h1 className="text-xl font-black tracking-tighter">FirmaAsistan<span className="text-emerald-500">.</span></h1>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Hızlı Finansal Takip</p>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setPrivacyMode(!privacyMode)}
              className="p-2.5 hover:bg-slate-100 rounded-xl transition-all text-slate-500"
              title="Gizlilik Modu"
            >
              {privacyMode ? '🔓' : '🔒'}
            </button>
            <Button onClick={() => setActiveModal('history')} variant="secondary" className="hidden md:flex py-2 px-4 rounded-xl border-slate-200">
              📑 Tüm Geçmiş
            </Button>
            <Button onClick={() => { setEditingCard(null); setActiveModal('card'); }} className="bg-emerald-600 hover:bg-emerald-700 text-white py-2 px-6 rounded-xl border-none">
              + Yeni Kart
            </Button>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto p-6 lg:p-10 space-y-8">
        {/* Üst Özet Barı */}
        <Stats stats={stats} privacyMode={privacyMode} />

        {/* Ana Tablo */}
        <div className="bg-white rounded-[2rem] border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex justify-between items-center">
            <h2 className="font-black text-lg tracking-tight">Kredi Kartı Limit Durumları</h2>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">{cards.length} AKTİF KART</p>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/50 text-slate-400 text-[10px] font-black uppercase tracking-widest border-b border-slate-100">
                  <th className="px-8 py-4">Kart / Şube</th>
                  <th className="px-8 py-4 text-right">Toplam Limit</th>
                  <th className="px-8 py-4 text-right">Güncel Borç</th>
                  <th className="px-8 py-4 text-right">Kalan Müsait</th>
                  <th className="px-8 py-4 text-center">Ödeme</th>
                  <th className="px-8 py-4 text-right">İşlemler</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {cards.map(card => {
                  const remaining = card.totalLimit - card.usedAmount;
                  const usagePerc = (card.usedAmount / card.totalLimit) * 100;
                  return (
                    <tr key={card.id} className="hover:bg-slate-50/30 transition-colors">
                      <td className="px-8 py-5">
                        <p className="font-bold text-slate-900">{card.cardName}</p>
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tight">{card.bank}</p>
                      </td>
                      <td className="px-8 py-5 text-right font-mono text-sm text-slate-500">
                        {formatCurrency(card.totalLimit)}
                      </td>
                      <td className="px-8 py-5 text-right">
                        <span className={`font-mono font-bold text-sm ${card.usedAmount > 0 ? 'text-red-500' : 'text-slate-400'}`}>
                          {formatCurrency(card.usedAmount)}
                        </span>
                        <div className="w-24 h-1 bg-slate-100 rounded-full mt-1.5 ml-auto overflow-hidden">
                          <div className={`h-full transition-all duration-700 ${usagePerc > 85 ? 'bg-red-500' : usagePerc > 50 ? 'bg-orange-400' : 'bg-emerald-500'}`} style={{ width: `${Math.min(100, usagePerc)}%` }} />
                        </div>
                      </td>
                      <td className="px-8 py-5 text-right font-mono font-bold text-emerald-600 text-sm">
                        {formatCurrency(remaining)}
                      </td>
                      <td className="px-8 py-5 text-center">
                        <span className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase ${card.usedAmount > 0 ? 'bg-orange-50 text-orange-600' : 'bg-slate-100 text-slate-400'}`}>
                          AYIN {card.dueDay}
                        </span>
                      </td>
                      <td className="px-8 py-5 text-right">
                        <div className="flex justify-end gap-2">
                          <button 
                            onClick={() => { setSelectedCard(card); setActiveModal('spend'); }}
                            className="h-9 px-4 bg-emerald-50 text-emerald-600 hover:bg-emerald-600 hover:text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all"
                          >
                            Harcama
                          </button>
                          <button 
                            onClick={() => { setSelectedCard(card); setActiveModal('pay'); }}
                            className="h-9 px-4 bg-blue-50 text-blue-600 hover:bg-blue-600 hover:text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all"
                          >
                            Ödeme
                          </button>
                          <button 
                            onClick={() => { setEditingCard(card); setActiveModal('card'); }}
                            className="w-9 h-9 flex items-center justify-center bg-slate-50 text-slate-400 hover:bg-slate-900 hover:text-white rounded-xl transition-all"
                          >
                            ✏️
                          </button>
                          <button 
                            onClick={() => deleteCard(card.id)}
                            className="w-9 h-9 flex items-center justify-center bg-red-50 text-red-300 hover:bg-red-500 hover:text-white rounded-xl transition-all"
                          >
                            🗑️
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {cards.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-24 text-center">
                      <div className="flex flex-col items-center gap-3 opacity-20">
                        <span className="text-5xl">🏛️</span>
                        <p className="text-xs font-black uppercase tracking-[0.2em]">Henüz kart tanımlanmadı</p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* AI & Insights Bar */}
        <AIAdvisor cards={cards} />

        <div className="flex justify-center md:hidden pb-10">
          <Button onClick={() => setActiveModal('history')} variant="secondary" className="w-full py-4 rounded-2xl">
            📑 Tüm İşlem Geçmişi
          </Button>
        </div>
      </main>

      {/* Modals */}
      <CardForm isOpen={activeModal === 'card'} initialData={editingCard} onSubmit={handleCardSubmit} onCancel={() => setActiveModal(null)} />
      
      <SpendingForm 
        isOpen={activeModal === 'spend'} 
        card={selectedCard} 
        onSubmit={(amt, desc, cat) => {
          if(!selectedCard) return;
          const newTx: Transaction = { id: crypto.randomUUID(), cardId: selectedCard.id, amount: amt, description: desc, date: new Date().toISOString(), type: 'spending', category: cat };
          setTransactions([newTx, ...transactions]);
          setCards(cards.map(c => c.id === selectedCard.id ? { ...c, usedAmount: c.usedAmount + amt } : c));
          setActiveModal(null);
        }} 
        onCancel={() => setActiveModal(null)} 
      />

      <PaymentForm 
        isOpen={activeModal === 'pay'} 
        card={selectedCard} 
        onSubmit={(amt, desc) => {
          if(!selectedCard) return;
          const newTx: Transaction = { id: crypto.randomUUID(), cardId: selectedCard.id, amount: amt, description: desc, date: new Date().toISOString(), type: 'payment' };
          setTransactions([newTx, ...transactions]);
          setCards(cards.map(c => c.id === selectedCard.id ? { ...c, usedAmount: c.usedAmount - amt } : c));
          setActiveModal(null);
        }} 
        onCancel={() => setActiveModal(null)} 
      />

      <HistoryModal 
        isOpen={activeModal === 'history'} 
        card={null} 
        cards={cards} 
        transactions={transactions} 
        onDeleteTransaction={(id) => {
          const tx = transactions.find(t => t.id === id);
          if(!tx) return;
          setTransactions(transactions.filter(t => t.id !== id));
          setCards(cards.map(c => c.id === tx.cardId ? { ...c, usedAmount: tx.type === 'spending' ? c.usedAmount - tx.amount : c.usedAmount + tx.amount } : c));
        }} 
        onClose={() => setActiveModal(null)} 
      />
    </div>
  );
};

const root = ReactDOM.createRoot(document.getElementById('root')!);
root.render(<App />);
