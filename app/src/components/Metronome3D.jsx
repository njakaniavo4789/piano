export default function Metronome3D({ tempo, isPlaying, currentBeat }) {
  const period = 120 / tempo;

  return (
    <div className="flex items-center justify-center h-full w-full select-none">
      <div className="relative" style={{ width: 100, height: 190 }}>

        {/* Body - modern glass card */}
        <div style={{
          width: 88, height: 178,
          background: 'linear-gradient(180deg, rgba(255,255,255,0.06) 0%, rgba(255,255,255,0.02) 100%)',
          backdropFilter: 'blur(10px)',
          borderRadius: 14,
          border: '1px solid rgba(255,255,255,0.08)',
          boxShadow: '0 4px 20px rgba(0,0,0,0.4)',
          margin: '0 auto',
          position: 'relative',
          overflow: 'hidden',
        }}>
          {/* Top glow */}
          <div style={{
            position: 'absolute', top: -16, left: '50%', transform: 'translateX(-50%)',
            width: 70, height: 40,
            background: 'radial-gradient(ellipse, rgba(6,182,212,0.15) 0%, transparent 70%)',
            pointerEvents: 'none',
          }} />

          {/* BPM display at top */}
          <div style={{
            textAlign: 'center', paddingTop: 10,
            fontFamily: 'monospace', fontWeight: 700, fontSize: 11,
            color: '#67e8f9', letterSpacing: 1,
          }}>
            {tempo}
            <span style={{ fontSize: 6, color: '#555', marginLeft: 1, fontWeight: 400 }}>BPM</span>
          </div>

          {/* Pendulum window */}
          <div style={{
            position: 'absolute', left: 8, right: 8, top: 28, bottom: 10,
            background: 'rgba(0,0,0,0.4)',
            borderRadius: 6,
            overflow: 'hidden',
          }}>
            {/* Pendulum */}
            <div style={{
              position: 'absolute', bottom: 3, left: '50%', marginLeft: -1, width: 2,
              height: '85%', transformOrigin: '50% 100%',
              animation: isPlaying ? `swing ${period}s ease-in-out infinite` : 'none',
              transition: isPlaying ? 'none' : 'transform 0.3s ease',
            }}>
              <div style={{
                position: 'absolute', bottom: 0, left: '50%', marginLeft: -0.5,
                width: 1, height: '100%',
                background: 'linear-gradient(to top, rgba(103,232,249,0.5), rgba(103,232,249,0.1))',
                transformOrigin: '50% 100%',
              }} />
              <div style={{
                position: 'absolute',
                top: `${10 + ((tempo - 30) / 220) * 65}%`,
                left: '50%', marginLeft: -3.5,
                width: 7, height: 7, borderRadius: '50%',
                background: 'rgba(103,232,249,0.6)',
                boxShadow: isPlaying ? '0 0 8px rgba(103,232,249,0.3)' : 'none',
                border: '1px solid rgba(103,232,249,0.3)',
              }} />
            </div>
          </div>

        </div>
      </div>

      <style>{`
        @keyframes swing {
          0%, 100% { transform: rotate(30deg); }
          50% { transform: rotate(-30deg); }
        }
      `}</style>
    </div>
  );
}
