import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

const suggestions = [
  { question: 'How do I join a group?', answer: 'Go to Groups, choose a group, then request to join and follow onboarding.', link: '/groups' },
  { question: 'Where is the Admin Quiz?', answer: 'Open the Help page and scroll to the Admin Quiz section.', link: '/help#quiz' },
  { question: 'How do I pay the $100 deposit?', answer: 'From the dashboard hero, use the Pay with Card or Pay with Local Phone buttons.', link: '/dashboard' },
  { question: 'Where can I see legal documents?', answer: 'Open the Legal menu to view documents and compliance status.', link: '/legal' },
];

const fallbackReplies = [
  'Check the Help page for full documentation and the quiz.',
  'For payments and tiers, visit your Dashboard.',
  'To collaborate, create or join a Group and use chat/documents.',
];

const HelpChatWidget = () => {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([
    { from: 'bot', text: 'Hi! How can I help? Try a quick question or type your own.' },
  ]);
  const [input, setInput] = useState('');

  const handleSend = (text) => {
    if (!text.trim()) return;
    setMessages((prev) => [...prev, { from: 'user', text }]);
    // basic matching against suggestions
    const hit = suggestions.find((s) => text.toLowerCase().includes(s.question.toLowerCase().slice(0, 8)));
    const reply =
      hit?.answer ||
      fallbackReplies[Math.floor(Math.random() * fallbackReplies.length)];
    setMessages((prev) => [...prev, { from: 'user', text }, { from: 'bot', text: reply, link: hit?.link }]);
    setInput('');
  };

  const handleSuggestion = (s) => {
    setMessages((prev) => [...prev, { from: 'user', text: s.question }, { from: 'bot', text: s.answer, link: s.link }]);
  };

  const chatMessages = useMemo(
    () => messages.map((m, idx) => (
      <div key={idx} className={`max-w-[90%] rounded-2xl px-3 py-2 text-sm ${m.from === 'user' ? 'ml-auto bg-primary text-white' : 'bg-slate-100 text-slate-800'}`}>
        <p>{m.text}</p>
        {m.link ? (
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              navigate(m.link);
            }}
            className="mt-1 text-xs font-semibold text-primary underline"
          >
            Open
          </button>
        ) : null}
      </div>
    )),
    [messages, navigate],
  );

  return (
    <div className="fixed bottom-4 right-4 z-50">
      {open ? (
        <div className="mb-3 w-80 rounded-3xl border border-slate-200 bg-white shadow-2xl">
          <div className="flex items-center justify-between rounded-t-3xl bg-primary px-4 py-3 text-white">
            <div>
              <p className="text-sm font-semibold">Help Chat</p>
              <p className="text-[11px] text-white/80">Docs & quick links</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-full bg-white/20 px-2 py-1 text-xs font-semibold hover:bg-white/30"
            >
              ✕
            </button>
          </div>
          <div className="max-h-64 space-y-2 overflow-y-auto bg-white px-4 py-3">{chatMessages}</div>
          <div className="border-t border-slate-100 px-4 py-3">
            <div className="mb-2 flex flex-wrap gap-2">
              {suggestions.slice(0, 3).map((s) => (
                <button
                  key={s.question}
                  type="button"
                  onClick={() => handleSuggestion(s)}
                  className="rounded-pill border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 transition hover:border-primary/50 hover:text-primary"
                >
                  {s.question}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleSend(input);
                  }
                }}
                placeholder="Ask a question..."
                className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
              <button
                type="button"
                onClick={() => handleSend(input)}
                className="rounded-xl bg-primary px-3 py-2 text-xs font-semibold text-white transition hover:bg-primary/90"
              >
                Send
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex items-center gap-2 rounded-full bg-primary px-4 py-3 text-sm font-semibold text-white shadow-card transition hover:-translate-y-0.5 hover:bg-primary/90"
        aria-label="Open help chat"
      >
        Help
      </button>
    </div>
  );
};

export default HelpChatWidget;
