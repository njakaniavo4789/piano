import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';

const COLORS = {
  note: '#82b1ff', accord: '#b388ff', melodie: '#ffab40',
  chat: '#4dd0e1', majeur: '#b388ff', mineur: '#b388ff', les_deux: '#b388ff',
  accord7: '#b388ff', renversement_accord: '#b388ff',
  '7manieres': '#b388ff', accord_slash: '#b388ff',
  trouver_accords: '#b388ff', connaitre_renversements: '#b388ff',
  contre_temps: '#ffab40', renversement: '#b388ff',
  rythmes: '#4dd0e1', lecture_note: '#81c784',
  asperges: '#ce93d8', accompagnement: '#b388ff', gammes: '#4db6ac',
  final_improvisation: '#ffd54f', note_recognition: '#81c784', ai_exercises: '#b388ff',
};

const MODE_MAP = {
  note: 'note', melodie: 'melody',
  accord: 'chord', chat: 'chat',
  majeur: 'chord', mineur: 'chord', les_deux: 'chord',
  accord7: 'accord-7', renversement_accord: 'renversement',
  '7manieres': 'coming-soon', accord_slash: 'coming-soon',
  trouver_accords: 'coming-soon',   connaitre_accords: 'connaitre-accords', connaitre_renversements: 'connaitre-renversements', piano_guide: 'piano-guide',
  contre_temps: 'coming-soon', renversement: 'coming-soon',
  rythmes: 'rythme', lecture_note: 'coming-soon',
  asperges: 'coming-soon',
  accompagnement: 'coming-soon', gammes: 'coming-soon',
  final_improvisation: 'coming-soon', exo_independance: 'exo-independance', suite_accords: 'suite-accords',  note_recognition: 'note-recognition',
  solfege: 'solfege', video_search: 'youtube', ai_exercises: 'ai-exercises',
};

const OPTIONS = [
  { type: 'piano_guide', icon: '📚', title: 'Tout savoir sur piano', desc: 'Guide interactif complet' },
  { type: 'note', icon: '🎵', title: 'Notes', desc: 'Jeux de notes aléatoires' },
  { type: 'note_recognition', icon: '👂', title: 'Reconnaître les notes', desc: 'Entraînement oreille' },
  { type: 'melodie', icon: '🎼', title: 'Morceau', desc: 'Séquences complètes' },
  { type: 'accord', icon: '🎶', title: 'Accord', desc: 'Harmonies et accords',
    subItems: [
      { label: 'Majeur / Mineur', type: 'majeur' },
      { label: 'Accord 7 au piano', type: 'accord7' },
      { label: 'Renversement accord', type: 'renversement_accord' },
      { label: '7 manières de jouer accord', type: '7manieres' },
      { label: 'Accord slash', type: 'accord_slash' },
      { label: 'Trouver des accords', type: 'trouver_accords' },
      { label: 'Connaître les accords', type: 'connaitre_accords' },
      { label: 'Connaître les renversements', type: 'connaitre_renversements' },
    ] },
  { type: 'contre_temps', icon: '⏱️', title: 'Contre-temps', desc: 'Rythmes décalés' },
  { type: 'rythmes', icon: '🥁', title: 'Rythmes', desc: 'Patterns rythmiques' },
  { type: 'lecture_note', icon: '📖', title: 'Lecture note', desc: 'Déchiffrage guidé' },
  { type: 'chat', icon: '💬', title: 'Chat', desc: 'Assistant musical' },
  { type: 'asperges', icon: '🌿', title: 'Asperges', desc: 'Notes alternées' },
  { type: 'accompagnement', icon: '🎹', title: 'Accompagnement', desc: 'Bases et rythmes' },
  { type: 'gammes', icon: '📊', title: 'Gammes', desc: 'Exercices de doigté' },
  { type: 'solfege', icon: '🎼', title: 'Solfège', desc: 'Importez et lisez vos partitions PDF' },
  { type: 'ai_exercises', icon: '🤖', title: 'Exercices IA', desc: 'Exercices générés par IA pour piano' },
  { type: 'video_search', icon: '🎬', title: 'Mini YouTube', desc: 'Recherchez et regardez des vidéos YouTube' },
  { type: 'exo_independance', icon: '✋', title: 'Indépendance mains', desc: 'Exercices main gauche/droite' },
  { type: 'suite_accords', icon: '📋', title: 'Suite d\'accords', desc: 'Enchaînements et progressions',
    subItems: [
      { label: 'Les 4 accords magiques', type: 'suite_accords' },
    ] },
  { type: 'final_improvisation', icon: '✨', title: 'Final Improvisation', desc: 'Création libre' },
];

const LandingPage = ({ onSelectMode, onAudioReady }) => {
  const canvasRef = useRef(null);
  const robotRef = useRef(null);
  const glowRef = useRef(null);
  const mouseRef = useRef({ x: 0, y: 0 });
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animId;
    let particles = [];

    const init = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      particles = Array.from({ length: 60 }, () => ({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        size: Math.random() * 2 + 0.5,
        speedX: (Math.random() - 0.5) * 0.3,
        speedY: (Math.random() - 0.5) * 0.3,
        opacity: Math.random() * 0.5 + 0.1,
      }));
    };

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach(p => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(179, 136, 255, ${p.opacity})`;
        ctx.fill();
        p.x += p.speedX;
        p.y += p.speedY;
        if (p.x < 0) p.x = canvas.width;
        if (p.x > canvas.width) p.x = 0;
        if (p.y < 0) p.y = canvas.height;
        if (p.y > canvas.height) p.y = 0;
      });
      animId = requestAnimationFrame(draw);
    };

    init();
    draw();
    const onResize = () => init();
    window.addEventListener('resize', onResize);
    return () => { cancelAnimationFrame(animId); window.removeEventListener('resize', onResize); };
  }, []);

  useEffect(() => {
    const robot = robotRef.current;
    const glow = glowRef.current;
    if (!robot || !glow) return;

    let time = 0;
    let animId;

    const animate = () => {
      time += 0.02;
      const { x: mx, y: my } = mouseRef.current;

      const floatY = Math.sin(time * 0.8) * 10;
      const rotX = Math.sin(time * 0.5) * 3 + my * 2;
      const rotY = Math.sin(time * 0.3) * 5 + mx * 2;

      robot.style.transform = `translateY(${floatY}px) rotateX(${rotX}deg) rotateY(${rotY}deg)`;

      const hue = (Math.sin(time * 0.1) * 20) + 260;
      glow.style.borderColor = `hsl(${hue}, 70%, 70%)`;
      glow.style.boxShadow = `0 0 80px hsla(${hue}, 70%, 50%, 0.3)`;

      animId = requestAnimationFrame(animate);
    };

    animate();
    const onMove = (e) => { mouseRef.current = { x: (e.clientX / window.innerWidth - 0.5) * 2, y: (e.clientY / window.innerHeight - 0.5) * 2 }; };
    window.addEventListener('mousemove', onMove);
    return () => { cancelAnimationFrame(animId); window.removeEventListener('mousemove', onMove); };
  }, []);

  const handleClick = (type, e) => {
    const robot = robotRef.current;
    if (robot) {
      robot.style.transition = 'transform 0.1s ease';
      robot.style.transform = 'translateY(-20px) rotateX(10deg)';
      setTimeout(() => { robot.style.transition = 'transform 0.3s ease'; }, 100);
    }

    const btn = e.currentTarget;
    const h3 = btn.querySelector('h3');
    if (h3) { const orig = h3.innerHTML; h3.innerHTML = '▶️ Joué !'; setTimeout(() => { h3.innerHTML = orig; }, 500); }

    const mode = MODE_MAP[type] || 'note';
    if (onAudioReady) onAudioReady();
    setTimeout(() => onSelectMode(mode), 300);
  };

  const handleHover = (type, entering) => {
    const glow = glowRef.current;
    if (!glow) return;
    const color = COLORS[type] || '#fff';
    if (entering) {
      glow.style.transition = 'all 0.2s ease';
      glow.style.borderColor = color;
      glow.style.boxShadow = `0 0 120px ${color}`;
    }
  };

  return (
    <div className="min-h-screen bg-[#0b0b0d] text-white font-['Rajdhani',sans-serif] flex items-center justify-center overflow-hidden relative">
      <canvas ref={canvasRef} className="fixed inset-0 pointer-events-none z-0" />
      <div
        className="fixed inset-0 z-0 pointer-events-none"
        style={{
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)',
          backgroundSize: '50px 50px',
          animation: 'gridMove 20s linear infinite',
        }}
      />

      <div
        className="relative w-[90%] max-w-[1200px] h-[85vh] flex flex-col overflow-hidden p-5 sm:p-10 rounded-[20px] z-10"
        style={{
          background: 'rgba(18,20,26,0.85)',
          backdropFilter: 'blur(12px)',
          border: '1px solid rgba(255,255,255,0.08)',
          boxShadow: '0 20px 60px rgba(0,0,0,0.8)',
        }}
      >
        <nav
          className="flex justify-between items-center pb-5 border-b border-white/5"
          style={{ animation: 'slideDown 0.8s 0.2s forwards ease-out', opacity: 0, transform: 'translateY(-20px)' }}
        >
          <div className="text-2xl tracking-wider" style={{ fontFamily: "'Orbitron', sans-serif", background: 'linear-gradient(90deg, #b388ff, #82b1ff)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            🎹 PianoAI
          </div>
        </nav>

        <div className="flex-1 grid grid-cols-1 md:grid-cols-[1fr_1.5fr_1.2fr] gap-3 py-2.5 h-full overflow-hidden">
          <div className="pt-5" style={{ animation: 'slideInLeft 1s 0.5s forwards ease-out', opacity: 0, transform: 'translateX(-40px)' }}>
            <h1 className="text-4xl sm:text-5xl leading-tight mb-4" style={{ fontFamily: "'Orbitron', sans-serif" }}>
              Réveillez le<br />
              <span className="relative inline-block text-[#b388ff]" style={{ textShadow: '0 0 30px rgba(179,136,255,0.3)' }}>
                Maestro
                <span className="absolute bottom-1 left-0 h-[3px] bg-gradient-to-r from-[#b388ff] to-transparent" style={{ animation: 'glowLine 3s infinite' }} />
              </span>
              {' '}en vous
            </h1>
            <p className="text-[#a0a0a0] mb-5 text-lg">Générez des mélodies uniques et des accords parfaits grâce à l'intelligence artificielle.</p>
            <div className="flex flex-wrap gap-2">
              {['Piano', 'Composition', 'AI'].map(t => (
                <span key={t} className="px-3 py-1 rounded-full text-sm border border-white/5 bg-white/5 transition-all duration-300 hover:bg-[#b388ff]/20 hover:border-[#b388ff] hover:scale-105">{`#${t}`}</span>
              ))}
            </div>
          </div>

          <div className="flex flex-col items-center justify-center pt-5" style={{ animation: 'popIn 1s 0.8s forwards cubic-bezier(0.16,1,0.3,1)', opacity: 0, transform: 'scale(0.8)' }}>
            <div ref={robotRef} className="relative w-[180px] h-[200px] transition-transform" style={{ transformStyle: 'preserve-3d' }}>
              <svg viewBox="0 0 200 220" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full drop-shadow-[0_0_30px_rgba(179,136,255,0.3)]">
                <defs>
                  <linearGradient id="pianoGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#fff" />
                    <stop offset="100%" stopColor="#d0d0d0" />
                  </linearGradient>
                  <linearGradient id="bodyGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#1a1a2e" />
                    <stop offset="100%" stopColor="#0f0f1a" />
                  </linearGradient>
                  <linearGradient id="neonGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#b388ff" />
                    <stop offset="100%" stopColor="#82b1ff" />
                  </linearGradient>
                  <filter id="glow">
                    <feGaussianBlur stdDeviation="3" result="blur" />
                    <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
                  </filter>
                </defs>
                <rect x="20" y="80" width="160" height="100" rx="12" fill="url(#bodyGrad)" stroke="url(#neonGrad)" strokeWidth="1.5" filter="url(#glow)" />
                <rect x="30" y="90" width="140" height="6" rx="2" fill="#222" />
                <rect x="30" y="100" width="140" height="6" rx="2" fill="#222" />
                <rect x="30" y="110" width="140" height="6" rx="2" fill="#222" />
                {[0,1,2,3,4,5,6,7,8,9,10,11,12,13].map(i => {
                  const x = 32 + i * 10;
                  return <rect key={i} x={x} y="90" width="9" height="26" rx="1.5" fill="url(#pianoGrad)" stroke="#ccc" strokeWidth="0.5" />;
                })}
                {[0,1,2,3,4,5].map(i => {
                  const x = 37 + i * 20;
                  return <rect key={`b${i}`} x={x} y="90" width="6" height="16" rx="1" fill="#1a1a1a" stroke="#333" strokeWidth="0.5" />;
                })}
                <rect x="30" y="140" width="140" height="3" rx="1" fill="#b388ff" opacity="0.6" filter="url(#glow)" />
                <circle cx="100" cy="60" r="30" fill="url(#bodyGrad)" stroke="url(#neonGrad)" strokeWidth="1.5" filter="url(#glow)" />
                <circle cx="88" cy="54" r="4" fill="#b388ff" opacity="0.8" filter="url(#glow)" />
                <circle cx="112" cy="54" r="4" fill="#b388ff" opacity="0.8" filter="url(#glow)" />
                <circle cx="88" cy="54" r="1.5" fill="#fff" />
                <circle cx="112" cy="54" r="1.5" fill="#fff" />
                <ellipse cx="100" cy="68" rx="6" ry="3" fill="#b388ff" opacity="0.6" filter="url(#glow)" />
                <rect x="95" y="43" width="10" height="3" rx="1.5" fill="#82b1ff" filter="url(#glow)" />
                <rect x="95" y="43" width="10" height="3" rx="1.5" fill="#fff" opacity="0.5" />
                <rect x="20" y="175" width="160" height="6" rx="3" fill="url(#neonGrad)" opacity="0.4" filter="url(#glow)" />
              </svg>
              <div ref={glowRef} className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[240px] h-[240px] rounded-full border-2 border-[rgba(179,136,255,0.3)] pointer-events-none transition-all"
                style={{ boxShadow: '0 0 50px rgba(179,136,255,0.1)', animation: 'pulseGlow 3s infinite' }}
              />
            </div>
            <div className="mt-8 text-sm text-[#666] tracking-widest" style={{ animation: 'fadeInUp 1s 1.2s forwards', opacity: 0 }}>Votre assistant musical intelligent</div>
          </div>

          <div className="flex flex-col h-full pt-5 overflow-hidden">
            <div className="text-lg tracking-widest mb-2.5 pb-1 border-b border-[#b388ff]/20 text-[#b388ff]" style={{ fontFamily: "'Orbitron', sans-serif", animation: 'slideInRight 1s 0.6s forwards ease-out', opacity: 0, transform: 'translateX(40px)' }}>
              ⚡ Options
            </div>
            <div className="flex-1 overflow-y-auto pr-2 pl-0.5 flex flex-col gap-1.5 options-scroll" style={{ animation: 'slideInRight 1s 0.8s forwards ease-out', opacity: 0, transform: 'translateX(40px)' }}>
              {OPTIONS.map(opt => (
                <button
                  key={opt.type}
                  data-type={opt.type}
                  onClick={(e) => handleClick(opt.type, e)}
                  onMouseEnter={(e) => { handleHover(opt.type, true); e.currentTarget.style.borderColor = COLORS[opt.type]; e.currentTarget.querySelector('.icon-btn').style.background = `${COLORS[opt.type]}33`; }}
                  onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.05)'; e.currentTarget.querySelector('.icon-btn').style.background = 'rgba(179,136,255,0.1)'; }}
                  className="flex items-center w-full text-left bg-white/[0.03] border border-white/5 rounded-xl px-3.5 py-2.5 text-white transition-all duration-300 cursor-pointer group hover:bg-white/[0.08] hover:translate-x-1.5 hover:scale-[1.02] active:scale-95"
                >
                  <span className="icon-btn flex items-center justify-center w-8 h-8 rounded-full mr-3 text-lg flex-shrink-0 bg-[rgba(179,136,255,0.1)] transition-all duration-300 group-hover:scale-110 group-hover:bg-[rgba(179,136,255,0.2)]">
                    {opt.icon}
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-sm tracking-wider" style={{ fontFamily: "'Orbitron', sans-serif" }}>{opt.title}</h3>
                    <p className="text-xs text-[#777]">{opt.desc}</p>
                    {opt.subItems && (
                      <div className="flex flex-wrap gap-1 mt-1.5">
                        {opt.subItems.map((item, i) => (
                          <button
                            key={i}
                            onClick={(e) => { e.stopPropagation(); handleClick(item.type, e); }}
                            onMouseEnter={(e) => { e.stopPropagation(); }}
                            className="text-[10px] px-1.5 py-0.5 rounded bg-white/5 text-[#999] border border-white/5 hover:bg-[#b388ff]/20 hover:text-white hover:border-[#b388ff]/50 transition-all duration-200 cursor-pointer"
                          >{item.label}</button>
                        ))}
                      </div>
                    )}
                  </div>
                  <span className="ml-auto text-xs opacity-0 transition-all duration-300 -translate-x-2.5 group-hover:opacity-100 group-hover:translate-x-1.5">→</span>
                </button>
              ))}
            </div>
          </div>
        </div>

      </div>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@400;700&family=Rajdhani:wght@300;500;700&display=swap');
        @keyframes gridMove {
          0% { transform: translate(0, 0); }
          100% { transform: translate(50px, 50px); }
        }
        @keyframes slideDown {
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes slideInLeft {
          to { opacity: 1; transform: translateX(0); }
        }
        @keyframes slideInRight {
          to { opacity: 1; transform: translateX(0); }
        }
        @keyframes popIn {
          to { opacity: 1; transform: scale(1); }
        }
        @keyframes fadeInUp {
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes fadeIn {
          to { opacity: 1; }
        }
        @keyframes pulseGlow {
          0% { transform: translate(-50%, -50%) scale(1); opacity: 0.3; }
          50% { transform: translate(-50%, -50%) scale(1.15); opacity: 1; }
          100% { transform: translate(-50%, -50%) scale(1); opacity: 0.3; }
        }
        @keyframes glowLine {
          0%, 100% { opacity: 0.5; width: 50%; }
          50% { opacity: 1; width: 100%; }
        }
        .options-scroll::-webkit-scrollbar { width: 5px; }
        .options-scroll::-webkit-scrollbar-track { background: rgba(255,255,255,0.05); border-radius: 10px; }
        .options-scroll::-webkit-scrollbar-thumb { background: #b388ff; border-radius: 10px; }
        .options-scroll::-webkit-scrollbar-thumb:hover { background: #9a67ea; }
      `}</style>
    </div>
  );
};

export default LandingPage;
