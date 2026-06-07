import React from 'react';
import { motion } from 'framer-motion';
import styles from '../AdminDashboard.module.css';

interface Props {
  label: string;
  value: string;
  icon: string;
  bg: string;
  color: string;
  delay: number;
}

const StatCard: React.FC<Props> = ({ label, value, icon, bg, color, delay }) => (
  <motion.div
    className={styles.statCard}
    style={{ background: bg, color }}
    initial={{ opacity: 0, y: 14 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
  >
    <span className={styles.statIcon}>{icon}</span>
    <span className={styles.statLabel}>{label}</span>
    <span className={styles.statValue}>{value}</span>
  </motion.div>
);

export default StatCard;