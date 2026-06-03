import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';

const ComingSoon = ({ onBack }) => (
  <div className="min-h-screen bg-gradient-to-b from-zinc-900 via-zinc-950 to-black text-white flex items-center justify-center">
    <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-purple-500/5 rounded-full blur-[100px]" />
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className="relative z-10 text-center px-4"
    >
      <span className="text-6xl mb-6 block">🚧</span>
      <h1 className="text-4xl font-bold mb-3 bg-gradient-to-r from-purple-300 to-pink-300 text-transparent bg-clip-text">
        Bientôt disponible
      </h1>
      <p className="text-zinc-500 mb-8">Cette fonctionnalité est en cours de développement.</p>
      <motion.button
        onClick={onBack}
        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold"
        style={{
          background: '#1e2024',
          boxShadow: '4px 4px 8px #0e0f12, -4px -4px 8px #2e3136',
        }}
        whileTap={{ scale: 0.95 }}
        whileHover={{ x: -3 }}
      >
        <ArrowLeft className="w-4 h-4" />
        Retour à l'accueil
      </motion.button>
    </motion.div>
  </div>
);

export default ComingSoon;
