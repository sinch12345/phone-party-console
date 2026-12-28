import { useEffect } from "react";
import { motion } from "framer-motion";

export default function Countdown({ value }: { value: number | null }) {
  useEffect(() => {
    if (value !== null) navigator.vibrate?.(value === 0 ? 300 : 80);
  }, [value]);

  if (value === null) return null;
  return (
    <div role="status" className="sunburst fixed inset-0 z-50 grid place-items-center">
      <motion.p key={value} initial={{ scale: 0.2, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", bounce: 0.6 }} className="pop-title m-0 font-display text-[28vw]">
        {value === 0 ? "GO!" : value}
      </motion.p>
    </div>
  );
}
