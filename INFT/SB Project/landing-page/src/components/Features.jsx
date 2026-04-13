import React from 'react';
import { motion } from 'framer-motion';

export default function Features({ icon, title, desc }) {
  return (
    <motion.div whileHover={{ y: -8, scale: 1.01 }} transition={{ duration: 0.35, ease: 'easeOut' }} className="feature-card glass-card">
      <div className="feature-icon">{icon}</div>
      <h3>{title}</h3>
      <p>{desc}</p>
    </motion.div>
  );
}
